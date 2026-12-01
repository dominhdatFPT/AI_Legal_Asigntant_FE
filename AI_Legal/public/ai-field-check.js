// =============================================================================
// KIỂM TRA MẪU ĐƠN BẰNG AI (chạy khi bấm "Tạo hồ sơ" ở application-submission.html)
// Gửi nguyên văn mọi ô đã điền và sửa được, kèm hồ sơ công dân: người dùng đã đồng ý Chính sách bảo vệ dữ liệu cá nhân nên KHÔNG lọc, không che.
// Giới hạn số ô, độ dài và loại ô phải khớp BE (agent-service/app/schemas/form_check.py).
// Module thuần, không import module khác.
// =============================================================================

export const MAX_FIELDS = 120;

const CHECK_TYPES = ['text', 'textarea', 'number', 'money', 'area', 'cccd', 'phone', 'email', 'date']; // ô chọn / ô tích không gửi
const DATE_ALIASES = ['dob', 'issue_date', 'past_date'];

const lastKey = (name) => String(name || '').split('.').pop();
const short = (text) => (text ? String(text).slice(0, 300) : null); // BE từ chối cả request nếu chuỗi mô tả quá 300 ký tự

// values = profileValues(hồ sơ) của form-renderer.js: { 'profile.<khóa>': giá trị }. Không có gì để gửi → null.
export function profilePayload(values) {
  const entries = Object.entries(values || {})
    .map(([key, value]) => [key.replace(/^profile\./, ''), String(value ?? '').trim().slice(0, 300)])
    .filter(([, value]) => value);
  return entries.length ? Object.fromEntries(entries) : null;
}

// Gom các ô sẽ gửi. schema = currentFormSchema { sections: [{key,title}], fields: [{name,label,field_type,section,word_key,autofill,ai_hint,description,placeholder}] }.
// Ô tĩnh tìm theo name; ô trong nhóm lặp ([data-repeat] → .ft-repeat-row) lấy meta từ data-schema của nhóm.
export function collectCheckFields(schema, root) {
  const fields = [];
  const controls = new Map();
  const snapshot = new Map();
  const partial = new Set(); // key của ô bị cắt bớt; chỉ giữ ở trình duyệt
  let omitted = 0; // số ô hợp lệ vượt MAX_FIELDS
  const titles = new Map((schema?.sections || []).map((s) => [s.key, s.title]));
  const byName = new Map([...root.querySelectorAll('[name]')].map((el) => [el.name, el]));
  const add = (meta, control, section) => {
    const type = DATE_ALIASES.includes(meta.type) ? 'date' : meta.type;
    if (!control || control.disabled || control.readOnly || !CHECK_TYPES.includes(type) || controls.has(meta.name)) return;
    const raw = String(control.value ?? '').trim();
    if (!raw) return;
    if (fields.length >= MAX_FIELDS) { omitted += 1; return; }
    const value = raw.slice(0, 1000);
    fields.push({
      key: meta.name, label: short(meta.label) || '', type, value, section: short(section),
      description: short(meta.description), placeholder: short(control.placeholder || meta.placeholder), word_key: meta.word_key || null
    });
    controls.set(meta.name, control);
    snapshot.set(meta.name, raw);
    if (value !== raw) partial.add(meta.name);
  };
  (schema?.fields || []).forEach((field) => add({
    name: field.name, label: field.label, type: field.field_type, word_key: field.word_key, autofill: field.autofill,
    description: field.ai_hint || field.description, placeholder: field.placeholder
  }, byName.get(field.name), titles.get(field.section)));
  root.querySelectorAll('[data-repeat]').forEach((group) => {
    let groupSchema;
    try { groupSchema = JSON.parse(group.dataset.schema || '{}'); } catch { return; }
    const defs = new Map((groupSchema.fields || []).map((f) => [f.key, f]));
    group.querySelectorAll('.ft-repeat-row').forEach((row) => row.querySelectorAll('[name]').forEach((control) => {
      const def = defs.get(lastKey(control.name)) || {};
      add({
        name: control.name, label: def.label, type: def.type,
        word_key: def.word_key, autofill: def.autofill, description: def.help_text
      }, control, groupSchema.title);
    }));
  });
  return { fields, controls, snapshot, partial, omitted };
}

const matchesSnapshot = (control, raw) => control?.isConnected && !control.disabled && control.value.trim() === raw;

export function summarizeCheckStatus({ omitted, ...check }) {
  const status = checkedStatus(check);
  return omitted ? { message: `${status.message} Còn ${omitted} ô chưa kiểm tra vì mẫu quá dài.`, tone: 'warn' } : status;
}

function checkedStatus({ fields, controls, snapshot, suggestions, shown, uncheckedKeys, checkedKeys }) {
  const hasChangedFields = fields.some(({ key }) => !matchesSnapshot(controls.get(key), snapshot.get(key)));
  const checkedSet = Array.isArray(checkedKeys) ? new Set(checkedKeys) : null;
  const hasMissingChecked = checkedSet ? fields.some(({ key }) => !checkedSet.has(key)) : false;
  const incomplete = hasChangedFields || uncheckedKeys?.length > 0 || hasMissingChecked;
  const retryMessage = 'Một số ô đã thay đổi hoặc chưa được kiểm tra đầy đủ. Bạn có thể kiểm tra lại.';
  if (shown > 0) {
    const note = incomplete ? ` ${retryMessage}` : '';
    return { message: `AI có ${shown} đề xuất, xem dòng màu vàng dưới các ô.${note}`, tone: 'warn' };
  }
  if (incomplete) {
    return { message: retryMessage, tone: 'warn' };
  }
  if (suggestions.length) {
    return { message: 'Các ô có đề xuất đã thay đổi. Bạn có thể kiểm tra lại.', tone: 'warn' };
  }
  return { message: `AI đã xem ${fields.length} ô, chưa thấy điểm cần sửa.`, tone: 'ok' };
}

