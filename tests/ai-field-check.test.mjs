import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';
const ai = await import('../AI_Legal/public/ai-field-check.js');

// DOM giả tối thiểu
const control = (name, value, extra = {}) => ({
  name, value, id: `field-${name}`, dataset: {}, isConnected: true, readOnly: false, ...extra
});

function collectControls(controls) {
  const schema = { fields: controls.map(({ name }) => ({ name, label: 'Nội dung', field_type: 'textarea' })) };
  const root = { querySelectorAll: (selector) => (selector === '[name]' ? controls : []) };
  return ai.collectCheckFields(schema, root);
}

test('collectCheckFields: gửi nguyên văn mọi loại ô điền, bỏ ô chọn/tích/rỗng/khóa, đọc hàng lặp', () => {
  const field = (name, field_type, extra = {}) => ({ name, label: 'Nội dung', field_type, section: 's1', ...extra });
  const sent = [
    ['parcel_number', 'text', 'mười 2 mét', 'text'], ['full_name', 'text', 'Nguyễn Văn A', 'text'],
    ['applicant_id_number', 'cccd', '001095012345', 'cccd'], ['phone', 'phone', '0912345678', 'phone'],
    ['email', 'email', 'a@b.vn', 'email'], ['reason', 'textarea', 'gọi 0912345678', 'textarea'],
    ['floors', 'number', '2', 'number'], ['capital', 'money', '1.000', 'money'], ['land_area', 'area', '85,5', 'area'],
    ['when', 'date', '2020-01-01', 'date'], ['dob', 'dob', '1990-05-20', 'date'],
    ['issued', 'issue_date', '2021-06-01', 'date'], ['past', 'past_date', '2021-06-02', 'date']
  ];
  const schema = {
    sections: [{ key: 's1', title: 'Thông tin' }],
    fields: [
      ...sent.map(([name, type]) => field(name, type, name === 'parcel_number' ? { ai_hint: 'Gợi ý' } : {})),
      field('kind', 'select'), field('choice', 'radio'), field('agree', 'checkbox'), field('empty', 'text'),
      field('off', 'text'), field('locked', 'text', { autofill: 'profile.email' })
    ]
  };
  const controls = [
    ...sent.map(([name, , value]) => control(name, ` ${value} `)),
    control('kind', 'a'), control('choice', 'a'), control('agree', 'on'), control('empty', '  '),
    control('off', 'x', { disabled: true }), control('locked', 'x', { readOnly: true })
  ];
  const repeatRow = {
    querySelectorAll: () => [control('group_parcels_2.land_type', 'dat vuon'), control('group_parcels_2.parcel_number', 'abc'),
      control('group_parcels_2.use', 'a')]
  };
  const group = {
    dataset: {
      schema: JSON.stringify({
        title: 'Thửa đất',
        fields: [{ key: 'land_type', label: 'Loại đất', type: 'text', word_key: 'land_type' }, { key: 'parcel_number', label: 'Số thửa', type: 'text' },
          { key: 'use', label: 'Mục đích', type: 'select' }]
      })
    },
    querySelectorAll: () => [repeatRow]
  };
  const root = { querySelectorAll: (selector) => (selector === '[name]' ? controls : selector === '[data-repeat]' ? [group] : []) };
  const { fields, controls: map, snapshot, partial, omitted } = ai.collectCheckFields(schema, root);
  assert.deepEqual(fields.map((f) => [f.key, f.type, f.value]), [
    ...sent.map(([name, , value, type]) => [name, type, value]),
    ['group_parcels_2.land_type', 'text', 'dat vuon'], ['group_parcels_2.parcel_number', 'text', 'abc']
  ]);
  assert.equal(fields[0].section, 'Thông tin');
  assert.equal(fields[0].description, 'Gợi ý');
  const land = fields.at(-2);
  assert.equal(land.section, 'Thửa đất');
  assert.equal(land.word_key, 'land_type');
  assert.equal(map.get('group_parcels_2.land_type').value, 'dat vuon');
  assert.equal(snapshot.get('full_name'), 'Nguyễn Văn A');
  assert.equal(partial.size, 0);
  assert.equal(omitted, 0);
});

