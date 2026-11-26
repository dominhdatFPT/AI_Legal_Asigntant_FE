import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';
import { ruleFor } from '../AI_Legal/public/field-rules.js';
const ai = await import('../AI_Legal/public/ai-field-check.js');

const m = (name, label, extra = {}) => ({ name, label, type: 'text', ...extra });
const personal = (meta, control) => ai.isPersonalField(meta, control, ruleFor);
// Cùng bảng ca với BE (BE/services/agent-service/tests/test_form_check.py)
const sent = [
  ['land_address', 'Địa chỉ thửa đất'], ['parcel_address', 'Địa chỉ thửa đất', { word_key: 'parcel_address' }],
  ['asset_address', 'Địa chỉ tài sản / thửa đất'], ['property_address', 'Địa chỉ thửa đất'],
  ['land_location', 'Địa điểm thửa đất / khu đất'], ['location', 'Vị trí thửa đất đang tranh chấp'], ['use_location', 'Địa điểm sử dụng đất'],
  ['business_address', 'Địa chỉ kinh doanh'], ['address', 'Địa chỉ mặt bằng'], ['coop_unit_address', 'Địa chỉ đơn vị'],
  ['headquarters_address', 'Địa chỉ trụ sở chính'], ['rental_address', 'Địa chỉ nơi thuê'], ['topsoil_reuse_location', 'Địa điểm tái sử dụng'],
  ['place', 'Địa điểm lập đơn'], ['signing_place', 'Địa điểm ký'], ['notary_place', 'Địa điểm công chứng'],
  ['land_type', 'Loại đất'], ['building_type', 'Loại công trình'], ['project_category_grade', 'Cấp công trình'], ['recipient', 'Kính gửi'],
  ['receiving_agency', 'Cơ quan tiếp nhận'], ['licensing_authority', 'Cơ quan cấp phép'], ['legal_representative_title', 'Chức danh'],
  ['owner_nationality', 'Quốc tịch'], ['reason', 'Lý do'], ['request_content', 'Nội dung đề nghị'],
  ['group_parcels_2.land_type', 'Loại đất', { word_key: 'land_type' }]
];
const notSent = [
  ['applicant_permanent_address', 'Địa chỉ thường trú'], ['applicant_current_address', 'Nơi ở hiện tại'], ['applicant_address', 'Địa chỉ / trụ sở chính'],
  ['heir_address', 'Hộ khẩu thường trú'], ['co_user_address', 'Địa chỉ'], ['party_address', 'Địa chỉ'], ['person_address', 'Địa chỉ'],
  ['address', 'Địa chỉ'], ['legal_representative_address', 'Địa chỉ liên lạc của người đại diện'], ['address_detail', 'Số nhà, đường, tổ/xóm/ấp/thôn'],
  ['result_address', 'Địa chỉ nhận kết quả'], ['result_electronic', 'Địa chỉ / cách thức nhận điện tử (nếu chọn)'], ['owner_address', 'Địa chỉ chủ sở hữu'],
  ['organization_address', 'Địa chỉ tổ chức'], ['address', 'Địa chỉ tại tỉnh khác'], ['property_address', 'Địa chỉ tài sản'],
  ['identity_number', 'Số giấy tờ'], ['personal_info_2.id_number', 'Số'], ['personal_info_2.phone', 'Liên hệ'],
  ['authorizer_health_card_number', 'Số thẻ'], ['authorizer_social_insurance_code', 'Mã'], ['fax', 'Fax'], ['contact_fax', 'x'], ['party_fax', 'x'],
  ['full_name', 'Họ và tên'], ['applicant_name', 'Người nộp', { word_key: 'applicant_name' }], ['authorized_representative', 'Người được ủy quyền'],
  ['creditor_signer', 'Chủ nợ ký'], ['requester_signer', 'Người yêu cầu ký'], ['distribution_receiver', 'x'], ['surviving_owner', 'x'],
  ['related_people', 'x'], ['tax_agent_staff', 'x'], ['management_authority', 'Thành viên quản lý / đại diện công ty'],
  ['legal_representative', 'Người nộp thuế / đại diện hợp pháp'], ['investor_representative', 'x'], ['contractor_representative', 'x'],
  ['adjacent_owners_info', 'x'], ['representative', 'x'], ['certificate_number', 'Số GCN'], ['parcel_number', 'Số thửa'],
  ['map_sheet_number', 'Tờ bản đồ'], ['business_code', 'Mã ngành'], ['accounting_year', 'Năm'], ['something', 'Nội dung', { word_key: 'applicant_cccd' }]
];
const allowed = (name, label, extra) => {
  const meta = m(name, label, extra);
  return !personal(meta) && ai.isAllowedAddress(meta) && !ai.isIdentifierField(meta, 'chữ');
};

