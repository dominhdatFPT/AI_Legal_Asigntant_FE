// Gọi API report + thông báo theo tài liệu thiết kế (PHẦN 10, qua Gateway: /api/reports, /api/admin/reports,
// /api/admin/broadcasts, /api/notifications).
import { authRequest } from '/auth-api.js';
import { withQuery } from '/api-query.mjs';
export { withQuery };

const toError = (status, payload) => {
  const error = payload?.error || {};
  let message = error.message;
  let details = error.details;
  if (Array.isArray(payload?.detail)) {
    const normalized = payload.detail.map((d) => {
      if (d?.loc && d?.msg) {
        const field = String(d.loc[d.loc.length - 1]);
        const fieldName = field === 'title' ? 'Tiêu đề' : field === 'content' ? 'Nội dung' : field;
        const msg = (d.type === 'string_too_short' && d.ctx?.min_length)
          ? `${fieldName} phải có ít nhất ${d.ctx.min_length} ký tự.`
          : `${fieldName}: ${d.msg}`;
        return { field, message: msg };
      }
      return { field: 'request', message: d?.msg || d?.message || JSON.stringify(d) };
    });
    details ||= normalized;
    if (!message) message = normalized.map((d) => d.message).join('; ');
  } else if (!message && typeof payload?.detail === 'string') {
    message = payload.detail;
  }
  return Object.assign(new Error(message || 'Không kết nối được máy chủ.'), {
    code: error.code || `backend/http-${status}`, status, backendMessage: message || error.message, details
  });
};

// Gọi API thật, không dự phòng. quiet: không bật toast "Báo lỗi" toàn cục cho các lỗi đã được xử lý tại chỗ.
export async function apiRequest(method, path, body) {
  const response = await authRequest(path, { method, body, quiet: true });
  const payload = await response.json().catch(() => null);
  if (!response.ok || payload?.error) throw toError(response.status, payload);
  return payload?.data;
}

const paged = async (path, params = {}) => {
  const page = Number(params.page || 1);
  const size = Number(params.page_size || params.limit || 20);
  const { page_size, limit, offset, page: ignoredPage, ...rest } = params;
  const data = await apiRequest('GET', withQuery(path, { ...rest, page, page_size: size }));
  return {
    ...data,
    pagination: data?.pagination || {
      page,
      page_size: size,
      total: data?.total ?? 0,
      total_pages: Math.max(1, Math.ceil((data?.total ?? 0) / size))
    }
  };
};

let summaryInFlight = null;
let summaryCache = null;
let summaryCachedAt = 0;
let pendingSeedSummary = null;
const SUMMARY_COALESCE_MS = 2000;

export const invalidateReportSummaryCache = () => {
  summaryCache = null;
  summaryCachedAt = 0;
  pendingSeedSummary = null;
};

export const seedReportSummaryCache = (data) => {
  if (!data || typeof data !== 'object') return;
  summaryCache = data;
  summaryCachedAt = Date.now();
};

export const setPendingReportSummary = (promise) => {
  if (!promise || typeof promise.then !== 'function') return;
  const wrapped = Promise.resolve(promise)
    .then((data) => {
      if (data && typeof data === 'object') seedReportSummaryCache(data);
      return data || null;
    })
    .catch(() => null)
    .finally(() => {
      if (pendingSeedSummary === wrapped) pendingSeedSummary = null;
    });
  pendingSeedSummary = wrapped;
};

if (typeof window !== 'undefined' && window.addEventListener) {
  window.addEventListener('ai-legal:session-ended', invalidateReportSummaryCache);
}

// ---------------------------------------------------------------- Endpoint theo PHẦN 10
export const fetchCatalog = (kind) => apiRequest('GET', withQuery('/api/reports/catalog', { kind }));
export const uploadAttachment = (file) => {
  const form = new FormData();
  form.append('file', file);
  return apiRequest('POST', '/api/reports/attachments', form);
};
export const createTicket = (body) => apiRequest('POST', '/api/reports/tickets', body);
export const createQuickError = (body) => apiRequest('POST', '/api/reports/quick-errors', body);
export const fetchMyReports = (params) => paged('/api/reports/mine', params);
export const fetchMyReport = (id) => apiRequest('GET', `/api/reports/${encodeURIComponent(id)}`);
export const cancelReport = async (id) => {
  const res = await apiRequest('POST', `/api/reports/${encodeURIComponent(id)}/cancel`, {});
  invalidateReportSummaryCache();
  return res;
};

export const fetchAdminReports = (params) => paged('/api/admin/reports', params);
export const fetchReportSummary = async ({ force = false } = {}) => {
  const now = Date.now();
  if (!force && summaryCache && (now - summaryCachedAt) < SUMMARY_COALESCE_MS) return summaryCache;
  if (!force && summaryInFlight) return summaryInFlight;
  if (!force && pendingSeedSummary) {
    const seeded = await pendingSeedSummary;
    if (seeded) return seeded;
    if (summaryCache && (Date.now() - summaryCachedAt) < SUMMARY_COALESCE_MS) return summaryCache;
    if (summaryInFlight) return summaryInFlight;
  }
  const req = apiRequest('GET', '/api/admin/reports/summary').then((data) => {
    summaryCache = data;
    summaryCachedAt = Date.now();
    return data;
  }).finally(() => {
    if (summaryInFlight === req) summaryInFlight = null;
  });
  summaryInFlight = req;
  return req;
};
export const fetchAdminReport = (id) => apiRequest('GET', `/api/admin/reports/${encodeURIComponent(id)}`);
export const actOnReport = async (id, action, body) => {
  const res = await apiRequest('POST', `/api/admin/reports/${encodeURIComponent(id)}/${action}`, body);
  invalidateReportSummaryCache();
  return res;
};

export async function openAttachment(path, fileName = 'attachment') {
  const response = await authRequest(path, { method: 'GET', quiet: true });
  if (!response.ok) {
    const payload = await response.json().catch(() => null);
    throw toError(response.status, payload);
  }
  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const opened = typeof window.open === 'function' ? window.open(url, '_blank') : null;
  if (opened) {
    try { opened.opener = null; } catch {}
  } else {
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.append(a);
    a.click();
    a.remove();
  }
  const revokeTimer = setTimeout(() => URL.revokeObjectURL(url), 60000);
  revokeTimer?.unref?.();
}

export const createBroadcast = (body) => apiRequest('POST', '/api/admin/broadcasts', body);
export const fetchBroadcasts = async (params = {}) => {
  const page = Number(params.page || 1);
  const size = Number(params.page_size || params.limit || 20);
  const { page_size, limit, offset, page: ignoredPage, ...rest } = params;
  const data = await apiRequest('GET', withQuery('/api/admin/broadcasts', { ...rest, page, page_size: size }));
  return {
    ...data,
    pagination: data?.pagination || {
      page,
      page_size: size,
      total: data?.total ?? 0,
      total_pages: Math.max(1, Math.ceil((data?.total ?? 0) / size))
    }
  };
};
