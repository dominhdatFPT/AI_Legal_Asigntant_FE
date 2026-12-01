import assert from 'node:assert/strict';
import fs from 'node:fs';
import { register } from 'node:module';
import path from 'node:path';
import { beforeEach, test } from 'node:test';
import { fileURLToPath } from 'node:url';

// Browser modules import '/admin-api.js' by absolute URL; resolve it to a recorder instead.
const fake = 'export const api = (path, options) => { globalThis.__apiCalls.push([path, options]); return Promise.resolve(globalThis.__apiResult); };';
register('data:text/javascript,' + encodeURIComponent(`
export async function resolve(specifier, context, next) {
  if (specifier === '/admin-api.js') return { url: 'data:text/javascript,' + ${JSON.stringify(encodeURIComponent(fake))}, shortCircuit: true };
  return next(specifier, context);
}`));

globalThis.__apiCalls = [];
const corpus = await import('../AI_Legal/public/legal-corpus-api.js');
const view = await import('../AI_Legal/public/legal-diff-view.js');
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '../AI_Legal');
const DOC = '11111111-1111-4111-8111-111111111111';
const IMP = '22222222-2222-4222-8222-222222222222';
const REV = '33333333-3333-4333-8333-333333333333';

beforeEach(() => { globalThis.__apiCalls = []; globalThis.__apiResult = { ok: true }; });
const last = () => globalThis.__apiCalls.at(-1);
const csrf = { 'X-Requested-With': 'XMLHttpRequest' };

test('upload sends FormData with the file and the CSRF header', async () => {
  const file = new File(['Điều 1. A'], 'luat.txt', { type: 'text/plain' });
  await corpus.upload(file);
  const [url, options] = last();
  assert.equal(url, '/api/rag/imports');
  assert.equal(options.method, 'POST');
  assert.ok(options.body instanceof FormData);
  assert.equal(options.body.get('file').name, 'luat.txt');
  assert.deepEqual(options.headers, csrf);
});

test('replace sends If-Match and Idempotency-Key; approve sends the key only when given', async () => {
  await corpus.replace(DOC, { import_id: IMP }, 'base-1', 'key-1');
  assert.deepEqual(last(), [`/api/rag/documents/${DOC}/replace`, { method: 'POST', body: { import_id: IMP },
    headers: { ...csrf, 'If-Match': 'base-1', 'Idempotency-Key': 'key-1' }, quiet: true }]);
  await corpus.approve(DOC, 'key-2');
  assert.deepEqual(last()[1].headers, { ...csrf, 'Idempotency-Key': 'key-2' });
  await corpus.approve(DOC);
  assert.deepEqual(last()[1].headers, csrf);
  assert.match(corpus.newIdempotencyKey(), /^[0-9a-f-]{36}$/);
  assert.notEqual(corpus.newIdempotencyKey(), corpus.newIdempotencyKey());
});

test('metadata and import corrections use PATCH with the CSRF header', async () => {
  await corpus.updateMetadata(DOC, { title: 'Mới' }, 'base-2');
  assert.deepEqual(last(), [`/api/rag/documents/${DOC}`, { method: 'PATCH', body: { title: 'Mới' },
    headers: { ...csrf, 'If-Match': 'base-2' }, quiet: true }]);
  await corpus.updateMetadata(DOC, { short_name: null });
  assert.deepEqual(last()[1].headers, csrf);
  await corpus.correct(IMP, 'Điều 1. B', 'ver-1');
  assert.deepEqual(last(), [`/api/rag/imports/${IMP}`, { method: 'PATCH', body: { content: 'Điều 1. B' },
    headers: { ...csrf, 'If-Match': 'ver-1' }, quiet: true }]);
});

test('deleteDocument sends DELETE with the CSRF header', async () => {
  await corpus.deleteDocument(DOC);
  assert.deepEqual(last(), [`/api/rag/documents/${DOC}`, { method: 'DELETE', body: undefined, headers: csrf, quiet: true }]);
});

test('diff, plan and unit decisions target the chosen document', async () => {
  await corpus.importDiff(IMP, DOC, { change: 'removed', page: 2 });
  assert.equal(last()[0], `/api/rag/imports/${IMP}/diff?target_document_id=${DOC}&change=removed&page=2&page_size=50`);
  await corpus.importDiff(IMP, DOC);
  assert.equal(last()[0], `/api/rag/imports/${IMP}/diff?target_document_id=${DOC}&page=1&page_size=50`);
  await corpus.importPlan(IMP, DOC);
  assert.deepEqual(last(), [`/api/rag/imports/${IMP}/plan?target_document_id=${DOC}`, { quiet: true }]);
  await corpus.decideUnits(IMP, DOC, { 'd:2': 'keep_old', 'd:5/k:1': 'repeal' }, { baseVersion: 'base-9', importVersion: 'imp-9' });
  assert.deepEqual(last(), [`/api/rag/imports/${IMP}/unit-decisions`, { method: 'POST',
    headers: { ...csrf, 'If-Match': 'base-9' }, quiet: true,
    body: { target_document_id: DOC, decisions: [{ path: 'd:2', decision: 'keep_old' }, { path: 'd:5/k:1', decision: 'repeal' }],
      base_version: 'base-9', import_version: 'imp-9' } }]);
});