test('ô được gửi / không gửi', () => {
  sent.forEach(([name, label, extra]) => assert.ok(allowed(name, label, extra), `${name} phải được gửi`));
  notSent.forEach(([name, label, extra]) => assert.ok(!allowed(name, label, extra), `${name} không được gửi`));
});

test('isPersonalField: autofill, type, khóa từ hồ sơ, ruleFor', () => {
  assert.ok(personal(m('a.x', 'Nội dung', { autofill: 'profile.permanent_address' })));
  assert.ok(personal(m('a.x', 'Nội dung', { type: 'cccd' })));
  assert.ok(personal(m('a.x', 'Nội dung'), { dataset: { profileLocked: 'true' } }));
  assert.ok(personal(m('lessee_id_number', 'Nội dung')));
  assert.ok(ai.isPersonalField(m('personal_info_2.id_number', 'Số'), null, () => null)); // ruleFor trả null vẫn bị hậu tố tên bắt
});

test('isIdentifierField: giá trị chỉ gồm số', () => {
  assert.ok(ai.isIdentifierField(m('note', 'Ghi chú'), '123 / 45-6'));
  assert.ok(!ai.isIdentifierField(m('note', 'Ghi chú'), 'thửa 12'));
});

test('maskText', () => {
  assert.equal(ai.maskText('cccd 001095012345, sdt 0912345678, +84912345678, a.b@x.com'), 'cccd [SỐ], sdt [SĐT], [SĐT], [EMAIL]');
  assert.equal(ai.maskText('diện tích 1234567'), 'diện tích 1234567');
});

// DOM giả tối thiểu
const control = (name, value, extra = {}) => ({
  name, value, id: `field-${name}`, dataset: {}, isConnected: true, readOnly: false, ...extra
});

function collectControls(controls) {
  const schema = { fields: controls.map(({ name }) => ({ name, label: 'Nội dung', field_type: 'textarea' })) };
  const root = { querySelectorAll: (selector) => (selector === '[name]' ? controls : []) };
  return ai.collectCheckFields(schema, root, () => null);
}

test('collectCheckFields: lọc key hoa thường trước khi gửi và giữ địa chỉ được phép', () => {
  const names = ['Applicant_Phone', 'PHONE', 'profile.Agent_Signer', 'SOCIAL_INSURANCE', 'Map_Sheet_Number',
    'Applicant_Address', 'PARCEL_ADDRESS'];
  const { fields } = collectControls(names.map((name) => control(name, 'chữ')));
  assert.deepEqual(fields.map(({ key }) => key), ['PARCEL_ADDRESS']);
  assert.equal(ai.isAllowedAddress(m('Applicant_Address', 'Địa chỉ thửa đất')), false);
});

