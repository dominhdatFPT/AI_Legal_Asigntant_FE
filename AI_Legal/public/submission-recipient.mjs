const RECIPIENT_KEYS = new Set([
  'receiving_agency', 'receiving_agency_level', 'receiving_authority', 'survey_receiving_agency',
  'mediation_commune_committee', 'licensing_authority', 'recipient_unit', 'recipient_units',
  'submission_recipient', 'addressee', 'kinh_gui', 'noi_tiep_nhan', 'noi_tiep_nhan_ho_so',
  'co_quan_tiep_nhan', 'co_quan_tiep_nhan_ho_so', 'sel_city', 'sel_district'
]);
const RECIPIENT_LABEL = /^(?:kinh_gui|(?:noi|don_vi)_tiep_nhan|noi_nhan_don|noi_nop_ho_so|co_quan_nhan_ho_so|co_quan(?:_[a-z0-9]+)*_tiep_nhan)(?:_|$)|^co_quan_dang_ky_kinh_doanh_cap_(?:xa|tinh)$/;
const PERSON_RECIPIENT_LABEL = /^(?:nguoi|ten_nguoi|dia_chi|email|so_dien_thoai)(?:_|$)/;
const identifier = (value) => String(value ?? '').toLowerCase().replace(/đ/g, 'd')
  .normalize('NFD').replace(/\p{M}+/gu, '').replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');

function isSubmissionRecipient(field, blockKey) {
  if (blockKey === 'receiving_agency' || blockKey === 'field_receiving_agency') return true;
  const key = identifier(String(field.key || field.name || '').split('.').pop());
  const wordKey = identifier(field.word_key);
  const label = identifier(field.label);
  if (wordKey === 'requester_signer' || label === 'co_quan_dia_diem_luu_van_ban') return false;
  return RECIPIENT_KEYS.has(key) || RECIPIENT_KEYS.has(wordKey) || RECIPIENT_LABEL.test(label)
    || (key === 'recipient' && (!wordKey || wordKey === 'recipient') && !PERSON_RECIPIENT_LABEL.test(label));
}

const SECTION_TITLES = {
  co_quan_tiep_nhan_va_ngay_lap_don: 'Ngày lập đơn',
  loai_de_nghi_va_noi_tiep_nhan: 'Loại đề nghị',
  noi_nhan_va_ky_don: 'Ngày lập đơn và người ký',
  co_quan_nhan_va_nguoi_ky: 'Ngày lập đơn và người ký',
  noi_nhan_tai_lieu_va_nguoi_ky: 'Tài liệu và người ký',
  noi_nhan_va_ngay_lap_don: 'Ngày lập đơn'
};

export function entrySectionTitle(title) {
  const name = identifier(String(title ?? '').replace(/^(?:[IVX]+|\d+)\.\s*/i, ''));
  return SECTION_TITLES[name] || (RECIPIENT_LABEL.test(name) ? 'Thông tin hồ sơ' : title);
}

export function citizenFormContent(content) {
  const hiddenPaths = new Set();
  for (const section of content.sections || []) {
    for (const block of section.blocks || []) {
      if (block.block_key === 'repeat_group') continue;
      for (const field of block.fields || []) {
        if (isSubmissionRecipient(field, block.block_key)) {
          hiddenPaths.add(`${block.instance_id}.${field.key}`);
        }
      }
    }
  }

  const removeHiddenCondition = (item, optional = false) => {
    if (!hiddenPaths.has(item.condition?.field)) return item;
    const { condition, ...visible } = item;
    return optional ? { ...visible, required: false } : visible;
  };

  const sections = (content.sections || []).map((section) => ({
    ...section,
    title: entrySectionTitle(section.title),
    blocks: (section.blocks || []).filter((block) => block.block_key !== 'repeat_group').map((block) => ({
      ...block,
      fields: (block.fields || []).filter((field) => !isSubmissionRecipient(field, block.block_key))
        .map((field) => removeHiddenCondition(field, true))
    })).filter((block) => block.fields.length)
  })).filter((section) => section.blocks.length);
  const repeatGroups = (content.repeat_groups || []).map((group) => ({
    ...removeHiddenCondition(group),
    fields: (group.fields || []).filter((field) => !isSubmissionRecipient(field))
  })).filter((group) => group.fields.length);
  return { ...content, sections, repeat_groups: repeatGroups };
}