test('collectCheckFields: tối đa 120 ô và báo số ô chưa kiểm tra', () => {
  const check = collectControls(Array.from({ length: 130 }, (_, i) => control(`note_${i}`, 'abc')));
  assert.equal(ai.MAX_FIELDS, 120);
  assert.equal(check.fields.length, 120);
  assert.equal(check.omitted, 10);

  for (const shown of [0, 1]) {
    const status = ai.summarizeCheckStatus({ ...check, suggestions: [], shown, uncheckedKeys: [] });
    assert.equal(status.tone, 'warn');
    assert.match(status.message, /Còn 10 ô chưa kiểm tra vì mẫu quá dài\./);
  }
});

test('collectCheckFields: giữ giới hạn API (chữ mô tả ≤ 300, khóa không trùng)', () => {
  const long = 'a'.repeat(301);
  const def = { name: 'note', label: long, field_type: 'text', section: 's', description: long, placeholder: long };
  const root = { querySelectorAll: (s) => (s === '[name]' ? [control('note', 'abc')] : []) };
  const { fields } = ai.collectCheckFields({ sections: [{ key: 's', title: long }], fields: [def, def] }, root);
  assert.equal(fields.length, 1);
  for (const key of ['label', 'section', 'description', 'placeholder']) assert.equal(fields[0][key].length, 300, key);
});

