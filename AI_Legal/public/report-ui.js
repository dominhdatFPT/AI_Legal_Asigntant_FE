// Hộp "Báo lỗi" (quick error) và "Gửi báo cáo" (ticket) dùng chung cho mọi trang người dân / luật sư,
// cùng toast lỗi toàn cục có nút "Báo lỗi" (thiết kế PHẦN 3, 5: G3, G4, bảng 5.2).
// Gắn nút ở trang bất kỳ không cần JS riêng, chỉ cần thuộc tính:
//   <button data-report="quick" data-report-feature="LOCATION_SEARCH">Báo lỗi</button>
//   <button data-report="ticket" data-report-category="LOCATION" data-report-reasons="LOC_WRONG_ADDRESS"
//           data-report-target-type="office" data-report-target-id="...">Báo sai thông tin</button>
// Nút chỉ hiện với người dân / luật sư đã đăng nhập (html[data-can-report], CSS ở report-ui.css).
// Ngữ cảnh gửi kèm KHÔNG có token, mật khẩu, số CCCD; nội dung chỉ render bằng textContent / createElement.
import { fetchCurrentUser } from '/auth-api.js';
import { createQuickError, createTicket, fetchCatalog, uploadAttachment } from '/support-api.js';
import { FEATURE_BY_PATH, FEATURES, QUICK_REASONS, TICKET_CATEGORIES, categoryName } from '/support-catalog.js';

const CRUMB_KEY = 'ai_legal_breadcrumbs';
const SAFE_QUERY = ['step', 'template', 'tab', 'domain'];
const IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp'];
const MAX_IMAGE = 5 * 1024 * 1024;

const el = (tag, className, text) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
};
const textLength = (value) => value.trim().length;

// ---------------------------------------------------------------- Ngữ cảnh lỗi (PHẦN 3.2)
const readCrumbs = () => { try { return JSON.parse(sessionStorage.getItem(CRUMB_KEY)) || []; } catch { return []; } };
const pushCrumb = (text) => {
  const crumbs = [...readCrumbs(), text.slice(0, 60)].slice(-20);
  try { sessionStorage.setItem(CRUMB_KEY, JSON.stringify(crumbs)); } catch { /* bị chặn: bỏ qua */ }
};
pushCrumb(`open ${location.pathname}`);
// Chỉ ghi nhãn nút / link được bấm, không bao giờ ghi giá trị ô nhập.
document.addEventListener('click', (event) => {
  const target = event.target.closest?.('button, a, [role="button"]');
  const label = (target?.getAttribute('aria-label') || target?.textContent || '').replace(/\s+/g, ' ').trim();
  if (label) pushCrumb(`click ${label}`);
}, true);

const safeRoute = () => {
  const params = new URLSearchParams(location.search);
  const kept = new URLSearchParams(SAFE_QUERY.filter((key) => params.has(key)).map((key) => [key, params.get(key)]));
  return `${location.pathname}${kept.toString() ? `?${kept}` : ''}`;
};

export const featureForPage = () => FEATURE_BY_PATH[location.pathname] || 'OTHER';

