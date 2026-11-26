// =============================================================================
// KIỂM TRA MẪU ĐƠN BẰNG AI (nút "Kiểm tra bằng AI" ở application-submission.html)
// Lớp lọc PII thứ nhất: chỉ ô chữ KHÔNG chứa thông tin cá nhân / số hiệu mới được gửi, giá trị được che trước khi gửi.
// Lớp thứ hai là BE (agent-service/app/services/form_check.py) dùng CÙNG bộ regex: sửa ở đây thì sửa cả bên đó.
// Module thuần, không import module khác; ruleFor (field-rules.js) truyền vào qua tham số.
// =============================================================================

export const MAX_FIELDS = 60;

// shortcut: \w và \d ở JS chỉ khớp ASCII trong các regex này; Python khớp cả Unicode nên BE chặn/che rộng hơn.
const NAME_SUFFIX = /(^|[._])(name|full_name|gender|dob|birth|id_type|id_number|identity|identity_number|id_document|id_issue_date|id_issue_place|issue_place|issuer|phone|email|fax|tax_code|cccd_\w+)$/i;
const PERSON_NAME = /(^|[._])\w*(representative|signer|receiver|owner|owners_info|people|person|staff|heirs?)$/i;
const INSURANCE = /insurance|health_card|passport|cccd|cmnd/i;
const LABEL_PERSONAL = /họ (và )?tên|cccd|cmnd|căn cước|định danh|hộ chiếu|số giấy tờ|điện thoại|email|thư điện tử|fax|ngày sinh|nơi cấp|mã số thuế|bảo hiểm|lương hưu|giáp ranh|^(người|thành viên|quản tài viên|nhân viên)(\s|$)/i;
const PERSONAL_TYPES = ['cccd', 'phone', 'email', 'dob', 'issue_date'];
const IDENTIFIER = /(^|[._])\w*(number|serial|code|register|map_sheet|parcel|year|period|share|website)$/i;
const ONLY_DIGITS = /^[\d\s.,/-]+$/;

const ADDRESS_TRIGGER = /address|location|địa chỉ|trụ sở/i;
const ADDRESS_BLOCK_LABEL = /thường trú|tạm trú|hộ khẩu|nơi ở|chỗ ở|cư trú|liên hệ|liên lạc|bưu chính|điện tử|^địa chỉ\s*(\/|$)/i;
const ADDRESS_BLOCK_KEY = /(permanent|current|residence|contact|applicant|owner|representative|co_user|other_party|party|member|lessee|lessor|heirs?|donor|donee|mortgagor|mortgagee|requester|person|holder|result)_?address/i;
const ADDRESS_ALLOW_LABEL = /thửa đất|khu đất|công trình|dự án|trụ sở chính|chi nhánh|địa điểm kinh doanh|mặt bằng|nơi đặt/i;
const ADDRESS_ALLOW_KEY = /^(land|parcel|asset|construction|building|project|headquarters|business|rental|branch|coop_unit)_(address|location)$|^(land_|use_)?location$|_reuse_location$/i;

const lastKey = (name) => String(name || '').split('.').pop();

// meta: { name, label, type (field_type), word_key, autofill }. true = chứa thông tin cá nhân → KHÔNG gửi.
export function isPersonalField(meta, control, ruleFor) {
  const name = String(meta.name || '');
  const K = lastKey(name);
  const W = String(meta.word_key || '');
  const L = String(meta.label || '');
  if (ruleFor && ruleFor(name, meta.type) !== null) return true;
  if ([name, K, W].some((n) => n && NAME_SUFFIX.test(n))) return true;
  if ([K, W].some((n) => n && (PERSON_NAME.test(n) || INSURANCE.test(n)))) return true;
  if (PERSONAL_TYPES.includes(meta.type) || String(meta.autofill || '').startsWith('profile.')) return true;
  if (control?.dataset?.profileLocked === 'true') return true;
  return LABEL_PERSONAL.test(L);
}

// Ô địa chỉ chỉ được gửi khi là địa chỉ thửa đất / công trình / trụ sở; ô không phải địa chỉ thì trả true.
export function isAllowedAddress(meta) {
  const K = lastKey(meta.name);
  const W = String(meta.word_key || '');
  const L = String(meta.label || '');
  if (![K, W, L].some((n) => ADDRESS_TRIGGER.test(n))) return true;
  if (ADDRESS_BLOCK_LABEL.test(L) || [K, W].some((n) => ADDRESS_BLOCK_KEY.test(n))) return false;
  return ADDRESS_ALLOW_LABEL.test(L) || [K, W].some((n) => ADDRESS_ALLOW_KEY.test(n));
}

// Ô số hiệu / mã (LLM không kiểm chứng được và không được sửa số) hoặc giá trị chỉ gồm số.
export function isIdentifierField(meta, value) {
  const K = lastKey(meta.name);
  const W = String(meta.word_key || '');
  return [K, W].some((n) => n && IDENTIFIER.test(n)) || ONLY_DIGITS.test(String(value ?? ''));
}

