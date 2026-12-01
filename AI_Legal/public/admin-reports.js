// Trang Báo cáo & Hỗ trợ (/admin-reports): admin lọc, xem chi tiết (ngữ cảnh lỗi, ảnh, lịch sử) và xử lý báo cáo
// theo vòng đời PHẦN 6: Nhận xử lý → Chấp nhận / Từ chối → Đã khắc phục; gửi kèm version để chống 2 admin xử lý đè (409).
// Dữ liệu người dùng gửi chỉ render bằng textContent / createElement.
import { formatUpperFullName, protectPage } from '/auth-api.js';
import { actOnReport, fetchAdminReport, fetchAdminReports, fetchReportSummary, openAttachment } from '/support-api.js';
import { FEATURES, KIND_LABELS, PRIORITY_LABELS, REJECT_BY_CODE, REJECT_REASONS, ROLE_LABELS, STATUS_LABELS, TICKET_CATEGORIES, categoryName, reasonName } from '/support-catalog.js';

const admin = await protectPage(['admin']);

const $ = (id) => document.getElementById(id);
const el = (tag, className, text) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
};
const formatTime = (iso) => (iso ? new Date(iso).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric' }) : '');
const state = { status: 'pending,in_review', page: 1, report: null, action: null, listSeq: 0, acting: false };

$('as-category').append(...TICKET_CATEGORIES.map((c) => Object.assign(document.createElement('option'), { value: c.code, textContent: c.name_vi })));
$('as-reject-reason').append(...REJECT_REASONS.map((r) => Object.assign(document.createElement('option'), { value: r.code, textContent: r.name_vi })));

let toastTimer;
const toast = (message) => {
  const box = $('as-toast');
  box.textContent = message;
  box.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { box.hidden = true; }, 4000);
};

const pill = (status) => el('span', `as-pill as-pill--${status}`, STATUS_LABELS[status] || status);
const priorityTag = (priority) => el('span', `as-priority as-priority--${priority}`, PRIORITY_LABELS[priority] || priority);
const reporterText = (r) => `${ROLE_LABELS[r.reporter_role] || r.reporter_role} · ${formatUpperFullName(r.reporter_name) || `mã ${String(r.reporter_id).slice(0, 8)}`}`;
const titleOf = (r) => reasonName(r.reason_code) || r.title;

// ---------------------------------------------------------------- Số liệu + danh sách
async function loadSummary() {
  const s = await fetchReportSummary().catch(() => null);
  if (!s) return;
  $('as-stat-pending').textContent = s.pending ?? 0;
  $('as-stat-review').textContent = s.in_review ?? 0;
  $('as-stat-critical').textContent = s.critical_open ?? 0;
}

async function loadList() {
  const status = $('as-list-status');
  const from = $('as-from').value;
  const to = $('as-to').value;
  if (from && to && from > to) {
    status.textContent = 'Ngày bắt đầu không được lớn hơn ngày kết thúc.';
    $('as-list').replaceChildren();
    $('as-pager').hidden = true;
    return;
  }
  const seq = ++state.listSeq;
  status.textContent = 'Đang tải…';
  try {
    const data = await fetchAdminReports({
      status: state.status, kind: $('as-kind').value, category: $('as-category').value, priority: $('as-priority').value,
      q: $('as-q').value.trim(), from, to, assignee: $('as-mine').checked ? 'me' : '',
      page: state.page, page_size: 15
    });
    if (seq !== state.listSeq) return;
    const list = $('as-list');
    list.replaceChildren();
    status.textContent = data.items.length ? '' : 'Không có báo cáo nào phù hợp.';
    for (const r of data.items) {
      const item = el('li', `as-row${r.priority === 'critical' ? ' is-critical' : ''}`);
      const main = el('div', 'as-row-main');
      const meta = el('div', 'as-meta');
      meta.append(priorityTag(r.priority), el('span', 'as-code', `#${r.code}`), el('span', 'as-kind', KIND_LABELS[r.kind]), pill(r.status));
      if (r.assignee_id) meta.append(el('span', 'as-kind', r.assignee_id === admin.id ? 'Bạn đang xử lý' : 'Có người đang xử lý'));
      const sub = [reporterText(r)];
      if (r.feature_code) sub.push(`Trang: ${FEATURES[r.feature_code] || r.feature_code}`);
      if (r.category_code) sub.push(categoryName(r.category_code));
      if (r.occurrence_count > 1) sub.push(`Gặp ${r.occurrence_count} lần`);
      main.append(meta, el('strong', 'as-row-title', titleOf(r)), el('span', 'as-row-sub', sub.join(' · ')));
      const side = el('div', 'as-row-side');
      side.append(el('time', 'as-row-time', formatTime(r.created_at)));
      const open = el('button', 'as-button', ['pending', 'in_review', 'accepted'].includes(r.status) ? 'Xử lý' : 'Xem');
      open.type = 'button';
      open.addEventListener('click', () => openReport(r.id));
      side.append(open);
      item.append(main, side);
      list.append(item);
    }
    const { page, total_pages: pages } = data.pagination || { page: 1, total_pages: 1 };
    $('as-pager').hidden = pages <= 1;
    $('as-page').textContent = `Trang ${page}/${pages}`;
    $('as-prev').disabled = page <= 1;
    $('as-next').disabled = page >= pages;
    if (seq !== state.listSeq) return;
  } catch (error) {
    if (seq !== state.listSeq) return;
    status.textContent = error.backendMessage || 'Không tải được danh sách báo cáo.';
  }
}