test('collectCheckFields: bỏ select/date/rỗng/ô cá nhân/ô khóa, che giá trị, đọc hàng lặp', () => {
  const schema = {
    sections: [{ key: 's1', title: 'Thông tin' }],
    fields: [
      { name: 'building_type', label: 'Loại công trình', field_type: 'text', section: 's1', ai_hint: 'Gợi ý' },
      { name: 'reason', label: 'Lý do', field_type: 'textarea', section: 's1' },
      { name: 'empty', label: 'Trống', field_type: 'text', section: 's1' },
      { name: 'when', label: 'Ngày', field_type: 'date', section: 's1' },
      { name: 'kind', label: 'Loại', field_type: 'select', section: 's1' },
      { name: 'full_name', label: 'Họ và tên', field_type: 'text', section: 's1' },
      { name: 'locked', label: 'Nội dung', field_type: 'text', section: 's1', autofill: 'profile.email' },
      { name: 'readonly', label: 'Nội dung', field_type: 'text', section: 's1' }
    ]
  };
  const controls = [
    control('building_type', ' nhà '), control('reason', 'gọi 0912345678'), control('empty', ''), control('when', '2020-01-01'),
    control('kind', 'a'), control('full_name', 'Nguyễn Văn A'), control('locked', 'x'), control('readonly', 'x', { readOnly: true })
  ];
  const repeatRow = {
    querySelectorAll: () => [control('group_parcels_2.land_type', 'dat vuon'), control('group_parcels_2.parcel_number', 'abc'),
      control('group_parcels_2.identity_number', 'abc')]
  };
  const group = {
    dataset: {
      schema: JSON.stringify({
        title: 'Thửa đất',
        fields: [{ key: 'land_type', label: 'Loại đất', type: 'text', word_key: 'land_type' }, { key: 'parcel_number', label: 'Số thửa', type: 'text' },
          { key: 'identity_number', label: 'Số giấy tờ', type: 'text' }]
      })
    },
    querySelectorAll: () => [repeatRow]
  };
  const root = { querySelectorAll: (selector) => (selector === '[name]' ? controls : selector === '[data-repeat]' ? [group] : []) };
  const { fields, controls: map, snapshot, partial } = ai.collectCheckFields(schema, root, ruleFor);
  assert.deepEqual(fields.map((f) => f.key), ['building_type', 'reason', 'group_parcels_2.land_type']);
  assert.equal(fields[0].value, 'nhà');
  assert.equal(fields[0].section, 'Thông tin');
  assert.equal(fields[0].description, 'Gợi ý');
  assert.equal(fields[1].value, 'gọi [SĐT]');
  assert.equal(fields[2].section, 'Thửa đất');
  assert.equal(fields[2].word_key, 'land_type');
  assert.equal(map.get('group_parcels_2.land_type').value, 'dat vuon');
  assert.deepEqual([...snapshot], [['building_type', 'nhà'], ['reason', 'gọi 0912345678'], ['group_parcels_2.land_type', 'dat vuon']]);
  assert.deepEqual([...partial], ['reason']);
});

test('collectCheckFields: tối đa 60 ô', () => {
  const names = Array.from({ length: 70 }, (_, i) => `note_${i}`);
  const schema = { sections: [], fields: names.map((name) => ({ name, label: 'Ghi chú', field_type: 'text' })) };
  const root = { querySelectorAll: (s) => (s === '[name]' ? names.map((n) => control(n, 'abc')) : []) };
  assert.equal(ai.collectCheckFields(schema, root, ruleFor).fields.length, 60);
});

test('pendingSuggestions và clearSuggestions', () => {
  const removed = [];
  const line = { remove: () => removed.push(1), aiControl: null };
  const el = {
    id: 'field-a', aiSuggestion: line, getAttribute: () => 'field-a-help field-a-ai',
    setAttribute(k, v) { this.attr = v; }, removeAttribute() {}
  };
  line.aiControl = el;
  const root = { querySelectorAll: (s) => (s === '.ai-suggest' ? [line] : []) };
  assert.deepEqual(ai.pendingSuggestions(root), [line]);
  ai.clearSuggestions(root);
  assert.equal(removed.length, 1);
  assert.equal(el.aiSuggestion, null);
  assert.equal(el.attr, 'field-a-help');
});

function suggestionControl(t, value) {
  t.after(() => { delete globalThis.document; });
  globalThis.document = {
    createElement() {
      return {
        children: [],
        append(...children) { this.children.push(...children); },
        setAttribute() {},
        addEventListener(type, handler) { this[type] = handler; },
        remove() {}
      };
    }
  };
  const attributes = new Map();
  return control('note', value, {
    parentElement: { children: [], append(line) { this.children.push(line); } },
    getAttribute: (name) => attributes.get(name),
    setAttribute: (name, val) => attributes.set(name, val),
    removeAttribute: (name) => attributes.delete(name),
    dispatchEvent(event) { this.lastEvent = event; },
    focus() { this.focused = true; }
  });
}