// ---------------------------------------------------------------- dòng đề xuất dưới ô
const adviceId = (control) => `${control.id}-ai`;
const wrapperOf = (control) => control.closest?.('.ft-field') || control.parentElement;

function dropDescribedBy(control) {
  const rest = String(control.getAttribute('aria-describedby') || '').split(/\s+/).filter((id) => id && id !== adviceId(control));
  if (rest.length) control.setAttribute('aria-describedby', rest.join(' '));
  else control.removeAttribute('aria-describedby');
}

export function clearSuggestion(control) {
  if (!control?.aiSuggestion) return;
  control.aiSuggestion.remove();
  control.aiSuggestion = null;
  dropDescribedBy(control);
}

export function clearSuggestions(root) {
  [...root.querySelectorAll('.ai-suggest')].forEach((el) => { if (el.aiControl) clearSuggestion(el.aiControl); else el.remove(); });
}

// Các dòng đề xuất chưa Áp dụng / Bỏ qua (mỗi phần tử có .aiControl).
export const pendingSuggestions = (root) => [...root.querySelectorAll('.ai-suggest')].filter((line) => !line.aiControl?.disabled);

const part = (name, text = '', tag = 'span') => {
  const el = document.createElement(tag);
  el.className = `ai-suggest__${name}`;
  el.textContent = text;
  return el;
};

const button = (text, onClick, extra = '') => {
  const el = document.createElement('button');
  el.type = 'button';
  el.className = `ai-suggest__btn${extra}`;
  el.textContent = text;
  el.addEventListener('click', onClick);
  return el;
};

// results: [{ key, status: 'suggest'|'warning', suggested_value, reason, evidence: { citation, quote } | null }]; controls: Map<key, control>.
// Không có căn cứ thì không hiện gì về kho luật. Chỉ dùng textContent.
// Trả số dòng đã hiện.
export function showSuggestions(results, controls, onApply, snapshot, partial) {
  let shown = 0;
  results.forEach((result) => {
    const control = controls.get(result.key);
    const raw = snapshot.get(result.key);
    const isCurrent = () => matchesSnapshot(control, raw);
    if (!isCurrent()) return;
    clearSuggestion(control);
    // Ô ngày chỉ cảnh báo: gán chuỗi không đúng YYYY-MM-DD sẽ làm trống ô.
    const hasSuggestion = control.type !== 'date' && !partial.has(result.key) && result.status === 'suggest' && result.suggested_value;
    const line = document.createElement('div');
    line.id = adviceId(control);
    line.className = `ai-suggest ai-suggest--${hasSuggestion ? 'suggest' : 'warning'}`;
    line.aiControl = control;
    const icon = document.createElement('span');
    icon.className = 'material-symbols-outlined ai-suggest__icon';
    icon.setAttribute('aria-hidden', 'true');
    icon.textContent = 'lightbulb';
    const text = part('text');
    text.append(part('title', hasSuggestion ? 'Đề xuất sửa' : 'Cần xem lại', 'strong'));
    if (result.reason || !hasSuggestion) text.append(part('reason', result.reason || 'Nội dung ô này chưa phù hợp.'));
    if (hasSuggestion) text.append(part('value', result.suggested_value));
    if (result.evidence) {
      const evidence = part('evidence');
      evidence.append(part('quote', `“${result.evidence.quote}”`), part('cite', `Căn cứ: ${result.evidence.citation}`));
      text.append(evidence);
    }
    line.append(icon, text);
    if (hasSuggestion && !control.readOnly) {
      line.append(button('Áp dụng', () => {
        if (!isCurrent() || control.readOnly) return;
        control.value = result.suggested_value;
        clearSuggestion(control);
        control.dispatchEvent(new Event('input', { bubbles: true }));
        control.focus();
        onApply?.(control);
      }, ' ai-suggest__btn--apply'));
    }
    line.append(button('Bỏ qua', () => { clearSuggestion(control); control.focus(); }));
    wrapperOf(control).append(line);
    control.aiSuggestion = line;
    control.setAttribute('aria-describedby', [control.getAttribute('aria-describedby'), line.id].filter(Boolean).join(' '));
    shown += 1;
  });
  return shown;
}

// Người dùng tự sửa ô thì đề xuất cũ không còn đúng. Một listener cho cả trang (module chỉ nạp một lần); form-renderer cũng bắn
// 'input' lên section[data-repeat] khi thêm/xóa hàng, nên chỉ xử lý khi target là ô có dòng đề xuất.
if (typeof document !== 'undefined') document.addEventListener('input', (event) => clearSuggestion(event.target));

// Tự kiểm như field-rules.js
console.assert(
  profilePayload({ 'profile.full_name': 'An', 'profile.email': '' }).full_name === 'An' && profilePayload({}) === null,
  'ai-field-check');
