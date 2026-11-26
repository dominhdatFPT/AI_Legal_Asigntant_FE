// Khối "Báo cáo chờ xử lý" trên trang Tổng quan admin (thiết kế mục A3): 5 báo cáo đang mở, ưu tiên cao trước.
import { fetchAdminReports } from '/support-api.js';
import { PRIORITY_LABELS, ROLE_LABELS, STATUS_LABELS, reasonName } from '/support-catalog.js';

const list = document.getElementById('admin-reports-widget');
const status = document.getElementById('admin-reports-widget-status');
const el = (tag, className, text) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
};

async function render() {
  try {
    const { items } = await fetchAdminReports({ status: 'pending,in_review', sort: 'priority', page_size: 5 });
    status.textContent = items.length ? '' : 'Không có báo cáo nào đang chờ.';
    list.replaceChildren(...items.map((r) => {
      const li = el('li', `as-row${r.priority === 'critical' ? ' is-critical' : ''}`);
      const main = el('div', 'as-row-main');
      const meta = el('div', 'as-meta');
      meta.append(el('span', `as-priority as-priority--${r.priority}`, PRIORITY_LABELS[r.priority]), el('span', 'as-code', `#${r.code}`), el('span', `as-pill as-pill--${r.status}`, STATUS_LABELS[r.status]));
      main.append(meta, el('strong', 'as-row-title', reasonName(r.reason_code) || r.title), el('span', 'as-row-sub', `${ROLE_LABELS[r.reporter_role] || ''} · ${new Date(r.created_at).toLocaleString('vi-VN')}`));
      const open = el('a', 'as-button', 'Xử lý');
      open.href = `/admin-reports?report=${encodeURIComponent(r.id)}`;
      li.append(main, open);
      return li;
    }));
  } catch (error) {
    status.textContent = error.backendMessage || 'Không tải được báo cáo.';
  }
}

if (list) {
  render();
}