const suggestion = { key: 'note', status: 'suggest', suggested_value: 'Nội dung mới', reason: 'Sửa cách viết' };

for (const [name, raw, sentValue] of [
  ['che số điện thoại', 'gọi 0912345678', 'gọi [SĐT]'],
  ['cắt quá 1000 ký tự', `${'a'.repeat(1000)} phần sau`, 'a'.repeat(1000)]
]) {
  test(`ô bị ${name} chỉ có cảnh báo và nút Bỏ qua`, (t) => {
    const el = suggestionControl(t, `  ${raw}  `);
    const { fields, controls, snapshot, partial } = collectControls([el]);
    assert.equal(fields[0].value, sentValue);
    assert.equal(snapshot.get(el.name), raw);
    assert.deepEqual([...partial], [el.name]);
    assert.ok(!Object.hasOwn(fields[0], 'partial'));

    assert.equal(ai.showSuggestions([suggestion], controls, undefined, snapshot, partial), 1);
    const [, text, ...actions] = el.aiSuggestion.children;
    assert.match(text.textContent, /^Cần xem lại/);
    assert.deepEqual(actions.map((action) => action.textContent), ['Bỏ qua']);
    assert.equal(el.value, `  ${raw}  `);
  });
}

const staleControls = [
  ['đã tách khỏi DOM', { isConnected: false }],
  ['đã đổi giá trị', { value: 'Người dùng vừa sửa' }]
];

for (const [state, update] of staleControls) {
  test(`cảnh báo kiểm tra lại khi ô ${state} dù AI trả kết quả rỗng`, () => {
    const edited = control('reason', 'Nội dung cũ');
    const check = collectControls([control('note', 'Ghi chú'), edited]);
    Object.assign(edited, update);

    const status = ai.summarizeCheckStatus({ ...check, suggestions: [], shown: 0, uncheckedKeys: [] });
    assert.equal(status.tone, 'warn');
    assert.match(status.message, /kiểm tra lại/);
    assert.doesNotMatch(status.message, /chưa thấy điểm cần sửa/);

    const withSuggestion = ai.summarizeCheckStatus({ ...check, suggestions: [suggestion], shown: 1, uncheckedKeys: [] });
    assert.equal(withSuggestion.tone, 'warn');
    assert.match(withSuggestion.message, /AI có 1 đề xuất.*kiểm tra lại/);
  });

  test(`không hiện đề xuất khi ô ${state} trong lúc chờ`, (t) => {
    const el = suggestionControl(t, 'Nội dung cũ');
    const { controls, snapshot, partial } = collectControls([el]);
    Object.assign(el, update);
    assert.equal(ai.showSuggestions([suggestion], controls, undefined, snapshot, partial), 0);
    assert.equal(el.parentElement.children.length, 0);
  });

  test(`không áp dụng đề xuất khi ô ${state} sau lúc hiển thị`, (t) => {
    const el = suggestionControl(t, 'Nội dung cũ');
    const { controls, snapshot, partial } = collectControls([el]);
    assert.equal(ai.showSuggestions([suggestion], controls, undefined, snapshot, partial), 1);
    const apply = el.aiSuggestion.children.find((child) => child.textContent === 'Áp dụng');
    Object.assign(el, update);
    const value = el.value;
    apply.click();
    assert.equal(el.value, value);
    assert.equal(el.lastEvent, undefined);
  });
}

test('chỉ báo kết quả rỗng là đạt khi snapshot khớp và BE không báo ô chưa kiểm tra', () => {
  const check = collectControls([control('note', 'Ghi chú'), control('reason', 'Lý do')]);
  const status = ai.summarizeCheckStatus({ ...check, suggestions: [], shown: 0, uncheckedKeys: [] });
  assert.deepEqual(status, { message: 'AI đã xem 2 ô, chưa thấy điểm cần sửa.', tone: 'ok' });

  const withSuggestion = ai.summarizeCheckStatus({
    ...check, suggestions: [suggestion], shown: 1, uncheckedKeys: ['reason']
  });
  assert.equal(withSuggestion.tone, 'warn');
  assert.match(withSuggestion.message, /AI có 1 đề xuất.*kiểm tra lại/);
});