const reload = () => { loadSummary(); loadList(); };

$('as-status').addEventListener('click', (event) => {
  const button = event.target.closest('button[data-status]');
  if (!button) return;
  state.status = button.dataset.status;
  state.page = 1;
  document.querySelectorAll('#as-status button').forEach((b) => b.setAttribute('aria-pressed', String(b === button)));
  loadList();
});
let searchTimer;
$('as-filters').addEventListener('input', (event) => {
  state.page = 1;
  clearTimeout(searchTimer);
  searchTimer = setTimeout(loadList, event.target.id === 'as-q' ? 300 : 0);
});
$('as-filters').addEventListener('submit', (event) => event.preventDefault());
$('as-prev').addEventListener('click', () => { state.page -= 1; loadList(); });
$('as-next').addEventListener('click', () => { state.page += 1; loadList(); });

// ---------------------------------------------------------------- Chi tiết + xử lý
const dialog = $('as-dialog');
const rows = (pairs) => pairs.filter(([, value]) => value !== null && value !== undefined && value !== '')
  .flatMap(([label, value]) => [el('dt', '', label), el('dd', '', String(value))]);

const ACTIONS = {
  claim: { label: 'Nhận xử lý', done: 'Đã nhận xử lý báo cáo.' },
  release: { label: 'Nhả việc', done: 'Đã trả báo cáo về hàng chờ.' },
  accept: { label: 'Chấp nhận', title: 'Chấp nhận báo cáo', done: 'Đã chấp nhận. Người gửi sẽ nhận thông báo.', form: true },
  reject: { label: 'Từ chối', title: 'Từ chối báo cáo', done: 'Đã từ chối. Người gửi sẽ nhận thông báo.', form: true },
  resolve: { label: 'Đã khắc phục', title: 'Đánh dấu đã khắc phục', done: 'Đã đánh dấu khắc phục. Người gửi sẽ nhận thông báo.', form: true }
};
const ACTIONS_BY_STATUS = { pending: ['claim', 'reject', 'accept'], in_review: ['release', 'reject', 'accept'], accepted: ['resolve'] };

function renderReport(r) {
  state.report = r;
  $('as-dialog-meta').replaceChildren(priorityTag(r.priority), el('span', 'as-code', `#${r.code}`), el('span', 'as-kind', KIND_LABELS[r.kind]), pill(r.status));
  $('as-dialog-title').textContent = titleOf(r);
  $('as-detail').replaceChildren(...rows([
    ['Người gửi', reporterText(r)],
    ['Gửi lúc', formatTime(r.created_at)],
    ['Tiêu đề', r.title],
    ['Nhóm vấn đề', r.category_code && categoryName(r.category_code)],
    ['Trang', r.feature_code && (FEATURES[r.feature_code] || r.feature_code)],
    ['Đối tượng', r.target_type && `${r.target_type}: ${r.target_id}`],
    [r.kind === 'quick_error' ? 'Ghi chú' : 'Mô tả', r.description || 'Không có'],
    ['Số lần gặp', r.occurrence_count > 1 ? r.occurrence_count : null],
    ['Người xử lý', r.assignee_id && (r.assignee_id === admin.id ? 'Bạn' : r.assignee_id)],
    ['Lý do từ chối', r.reject_reason_code && (REJECT_BY_CODE[r.reject_reason_code]?.name_vi || r.reject_reason_code)],
    ['Phản hồi đã gửi', r.decision_note],
    ['Quyết định lúc', formatTime(r.decided_at)],
    ['Khắc phục lúc', formatTime(r.resolved_at)]
  ]));
  const c = r.context || {};
  const hasContext = Object.keys(c).length > 0;
  $('as-context-box').hidden = !hasContext;
  $('as-context').replaceChildren(...rows([
    ['Đường dẫn', c.route], ['Hành động', c.action], ['Mã lỗi', c.error_code], ['HTTP', c.http_status], ['Request ID', c.request_id],
    ['Thông báo lỗi', c.error_message], ['Thời điểm', formatTime(c.occurred_at)],
    ['Trình duyệt', c.client && [c.client.viewport, c.client.lang, c.client.ua].filter(Boolean).join(' · ')],
    ['Thao tác trước đó', (c.breadcrumbs || []).join('\n')]
  ]));
  const files = r.attachments || [];
  $('as-attachments-box').hidden = !files.length;
  $('as-attachments').replaceChildren(...files.map((f) => {
    const li = el('li');
    if (f.url) {
      const btn = el('button', 'as-attach-link', f.file_name);
      btn.type = 'button';
      btn.addEventListener('click', () => {
        openAttachment(f.url, f.file_name).catch((err) => showError(err.backendMessage || 'Không mở được ảnh đính kèm.'));
      });
      li.append(btn);
    } else li.append(el('span', '', `${f.file_name} (bản thử không lưu ảnh)`));
    return li;
  }));
  $('as-history').replaceChildren(...(r.history || []).map((h) => {
    const li = el('li');
    li.append(el('strong', '', STATUS_LABELS[h.to_status] || h.to_status), el('span', '', ` · ${formatTime(h.created_at)} · ${ROLE_LABELS[h.actor_role] || h.actor_role || ''}`));
    if (h.note) li.append(el('p', '', h.note));
    return li;
  }));
  const actions = $('as-actions');
  actions.replaceChildren();
  for (const key of ACTIONS_BY_STATUS[r.status] || []) {
    const button = el('button', `as-button${key === 'accept' || key === 'resolve' ? ' as-button--primary' : ''}`, ACTIONS[key].label);
    button.type = 'button';
    button.addEventListener('click', () => (ACTIONS[key].form ? showDecision(key) : act(key, {})));
    actions.append(button);
  }
  const close = el('button', 'as-button', 'Đóng');
  close.type = 'button';
  close.addEventListener('click', () => dialog.close());
  actions.append(close);
  $('as-decision').hidden = true;
  actions.hidden = false;
}