export const maskText = (value) => String(value)
  .replace(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, '[EMAIL]')
  .replace(/(?<!\d)(?:\+84|0)[35789]\d{8}(?!\d)/g, '[SĐT]')
  .replace(/(?<!\d)\d{9,12}(?!\d)/g, '[SỐ]');

const isTextType = (type) => type === 'text' || type === 'textarea';

// Gom các ô được phép gửi. schema = currentFormSchema { sections: [{key,title}], fields: [{name,label,field_type,section,word_key,autofill,ai_hint,description,placeholder}] }.
// Ô tĩnh tìm theo name; ô trong nhóm lặp ([data-repeat] → .ft-repeat-row) lấy meta từ data-schema của nhóm.
export function collectCheckFields(schema, root, ruleFor) {
  const fields = [];
  const controls = new Map();
  const snapshot = new Map();
  const partial = new Set(); // key của ô đã che hoặc cắt; chỉ giữ ở trình duyệt
  const titles = new Map((schema?.sections || []).map((s) => [s.key, s.title]));
  const byName = new Map([...root.querySelectorAll('[name]')].map((el) => [el.name, el]));
  const add = (meta, control, section) => {
    if (fields.length >= MAX_FIELDS || !control || control.disabled || !isTextType(meta.type)) return;
    const raw = String(control.value ?? '').trim();
    if (!raw || control.readOnly || isPersonalField(meta, control, ruleFor) || !isAllowedAddress(meta) || isIdentifierField(meta, raw)) return;
    const value = maskText(raw).slice(0, 1000);
    fields.push({
      key: meta.name, label: meta.label || '', type: meta.type, value, section: section || null,
      description: meta.description || null, placeholder: control.placeholder || meta.placeholder || null, word_key: meta.word_key || null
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
  return { fields, controls, snapshot, partial };
}

const matchesSnapshot = (control, raw) => control?.isConnected && !control.disabled && control.value.trim() === raw;

export function summarizeCheckStatus({ fields, controls, snapshot, suggestions, shown, uncheckedKeys, checkedKeys }) {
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

const button = (text, onClick) => {
  const el = document.createElement('button');
  el.type = 'button';
  el.className = 'ai-suggest__btn';
  el.textContent = text;
  el.addEventListener('click', onClick);
  return el;
};

// results: [{ key, status: 'suggest'|'warning', suggested_value, reason }]; controls: Map<key, control>. Chỉ dùng textContent.
// Trả số dòng đã hiện.
export function showSuggestions(results, controls, onApply, snapshot, partial) {
  let shown = 0;
  results.forEach((result) => {
    const control = controls.get(result.key);
    const raw = snapshot.get(result.key);
    const isCurrent = () => matchesSnapshot(control, raw);
    if (!isCurrent()) return;
    clearSuggestion(control);
    const hasSuggestion = !partial.has(result.key) && result.status === 'suggest' && result.suggested_value;
    const line = document.createElement('p');
    line.id = adviceId(control);
    line.className = `ai-suggest ai-suggest--${hasSuggestion ? 'suggest' : 'warning'}`;
    line.aiControl = control;
    const icon = document.createElement('span');
    icon.className = 'material-symbols-outlined ai-suggest__icon';
    icon.setAttribute('aria-hidden', 'true');
    icon.textContent = 'lightbulb';
    const text = document.createElement('span');
    text.className = 'ai-suggest__text';
    if (hasSuggestion) {
      const strong = document.createElement('strong');
      strong.textContent = 'Đề xuất thay đổi:';
      text.append(strong, ` ${result.suggested_value}${result.reason ? ` · ${result.reason}` : ''}`);
    } else text.textContent = `Cần xem lại: ${result.reason || 'nội dung ô này.'}`;
    line.append(icon, text);
    if (hasSuggestion && !control.readOnly) {
      line.append(button('Áp dụng', () => {
        if (!isCurrent() || control.readOnly) return;
        control.value = result.suggested_value;
        clearSuggestion(control);
        control.dispatchEvent(new Event('input', { bubbles: true }));
        control.focus();
        onApply?.(control);
      }));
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
const meta = (name, label, extra = {}) => ({ name, label, type: 'text', ...extra });
console.assert(
  isPersonalField(meta('a.identity_number', 'Số giấy tờ')) && isPersonalField(meta('personal_info_2.id_number', 'Số'))
  && isPersonalField(meta('a.creditor_signer', 'x')) && isPersonalField(meta('a.x', 'x', { autofill: 'profile.permanent_address' }))
  && !isPersonalField(meta('a.legal_representative_title', 'Chức danh')) && !isPersonalField(meta('a.land_type', 'Loại đất'))
  && !isAllowedAddress(meta('a.applicant_address', 'Địa chỉ / trụ sở chính')) && isAllowedAddress(meta('a.parcel_address', 'Địa chỉ thửa đất'))
  && isAllowedAddress(meta('a.place', 'Địa điểm lập đơn')) && isIdentifierField(meta('a.parcel_number', 'x'), 'x')
  && !isIdentifierField(meta('a.parcel_address', 'x'), 'x') && maskText('001095012345 0912345678 a@b.vn') === '[SỐ] [SĐT] [EMAIL]',
  'ai-field-check');