export const buildContext = ({ feature_code, action, target_type, target_id, error } = {}) => ({
  page: location.pathname.replace(/^\//, '') || 'home',
  route: safeRoute(),
  feature_code: feature_code || featureForPage(),
  action: action || null,
  target_type: target_type || null,
  target_id: target_id || null,
  error_code: error?.error_code || null,
  http_status: error?.http_status ?? null,
  request_id: error?.request_id || null,
  error_message: error?.error_message || null,
  client: { ua: navigator.userAgent, viewport: `${innerWidth}x${innerHeight}`, lang: navigator.language },
  occurred_at: new Date().toISOString(),
  breadcrumbs: readCrumbs()
});

// ---------------------------------------------------------------- Danh mục (API, lỗi thì dùng bản có sẵn)
let me;
const currentUser = async () => (me ||= await fetchCurrentUser().catch(() => null));
export const normalizeCatalog = (data, kind) => {
  if (!data || typeof data !== 'object') return null;
  if (kind === 'quick_error') {
    const reasons = Array.isArray(data.reasons) ? data.reasons : (data.quick_error_reasons || []);
    return { reasons };
  }
  const rawCats = Array.isArray(data.categories) ? data.categories : [];
  const ticketReasons = Array.isArray(data.ticket_reasons)
    ? data.ticket_reasons
    : (Array.isArray(data.reasons) ? data.reasons.filter((r) => !r.kind || r.kind === 'ticket') : []);
  const byCat = new Map();
  for (const r of ticketReasons) {
    if (!r?.category_code) continue;
    if (!byCat.has(r.category_code)) byCat.set(r.category_code, []);
    byCat.get(r.category_code).push(r);
  }
  const categories = rawCats
    .map((c) => ({ ...c, reasons: Array.isArray(c.reasons) && c.reasons.length ? c.reasons : (byCat.get(c.code) || []) }))
    .filter((c) => c.reasons.length);
  return { categories };
};
const catalogs = {};
const catalog = (kind) => (catalogs[kind] ||= fetchCatalog(kind)
  .then((data) => {
    const normalized = normalizeCatalog(data, kind);
    const hasItems = kind === 'quick_error' ? normalized?.reasons?.length : normalized?.categories?.length;
    if (!hasItems) throw new Error('empty-catalog');
    return normalized;
  })
  .catch(async () => {
    const role = (await currentUser())?.role;
    const allowed = (r) => r.allowed_roles.includes(role);
    return kind === 'quick_error'
      ? { reasons: QUICK_REASONS.filter(allowed) }
      : { categories: TICKET_CATEGORIES.map((c) => ({ ...c, reasons: c.reasons.filter(allowed) })).filter((c) => c.reasons.length) };
  }));

// ---------------------------------------------------------------- Toast
const ensureReportCss = () => {
  if (typeof document === 'undefined' || !document.head?.append) return;
  if (document.querySelector?.('link[href^="/report-ui.css"]')) return;
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = '/report-ui.css';
  document.head.append(link);
};

let toastTimer;
export function showToast(message, { tone = 'ok', action, duration = 6000 } = {}) {
  ensureReportCss();
  let toast = document.querySelector('.rui-toast');
  if (!toast) {
    toast = el('div', 'rui-toast');
    toast.setAttribute('role', 'status');
    toast.setAttribute('aria-live', 'polite');
    document.body.append(toast);
  }
  toast.className = `rui-toast rui-toast--${tone}`;
  const close = el('button', 'rui-toast-close');
  close.type = 'button';
  close.setAttribute('aria-label', 'Đóng thông báo');
  close.textContent = '×';
  close.addEventListener('click', () => { toast.hidden = true; });
  const children = [el('span', 'rui-toast-text', message)];
  if (action) {
    const button = el('button', 'rui-toast-action', action.label);
    button.type = 'button';
    button.addEventListener('click', () => { toast.hidden = true; action.onClick(); });
    children.push(button);
  }
  toast.replaceChildren(...children, close);
  toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toast.hidden = true; }, duration);
}

// ---------------------------------------------------------------- Hộp thoại
let dialog;
let openSeq = 0; // tăng khi mở hộp mới hoặc hết phiên: lượt mở cũ đang chờ await không được showModal nữa
// Hết phiên: đóng hộp và xóa nội dung (có thể chứa trích dẫn câu trả lời AI của người dùng cũ).
window.addEventListener('ai-legal:session-ended', () => {
  openSeq += 1;
  dialog?.close();
  dialog?.replaceChildren();
});
const ensureDialog = () => {
  ensureReportCss();
  if (dialog) return dialog;
  dialog = el('dialog', 'rui-dialog');
  dialog.setAttribute('aria-labelledby', 'rui-title');
  document.body.append(dialog);
  dialog.addEventListener('click', (event) => { if (event.target === dialog) dialog.close(); });
  return dialog;
};

