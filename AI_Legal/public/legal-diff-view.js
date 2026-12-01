// Pure helpers for the dual diff viewer (no DOM), shared by admin-legal-documents.js and tests.
export const FILTERS = [['', 'Tất cả'], ['modified', 'Sửa'], ['added', 'Thêm'], ['removed', 'Thiếu'],
  ['renumbered', 'Đổi số'], ['unchanged', 'Giữ nguyên']];
export const DECISIONS = [['repeal', 'Bãi bỏ'], ['keep_old', 'Lỗi trích xuất — giữ bản cũ'], ['cancel', 'Hủy nhập']];
export const CHANGE_LABELS = { added: 'Thêm', modified: 'Sửa', removed: 'Thiếu trong bản tải lên',
  renumbered: 'Đổi số', unchanged: 'Giữ nguyên' };

const PARTS = { ch: 'Chương', m: 'Mục', d: 'Điều', k: 'Khoản', p: 'Điểm', pl: 'Phụ lục' };
const number = (value) => Number(value || 0).toLocaleString('vi-VN');

export function pathLabel(path) {
  if (!path) return '';
  if (path.startsWith('preamble')) return 'Phần mở đầu';
  return path.split('/').map((part) => {
    const [kind, label = ''] = part.split(':');
    return `${PARTS[kind] || kind} ${label}`.trim();
  }).join(' · ');
}

export function legalLine(summary) {
  const s = summary || {};
  const risk = s.high_risk_count ? ` · ⚠ ${number(s.high_risk_count)} rủi ro cao` : '';
  return `Pháp lý: ${number(s.modified)} sửa · ${number(s.added)} thêm · ${number(s.removed)} thiếu · `
    + `${number(s.renumbered)} đổi số · ${number(s.unchanged)} giữ nguyên${risk}`;
}

export function vectorLine(vector) {
  const v = vector || {};
  return `Vector: ${number(v.embed_chunk_count)} đoạn tạo mới · ${number(v.reused_chunk_count)} dùng lại · `
    + `${number(v.removed_chunk_count)} gỡ · ≈ ${number(v.est_tokens)} token · ${number(v.batch_count)} lô`;
}

export function itemTitle(item) {
  const label = CHANGE_LABELS[item.change] || item.change;
  if (item.change === 'renumbered' || item.moved) return `${label}: ${pathLabel(item.old_path)} → ${pathLabel(item.new_path)}`;
  return `${label}: ${pathLabel(item.new_path || item.old_path)}`;
}

export function blockingReason(plan) {
  if (!plan) return 'Chưa có kế hoạch công bố.';
  if (plan.cancelled) return 'Lần nhập đã được hủy.';
  if (plan.pending_decisions?.length) return `Còn ${plan.pending_decisions.length} Điều/Khoản thiếu chưa có quyết định.`;
  if (plan.blocking_issues?.length) return plan.blocking_issues[0];
  if (plan.same_content) return 'Nội dung giống bản đang dùng, không có gì để công bố.';
  return '';
}

export const canPublish = (plan) => blockingReason(plan) === '';

export function restoreMessage(result) {
  if (result.execution === 'queued') {
    const missing = result.missing_embed_count ? ` (cần tạo ${number(result.missing_embed_count)} vector mới)` : '';
    return `Đã xếp hàng khôi phục phiên bản #${result.revision_no}${missing}… Hệ thống đang xử lý ở nền.`;
  }
  const embedded = result.embedded_chunk_count;
  return `Đã khôi phục phiên bản ${result.revision_no} · ${number(result.chunk_count)} đoạn · `
    + (embedded ? `${number(embedded)} lượt embedding (thiếu cache)` : '0 lượt embedding')
    + ` · dùng lại ${number(result.reused_chunk_count)} vector.`;
}
