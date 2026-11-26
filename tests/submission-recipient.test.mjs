import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { citizenFormContent } from '../AI_Legal/public/submission-recipient.mjs';

test('the shared application page has no hardcoded recipient controls', () => {
  const html = readFileSync(new URL('../AI_Legal/src/pages/application-submission.html', import.meta.url), 'utf8');
  assert.doesNotMatch(html, /sel-city|sel-district|recipient-location-fields|sum-office|Chọn địa phương dự kiến nộp hồ sơ/);
});

test('citizen content drops recipient fields and empty sections while preserving source bindings', () => {
  const legacyAgency = { key: 'office', word_key: 'office', label: 'Cơ quan tiếp nhận', required: true };
  const recipient = { key: 'recipient', word_key: 'recipient_unit', label: 'Đơn vị tiếp nhận', required: true };
  const signer = { key: 'recipient', word_key: 'requester_signer', label: 'Người đại diện ký thay', required: false };
  const archive = { key: 'authority', word_key: 'receiving_authority', label: 'Cơ quan / địa điểm lưu văn bản', required: true };
  const address = { key: 'province', word_key: 'province', label: 'Tỉnh / Thành phố', required: true };
  const person = { key: 'recipient', label: 'Người nhận kết quả', required: true };
  const content = {
    sections: [
      { id: 'receiving', title: 'Cơ quan tiếp nhận', blocks: [
        { block_key: 'receiving_agency', fields: [legacyAgency] }
      ] },
      { id: 'signing', title: 'Nơi nhận và ký đơn', blocks: [
        { instance_id: 'main', fields: [recipient, signer, archive, address] },
        { block_key: 'repeat_group', instance_id: 'people', fields: [person] }
      ] }
    ],
    repeat_groups: [
      { key: 'people', fields: [person, legacyAgency] },
      { key: 'offices', fields: [recipient] }
    ]
  };
  const original = structuredClone(content);
  const filtered = citizenFormContent(content);

  assert.deepEqual(filtered.sections.map(({ id, title }) => ({ id, title })), [
    { id: 'signing', title: 'Ngày lập đơn và người ký' }
  ]);
  assert.deepEqual(filtered.sections[0].blocks.map(({ fields }) => fields), [[signer, archive, address]]);
  assert.deepEqual(filtered.repeat_groups, [{ key: 'people', fields: [person] }]);
  assert.deepEqual(content, original);
});

test('recipient-dependent fields become optional and repeat groups remain available', async () => {
  const root = new URL('../AI_Legal/public/', import.meta.url);
  const source = readFileSync(new URL('form-blocks.js', root), 'utf8')
    .replace("'/field-rules.js'", JSON.stringify(new URL('field-rules.js', root).href));
  const { checkCitizenValues } = await import(`data:text/javascript,${encodeURIComponent(source)}`);
  const legacy = { field: 'agency.office', equals: 'A' };
  const person = { field: 'main.kind', equals: 'person' };
  const organization = { field: 'main.kind', equals: 'organization' };
  const row = { key: 'name', label: 'Tên', type: 'text', required: true };
  const content = {
    sections: [
      { id: 'receiving', blocks: [
        { instance_id: 'agency', fields: [{ key: 'office', label: 'Cơ quan tiếp nhận' }] }
      ] },
      { id: 'main', blocks: [{ instance_id: 'main', fields: [
        { key: 'kind', type: 'select', required: true },
        { ...row, key: 'person', condition: person },
        { ...row, key: 'organization', condition: organization },
        { ...row, key: 'note', condition: legacy },
        { ...row, key: 'detail', condition: { field: 'main.organization', equals: 'old' } }
      ] }] }
    ],
    repeat_groups: [
      { key: 'contacts', condition: legacy, fields: [row] },
      { key: 'members', condition: organization, fields: [row] }
    ]
  };
  const original = structuredClone(content);
  const filtered = citizenFormContent(content);
  const fields = filtered.sections[0].blocks[0].fields;
  assert.deepEqual(filtered.sections.map(({ id }) => id), ['main']);
  assert.deepEqual(fields[1].condition, person);
  assert.equal(fields[3].condition, undefined);
  assert.equal(fields[3].required, false);
  assert.equal(filtered.repeat_groups[0].condition, undefined);
  assert.deepEqual(filtered.repeat_groups[1].condition, organization);

  const state = checkCitizenValues(filtered, { 'main.kind': 'person', 'main.person': 'An', 'main.organization': 'old' });
  assert.deepEqual(state.errors, {});
  assert.deepEqual(state.values, { 'main.kind': 'person', 'main.person': 'An', 'main.note': '' });
  assert.deepEqual([...state.visibleGroups], ['contacts']);
  assert.deepEqual(content, original);
});