const chipGroup = (name, reasons, selected) => {
  const wrap = el('div', 'rui-chips');
  for (const reason of reasons) {
    const label = el('label', 'rui-chip');
    const input = Object.assign(document.createElement('input'), { type: 'radio', name, value: reason.code, checked: reason.code === selected });
    label.append(input, el('span', '', reason.name_vi));
    wrap.append(label);
  }
  return wrap;
};

const field = (labelText, control, { hint, id } = {}) => {
  const wrap = el('div', 'rui-field');
  const label = el('label', 'rui-label', labelText);
  label.htmlFor = id;
  control.id = id;
  wrap.append(label, control);
  const error = el('p', 'rui-error');
  error.id = `${id}-error`;
  error.hidden = true;
  control.setAttribute('aria-describedby', error.id);
  if (hint) wrap.append(el('p', 'rui-hint', hint));
  wrap.append(error);
  return { wrap, label, error };
};

const fileField = () => {
  const input = Object.assign(document.createElement('input'), { type: 'file', accept: IMAGE_TYPES.join(','), multiple: true });
  return field('Ảnh chụp màn hình (không bắt buộc)', input, { id: 'rui-files', hint: 'Tối đa 3 ảnh PNG, JPG hoặc WEBP, mỗi ảnh tối đa 5 MB.' });
};

const checkFiles = (input) => {
  const files = [...input.files];
  if (files.length > 3) return 'Chỉ đính kèm tối đa 3 ảnh.';
  if (files.some((f) => !IMAGE_TYPES.includes(f.type))) return 'Chỉ nhận ảnh PNG, JPG hoặc WEBP.';
  if (files.some((f) => f.size > MAX_IMAGE)) return 'Mỗi ảnh tối đa 5 MB.';
  return '';
};

const showFieldError = (parts, message) => {
  parts.error.textContent = message;
  parts.error.hidden = !message;
};

// Lỗi 422 từ BE: hiện đúng ô theo details[].field, ô không có thì hiện chung.
const showServerError = (error, fields, general) => {
  const details = error.details || [];
  let placed = false;
  for (const detail of details) {
    const parts = fields[detail.field];
    if (parts) { showFieldError(parts, detail.message); placed = true; }
  }
  if (!placed) {
    general.textContent = error.status === 429 ? 'Bạn gửi quá nhiều báo cáo, vui lòng thử lại sau ít phút.' : (error.backendMessage || 'Chưa gửi được, vui lòng thử lại.');
    general.hidden = false;
  }
};

const shell = (heading, subtitle) => {
  const box = ensureDialog();
  const form = el('form', 'rui-form');
  form.noValidate = true;
  const head = el('div', 'rui-head');
  const title = el('h2', 'rui-title', heading);
  title.id = 'rui-title';
  const close = el('button', 'rui-icon-button');
  close.type = 'button';
  close.setAttribute('aria-label', 'Đóng');
  close.textContent = '×';
  close.addEventListener('click', () => box.close());
  head.append(title, close);
  form.append(head);
  if (subtitle) form.append(el('p', 'rui-sub', subtitle));
  const general = el('p', 'rui-error rui-error--general');
  general.setAttribute('role', 'alert');
  general.hidden = true;
  const actions = el('div', 'rui-actions');
  const cancel = el('button', 'rui-button', 'Hủy');
  cancel.type = 'button';
  cancel.addEventListener('click', () => box.close());
  const submit = el('button', 'rui-button rui-button--primary', 'Gửi');
  submit.type = 'submit';
  actions.append(cancel, submit);
  // Sửa ô nào thì ẩn lỗi cũ; bấm Gửi sẽ kiểm tra lại toàn bộ.
  form.addEventListener('change', () => form.querySelectorAll('.rui-error').forEach((node) => { node.hidden = true; }));
  box.replaceChildren(form);
  return { box, form, general, actions, submit };
};

const uploadAll = async (input) => {
  const ids = [];
  for (const file of input.files) ids.push((await uploadAttachment(file)).attachment_id);
  return ids;
};