test('áp dụng đề xuất khi giá trị sau trim vẫn khớp snapshot', (t) => {
  const el = suggestionControl(t, '  Nội dung cũ  ');
  const { controls, snapshot, partial } = collectControls([el]);
  el.value = 'Nội dung cũ';
  assert.equal(ai.showSuggestions([suggestion], controls, undefined, snapshot, partial), 1);
  el.aiSuggestion.children.find((child) => child.textContent === 'Áp dụng').click();
  assert.equal(el.value, suggestion.suggested_value);
  assert.equal(el.lastEvent.type, 'input');
  assert.equal(el.lastEvent.bubbles, true);
  assert.equal(el.aiSuggestion, null);
  assert.ok(el.focused);
});

function loadAiPage(t, authRequest) {
  const html = readFileSync(new URL('../AI_Legal/src/pages/application-submission.html', import.meta.url), 'utf8');
  const inline = html.match(/<script data-application-interactions>([\s\S]*?)<\/script>/)[1];
  const render = inline.slice(inline.indexOf('function renderSchemaForm('), inline.indexOf('function markFieldInvalid('));
  const aiUi = inline.slice(inline.indexOf('const AI_SOFT_ERROR'), inline.indexOf('async function handleSubmitProcedure('));
  const elements = new Map();
  const listeners = new Map();
  const document = {
    getElementById: (id) => elements.get(id),
    addEventListener: (type, listener) => listeners.set(type, listener)
  };
  for (const id of [
    'ai-check-status', 'btn-ai-check', 'btn-ai-check-label', 'submission-form', 'ai-pending-modal', 'ai-pending-count',
    'btn-ai-review', 'btn-ai-submit-anyway', 'btn-submit-form', 'terms-agree', 'submit-error', 'citizen-fields-container',
    'personal-step-title', 'schema-details-fields'
  ]) {
    const classes = new Set(['hidden']);
    const el = {
      isConnected: true,
      classList: {
        add: (value) => classes.add(value),
        remove: (value) => classes.delete(value),
        contains: (value) => classes.has(value),
        toggle: (value, enabled) => enabled ? classes.add(value) : classes.delete(value)
      },
      focus() { document.activeElement = this; },
      querySelector: (selector) => elements.get(selector.slice(1)),
      setAttribute() {},
      removeAttribute() {},
      replaceChildren() {}
    };
    elements.set(id, el);
  }
  const first = elements.get('btn-ai-review');
  const last = elements.get('btn-ai-submit-anyway');
  elements.get('ai-pending-modal').contains = (el) => el === first || el === last;
  const showSuggestions = t.mock.fn(() => 1);
  const handleSubmitProcedure = t.mock.fn();
  const page = runInNewContext(`
    let aiRun = 0;
    let currentFormSchema = null;
    let activePublishedTemplate = null;
    ${render}
    ${aiUi}
    ({ renderSchemaForm, handleAiCheck, openAiPendingModal, submitIgnoringAi })
  `, {
    document, AbortController, setTimeout, clearTimeout, handleSubmitProcedure,
    aiCheckApi: Promise.resolve({
      clearSuggestions() {},
      collectCheckFields: () => collectControls([control('note', 'Ghi chú')]),
      showSuggestions,
      summarizeCheckStatus: ai.summarizeCheckStatus,
      pendingSuggestions: () => []
    }),
    fieldRulesApi: Promise.resolve({}),
    applicationApi: Promise.resolve({ authRequest }),
    enhanceStepCards() {},
    stepCards: () => [],
    createSchemaField() {},
    updateSectionCounters() {},
    openAllSteps() {}
  });
  return { page, elements, document, listeners, showSuggestions, handleSubmitProcedure };
}