test('revision history and restore with If-Match and Idempotency-Key', async () => {
  await corpus.listRevisions(DOC);
  assert.deepEqual(last(), [`/api/rag/documents/${DOC}/revisions`, { quiet: true }]);
  await corpus.restoreRevision(DOC, REV, 'base-3', 'key-r1');
  assert.deepEqual(last(), [`/api/rag/documents/${DOC}/revisions/${REV}/restore`, { method: 'POST', body: undefined,
    headers: { ...csrf, 'If-Match': 'base-3', 'Idempotency-Key': 'key-r1' }, quiet: true }]);
});

test('list filters drop empty values and ids are URL-encoded', async () => {
  await corpus.listDocuments({ page: 1, status: '', doc_type: 'luat' });
  assert.equal(last()[0], '/api/rag/documents?page=1&doc_type=luat');
  await corpus.getDocument('a/b');
  assert.equal(last()[0], '/api/rag/documents/a%2Fb');
  await corpus.getDocument(DOC, { includeBaseVersion: true });
  assert.equal(last()[0], `/api/rag/documents/${DOC}?include_base_version=true`);
  await corpus.getDocument(DOC, { includeContent: true });
  assert.equal(last()[0], `/api/rag/documents/${DOC}?include_content=true`);
});

test('dual diff view helpers', () => {
  assert.equal(view.pathLabel('d:12/k:2/p:a'), 'Điều 12 · Khoản 2 · Điểm a');
  assert.equal(view.pathLabel('ch:II/m:1'), 'Chương II · Mục 1');
  assert.equal(view.legalLine({ added: 1, modified: 3, removed: 0, renumbered: 1, unchanged: 90, high_risk_count: 2 }),
    'Pháp lý: 3 sửa · 1 thêm · 0 thiếu · 1 đổi số · 90 giữ nguyên · ⚠ 2 rủi ro cao');
  assert.equal(view.vectorLine({ embed_chunk_count: 2, reused_chunk_count: 98, removed_chunk_count: 2, est_tokens: 4100, batch_count: 1 }),
    `Vector: 2 đoạn tạo mới · 98 dùng lại · 2 gỡ · ≈ ${(4100).toLocaleString('vi-VN')} token · 1 lô`);
  assert.equal(view.itemTitle({ change: 'renumbered', old_path: 'd:12', new_path: 'd:13' }), 'Đổi số: Điều 12 → Điều 13');
  assert.equal(view.itemTitle({ change: 'removed', old_path: 'd:2', new_path: null }), 'Thiếu trong bản tải lên: Điều 2');
  const plan = { pending_decisions: [{ path: 'd:2' }], blocking_issues: [], cancelled: false, same_content: false };
  assert.equal(view.canPublish(plan), false);
  assert.match(view.blockingReason(plan), /Còn 1 Điều\/Khoản thiếu/);
  assert.equal(view.canPublish({ ...plan, pending_decisions: [] }), true);
  assert.equal(view.canPublish({ ...plan, pending_decisions: [], blocking_issues: ['Ghép bản cũ tạo đường dẫn trùng'] }), false);
  assert.equal(view.blockingReason({ ...plan, pending_decisions: [], blocking_issues: ['Ghép bản cũ tạo đường dẫn trùng'] }),
    'Ghép bản cũ tạo đường dẫn trùng');
  assert.equal(view.canPublish({ ...plan, pending_decisions: [], cancelled: true }), false);
  assert.equal(view.restoreMessage({ execution: 'completed', revision_no: 1, chunk_count: 5, embedded_chunk_count: 0, reused_chunk_count: 5 }),
    'Đã khôi phục phiên bản 1 · 5 đoạn · 0 lượt embedding · dùng lại 5 vector.');
  assert.match(view.restoreMessage({ execution: 'queued', revision_no: 2, missing_embed_count: 3 }), /xếp hàng khôi phục phiên bản #2.*3 vector mới/);
  assert.deepEqual(view.FILTERS.map(([, label]) => label), ['Tất cả', 'Sửa', 'Thêm', 'Thiếu', 'Đổi số', 'Giữ nguyên']);
  assert.deepEqual(view.DECISIONS.map(([value]) => value), ['repeal', 'keep_old', 'cancel']);
});

test('admin page wires the GĐ2 and GĐ3b controls without HTML injection', () => {
  const js = fs.readFileSync(path.join(root, 'public/admin-legal-documents.js'), 'utf8');
  const html = fs.readFileSync(path.join(root, 'src/pages/admin-legal-documents.html'), 'utf8');
  assert.doesNotMatch(js, /innerHTML|outerHTML|insertAdjacentHTML/);
  for (const id of ['legal-diff', 'legal-legal-bar', 'legal-vector-bar', 'legal-diff-filters', 'legal-diff-list',
    'legal-history', 'legal-history-list', 'legal-meta-form', 'legal-meta-short',
    'legal-relations-tab', 'legal-relations-panel', 'legal-legal-status', 'legal-related-targets',
    'legal-vbhn-fields', 'legal-valid-to', 'legal-law-family', 'legal-meta-valid-to',
    'legal-meta-law-family', 'legal-meta-legal-status', 'legal-view', 'legal-view-chunks', 'legal-view-close',
    'legal-page-status']) {
    assert.match(html, new RegExp(`id="${id}"`));
  }
  // Xóa hẳn văn bản: có nhãn nhật ký và bắt nhập lại số hiệu trước khi xóa văn bản đã duyệt.
  assert.match(js, /document_deleted: 'Xóa văn bản'/);
  assert.match(js, /corpus\.deleteDocument\(/);
  assert.match(js, /window\.prompt\(/);
  // The close button is never disabled, so an admin can leave while a job is polled in the background.
  assert.match(js, /el\.id !== 'legal-close'/);
  assert.doesNotMatch(js, /addEventListener\('cancel'/);
});

test('GĐ3b relations, schedules, and consolidations API helpers send correct routes and CSRF header', async () => {
  await corpus.listRelations({ document_id: DOC, status: '' });
  assert.equal(last()[0], `/api/rag/relations?document_id=${DOC}`);

  await corpus.createRelation({ source_document_id: DOC, target_document_ids: [REV], relation_type: 'amends', publish: true });
  assert.deepEqual(last(), ['/api/rag/relations', {
    method: 'POST',
    body: { source_document_id: DOC, target_document_ids: [REV], relation_type: 'amends', publish: true },
    headers: csrf,
    quiet: true,
  }]);

  await corpus.publishRelation(REV);
  assert.equal(last()[0], `/api/rag/relations/${REV}/publish`);
  assert.equal(last()[1].method, 'POST');
  assert.deepEqual(last()[1].headers, csrf);

  await corpus.deleteRelation(REV);
  assert.equal(last()[0], `/api/rag/relations/${REV}`);
  assert.equal(last()[1].method, 'DELETE');
  assert.deepEqual(last()[1].headers, csrf);

  await corpus.amendRelation(REV, { reason: 'Đính chính ngày hiệu lực', effective_date: '2026-01-01' });
  assert.equal(last()[0], `/api/rag/relations/${REV}/amend`);
  assert.equal(last()[1].method, 'POST');

  await corpus.listSchedules({ status: 'pending' });
  assert.equal(last()[0], '/api/rag/schedules?status=pending');

  await corpus.createSchedule({ document_id: DOC, revision_id: REV, activate_on: '2026-07-01' });
  assert.equal(last()[0], '/api/rag/schedules');
  assert.equal(last()[1].method, 'POST');

  await corpus.cancelSchedule(REV, 'Hủy lịch');
  assert.equal(last()[0], `/api/rag/schedules/${REV}/cancel`);
  assert.deepEqual(last()[1].body, { reason: 'Hủy lịch' });

  await corpus.listConsolidations();
  assert.equal(last()[0], '/api/rag/consolidations');

  await corpus.createConsolidation({ document_id: DOC, source_kind: 'official_vbhn', source_document_ids: [REV] });
  assert.equal(last()[0], '/api/rag/consolidations');
  assert.equal(last()[1].method, 'POST');
});

test('admin actor lookup helpers query /api/users safely in quiet mode', async () => {
  await corpus.listAdminUsers();
  assert.deepEqual(last(), ['/api/users?role=admin&page=1&page_size=100', { quiet: true }]);
  await corpus.getUser(DOC);
  assert.deepEqual(last(), [`/api/users/${DOC}`, { quiet: true }]);
  await corpus.getUser('a/b');
  assert.deepEqual(last(), ['/api/users/a%2Fb', { quiet: true }]);
});
