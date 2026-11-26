// Trung tâm hỗ trợ (/support): tab "Gửi báo cáo" (báo lỗi nhanh / ticket qua report-ui.js) và
// "Báo cáo của tôi" (GET /api/reports/mine, chi tiết + lịch sử, hủy khi đang chờ). Theo thiết kế PHẦN 5.2, 10.1.
// Nội dung người dùng chỉ render bằng textContent / createElement.
import { protectPage } from '/auth-api.js';
import { cancelReport, fetchMyReport, fetchMyReports, openAttachment } from '/support-api.js';
import { FEATURES, KIND_LABELS, REJECT_BY_CODE, ROLE_LABELS, STATUS_LABELS, categoryName, reasonName } from '/support-catalog.js';
import { openQuickError, openTicket } from '/report-ui.js';

await protectPage(['citizen', 'lawyer']);

const $ = (id) => document.getElementById(id);
const el = (tag, className, text) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
};
const formatTime = (iso) => (iso ? new Date(iso).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric' }) : '');
const params = new URLSearchParams(location.search);
const state = { status: '', kind: '', page: 1, openId: null, listSeq: 0 };

// ---------------------------------------------------------------- Tab
const tabs = [...document.querySelectorAll('.sp-tab')];
const showTab = (name, { focus = false, push = true } = {}) => {
  tabs.forEach((tab) => {
    const on = tab.dataset.tab === name;
    tab.setAttribute('aria-selected', String(on));
    tab.tabIndex = on ? 0 : -1;
    $(tab.getAttribute('aria-controls')).hidden = !on;
    if (on && focus) tab.focus();
  });
  if (push) {
    const url = new URL(location.href);
    url.searchParams.set('tab', name);
    url.searchParams.delete('report');
    history.replaceState(null, '', url);
  }
  if (name === 'mine') loadList();
};
tabs.forEach((tab, index) => {
  tab.addEventListener('click', () => showTab(tab.dataset.tab));
  tab.addEventListener('keydown', (event) => {
    if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    const next = tabs[(index + (event.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
    showTab(next.dataset.tab, { focus: true });
  });
});

const afterSend = () => { if (!$('sp-panel-mine').hidden) loadList(); };
$('sp-open-quick').addEventListener('click', () => openQuickError({ askFeature: true, onSent: afterSend }));
$('sp-open-ticket').addEventListener('click', () => openTicket({ onSent: afterSend }));

// ---------------------------------------------------------------- Danh sách
const pill = (status) => el('span', `sp-pill sp-pill--${status}`, STATUS_LABELS[status] || status);
const reportTitle = (report) => reasonName(report.reason_code) || report.title;

async function loadList() {
  const seq = ++state.listSeq;
  const list = $('sp-list');
  const statusText = $('sp-list-status');
  statusText.textContent = 'Đang tải…';
  try {
    const data = await fetchMyReports({ status: state.status, kind: state.kind, page: state.page, page_size: 10 });
    if (seq !== state.listSeq) return;
    list.replaceChildren();
    statusText.textContent = data.items.length ? '' : 'Chưa có báo cáo nào.';
    for (const report of data.items) {
      const item = el('li', 'sp-row');
      const button = el('button', 'sp-row-button');
      button.type = 'button';
      const meta = el('span', 'sp-meta');
      meta.append(el('span', 'sp-code', `#${report.code}`), el('span', 'sp-kind', KIND_LABELS[report.kind]), pill(report.status));
      const sub = [formatTime(report.created_at)];
      if (report.feature_code) sub.push(`Trang: ${FEATURES[report.feature_code] || report.feature_code}`);
      if (report.category_code) sub.push(categoryName(report.category_code));
      button.append(meta, el('strong', 'sp-row-title', reportTitle(report)), el('span', 'sp-row-sub', sub.join(' · ')));
      button.addEventListener('click', () => openDetail(report.id));
      item.append(button);
      list.append(item);
    }
    const { page, total_pages: pages } = data.pagination || { page: 1, total_pages: 1 };
    $('sp-pager').hidden = pages <= 1;
    $('sp-page').textContent = `Trang ${page}/${pages}`;
    $('sp-prev').disabled = page <= 1;
    $('sp-next').disabled = page >= pages;
  } catch (error) {
    if (seq !== state.listSeq) return;
    statusText.textContent = error.backendMessage || 'Không tải được danh sách báo cáo.';
  }
}

$('sp-status').addEventListener('click', (event) => {
  const button = event.target.closest('button[data-status]');
  if (!button) return;
  state.status = button.dataset.status;
  state.page = 1;
  document.querySelectorAll('#sp-status button').forEach((b) => b.setAttribute('aria-pressed', String(b === button)));
  loadList();
});
$('sp-kind').addEventListener('change', (event) => { state.kind = event.target.value; state.page = 1; loadList(); });
$('sp-prev').addEventListener('click', () => { state.page -= 1; loadList(); });
$('sp-next').addEventListener('click', () => { state.page += 1; loadList(); });

// ---------------------------------------------------------------- Chi tiết
const dialog = $('sp-detail');
const row = (label, value) => (value ? [el('dt', '', label), el('dd', '', value)] : []);

async function openDetail(id) {
  state.openId = id;
  $('sp-detail-error').hidden = true;
  let report;
  try {
    report = await fetchMyReport(id);
  } catch (error) {
    $('sp-detail-meta').replaceChildren();
    $('sp-detail-title').textContent = 'Không mở được báo cáo';
    $('sp-detail-body').replaceChildren(...row('Lý do', error.backendMessage || 'Báo cáo không tồn tại hoặc không phải của bạn.'));
    $('sp-detail-history').replaceChildren();
    $('sp-cancel-report').hidden = true;
    dialog.showModal();
    return;
  }
  $('sp-detail-meta').replaceChildren(el('span', 'sp-code', `#${report.code}`), el('span', 'sp-kind', KIND_LABELS[report.kind]), pill(report.status));
  $('sp-detail-title').textContent = reportTitle(report);
  const context = report.context || {};
  const files = report.attachments || [];
  const fileNodes = files.length
    ? [
      el('dt', '', 'Ảnh đính kèm'),
      (() => {
        const dd = el('dd', 'sp-attach-list');
        for (const a of files) {
          if (a.url) {
            const btn = el('button', 'sp-attach-link', a.file_name);
            btn.type = 'button';
            btn.addEventListener('click', () => {
              openAttachment(a.url, a.file_name).catch((err) => {
                $('sp-detail-error').textContent = err.backendMessage || 'Không mở được ảnh đính kèm.';
                $('sp-detail-error').hidden = false;
              });
            });
            dd.append(btn);
          } else {
            dd.append(el('span', '', a.file_name));
          }
        }
        return dd;
      })()
    ]
    : [];
  $('sp-detail-body').replaceChildren(
    ...row('Gửi lúc', formatTime(report.created_at)),
    ...row('Nhóm vấn đề', report.category_code && categoryName(report.category_code)),
    ...row('Trang', report.feature_code && (FEATURES[report.feature_code] || report.feature_code)),
    ...row(report.kind === 'quick_error' ? 'Ghi chú' : 'Mô tả', report.description),
    ...row('Mã lỗi', context.error_code && `${context.error_code}${context.http_status ? ` (HTTP ${context.http_status})` : ''}`),
    ...row('Số lần gặp lỗi', report.occurrence_count > 1 && String(report.occurrence_count)),
    ...fileNodes,
    ...row('Lý do từ chối', report.reject_reason_code && (REJECT_BY_CODE[report.reject_reason_code]?.name_vi || report.reject_reason_code)),
    ...row('Phản hồi của quản trị viên', report.decision_note)
  );
  $('sp-detail-history').replaceChildren(...(report.history || []).map((h) => {
    const li = el('li', '');
    li.append(el('strong', '', STATUS_LABELS[h.to_status] || h.to_status), el('span', '', ` · ${formatTime(h.created_at)}${h.actor_role ? ` · ${ROLE_LABELS[h.actor_role] || h.actor_role}` : ''}`));
    if (h.note) li.append(el('p', '', h.note));
    return li;
  }));
  $('sp-cancel-report').hidden = report.status !== 'pending';
  $('sp-cancel-report').textContent = 'Hủy báo cáo';
  $('sp-cancel-report').dataset.confirm = '';
  if (!dialog.open) dialog.showModal();
}

// Hủy cần bấm 2 lần (nút đổi thành "Xác nhận hủy") để tránh bấm nhầm, không dùng confirm() của trình duyệt.
$('sp-cancel-report').addEventListener('click', async (event) => {
  const button = event.currentTarget;
  if (!button.dataset.confirm) {
    button.dataset.confirm = 'yes';
    button.textContent = 'Bấm lần nữa để hủy';
    return;
  }
  button.disabled = true;
  try {
    await cancelReport(state.openId);
    window.dispatchEvent(new Event('ai-legal:notifications-refresh'));
    await openDetail(state.openId);
    loadList();
  } catch (error) {
    $('sp-detail-error').textContent = error.backendMessage || 'Không hủy được báo cáo.';
    $('sp-detail-error').hidden = false;
  } finally {
    button.disabled = false;
  }
});
const closeDetail = () => dialog.close();
$('sp-detail-close').addEventListener('click', closeDetail);
$('sp-detail-done').addEventListener('click', closeDetail);
dialog.addEventListener('click', (event) => { if (event.target === dialog) closeDetail(); });

// ?tab=mine&report=<id> (hoặc ?report_id=<id>): mở thẳng báo cáo (link từ chuông thông báo).
const requestedReport = params.get('report') || params.get('report_id');
showTab(params.get('tab') === 'mine' || Boolean(requestedReport) ? 'mine' : 'new', { push: false });
if (requestedReport) openDetail(requestedReport);