const afterSend = (result, kind) => {
  window.dispatchEvent(new Event('ai-legal:notifications-refresh'));
  const label = kind === 'quick_error' ? 'báo lỗi' : 'báo cáo';
  showToast(result.duplicated
    ? `Lỗi này đã được ghi nhận ở báo cáo #${result.code}. Chúng tôi đã cộng thêm lần bạn gặp lỗi.`
    : `Đã gửi ${label} #${result.code}. Bạn sẽ nhận thông báo khi có kết quả.`, {
    action: { label: 'Xem báo cáo', onClick: () => { window.location.href = `/support?tab=mine&report=${encodeURIComponent(result.id)}`; } }
  });
};

// Báo lỗi nhanh: chọn 1 nguyên nhân + ghi chú ngắn + ảnh; ngữ cảnh lỗi gửi kèm tự động.
// askFeature: mở từ trang Hỗ trợ, người dùng tự chọn trang gặp lỗi (feature_code).
export async function openQuickError({ feature_code, action, target_type, target_id, error, reason, askFeature = false, onSent } = {}) {
  const seq = ++openSeq;
  const context = buildContext({ feature_code, action, target_type, target_id, error });
  const intro = askFeature ? 'Chọn trang và lỗi bạn gặp.' : `Trang: ${FEATURES[context.feature_code] || 'Khác'}.`;
  const { box, form, general, actions, submit } = shell('Báo lỗi', `${intro} Thông tin lỗi được gửi kèm để quản trị viên tra cứu, không gồm mật khẩu hay số CCCD.`);
  submit.textContent = 'Gửi báo lỗi';
  const { reasons } = await catalog('quick_error');
  if (seq !== openSeq) return;
  let featureField;
  if (askFeature) {
    const select = document.createElement('select');
    select.append(Object.assign(document.createElement('option'), { value: '', textContent: 'Chọn trang gặp lỗi' }),
      ...Object.entries(FEATURES).map(([code, name]) => Object.assign(document.createElement('option'), { value: code, textContent: name })));
    featureField = field('Trang gặp lỗi *', select, { id: 'rui-feature' });
    form.append(featureField.wrap);
  }
  const fieldset = el('fieldset', 'rui-field');
  fieldset.append(el('legend', 'rui-label', 'Lỗi bạn gặp *'));
  fieldset.append(chipGroup('rui-reason', reasons, reason));
  const reasonError = el('p', 'rui-error');
  reasonError.hidden = true;
  fieldset.append(reasonError);
  const note = Object.assign(document.createElement('textarea'), { rows: 3, maxLength: 500, placeholder: 'Ví dụ: bấm Nộp thì quay vòng mãi' });
  const noteField = field('Ghi chú (không bắt buộc)', note, { id: 'rui-note', hint: 'Tối đa 500 ký tự.' });
  const files = fileField();
  const more = el('details', 'rui-context');
  more.append(el('summary', '', 'Xem thông tin gửi kèm'), el('pre', '', JSON.stringify({ ...context, client: undefined, breadcrumbs: context.breadcrumbs.slice(-5) }, null, 2)));
  form.append(fieldset, noteField.wrap, files.wrap, more, general, actions);

  const syncNote = () => {
    const picked = reasons.find((r) => r.code === form.elements['rui-reason']?.value);
    noteField.label.textContent = picked?.requires_note ? 'Ghi chú (bắt buộc)' : 'Ghi chú (không bắt buộc)';
  };
  form.addEventListener('change', syncNote);
  syncNote();

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    general.hidden = true;
    const picked = reasons.find((r) => r.code === form.elements['rui-reason']?.value);
    reasonError.textContent = picked ? '' : 'Hãy chọn lỗi bạn gặp.';
    reasonError.hidden = Boolean(picked);
    const noteLen = textLength(note.value);
    const noteErr = picked?.requires_note && noteLen < 5
      ? (noteLen === 0 ? 'Hãy ghi chú ngắn lỗi bạn gặp.' : 'Ghi chú cần ít nhất 5 ký tự cho lựa chọn "Lỗi khác".')
      : '';
    showFieldError(noteField, noteErr);
    showFieldError(files, checkFiles(files.wrap.querySelector('input')));
    const featureSelect = featureField?.wrap.querySelector('select');
    if (featureField) showFieldError(featureField, featureSelect.value ? '' : 'Hãy chọn trang gặp lỗi.');
    if (!picked || !noteField.error.hidden || !files.error.hidden || (featureField && !featureField.error.hidden)) return;
    if (featureSelect) context.feature_code = featureSelect.value;
    submit.disabled = true;
    try {
      const attachment_ids = await uploadAll(files.wrap.querySelector('input'));
      const result = await createQuickError({ reason_code: picked.code, note: note.value.trim() || null, context, attachment_ids });
      box.close();
      afterSend(result, 'quick_error');
      onSent?.(result);
    } catch (err) {
      showServerError(err, { note: noteField, attachment_ids: files }, general);
    } finally {
      submit.disabled = false;
    }
  });
  box.showModal();
}