async function openReport(id) {
  $('as-error').hidden = true;
  try {
    renderReport(await fetchAdminReport(id));
    if (!dialog.open) dialog.showModal();
  } catch (error) {
    toast(error.backendMessage || 'Không mở được báo cáo.');
  }
}

function showDecision(key) {
  state.action = key;
  $('as-decision-title').textContent = ACTIONS[key].title;
  $('as-decision-submit').textContent = `Xác nhận ${ACTIONS[key].label.toLowerCase()}`;
  $('as-reject-field').hidden = key !== 'reject';
  $('as-duplicate-field').hidden = true;
  $('as-reject-reason').value = '';
  $('as-duplicate').value = '';
  $('as-note').value = '';
  $('as-note-rule').textContent = key === 'reject' ? '(bắt buộc, 10 đến 1000 ký tự)' : '(không bắt buộc)';
  $('as-decision').hidden = false;
  $('as-actions').hidden = true;
  $('as-error').hidden = true;
  (key === 'reject' ? $('as-reject-reason') : $('as-note')).focus();
}

$('as-reject-reason').addEventListener('change', (event) => { $('as-duplicate-field').hidden = event.target.value !== 'REJ_DUPLICATE'; });
$('as-decision').addEventListener('input', () => { $('as-error').hidden = true; });
$('as-decision-back').addEventListener('click', () => renderReport(state.report));
$('as-decision').addEventListener('submit', (event) => {
  event.preventDefault();
  const note = $('as-note').value.trim();
  const body = { note: note || null };
  if (state.action === 'reject') {
    const error = !$('as-reject-reason').value ? 'Hãy chọn lý do từ chối.'
      : (note.length < 10 ? 'Ghi chú cho người gửi cần ít nhất 10 ký tự.' : '');
    if (error) return showError(error);
    body.reject_reason_code = $('as-reject-reason').value;
    if (body.reject_reason_code === 'REJ_DUPLICATE' && $('as-duplicate').value.trim()) body.duplicate_of_code = $('as-duplicate').value.trim();
  }
  act(state.action, body);
});

const showError = (message) => {
  $('as-error').textContent = message;
  $('as-error').hidden = false;
};

async function act(key, body) {
  if (state.acting) return;
  state.acting = true;
  const busyButtons = [...$('as-actions').querySelectorAll('button'), $('as-decision-submit')];
  busyButtons.forEach((b) => { if (b) b.disabled = true; });
  const r = state.report;
  try {
    const updated = await actOnReport(r.id, key, { ...body, version: r.version });
    toast(ACTIONS[key].done);
    window.dispatchEvent(new Event('ai-legal:notifications-refresh'));
    renderReport(await fetchAdminReport(updated?.id || r.id));
    reload();
  } catch (error) {
    if (error.status === 409) {
      showError('Báo cáo vừa được quản trị viên khác cập nhật. Đã tải lại trạng thái mới nhất.');
      renderReport(await fetchAdminReport(r.id));
      $('as-error').hidden = false;
      reload();
      return;
    }
    showError(error.backendMessage || 'Chưa thực hiện được, vui lòng thử lại.');
  } finally {
    state.acting = false;
    busyButtons.forEach((b) => { if (b) b.disabled = false; });
  }
}

$('as-dialog-close').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', (event) => { if (event.target === dialog) dialog.close(); });

reload();
const requested = new URLSearchParams(location.search).get('report');
if (requested) openReport(requested);
