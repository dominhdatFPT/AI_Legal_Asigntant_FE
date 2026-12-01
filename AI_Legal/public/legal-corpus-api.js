import { api } from '/admin-api.js';

const docs = '/api/rag/documents';
const imports = '/api/rag/imports';
const relations = '/api/rag/relations';
const schedules = '/api/rag/schedules';
const consolidations = '/api/rag/consolidations';
const url = (id) => `${docs}/${encodeURIComponent(id)}`;
const importUrl = (id) => `${imports}/${encodeURIComponent(id)}`;
const relationUrl = (id) => `${relations}/${encodeURIComponent(id)}`;
const scheduleUrl = (id) => `${schedules}/${encodeURIComponent(id)}`;
// Cookie sessions: the backend rejects writes without this header (CSRF guard).
const browserHeaders = { 'X-Requested-With': 'XMLHttpRequest' };
const write = (method, path, body, headers) =>
  api(path, { method, body, headers: { ...browserHeaders, ...headers }, quiet: true });
const send = (path, body, headers) => write('POST', path, body, headers);
const query = (filters) => new URLSearchParams(Object.entries(filters).filter(([, value]) => value !== '' && value != null));
const optional = (name, value) => (value ? { [name]: value } : {});

// One key per user action: resending it after a timeout or double click reuses the first job.
export const newIdempotencyKey = () => globalThis.crypto.randomUUID();

export const listDocuments = (filters) => api(`${docs}?${query(filters)}`, { quiet: true });
export const listLogs = (filters) => api(`${docs}/logs?${query(filters)}`, { quiet: true });
export const getDocument = (id, { includeBaseVersion = false, includeContent = false } = {}) =>
  api(includeBaseVersion ? `${url(id)}?include_base_version=true`
    : includeContent ? `${url(id)}?include_content=true` : url(id), { quiet: true });
// Xóa hẳn văn bản ở mọi trạng thái (trừ đang xử lý) khỏi database; không hoàn tác được.
export const deleteDocument = (id) => write('DELETE', url(id));
export const approve = (id, key) => send(url(id) + '/approve', undefined, optional('Idempotency-Key', key));
export const preview = (body) => send(docs + '/preview', body);
export const createDraft = (body) => send(docs, body);
export const previewReplace = (id, body) => send(url(id) + '/replace/preview', body);
export const replace = (id, body, version, key) =>
  send(url(id) + '/replace', body, { 'If-Match': version, ...optional('Idempotency-Key', key) });
export const updateMetadata = (id, fields, version) => write('PATCH', url(id), fields, optional('If-Match', version));
export const listRevisions = (id) => api(url(id) + '/revisions', { quiet: true });
export const restoreRevision = (id, revisionId, version, key) =>
  send(`${url(id)}/revisions/${encodeURIComponent(revisionId)}/restore`, undefined, {
    ...optional('If-Match', version),
    ...optional('Idempotency-Key', key)
  });
export const upload = (file) => {
  const body = new FormData();
  body.append('file', file);
  return send(imports, body);
};
export const correct = (id, content, version) => write('PATCH', importUrl(id), { content }, optional('If-Match', version));
export const importDiff = (id, target, { change = '', page = 1, pageSize = 50 } = {}) =>
  api(`${importUrl(id)}/diff?${query({ target_document_id: target, change, page, page_size: pageSize })}`, { quiet: true });
export const importPlan = (id, target) => api(`${importUrl(id)}/plan?${query({ target_document_id: target })}`, { quiet: true });
export const decideUnits = (id, target, decisions, { baseVersion, importVersion } = {}) => send(
  importUrl(id) + '/unit-decisions',
  {
    target_document_id: target,
    decisions: Object.entries(decisions).map(([path, decision]) => ({ path, decision })),
    ...(baseVersion ? { base_version: baseVersion } : {}),
    ...(importVersion ? { import_version: importVersion } : {})
  },
  optional('If-Match', baseVersion)
);

// GĐ3b: Document relations, scheduled activations, and consolidations (VBHN)
export const listRelations = (filters = {}) => {
  const qs = query(filters).toString();
  return api(qs ? `${relations}?${qs}` : relations, { quiet: true });
};
export const createRelation = (body) => send(relations, body);
export const publishRelation = (id) => send(`${relationUrl(id)}/publish`);
export const deleteRelation = (id) => write('DELETE', relationUrl(id));
export const amendRelation = (id, body) => send(`${relationUrl(id)}/amend`, body);

export const listSchedules = (filters = {}) => {
  const qs = query(filters).toString();
  return api(qs ? `${schedules}?${qs}` : schedules, { quiet: true });
};
export const createSchedule = (body) => send(schedules, body);
export const cancelSchedule = (id, reason) =>
  send(`${scheduleUrl(id)}/cancel`, reason ? { reason } : undefined);

export const listConsolidations = (filters = {}) => {
  const qs = query(filters).toString();
  return api(qs ? `${consolidations}?${qs}` : consolidations, { quiet: true });
};
export const createConsolidation = (body) => send(consolidations, body);

// Tra cứu tên hiển thị quản trị viên cho Nhật ký nạp & Lịch sử phiên bản (qua Gateway /api/users).
export const listAdminUsers = () => api('/api/users?role=admin&page=1&page_size=100', { quiet: true });
export const getUser = (id) => api(`/api/users/${encodeURIComponent(id)}`, { quiet: true });