// Gửi báo cáo (ticket): nhóm → nguyên nhân → mô tả (≥ 20 ký tự). Tiêu đề tự sinh từ nguyên nhân đã chọn.
export async function openTicket({ category, reasons: only, target_type, target_id, heading, subtitle, onSent } = {}) {
  const seq = ++openSeq;
  const user = await currentUser();
  const { categories } = await catalog('ticket');
  if (seq !== openSeq) return;
  // Nguyên nhân cần đối tượng (vd. CONSULTATION) chỉ chọn được khi nút đã gắn đối tượng; LAW_* là hồ sơ của chính luật sư.
  const usable = (r) => (!only || only.includes(r.code)) && (!r.requires_target || target_id || r.code.startsWith('LAW_'));
  const groups = categories.filter((c) => !category || c.code === category)
    .map((c) => ({ ...c, reasons: c.reasons.filter(usable) })).filter((c) => c.reasons.length);
  const { box, form, general, actions, submit } = shell(heading || 'Gửi báo cáo', subtitle || 'Quản trị viên sẽ xem xét và báo kết quả qua chuông thông báo.');
  submit.textContent = 'Gửi báo cáo';
  if (!groups.length) {
    form.append(el('p', 'rui-sub', 'Không có mục báo cáo phù hợp với tài khoản của bạn.'), actions);
    submit.hidden = true;
    box.showModal();
    return;
  }

  let categoryField;
  const select = document.createElement('select');
  if (groups.length > 1) {
    select.append(...groups.map((c) => Object.assign(document.createElement('option'), { value: c.code, textContent: c.name_vi })));
    categoryField = field('Nhóm vấn đề *', select, { id: 'rui-category' });
    form.append(categoryField.wrap);
  }
  const fieldset = el('fieldset', 'rui-field');
  const legend = el('legend', 'rui-label', 'Nguyên nhân *');
  const reasonError = el('p', 'rui-error');
  reasonError.hidden = true;
  const chips = el('div');
  fieldset.append(legend, chips, reasonError);
  const description = Object.assign(document.createElement('textarea'), { rows: 5, maxLength: 4000, placeholder: 'Mô tả chuyện gì đã xảy ra, ở đâu, khi nào' });
  const counter = el('span', '', '0');
  const descriptionField = field('Mô tả chi tiết *', description, { id: 'rui-description' });
  const hint = el('p', 'rui-hint');
  descriptionField.wrap.insertBefore(hint, descriptionField.error);
  const files = fileField();
  form.append(fieldset, descriptionField.wrap, files.wrap, general, actions);

  const currentGroup = () => groups.find((c) => c.code === (groups.length > 1 ? select.value : groups[0].code));
  const pickedReason = () => currentGroup().reasons.find((r) => r.code === form.elements['rui-reason']?.value);
  const minLength = () => (pickedReason()?.requires_note ? 30 : 20);
  const syncHint = () => {
    counter.textContent = String(textLength(description.value));
    hint.replaceChildren(document.createTextNode(`Ít nhất ${minLength()} ký tự, hiện có `), counter, document.createTextNode('.'));
  };
  const renderReasons = () => {
    const group = currentGroup();
    chips.replaceChildren(chipGroup('rui-reason', group.reasons, group.reasons.length === 1 ? group.reasons[0].code : undefined));
    syncHint();
  };
  select.addEventListener('change', renderReasons);
  form.addEventListener('change', syncHint);
  description.addEventListener('input', syncHint);
  renderReasons();

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    general.hidden = true;
    const reason = pickedReason();
    reasonError.textContent = reason ? '' : 'Hãy chọn nguyên nhân.';
    reasonError.hidden = Boolean(reason);
    const length = textLength(description.value);
    showFieldError(descriptionField, length < minLength() ? `Mô tả cần ít nhất ${minLength()} ký tự (hiện có ${length}).` : '');
    showFieldError(files, checkFiles(files.wrap.querySelector('input')));
    if (!reason || !descriptionField.error.hidden || !files.error.hidden) return;
    const group = currentGroup();
    let title = reason.name_vi;
    if (title.length < 10) title = `${title} - ${categoryName(group.code)}`;
    const target = reason.code.startsWith('LAW_') && !target_id ? { target_type: 'lawyer', target_id: user?.id } : { target_type, target_id };
    submit.disabled = true;
    try {
      const attachment_ids = await uploadAll(files.wrap.querySelector('input'));
      const result = await createTicket({
        category_code: group.code, reason_code: reason.code, title: title.slice(0, 150), description: description.value.trim(),
        target_type: target.target_type || null, target_id: target.target_id || null, attachment_ids
      });
      box.close();
      afterSend(result, 'ticket');
      onSent?.(result);
    } catch (err) {
      showServerError(err, { description: descriptionField, attachment_ids: files, category_code: categoryField || descriptionField }, general);
    } finally {
      submit.disabled = false;
    }
  });
  box.showModal();
}