test('profilePayload: bỏ tiền tố và giá trị rỗng, cắt 300 ký tự', () => {
  assert.deepEqual(ai.profilePayload({ 'profile.full_name': 'An', 'profile.email': '' }), { full_name: 'An' });
  assert.equal(ai.profilePayload({ 'profile.dob': undefined, 'profile.gender': null, 'profile.phone': ' ' }), null);
  assert.equal(ai.profilePayload(null), null);
  assert.equal(ai.profilePayload({}), null);
  assert.equal(ai.profilePayload({ 'profile.current_address': 'a'.repeat(301) }).current_address.length, 300);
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

test('ô bị cắt quá 1000 ký tự chỉ có cảnh báo và nút Bỏ qua', (t) => {
  const raw = `${'a'.repeat(1000)} phần sau`;
  const el = suggestionControl(t, `  ${raw}  `);
  const { fields, controls, snapshot, partial } = collectControls([el]);
  assert.equal(fields[0].value, 'a'.repeat(1000));
  assert.equal(snapshot.get(el.name), raw);
  assert.deepEqual([...partial], [el.name]);
  assert.ok(!Object.hasOwn(fields[0], 'partial'));

  assert.equal(ai.showSuggestions([suggestion], controls, undefined, snapshot, partial), 1);
  const [, text, ...actions] = el.aiSuggestion.children;
  assert.equal(text.children[0].textContent, 'Cần xem lại');
  assert.deepEqual(actions.map((action) => action.textContent), ['Bỏ qua']);
  assert.equal(el.value, `  ${raw}  `);
});

const evidence = { citation: 'Điều 1, Luật X', quote: '<b>Nội dung quy định</b>' };
const cited = ['“<b>Nội dung quy định</b>”', 'Căn cứ: Điều 1, Luật X'];
for (const [name, result, expected] of [
  ['có trích dẫn', { ...suggestion, evidence }, cited],
  ['cảnh báo có trích dẫn', { ...suggestion, status: 'warning', evidence }, cited],
  ['không có trích dẫn thì không hiện dòng nào về kho luật', { ...suggestion, evidence: null }, null]
]) {
  test(`dòng đề xuất ${name}`, (t) => {
    const el = suggestionControl(t, 'Nội dung cũ');
    const { controls, snapshot, partial } = collectControls([el]);
    ai.showSuggestions([result], controls, undefined, snapshot, partial);
    const parts = el.aiSuggestion.children[1].children;
    const suggest = result.status === 'suggest';
    assert.equal(parts[0].textContent, suggest ? 'Đề xuất sửa' : 'Cần xem lại');
    const body = expected ? parts.slice(1, -1) : parts.slice(1);
    assert.deepEqual(body.map((c) => c.textContent), suggest ? ['Sửa cách viết', 'Nội dung mới'] : ['Sửa cách viết']);
    if (expected) assert.deepEqual(parts.at(-1).children.map((c) => c.textContent), expected);
    assert.equal(parts.some((c) => c.className.startsWith('ai-suggest__evidence')), Boolean(expected));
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

test('ô ngày chỉ cảnh báo, không có nút Áp dụng (gán chuỗi sai định dạng làm trống ô)', (t) => {
  const el = suggestionControl(t, '2020-01-01');
  el.type = 'date';
  const { controls, snapshot, partial } = collectControls([el]);
  assert.equal(ai.showSuggestions([{ ...suggestion, suggested_value: '01/01/2020' }], controls, undefined, snapshot, partial), 1);
  const [, text, ...actions] = el.aiSuggestion.children;
  assert.equal(text.children[0].textContent, 'Cần xem lại');
  assert.deepEqual(actions.map((action) => action.textContent), ['Bỏ qua']);
});

function loadAiPage(t, authRequest, fetchMyCitizenProfile = async () => null) {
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
    'ai-check-status', 'btn-submit-label', 'submission-form', 'ai-pending-modal', 'ai-pending-count',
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
  const typed = { value: 'Ghi chú' };
  const page = runInNewContext(`
    let aiRun = 0;
    let lastAiChecked = '';
    let currentFormSchema = null;
    let activePublishedTemplate = null;
    ${render}
    ${aiUi}
    ({ renderSchemaForm, runAiCheck, openAiPendingModal, submitIgnoringAi, clearFieldErrors })
  `, {
    document, AbortController, setTimeout, clearTimeout, handleSubmitProcedure,
    aiCheckApi: Promise.resolve({
      clearSuggestions() {},
      collectCheckFields: () => ({ ...collectControls([control('note', typed.value)]), omitted: typed.omitted ?? 2 }),
      profilePayload: ai.profilePayload,
      showSuggestions,
      summarizeCheckStatus: ai.summarizeCheckStatus,
      pendingSuggestions: () => []
    }),
    publishedRenderer: Promise.resolve({ profileValues: (profile) => ({ 'profile.full_name': profile.full_name }) }),
    applicationApi: Promise.resolve({ authRequest, fetchMyCitizenProfile }),
    enhanceStepCards() {},
    stepCards: () => [],
    createSchemaField() {},
    updateSectionCounters() {},
    openAllSteps() {}
  });
  return { page, elements, document, listeners, showSuggestions, handleSubmitProcedure, typed };
}

test('kết quả rỗng có unchecked_keys từ BE hiện cảnh báo kiểm tra lại', async (t) => {
  const { page, elements, showSuggestions } = loadAiPage(t, async () => ({
    ok: true,
    json: async () => ({ data: { results: [], unchecked_keys: ['note'] } })
  }));
  showSuggestions.mock.mockImplementation(() => 0);
  page.renderSchemaForm({ sections: [{ key: 'first', title: 'Thông tin' }], fields: [] });
  await page.runAiCheck();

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
  await page.runAiCheck();

  const status = elements.get('ai-check-status');
  assert.ok(status.classList.contains('text-amber-800'));
  assert.match(status.textContent, /kiểm tra lại/);
  assert.doesNotMatch(status.textContent, /chưa thấy điểm cần sửa/);
});

for (const [name, fetchProfile, expected] of [
  ['lấy được hồ sơ thì gửi kèm profile', async () => ({ full_name: 'Nguyễn Văn A' }), { full_name: 'Nguyễn Văn A' }],
  ['lỗi lấy hồ sơ thì vẫn gọi API, không có khóa profile', async () => { throw new Error('mạng'); }, undefined]
]) {
  test(`kiểm tra AI: ${name}`, async (t) => {
    const authRequest = t.mock.fn(async () => ({
      ok: true,
      json: async () => ({ data: { results: [], law_search: 'unavailable' } })
    }));
    const { page, elements, showSuggestions } = loadAiPage(t, authRequest, fetchProfile);
    page.renderSchemaForm({ sections: [{ key: 'first', title: 'Thông tin' }], fields: [] });
    await page.runAiCheck();

    assert.equal(authRequest.mock.callCount(), 1);
    const { body } = authRequest.mock.calls[0].arguments[1];
    assert.equal(Object.hasOwn(body, 'profile'), expected !== undefined);
    assert.deepEqual(body.profile, expected);
    assert.match(elements.get('ai-check-status').textContent, /Còn 2 ô chưa kiểm tra/);
  });
}

for (const [code, expected] of [
  ['QUESTION_EXCEEDS_BUDGET', /Nội dung biểu mẫu quá dài <b>/],
  ['VALIDATION_ERROR', /Chưa kiểm tra được bằng AI/]
]) {
  test(`kiểm tra AI: 422 ${code}`, async (t) => {
    const { page, elements, showSuggestions } = loadAiPage(t, async () => ({
      ok: false,
      status: 422,
      json: async () => ({ error: { code, message: 'Nội dung biểu mẫu quá dài <b>' } })
    }));
    page.renderSchemaForm({ sections: [{ key: 'first', title: 'Thông tin' }], fields: [] });
    await page.runAiCheck();

    const status = elements.get('ai-check-status');
    assert.match(status.textContent, expected);
    assert.ok(status.classList.contains('text-amber-800'));
    assert.equal(showSuggestions.mock.callCount(), 0);
    assert.equal(elements.get('btn-submit-form').disabled, false);
  });
}

test('đổi mẫu khi đang chờ AI: bỏ phản hồi cũ và giữ trạng thái của lượt mới', async (t) => {
  const requests = [0, 1].map(() => ({ started: Promise.withResolvers(), reply: Promise.withResolvers() }));
  const { page, elements, showSuggestions } = loadAiPage(t, t.mock.fn((_url, { body }) => {
    const request = requests[body.procedure_code === 'first' ? 0 : 1];
    request.started.resolve();
    return request.reply.promise;
  }));
  const schema = { sections: [{ key: 'first', title: 'Thông tin' }], fields: [] };
  const button = elements.get('btn-submit-form');
  const status = elements.get('ai-check-status');
  page.renderSchemaForm({ ...schema, procedure_code: 'first' });
  const oldCheck = page.runAiCheck();
  await requests[0].started.promise;
  page.renderSchemaForm({ ...schema, procedure_code: 'second' });
  assert.equal(button.disabled, false);
  const currentCheck = page.runAiCheck();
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

test('bấm Tạo hồ sơ: có đề xuất thì dừng và mở hộp thoại; không đổi gì thì lần sau tạo luôn; sửa ô thì kiểm tra lại', async (t) => {
  const authRequest = t.mock.fn(async () => ({ ok: true, json: async () => ({ data: { results: [suggestion] } }) }));
  const { page, elements, typed } = loadAiPage(t, authRequest);
  page.renderSchemaForm({ sections: [{ key: 'first', title: 'Thông tin' }], fields: [] });
  assert.equal(await page.runAiCheck(), false);
  assert.ok(!elements.get('ai-pending-modal').classList.contains('hidden'));
  assert.equal(await page.runAiCheck(), true);
  assert.equal(authRequest.mock.callCount(), 1);
  typed.value = 'đã sửa';
  assert.equal(await page.runAiCheck(), false);
  assert.equal(authRequest.mock.callCount(), 2);
});

for (const [name, reply, first] of [
  ['AI thấy ổn thì tạo luôn', async () => ({ ok: true, json: async () => ({ data: { results: [] } }) }), true],
  ['AI lỗi thì báo, bấm lần nữa mới tạo', async () => { throw new Error('mạng'); }, false]
]) {
  test(`bấm Tạo hồ sơ: ${name}`, async (t) => {
    const { page, elements, showSuggestions, typed } = loadAiPage(t, reply);
    showSuggestions.mock.mockImplementation(() => 0);
    // omitted = 0 để lượt kiểm tra được coi là đầy đủ
    typed.omitted = 0;
    page.renderSchemaForm({ sections: [{ key: 'first', title: 'Thông tin' }], fields: [] });
    assert.equal(await page.runAiCheck(), first);
    assert.equal(elements.get('btn-submit-form').disabled, false);
    if (!first) {
      assert.match(elements.get('ai-check-status').textContent, /lần nữa/);
      assert.equal(await page.runAiCheck(), true);
    }
  });
}

test('bấm Tạo hồ sơ xóa lỗi cũ của ô trước khi trình duyệt kiểm tra, để lượt bấm nào cũng tới được AI', (t) => {
  const { page, elements } = loadAiPage(t);
  const field = { setCustomValidity: t.mock.fn() };
  elements.get('submission-form').elements = [field, {}];
  page.clearFieldErrors();
  assert.equal(field.setCustomValidity.mock.calls[0].arguments[0], '');
  const html = readFileSync(new URL('../AI_Legal/src/pages/application-submission.html', import.meta.url), 'utf8');
  assert.match(html, /id="btn-submit-form" onclick="clearFieldErrors\(\)"/);
});

test('trang gọi AI khi bấm Tạo hồ sơ và có thêm nút Kiểm tra bằng AI riêng', () => {
  const html = readFileSync(new URL('../AI_Legal/src/pages/application-submission.html', import.meta.url), 'utf8');
  assert.ok(html.includes('if (!skipAiConfirm && !(await runAiCheck())) return;'));
  assert.match(html, /id="btn-ai-check" onclick="handleAiCheck\(\)"/);
});

async function autofill(sectionKey, names, profile) {
  const html = readFileSync(new URL('../AI_Legal/src/pages/application-submission.html', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
  const start = html.indexOf('async function fillFromCitizenProfile()');
  const source = html.slice(start, html.indexOf('function clearPersonalFields()', start));
  const fields = new Map(names.map((name) => [`field-${name}`, { value: '', dataset: {}, tagName: 'INPUT' }]));
  const run = runInNewContext(`${source}; fillFromCitizenProfile`, {
    currentFormSchema: { sections: [{ key: sectionKey }] },
    document: { getElementById: (id) => fields.get(id) },
    applicationApi: Promise.resolve({ fetchMyCitizenProfile: async () => profile, fetchCurrentUser: async () => ({ email: 'a@b.vn' }) }),
    updateApplicationSummary() {}, updateApplicationProgress() {}
  });
  await run();
  return (name) => fields.get(`field-${name}`);
}

const citizen = { full_name: 'Nguyễn Văn A', id_number: '001095012345', permanent_address: { detail: 'Tổ 1', province: 'Đà Nẵng' } };

test('tự điền người làm đơn: applicant_ bị khóa, ô người viết đơn được điền nhưng sửa được', async () => {
  const get = await autofill('applicant', ['applicant_name', 'applicant_id_number', 'declarer_signature_name'], citizen);
  assert.equal(get('applicant_id_number').value, '001095012345');
  assert.ok(get('applicant_id_number').readOnly);
  assert.equal(get('declarer_signature_name').value, 'NGUYỄN VĂN A'); // họ tên in hoa như ô người làm đơn
  assert.ok(!get('declarer_signature_name').readOnly);
});

for (const [section, other] of [['authorizer', 'authorized_person'], ['lessor', 'lessee']]) {
  test(`tự điền bên ở khối đầu (${section}), cho sửa, không đụng bên còn lại`, async () => {
    const get = await autofill(section, [`${section}_name`, `${section}_id_number`, `${section}_permanent_address`, `${section}_phone`, `${other}_id_number`], citizen);
    assert.equal(get(`${section}_id_number`).value, '001095012345');
    assert.equal(get(`${section}_permanent_address`).value, 'Tổ 1, Đà Nẵng');
    assert.ok(!get(`${section}_id_number`).readOnly);
    assert.equal(get(`${section}_phone`).value, '');
    assert.equal(get(`${other}_id_number`).value, '');
  });
}

test('ô văn bản dài tự giãn theo nội dung, không có thanh cuộn', () => {
  const html = readFileSync(new URL('../AI_Legal/src/pages/application-submission.html', import.meta.url), 'utf8');
  assert.match(html, /@supports \(field-sizing:content\)\{#submission-form textarea\{field-sizing:content;[^}]*height:auto;[^}]*overflow:hidden/);
  assert.doesNotMatch(html, /textarea\{height:\d/); // chiều cao cố định cũ làm chữ bị che
  assert.doesNotMatch(html, /\$="-help"\]\{display:block\}/); // chữ hướng dẫn mờ dưới ô không hiện nữa
});

test('ô gõ chữ để trống cho người dùng tự nhập: không chữ gợi ý, không điền sẵn mặc định', () => {
  const html = readFileSync(new URL('../AI_Legal/src/pages/application-submission.html', import.meta.url), 'utf8');
  const start = html.indexOf('function createSchemaField(');
  const source = html.slice(start, html.indexOf('return wrapper;', start));
  assert.ok(!source.includes('control.placeholder'));
  assert.ok(source.includes("if (field.default_value != null && control.tagName === 'SELECT') control.value"));
});