test('kết quả rỗng có unchecked_keys từ BE hiện cảnh báo kiểm tra lại', async (t) => {
  const { page, elements, showSuggestions } = loadAiPage(t, async () => ({
    ok: true,
    json: async () => ({ data: { results: [], unchecked_keys: ['note'] } })
  }));
  showSuggestions.mock.mockImplementation(() => 0);
  page.renderSchemaForm({ sections: [{ key: 'first', title: 'Thông tin' }], fields: [] });
  await page.handleAiCheck();

  const status = elements.get('ai-check-status');
  assert.ok(status.classList.contains('text-amber-800'));
  assert.match(status.textContent, /kiểm tra lại/);
  assert.doesNotMatch(status.textContent, /chưa thấy điểm cần sửa/);
});

test('kết quả rỗng nhưng checked_keys thiếu ô đã gửi (vd BE sanitize loại) hiện cảnh báo kiểm tra lại', async (t) => {
  const { page, elements, showSuggestions } = loadAiPage(t, async () => ({
    ok: true,
    json: async () => ({ data: { checked_keys: [], unchecked_keys: [], results: [] } })
  }));
  showSuggestions.mock.mockImplementation(() => 0);
  page.renderSchemaForm({ sections: [{ key: 'first', title: 'Thông tin' }], fields: [] });
  await page.handleAiCheck();

  const status = elements.get('ai-check-status');
  assert.ok(status.classList.contains('text-amber-800'));
  assert.match(status.textContent, /kiểm tra lại/);
  assert.doesNotMatch(status.textContent, /chưa thấy điểm cần sửa/);
});

test('đổi mẫu khi đang chờ AI: bỏ phản hồi cũ và giữ trạng thái của lượt mới', async (t) => {
  const requests = [0, 1].map(() => ({ started: Promise.withResolvers(), reply: Promise.withResolvers() }));
  const { page, elements, showSuggestions } = loadAiPage(t, t.mock.fn((_url, { body }) => {
    const request = requests[body.procedure_code === 'first' ? 0 : 1];
    request.started.resolve();
    return request.reply.promise;
  }));
  const schema = { sections: [{ key: 'first', title: 'Thông tin' }], fields: [] };
  const button = elements.get('btn-ai-check');
  const status = elements.get('ai-check-status');
  page.renderSchemaForm({ ...schema, procedure_code: 'first' });
  const oldCheck = page.handleAiCheck();
  await requests[0].started.promise;
  page.renderSchemaForm({ ...schema, procedure_code: 'second' });
  assert.equal(button.disabled, false);
  const currentCheck = page.handleAiCheck();
  await requests[1].started.promise;

  const oldJson = t.mock.fn(async () => ({ data: { results: [suggestion] } }));
  requests[0].reply.resolve({ ok: true, json: oldJson });
  await oldCheck;
  assert.equal(oldJson.mock.callCount(), 0);
  assert.equal(showSuggestions.mock.callCount(), 0);
  assert.equal(status.textContent, '');
  assert.equal(button.disabled, true);

  requests[1].reply.resolve({ ok: true, json: async () => ({ data: { results: [suggestion] } }) });
  await currentCheck;
  assert.equal(showSuggestions.mock.callCount(), 1);
  assert.match(status.textContent, /AI có 1 đề xuất/);
  assert.equal(button.disabled, false);
});

test('modal giữ Tab và Shift+Tab trong hai nút rồi khôi phục focus khi đóng', (t) => {
  const { page, document, elements, listeners, handleSubmitProcedure } = loadAiPage(t);
  const first = elements.get('btn-ai-review');
  const last = elements.get('btn-ai-submit-anyway');
  const submit = elements.get('btn-submit-form');
  const pressTab = (shiftKey) => {
    const preventDefault = t.mock.fn();
    listeners.get('keydown')({ key: 'Tab', shiftKey, preventDefault });
    assert.equal(preventDefault.mock.callCount(), 1);
  };

  page.openAiPendingModal(1);
  assert.equal(document.activeElement, first);
  pressTab(true);
  assert.equal(document.activeElement, last);
  pressTab(false);
  assert.equal(document.activeElement, first);
  page.submitIgnoringAi();
  assert.equal(document.activeElement, submit);
  assert.ok(elements.get('ai-pending-modal').classList.contains('hidden'));
  assert.equal(handleSubmitProcedure.mock.calls[0].arguments[0].skipAiConfirm, true);
});