// ---------------------------------------------------------------- Gắn tự động
const listFrom = (value) => (value ? value.split(',').map((s) => s.trim()).filter(Boolean) : undefined);

document.addEventListener('click', (event) => {
  const trigger = event.target.closest?.('[data-report]');
  if (!trigger || document.documentElement.dataset.canReport !== 'true') return;
  event.preventDefault();
  const d = trigger.dataset;
  const common = { target_type: d.reportTargetType, target_id: d.reportTargetId };
  if (d.report === 'ticket') {
    void openTicket({ ...common, category: d.reportCategory, reasons: listFrom(d.reportReasons), heading: d.reportHeading }).catch(() => {});
  } else {
    void openQuickError({ ...common, feature_code: d.reportFeature, action: d.reportAction, reason: d.reportReason }).catch(() => {});
  }
});

// G3: API lỗi → toast giữ 8 giây có nút "Báo lỗi", gắn sẵn mã lỗi, mã HTTP, request_id.
let lastError = '';
window.addEventListener('ai-legal:api-error', (event) => {
  if (document.documentElement.dataset.canReport !== 'true') return;
  const error = event.detail;
  const key = `${error.method} ${error.path} ${error.http_status}`;
  if (key === lastError) return;
  lastError = key;
  setTimeout(() => { if (lastError === key) lastError = ''; }, 8000);
  const message = error.http_status === 0
    ? 'Không kết nối được máy chủ.'
    : (error.error_message || 'Đã có lỗi khi xử lý yêu cầu.');
  showToast(message, {
    tone: 'error',
    duration: 8000,
    action: {
      label: 'Báo lỗi',
      onClick: () => openQuickError({ error, reason: error.method === 'GET' ? 'QE_CANNOT_LOAD' : 'QE_SAVE_FAILED' })
    }
  });
});

currentUser().then((user) => {
  if (['citizen', 'lawyer'].includes(user?.role)) {
    document.documentElement.dataset.canReport = 'true';
    document.documentElement.dataset.reportRole = user.role;
    document.dispatchEvent(new Event('ai-legal:report-ready'));
  }
});
