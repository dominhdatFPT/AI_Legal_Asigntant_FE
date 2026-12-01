
import { createSessionCoordinator } from '/session-coordinator.mjs';
import { withQuery } from '/api-query.mjs';

const LEGACY_SESSION_KEY = 'ai_legal_session'; // bản cũ lưu token trong localStorage
let configPromise;

const normalizeApiBase = (value) => {
  const base = (value || 'http://localhost:8080').replace(/\/+$/, '');
  // Older local app-config responses used port 80; the local gateway listens on 8080.
  // Keep explicitly configured ports and deployed/reverse-proxy URLs unchanged.
  return /^http:\/\/(localhost|127\.0\.0\.1|\[::1\])$/i.test(base) ? `${base}:8080` : base;
};

const API_BASE_CACHE_KEY = 'ai_legal_api_base';
export const getApiBaseUrl = () => {
  if (!configPromise) {
    // Trang qua sendUserPage/sendAdminPage có sẵn địa chỉ trong <head> → khỏi 1 lượt gọi /api/app-config.
    // Trang sendFile cũng nhớ tạm kết quả trong tab (sessionStorage) để không gọi lại khi chuyển trang.
    const inlined = globalThis.__API_BASE_URL__;
    let cachedBase = null;
    if (!inlined) {
      try { cachedBase = sessionStorage.getItem(API_BASE_CACHE_KEY); } catch {}
    }
    configPromise = typeof inlined === 'string' && inlined
      ? Promise.resolve(normalizeApiBase(inlined))
      : cachedBase
        ? Promise.resolve(normalizeApiBase(cachedBase))
        : fetch('/api/app-config', { cache: 'no-store' })
          .then((response) => (response.ok ? response.json() : {}))
          .then((config) => {
            const resolved = normalizeApiBase(config.apiBaseUrl);
            try { sessionStorage.setItem(API_BASE_CACHE_KEY, resolved); } catch {}
            return resolved;
          })
          .catch(() => 'http://localhost:8080');
  }
  return configPromise;
};

// Gọi ngầm trước API base URL để sẵn sàng ngay khi người dùng thao tác
getApiBaseUrl().catch(() => {});

const RETRYABLE_STATUSES = new Set([429, 502, 503, 504]);
const sleep = (ms, signal) => new Promise((resolve, reject) => {
  if (signal?.aborted) return reject(Object.assign(new Error('aborted'), { name: 'AbortError' }));
  const timer = setTimeout(resolve, ms);
  signal?.addEventListener('abort', () => {
    clearTimeout(timer);
    reject(Object.assign(new Error('aborted'), { name: 'AbortError' }));
  }, { once: true });
});

// Lỗi API → phát sự kiện 'ai-legal:api-error' để toast "Báo lỗi" (report-ui.js, thiết kế mục G3) gắn sẵn ngữ cảnh.
// Bỏ qua 401/403 (đăng nhập xử lý riêng) và 404 (nhiều luồng dùng 404 nghĩa là "chưa có", không phải lỗi).
const SILENT_STATUSES = new Set([401, 403, 404]);
const notifyApiError = (path, method, response, error) => {
  if (typeof window === 'undefined' || path.startsWith('/api/users/auth/')) return;
  if (response && (response.ok || SILENT_STATUSES.has(response.status))) return;
  const detail = {
    path, method, http_status: response?.status || 0,
    request_id: response?.headers?.get?.('X-Request-ID') || null,
    error_code: response ? `backend/http-${response.status}` : (error?.name === 'TimeoutError' ? 'backend/timeout' : 'backend/unreachable'),
    error_message: null
  };
  const emit = () => window.dispatchEvent(new CustomEvent('ai-legal:api-error', { detail }));
  if (!response) return emit();
  response.clone().json().then((payload) => {
    detail.error_code = payload?.error?.code || detail.error_code;
    detail.error_message = payload?.error?.message || null;
    detail.request_id ||= payload?.request_id || null;
  }).catch(() => {}).finally(emit);
};

// body: object → gửi JSON; FormData → gửi multipart (trình duyệt tự đặt Content-Type).
// Tự động retry có backoff + jitter cho các request GET khi gặp lỗi tạm thời (429, 502, 503, 504 hoặc lỗi mạng lúc cold-start).
// quiet: true → không bật toast "Báo lỗi" (lỗi đã được nơi gọi xử lý).
const request = async (path, { method = 'GET', body, headers = {}, signal, quiet = false, cache = 'no-store' } = {}) => {
  const baseUrl = await getApiBaseUrl();
  const upperMethod = String(method || 'GET').toUpperCase();
  const isIdempotent = upperMethod === 'GET' || upperMethod === 'HEAD';
  const maxAttempts = isIdempotent ? 3 : 1;
  const isJson = body !== undefined && !(body instanceof FormData);

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      const response = await fetch(`${baseUrl}${path}`, {
        method: upperMethod,
        credentials: 'include',
        headers: isJson ? { 'Content-Type': 'application/json', ...headers } : headers,
        body: isJson ? JSON.stringify(body) : body,
        signal,
        cache
      });
      if (attempt < maxAttempts && RETRYABLE_STATUSES.has(response.status)) {
        const retryAfter = Number(response.headers?.get?.('Retry-After'));
        const baseDelay = Number.isFinite(retryAfter) && retryAfter > 0
          ? Math.min(retryAfter * 1000, 4000)
          : 350 * (2 ** (attempt - 1));
        const jitter = Math.floor(Math.random() * 150);
        await sleep(baseDelay + jitter, signal);
        continue;
      }
      if (!quiet) notifyApiError(path, upperMethod, response);
      return response;
    } catch (error) {
      if (error?.name === 'AbortError') throw error; // người dùng chủ động huỷ, không phải lỗi mạng
      if (attempt < maxAttempts) {
        const delay = 350 * (2 ** (attempt - 1)) + Math.floor(Math.random() * 150);
        await sleep(delay, signal);
        continue;
      }
      if (!quiet) notifyApiError(path, upperMethod, null, error);
      throw Object.assign(new Error('backend-unreachable'), { code: 'backend/unreachable', baseUrl });
    }
  }
};

const apiError = (response, payload) => {
  const error = payload?.error || {};
  return Object.assign(new Error(error.message || 'backend-error'), {
    code: error.code || `backend/http-${response.status}`,
    status: response.status,
    backendMessage: error.message,
    details: error.details // 422: [{ field, message }] theo từng ô
  });
};

const readData = async (response) => {
  const payload = await response.json().catch(() => null);
  if (!response.ok || !payload?.data) throw apiError(response, payload);
  return payload.data;
};

const postJson = async (path, body) => readData(await request(path, { method: 'POST', body }));

const sessionCoordinator = createSessionCoordinator({
  send: async (rejectedJti) => {
    const path = withQuery('/api/users/auth/session', { rejected_jti: rejectedJti });
    return readData(await request(path, {
      method: 'POST', quiet: true, signal: AbortSignal.timeout(15000)
    }));
  },
  onAnonymous: () => {
    clearSession();
    window.dispatchEvent(new CustomEvent('ai-legal:session-ended'));
  },
  onExternalChange: (reason) => {
    if (reason === 'refresh') return;
    clearSession();
    window.dispatchEvent(new CustomEvent('ai-legal:session-ended'));
    window.location.reload();
  }
});

export const ensureSession = async (options) => {
  const session = await sessionCoordinator.ensure(options);
  const cached = readCachedUser();
  if (session.state === 'ready' && cached && String(cached.id) !== session.user_id) {
    clearSession();
    window.dispatchEvent(new CustomEvent('ai-legal:session-ended'));
  }
  if (session.state === 'ready' && session.user && String(session.user.id) === session.user_id) {
    cacheUser(session.user);
  }
  return session;
};

const sessionResponse = (status, code, message) => new Response(JSON.stringify({
  data: null, error: { code, message }, request_id: null
}), { status, headers: { 'Content-Type': 'application/json' } });

export const authRequest = async (path, options = {}) => {
  const staleResponse = () => sessionResponse(503, 'auth/session-changed', 'Phiên đã thay đổi. Vui lòng thử lại.');
  const unavailableResponse = (error) => {
    options.signal?.throwIfAborted();
    return sessionResponse(503, error.code || 'auth/session-unavailable', error.message);
  };
  options.signal?.throwIfAborted();
  let session;
  try { session = await ensureSession(); }
  catch (error) { return unavailableResponse(error); }
  options.signal?.throwIfAborted();
  if (session.state !== 'ready') {
    return sessionResponse(401, session.code || 'UNAUTHORIZED', session.message || 'Bạn cần đăng nhập để tiếp tục.');
  }
  let response = await request(path, options);
  if (response.status !== 401) return response;
  try {
    const previousUserId = session.user_id;
    session = await ensureSession({ force: true, rejectedJti: session.jti, expected: session });
    if (session.state === 'ready' && session.user_id !== previousUserId) return staleResponse();
  } catch (error) { return unavailableResponse(error); }
  options.signal?.throwIfAborted();
  if (session.state !== 'ready') {
    return sessionResponse(401, session.code || 'UNAUTHORIZED', session.message || 'Bạn cần đăng nhập để tiếp tục.');
  }
  response = await request(path, options);
  if (response.status === 401) {
    try {
      const ended = await sessionCoordinator.end(session, {
        code: 'UNAUTHORIZED', message: 'Bạn cần đăng nhập để tiếp tục.'
      });
      if (!ended) return staleResponse();
    } catch (error) { return unavailableResponse(error); }
  }
  return response;
};

export const loginWithPassword = (username, password) =>
  sessionCoordinator.mutate(() => postJson('/api/users/auth/login', { username, password }), 'login');

export const loginWithFirebaseToken = (idToken) =>
  sessionCoordinator.mutate(() => postJson('/api/users/auth/firebase', { id_token: idToken }), 'login');

// Nhớ tạm thông tin hiển thị tối thiểu của user trong tab (KHÔNG lưu token, PII hay CCCD)
// để tránh nháy trắng giao diện khi chuyển trang; mọi kiểm tra quyền thực tế vẫn luôn xác thực với Backend (/api/users/me).
const USER_CACHE_KEY = 'ai_legal_user';
const LEGACY_LOCAL_KEYS = [LEGACY_SESSION_KEY, 'ai_legal_support_db'];
const LEGACY_SESSION_KEYS = [
  'ai-legal:session:v2:lease',
  'ai_legal_user_meta',
  'ai_legal_notif_cache_v1',
  'custom_templates_cache_v2',
  'custom_templates_cache',
  'reference_catalog_cache_v2',
  'reference_catalog_cache'
];

// Dọn ngay các khóa tồn dư / dữ liệu cũ không còn dùng trong Web Storage để giữ chuẩn bảo mật tối đa.
const purgeLegacyStorage = () => {
  try {
    for (const key of LEGACY_LOCAL_KEYS) localStorage.removeItem(key);
  } catch {}
  try {
    for (const key of LEGACY_SESSION_KEYS) sessionStorage.removeItem(key);
  } catch {}
};
purgeLegacyStorage();

let currentUserMemory = null;
let currentUserMemoryAt = 0;
let currentUserInFlight = null;
const CURRENT_USER_TTL_MS = 15000;

let citizenProfileCache = undefined;
let citizenProfileCacheAt = 0;
let citizenProfileInFlight = null;
const CITIZEN_PROFILE_TTL_MS = 60000;

const readCachedUser = () => {
  try {
    return JSON.parse(sessionStorage.getItem(USER_CACHE_KEY));
  } catch {
    return null;
  }
};

export const getCachedUserId = () => currentUserMemory?.id || readCachedUser()?.id || null;
const cacheUser = (user) => {
  if (!user) return;
  currentUserMemory = user;
  currentUserMemoryAt = Date.now();
  if ('citizen_profile' in user) {
    citizenProfileCache = user.citizen_profile ?? null;
    citizenProfileCacheAt = Date.now();
  }
  try {
    const { id, role } = user;
    const full_name = user.full_name || user.username || undefined;
    sessionStorage.setItem(
      USER_CACHE_KEY,
      JSON.stringify({ id, role, ...(full_name ? { full_name } : {}) })
    );
  } catch {
    // Trình duyệt chặn sessionStorage: vẫn chạy, chỉ là không nhanh hơn
  }
};

// Backend đã set cookie khi đăng nhập; ở FE chỉ cần giữ thông tin user để chuyển trang.
// Xoá phiên kiểu cũ (token trong localStorage) nếu còn sót lại.
export const saveSession = (data) => {
  clearSession(); // đăng nhập mới: bỏ thông tin hiển thị của phiên trước
  if (data?.user) cacheUser(data.user);
  return { user: data.user };
};

export const clearSession = () => {
  currentUserMemory = null;
  currentUserMemoryAt = 0;
  currentUserInFlight = null;
  citizenProfileCache = undefined;
  citizenProfileCacheAt = 0;
  citizenProfileInFlight = null;
  purgeLegacyStorage();
  try {
    sessionStorage.removeItem(USER_CACHE_KEY);
    sessionStorage.removeItem('ai_legal_breadcrumbs');
    if (typeof sessionStorage.length === 'number' && typeof sessionStorage.key === 'function') {
      const chatKeys = [];
      for (let i = 0; i < sessionStorage.length; i += 1) {
        const key = sessionStorage.key(i);
        if (typeof key === 'string' && key.startsWith('ai_legal_active_conv_')) chatKeys.push(key);
      }
      for (const key of chatKeys) sessionStorage.removeItem(key);
    }
  } catch {
    // như trên
  }
};

// Lấy user đang đăng nhập từ Backend (không bỏ qua kiểm tra quyền server bằng sessionStorage).
// Khử trùng lặp (in-flight deduplication) và giữ nguyên phiên nhớ tạm nếu gặp lỗi tạm thời (429 / 5xx / cold-start).
export const fetchCurrentUser = async ({ forceRefresh = false } = {}) => {
  let session;
  try { session = await ensureSession(); }
  catch (error) {
    const cached = readCachedUser();
    if (cached) return cached;
    throw error;
  }
  if (session.state !== 'ready') return null;
  const now = Date.now();
  if (!forceRefresh && currentUserMemory && (now - currentUserMemoryAt) < CURRENT_USER_TTL_MS) {
    return currentUserMemory;
  }
  if (currentUserInFlight) return currentUserInFlight;

  currentUserInFlight = (async () => {
    try {
      const response = await authRequest('/api/users/me');
      if (response.status === 401 || response.status === 403) {
        currentUserMemory = null;
        currentUserMemoryAt = 0;
        return null;
      }
      if (!response.ok) {
        const cached = readCachedUser();
        if (cached) return cached;
        return null;
      }
      const user = await readData(response);
      cacheUser(user);
      return user;
    } catch (error) {
      const cached = readCachedUser();
      if (cached) return cached;
      throw error;
    } finally {
      currentUserInFlight = null;
    }
  })();

  return currentUserInFlight;
};

// Hồ sơ cá nhân theo CCCD của user đang đăng nhập. Chưa khai → null.
// Gộp chung dữ liệu từ /api/users/me (MeOut.citizen_profile) để không bắn thêm request /api/users/me/citizen-profile.
export const fetchMyCitizenProfile = async () => {
  const now = Date.now();
  if (citizenProfileCache !== undefined && (now - citizenProfileCacheAt) < CITIZEN_PROFILE_TTL_MS) {
    return citizenProfileCache;
  }
  if (citizenProfileInFlight) return citizenProfileInFlight;

  citizenProfileInFlight = (async () => {
    try {
      if (currentUserInFlight) {
        await currentUserInFlight.catch(() => null);
        if (citizenProfileCache !== undefined) return citizenProfileCache;
      }
      const user = await fetchCurrentUser({ forceRefresh: citizenProfileCache === undefined });
      if (citizenProfileCache !== undefined) return citizenProfileCache;
      if (user && 'citizen_profile' in user) {
        const profile = user.citizen_profile ?? null;
        citizenProfileCache = profile;
        citizenProfileCacheAt = Date.now();
        return profile;
      }
      const response = await authRequest('/api/users/me/citizen-profile');
      if (!response.ok) return readData(response); // ném lỗi kèm mã từ Backend
      const payload = await response.json().catch(() => null);
      const profile = payload?.data ?? null;
      citizenProfileCache = profile;
      citizenProfileCacheAt = Date.now();
      return profile;
    } finally {
      citizenProfileInFlight = null;
    }
  })();

  return citizenProfileInFlight;
};

export const saveMyCitizenProfile = async (profile) => {
  const saved = await readData(await authRequest('/api/users/me/citizen-profile', { method: 'PUT', body: profile }));
  citizenProfileCache = saved;
  citizenProfileCacheAt = Date.now();
  if (currentUserMemory) {
    cacheUser({
      ...currentUserMemory,
      full_name: saved?.full_name || currentUserMemory.full_name,
      phone: saved?.phone || currentUserMemory.phone,
      has_citizen_profile: Boolean(saved),
      citizen_profile: saved ?? null
    });
  }
  return saved;
};

// OCR CCCD hai mặt (Document service). Trả về { session_id, fields, warnings }.
// fields: full_name, identity_number, date_of_birth, issue_date, issue_place, permanent_address (đọc không chắc → null).
export const readIdentityCardOcr = async (front, back) => {
  const form = new FormData();
  form.append('front', front);
  form.append('back', back);
  return readData(await authRequest('/api/documents/identity-ocr', {
    method: 'POST',
    body: form,
    headers: { 'Idempotency-Key': crypto.randomUUID() }
  }));
};

const ADMIN_UNITS_TTL_MS = 24 * 60 * 60 * 1000; // 24 giờ
const adminUnitsMemory = new Map();
const adminUnitsInFlight = new Map();

export const fetchAdministrativeUnits = async (path) => {
  const key = String(path || '');
  const now = Date.now();
  const mem = adminUnitsMemory.get(key);
  if (mem && (now - mem.timestamp) < ADMIN_UNITS_TTL_MS) {
    return mem.data;
  }
  try {
    const stored = localStorage.getItem(`ai_legal_admin_units_${key}`);
    if (stored) {
      const parsed = JSON.parse(stored);
      if (parsed?.timestamp && (now - parsed.timestamp) < ADMIN_UNITS_TTL_MS && parsed.data) {
        adminUnitsMemory.set(key, parsed);
        return parsed.data;
      }
    }
  } catch {}

  if (adminUnitsInFlight.has(key)) return adminUnitsInFlight.get(key);

  const promise = (async () => {
    try {
      const data = await readData(await request(`/api/locations/administrative/${key}`));
      const entry = { timestamp: Date.now(), data };
      adminUnitsMemory.set(key, entry);
      try {
        localStorage.setItem(`ai_legal_admin_units_${key}`, JSON.stringify(entry));
      } catch {}
      return data;
    } finally {
      adminUnitsInFlight.delete(key);
    }
  })();

  adminUnitsInFlight.set(key, promise);
  return promise;
};

// Location search dùng cùng cookie/refresh flow; không đưa Goong key ra frontend.
export const searchNearbyOffices = async (payload) =>
  readData(await authRequest('/api/locations/offices/search', { method: 'POST', body: payload }));

export const enrichOfficeContacts = async (lookupId) =>
  readData(await authRequest('/api/locations/offices/enrich', {
    method: 'POST', body: { lookup_id: lookupId }, signal: AbortSignal.timeout(45000)
  }));

// Lưu 6 trường CCCD người dùng đã kiểm tra vào Document (nguồn: phiên OCR) để hợp đồng dùng lại.
export const saveIdentityProfileFromOcr = async (sessionId, fields) => {
  const current = await authRequest('/api/documents/identity-profile/me');
  const payload = await current.json().catch(() => null);
  if (!current.ok && current.status !== 404) throw apiError(current, payload);
  const revision = current.ok ? payload?.data?.revision : payload?.error?.current_revision;
  const saved = await readData(await authRequest('/api/documents/identity-profile/me', {
    method: 'PUT',
    body: { source_session_id: sessionId, expected_revision: revision ?? 0, fields }
  }));
  citizenProfileCache = undefined;
  citizenProfileCacheAt = 0;
  return saved;
};

export const PROFILE_PATH = '/detail-information';

// Muốn tạo hồ sơ phải cập nhật thông tin cá nhân trước. Chưa có → chuyển sang trang cập nhật.
const requireCitizenProfile = async () => {
  const profile = await fetchMyCitizenProfile().catch(() => null);
  if (profile) return profile;
  const currentTarget = window.location.pathname + window.location.search;
  const targetParam = (currentTarget && currentTarget !== PROFILE_PATH)
    ? `&redirect=${encodeURIComponent(currentTarget)}`
    : '';
  window.location.replace(`${PROFILE_PATH}?required=1${targetParam}`);
  return new Promise(() => {}); // dừng code phía sau trong lúc chuyển trang
};

// Chặn trang cần đăng nhập. Chưa đăng nhập → /login (kèm redirect). Sai vai trò → trang chủ đúng vai trò.
// Trả về user khi được phép ở lại trang.
const requireLogin = async (allowedRoles) => {
  let user = null;
  try {
    user = await fetchCurrentUser();
  } catch {
    user = readCachedUser(); // Lỗi mạng/cold-start tạm thời: giữ phiên nhớ tạm nếu có
  }
  if (!user) {
    clearSession();
    const currentTarget = window.location.pathname + window.location.search;
    const loginUrl = (currentTarget && currentTarget !== '/' && currentTarget !== '/login')
      ? `/login?redirect=${encodeURIComponent(currentTarget)}`
      : '/login';
    window.location.replace(loginUrl);
    return new Promise(() => {}); // dừng code phía sau trong lúc chuyển trang
  }
  cacheUser(user);
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    window.location.replace(homePathFor(user.role));
    return new Promise(() => {});
  }
  return user;
};

export const logout = async () => {
  const completed = await sessionCoordinator.logout(async (session) => {
    if (session.state === 'ready') {
      await readData(await request('/api/users/auth/logout', { method: 'POST' }));
    }
    clearSession();
    window.dispatchEvent(new CustomEvent('ai-legal:session-ended'));
    try {
      if (window.firebase?.apps?.length) {
        const { getAuth, signOut } = await import('https://www.gstatic.com/firebasejs/12.19.0/firebase-auth.js');
        await signOut(getAuth(window.firebase.apps[0]));
      }
    } catch {}
    window.location.replace('/login?loggedOut=1');
  }, readCachedUser()?.id);
  if (!completed) {
    throw Object.assign(new Error('Phiên đã thay đổi. Vui lòng kiểm tra tài khoản rồi thử lại.'), {
      code: 'auth/session-changed'
    });
  }
};

// Hộp thoại xác nhận đăng xuất (thay cho confirm() của trình duyệt).
// CSS viết sẵn ở đây vì file trong public/ không được Tailwind quét.
const LOGOUT_DIALOG_CSS = `
.logout-dialog{position:fixed;inset:0;z-index:1000;display:flex;align-items:center;justify-content:center;padding:24px;background:rgba(28,19,18,.65);font-family:'Be Vietnam Pro',system-ui,sans-serif}
.logout-dialog__card{width:100%;max-width:480px;border-radius:16px;background:#faf6f2;color:#1c1917;border:1px solid #e7e5e4;box-shadow:0 28px 80px rgba(18,10,9,.45);overflow:hidden}
.logout-dialog__bar{height:8px;background:linear-gradient(90deg,#8a1538,#b40006,#ecc15a)}
.logout-dialog__body{padding:24px 28px}
.logout-dialog__head{display:flex;align-items:center;gap:14px}
.logout-dialog__icon{width:48px;height:48px;border-radius:16px;background:#fff1f0;border:1px solid #ffdad5;color:#b40006;display:flex;align-items:center;justify-content:center;flex-shrink:0}
.logout-dialog__eyebrow{font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.05em;color:#930004}
.logout-dialog__title{margin:2px 0 0;font-size:20px;font-weight:700;color:#1c1917}
.logout-dialog__user{margin-top:20px;padding:14px 16px;border-radius:12px;background:#faf6f0;border:1px solid #e9dec9;display:flex;align-items:center;gap:12px}
.logout-dialog__avatar{width:44px;height:44px;border-radius:12px;background:linear-gradient(135deg,#b40006,#8a1538);color:#faf6f2;font-weight:700;font-size:14px;display:flex;align-items:center;justify-content:center;flex-shrink:0}
.logout-dialog__name{font-size:14px;font-weight:700;color:#1c1917;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.logout-dialog__role{display:inline-block;margin-left:8px;padding:2px 8px;border-radius:6px;background:#ffdf99;color:#5a4300;font-size:11px;font-weight:700;vertical-align:middle}
.logout-dialog__email{margin-top:2px;font-size:12px;color:#57534e;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.logout-dialog__list{margin:16px 0 0;padding:14px;list-style:none;border-radius:12px;background:#f6f6f5;border:1px solid #e7e5e4;font-size:12.5px;line-height:1.55;color:#57534e}
.logout-dialog__list li+li{margin-top:8px}
.logout-dialog__actions{margin-top:24px;display:flex;gap:12px}
.logout-dialog__btn{flex:1;height:48px;padding:0 20px;border-radius:12px;font:600 14px/1 inherit;font-family:inherit;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:8px;transition:background-color .15s}
.logout-dialog__btn--cancel{background:#faf6f2;color:#292524;border:1px solid #d6d3d1}
.logout-dialog__btn--cancel:hover{background:#f5f5f4}
.logout-dialog__btn--confirm{background:#b40006;color:#faf6f2;border:0;box-shadow:0 6px 20px rgba(180,0,6,.28)}
.logout-dialog__btn--confirm:hover{background:#930004}
.logout-dialog__btn:disabled{opacity:.75;cursor:wait}
.logout-dialog__btn:focus-visible{outline:3px solid #ecc15a;outline-offset:2px}
.logout-dialog__spinner{width:16px;height:16px;border-radius:50%;border:2px solid rgba(250,246,242,.4);border-top-color:#faf6f2;animation:logout-spin .8s linear infinite}
@keyframes logout-spin{to{transform:rotate(360deg)}}
@media (max-width:480px){.logout-dialog__actions{flex-direction:column-reverse}.logout-dialog__body{padding:20px}}
@media (prefers-reduced-motion:reduce){.logout-dialog__spinner{animation-duration:2s}}
`;

const initialsOf = (name) =>
  name.split(/\s+/).filter(Boolean).slice(-2).map((word) => word[0]).join('').toUpperCase() || 'ND';

// Mở hộp thoại; bấm "Xác nhận đăng xuất" thì gọi logout(). Esc, bấm nền hoặc "Ở lại trang" thì đóng.
export const confirmLogout = (user) => {
  if (document.querySelector('.logout-dialog')) return;
  if (!document.getElementById('logout-dialog-style')) {
    const style = document.createElement('style');
    style.id = 'logout-dialog-style';
    style.textContent = LOGOUT_DIALOG_CSS;
    document.head.append(style);
  }
  const name = displayName(user);
  const previousFocus = document.activeElement;
  const dialog = document.createElement('div');
  dialog.className = 'logout-dialog';
  dialog.innerHTML = `
    <div class="logout-dialog__card" role="dialog" aria-modal="true" aria-labelledby="logout-dialog-title">
      <div class="logout-dialog__bar"></div>
      <div class="logout-dialog__body">
        <div class="logout-dialog__head">
          <div class="logout-dialog__icon" aria-hidden="true">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/></svg>
          </div>
          <div>
            <div class="logout-dialog__eyebrow">Bảo mật phiên làm việc</div>
            <h2 class="logout-dialog__title" id="logout-dialog-title">Xác nhận đăng xuất?</h2>
          </div>
        </div>
        <div class="logout-dialog__user">
          <div class="logout-dialog__avatar" aria-hidden="true">${escapeHtml(initialsOf(name))}</div>
          <div style="min-width:0">
            <div class="logout-dialog__name">${escapeHtml(name)}<span class="logout-dialog__role">${escapeHtml(roleLabel(user?.role))}</span></div>
            <div class="logout-dialog__email">${escapeHtml(user?.email || user?.username || '')}</div>
          </div>
        </div>
        <ul class="logout-dialog__list">
          <li>Phiên đăng nhập trên thiết bị này sẽ được đóng an toàn.</li>
          <li>Hồ sơ nháp và thông tin cá nhân đã lưu vẫn còn cho lần đăng nhập sau.</li>
        </ul>
        <div class="logout-dialog__actions">
          <button type="button" class="logout-dialog__btn logout-dialog__btn--cancel" data-logout-cancel>Ở lại trang</button>
          <button type="button" class="logout-dialog__btn logout-dialog__btn--confirm" data-logout-confirm>
            <span data-logout-label>Xác nhận đăng xuất</span>
          </button>
        </div>
      </div>
    </div>`;

  const confirmButton = dialog.querySelector('[data-logout-confirm]');
  const cancelButton = dialog.querySelector('[data-logout-cancel]');
  let busy = false;
  const close = () => {
    if (busy) return;
    dialog.remove();
    document.removeEventListener('keydown', onKeydown);
    previousFocus?.focus?.();
  };
  const onKeydown = (event) => {
    if (event.key === 'Escape') close();
    if (event.key === 'Tab') {
      // Giữ Tab trong hộp thoại
      const first = cancelButton;
      const last = confirmButton;
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    }
  };
  dialog.addEventListener('click', (event) => { if (event.target === dialog) close(); });
  cancelButton.addEventListener('click', close);
  confirmButton.addEventListener('click', () => {
    busy = true;
    confirmButton.disabled = true;
    cancelButton.disabled = true;
    confirmButton.innerHTML = '<span class="logout-dialog__spinner" aria-hidden="true"></span><span>Đang đăng xuất...</span>';
    logout().catch((error) => {
      busy = false;
      confirmButton.disabled = false;
      cancelButton.disabled = false;
      confirmButton.textContent = 'Thử đăng xuất lại';
      dialog.querySelector('.logout-dialog__list').textContent =
        error?.backendMessage || 'Chưa thể đóng phiên trên máy chủ. Vui lòng thử lại.';
    });
  });
  document.addEventListener('keydown', onKeydown);
  document.body.append(dialog);
  cancelButton.focus();
};

export const roleLabel = (role) =>
  ({ admin: 'Quản trị viên', lawyer: 'Luật sư', citizen: 'Công dân' })[role] || 'Người dùng';

export const formatUpperFullName = (value) =>
  String(value ?? '').normalize('NFC').replace(/\s+/g, ' ').trim().toLocaleUpperCase('vi-VN');

export const bindUppercaseNameInput = (input) => {
  if (!input || input.dataset?.uppercaseBound) return;
  if (input.dataset) input.dataset.uppercaseBound = 'true';
  const toLiveUpper = () => {
    const next = input.value.normalize('NFC').toLocaleUpperCase('vi-VN');
    if (next === input.value) return;
    const start = input.selectionStart;
    const end = input.selectionEnd;
    input.value = next;
    if (typeof start === 'number' && typeof end === 'number') {
      try { input.setSelectionRange(start, end); } catch {}
    }
  };
  input.addEventListener('input', (event) => {
    if (event.isComposing) return;
    toLiveUpper();
  });
  input.addEventListener('compositionend', toLiveUpper);
  input.addEventListener('blur', () => {
    const cleaned = formatUpperFullName(input.value);
    if (cleaned !== input.value) input.value = cleaned;
  });
};

export const displayName = (user) =>
  formatUpperFullName(user?.full_name) || user?.username || user?.email || 'Người dùng';

// Gắn trang: ẩn nội dung tới khi xác thực xong, điền thông tin user, gắn nút đăng xuất.
//   <element data-user-field="name|email|role">   → thay bằng dữ liệu thật
//   <element data-logout>                         → bấm để mở hộp thoại xác nhận đăng xuất
// requireProfile: trang tạo hồ sơ → bắt buộc đã cập nhật thông tin cá nhân.
// Đã có user nhớ tạm (cùng tab) → hiện trang ngay, kiểm tra lại với Backend ở nền: hết phiên thì vẫn về /login.
export const protectPage = async (allowedRoles, { requireProfile = false } = {}) => {
  const cached = readCachedUser();
  let currentUser = cached;
  document.querySelectorAll('[data-logout]').forEach((element) => {
    element.addEventListener('click', (event) => {
      event.preventDefault();
      confirmLogout(currentUser);
    });
  });
  const verified = requireLogin(allowedRoles);
  const user = await verified;
  if (requireProfile) await requireCitizenProfile();
  const fillUserFields = (current) => {
    const values = { name: displayName(current), email: current.email || '', role: roleLabel(current.role) };
    document.querySelectorAll('[data-user-field]').forEach((element) => {
      const value = values[element.dataset.userField];
      if (value !== undefined) element.textContent = value;
    });
  };
  fillUserFields(user);
  currentUser = user;
  try { window.dispatchEvent(new CustomEvent('ai-legal:user-ready', { detail: user })); } catch {}
  // Đăng xuất rồi bấm Back: trang cũ trong bộ nhớ trình duyệt không được hiện lại dữ liệu.
  window.addEventListener('pageshow', (event) => {
    if (event.persisted && !readCachedUser()) window.location.replace('/login');
  });
  document.getElementById('auth-pending')?.remove();
  return user;
};

// admin → giao diện quản trị, còn lại (citizen, lawyer) → giao diện người dùng.
export const homePathFor = (role) => (role === 'admin' ? '/dashboard' : '/user-dashboard');

export const describeLoginError = (error) => {
  const messages = {
    'backend/unreachable': `Không kết nối được máy chủ Backend (${error.baseUrl || 'http://localhost:8080'}). Hãy kiểm tra Backend đã chạy chưa.`,
    'auth/invalid-credential': 'Email hoặc mật khẩu không chính xác.',
    'auth/invalid-login-credentials': 'Email hoặc mật khẩu không chính xác.',
    'auth/user-not-found': 'Email hoặc mật khẩu không chính xác.',
    'auth/wrong-password': 'Email hoặc mật khẩu không chính xác.',
    'auth/invalid-email': 'Địa chỉ email không hợp lệ.',
    'auth/too-many-requests': 'Bạn đã thử đăng nhập quá nhiều lần. Vui lòng thử lại sau.',
    'auth/operation-not-allowed': 'Phương thức đăng nhập này chưa được bật trong Firebase Authentication.',
    'auth/popup-blocked': 'Trình duyệt đã chặn cửa sổ đăng nhập. Hãy cho phép popup rồi thử lại.',
    'auth/popup-closed-by-user': 'Cửa sổ đăng nhập Google đã được đóng.',
    'auth/unauthorized-domain': 'Hãy thêm localhost vào Authorized domains trong Firebase.',
    'firebase/config-unavailable': 'Không tải được cấu hình Firebase. Vui lòng thử lại.'
  };
  return messages[error?.code] || error?.backendMessage || 'Không thể đăng nhập. Vui lòng thử lại.';
};

// ===== Hồ sơ, thủ tục, tài liệu (dữ liệu thật từ Backend) =====
// Không bao giờ gửi user_id: Backend lấy chủ hồ sơ từ token.

const getData = async (path) => readData(await authRequest(path));

// Hồ sơ của người đang đăng nhập → { items, pagination }
export const fetchMyApplications = ({ domain, status, q, page = 1, pageSize = 10 } = {}) =>
  getData(withQuery('/api/procedures/applications/me', { domain, status, q, page, page_size: pageSize }));

// Tải file PDF tờ đơn chính thức từ Backend (A4 chuẩn, không chứa URL hay thành phần giao diện web)
export const exportApplicationPdf = async (code) => {
  const response = await authRequest(`/api/procedures/applications/lookup/${encodeURIComponent(code)}/export-pdf`);
  if (!response.ok) {
    const payload = await response.json().catch(() => null);
    throw apiError(response, payload);
  }
  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `To-don-${code}.pdf`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
};

// Admin: hồ sơ của mọi người; q tìm theo tên, CCCD hoặc mã thủ tục → { items, pagination }
export const fetchAllApplications = ({ domain, status, q, page = 1, pageSize = 10 } = {}) =>
  getData(withQuery('/api/procedures/applications', { domain, status, q, page, page_size: pageSize }));

// Admin: { total, by_domain: { land, business }, by_status: { draft, submitted, processing, completed, cancelled } }
export const fetchApplicationSummary = () => getData('/api/procedures/applications/summary');

const PROCEDURE_CACHE_TTL_MS = 5 * 60 * 1000; // 5 phút
const proceduresMemory = new Map();
const proceduresInFlight = new Map();
const procedureNamesMemory = new Map();
const procedureNamesInFlight = new Map();

export const invalidateProcedureCaches = () => {
  proceduresMemory.clear();
  procedureNamesMemory.clear();
  try {
    ['land', 'business', 'all'].forEach((key) => {
      sessionStorage.removeItem(`ai_legal_procedures_${key}`);
      sessionStorage.removeItem(`ai_legal_proc_names_${key}`);
    });
  } catch {}
};

// Danh mục thủ tục công khai theo lĩnh vực ('land' | 'business') → mảng thủ tục (có cache 5 phút + deduplicate)
export const fetchProcedures = async (domain) => {
  const key = String(domain || '');
  const now = Date.now();
  const mem = proceduresMemory.get(key);
  if (mem && (now - mem.timestamp) < PROCEDURE_CACHE_TTL_MS) {
    return mem.items;
  }
  try {
    const stored = sessionStorage.getItem(`ai_legal_procedures_${key}`);
    if (stored) {
      const parsed = JSON.parse(stored);
      if (parsed?.timestamp && (now - parsed.timestamp) < PROCEDURE_CACHE_TTL_MS && Array.isArray(parsed.items)) {
        proceduresMemory.set(key, parsed);
        return parsed.items;
      }
    }
  } catch {}

  if (proceduresInFlight.has(key)) return proceduresInFlight.get(key);

  const promise = (async () => {
    try {
      const items = (await readData(await request(`/api/procedures/domains/${key}/procedures?include_details=false`))).items;
      const entry = { timestamp: Date.now(), items };
      proceduresMemory.set(key, entry);
      try {
        sessionStorage.setItem(`ai_legal_procedures_${key}`, JSON.stringify(entry));
      } catch {}
      return items;
    } finally {
      proceduresInFlight.delete(key);
    }
  })();

  proceduresInFlight.set(key, promise);
  return promise;
};

// Tên & mã thủ tục rút gọn theo lĩnh vực (cho Dropdown select) → [{ id, code, name, domain }]
export const fetchProcedureNames = async (domain = 'all') => {
  const key = String(domain || 'all');
  const now = Date.now();
  const mem = procedureNamesMemory.get(key);
  if (mem && (now - mem.timestamp) < PROCEDURE_CACHE_TTL_MS) {
    return mem.items;
  }
  try {
    const stored = sessionStorage.getItem(`ai_legal_proc_names_${key}`);
    if (stored) {
      const parsed = JSON.parse(stored);
      if (parsed?.timestamp && (now - parsed.timestamp) < PROCEDURE_CACHE_TTL_MS && Array.isArray(parsed.items)) {
        procedureNamesMemory.set(key, parsed);
        return parsed.items;
      }
    }
  } catch {}

  if (procedureNamesInFlight.has(key)) return procedureNamesInFlight.get(key);

  const promise = (async () => {
    try {
      let items;
      try {
        items = (await readData(await request(`/api/procedures/domains/${encodeURIComponent(key)}/names`))).items;
      } catch (err) {
        if (key === 'all') {
          const [land, business] = await Promise.all([fetchProcedures('land'), fetchProcedures('business')]);
          items = [...land, ...business].map(({ id, code, name, domain: d }) => ({ id, code, name, domain: d }));
        } else {
          throw err;
        }
      }
      const entry = { timestamp: Date.now(), items };
      procedureNamesMemory.set(key, entry);
      try {
        sessionStorage.setItem(`ai_legal_proc_names_${key}`, JSON.stringify(entry));
      } catch {}
      return items;
    } finally {
      procedureNamesInFlight.delete(key);
    }
  })();

  procedureNamesInFlight.set(key, promise);
  return promise;
};

// Biểu mẫu riêng của một thủ tục (công khai) → { procedure_code, template_filename, sections, fields }
export const fetchFormSchema = async (code) =>
  readData(await request(`/api/procedures/form-schema/${encodeURIComponent(code)}`));

// Kho mẫu đơn tham khảo (công khai) → { items: [{ id, name, procedure, domain, domain_label, format, size, ... }], total }
export const fetchFormTemplates = async ({ domain, procedure_code, q } = {}) =>
  readData(await request(withQuery('/api/procedures/templates', { domain, procedure_code, q })));

// Nộp/lưu nháp hồ sơ → bản ghi đã lưu
export const submitApplication = async ({ procedureCode, status = 'submitted', formData = {} }) =>
  readData(await authRequest('/api/procedures/applications', {
    method: 'POST',
    body: { procedure_code: procedureCode, status, form_data: formData }
  }));


// Agent chat
export const createAgentConversation = async ({ signal, quiet } = {}) =>
  readData(await authRequest('/api/agent/conversations', { method: 'POST', signal, quiet }));

export const listAgentConversations = async ({ page = 1, pageSize = 20, signal, quiet } = {}) =>
  readData(await authRequest(withQuery('/api/agent/conversations', { page, page_size: pageSize }), { signal, quiet }));

export const getAgentConversation = async (conversationId, { signal, quiet } = {}) =>
  readData(await authRequest(`/api/agent/conversations/${encodeURIComponent(conversationId)}`, { signal, quiet }));

export const deleteAgentConversation = async (conversationId) => {
  const response = await authRequest(`/api/agent/conversations/${encodeURIComponent(conversationId)}`, {
    method: 'DELETE',
  });
  if (response.status === 204 || response.ok) return true;
  const payload = await response.json().catch(() => null);
  throw apiError(response, payload);
};

// documentIds: tối đa 3 id tài liệu đã xử lý xong (uploadAgentDocument). Backend không nhớ tài liệu giữa các lượt.
export const sendAgentMessage = async (conversationId, content, documentIds) =>
  readData(await authRequest(`/api/agent/conversations/${conversationId}/messages`, {
    method: 'POST',
    body: documentIds?.length ? { content, document_ids: documentIds } : { content },
  }));

export const parseSseFrames = (chunkText, state = { buffer: '' }, flush = false) => {
  if (chunkText) state.buffer += String(chunkText);
  let normalized = state.buffer.replace(/\r\n/g, '\n');
  if (flush && normalized.endsWith('\r')) normalized = `${normalized.slice(0, -1)}\n`;
  const trailingCr = !flush && normalized.endsWith('\r');
  const workable = trailingCr ? normalized.slice(0, -1) : normalized;
  const parts = workable.split('\n\n');
  const remainder = flush ? '' : (parts.pop() ?? '');
  state.buffer = trailingCr ? `${remainder}\r` : remainder;

  const events = [];
  for (const block of parts) {
    if (!block.trim()) continue;
    let eventName = 'message';
    const dataLines = [];
    for (const rawLine of block.split('\n')) {
      if (!rawLine || rawLine.startsWith(':')) continue;
      const colon = rawLine.indexOf(':');
      const field = colon === -1 ? rawLine : rawLine.slice(0, colon);
      let value = colon === -1 ? '' : rawLine.slice(colon + 1);
      if (value.startsWith(' ')) value = value.slice(1);
      if (field === 'event') eventName = value;
      else if (field === 'data') dataLines.push(value);
    }
    if (!dataLines.length && eventName === 'message') continue;
    const rawData = dataLines.join('\n');
    let data = rawData;
    if (rawData) {
      try { data = JSON.parse(rawData); } catch {}
    }
    events.push({ event: eventName, data });
  }
  return events;
};

export const sendAgentMessageStream = async (
  conversationId,
  content,
  documentIds,
  { onDelta, onDone, onStatus, signal } = {},
) => {
  const response = await authRequest(`/api/agent/conversations/${encodeURIComponent(conversationId)}/messages/stream`, {
    method: 'POST',
    body: documentIds?.length ? { content, document_ids: documentIds } : { content },
    headers: { Accept: 'text/event-stream' },
    signal,
  });
  if (!response.ok) {
    const payload = await response.json().catch(() => null);
    throw apiError(response, payload);
  }
  const contentType = response.headers?.get?.('Content-Type') || '';
  if (!response.body || contentType.includes('application/json')) {
    const data = await readData(response);
    if (data?.assistant_message?.content) onDelta?.(data.assistant_message.content);
    onDone?.(data);
    return data;
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder('utf-8');
  const sseState = { buffer: '' };
  let donePayload = null;
  let streamFinished = false;
  try {
    while (true) {
      const { value, done } = await reader.read();
      const textChunk = done
        ? (value ? decoder.decode(value, { stream: false }) : decoder.decode())
        : decoder.decode(value, { stream: true });
      const frames = parseSseFrames(textChunk, sseState, done);
      for (const frame of frames) {
        if (frame.event === 'delta') {
          if (frame.data?.text) onDelta?.(frame.data.text);
        } else if (frame.event === 'status') {
          onStatus?.(frame.data);
        } else if (frame.event === 'done') {
          donePayload = frame.data;
          onDone?.(donePayload);
        } else if (frame.event === 'error') {
          const err = frame.data || {};
          throw Object.assign(new Error(err.message || 'Dịch vụ AI đang gặp sự cố.'), {
            code: err.code || 'AI_SERVICE_ERROR',
            backendMessage: err.message || 'Dịch vụ AI đang gặp sự cố.',
          });
        }
      }
      if (done) {
        streamFinished = true;
        break;
      }
    }
  } finally {
    if (!streamFinished) {
      try { await reader.cancel(); } catch {}
    }
    try { reader.releaseLock(); } catch {}
  }

  if (!donePayload) {
    throw Object.assign(new Error('stream-incomplete'), {
      code: 'AI_STREAM_INCOMPLETE',
      backendMessage: 'Phản hồi bị gián đoạn giữa chừng, vui lòng thử lại.',
    });
  }
  return donePayload;
};

const DOCUMENT_POLL_INTERVAL_MS = 2500;
const DOCUMENT_POLL_TIMEOUT_MS = 3 * 60 * 1000;

const documentError = (code, message) => Object.assign(new Error(message), { code, backendMessage: message });

const abortError = () => Object.assign(new Error('aborted'), { name: 'AbortError' });

const waitFor = (ms, signal) => new Promise((resolve, reject) => {
  if (signal?.aborted) return reject(abortError());
  const timer = setTimeout(() => {
    signal?.removeEventListener('abort', onAbort);
    resolve();
  }, ms);
  const onAbort = () => {
    clearTimeout(timer);
    reject(abortError());
  };
  signal?.addEventListener('abort', onAbort, { once: true });
});

// Tải tệp cho Agent: upload (202) rồi poll /processing tới khi trích chữ xong → trả document_id.
// idempotencyKey: dùng lại cùng key khi retry cùng một tệp. onStatus('uploading' | 'processing').
// Huỷ bằng signal → ném AbortError. Quá 3 phút chưa xong → ném lỗi code 'document/timeout'.
export const uploadAgentDocument = async (file, { signal, idempotencyKey = crypto.randomUUID(), onStatus } = {}) => {
  onStatus?.('uploading');
  const form = new FormData();
  form.append('file', file);
  form.append('purpose', 'supporting_document');
  form.append('document_type', 'other');
  const { document_id: documentId } = await readData(await authRequest('/api/documents/', {
    method: 'POST',
    body: form,
    headers: { 'Idempotency-Key': idempotencyKey },
    signal
  }));

  onStatus?.('processing');
  const deadline = Date.now() + DOCUMENT_POLL_TIMEOUT_MS;
  while (true) {
    const { status } = await readData(await authRequest(`/api/documents/${documentId}/processing`, { signal }));
    if (status === 'completed') return documentId;
    if (status === 'failed') {
      throw documentError('document/failed', 'Không đọc được tài liệu, vui lòng thử tệp khác.');
    }
    if (Date.now() + DOCUMENT_POLL_INTERVAL_MS > deadline) {
      throw documentError('document/timeout', 'Tài liệu đang xử lý quá lâu, thử lại sau.');
    }
    await waitFor(DOCUMENT_POLL_INTERVAL_MS, signal);
  }
};

export const STATUS_LABELS = {
  draft: 'Bản nháp',
  submitted: 'Đã nộp',
  processing: 'Đang xử lý',
  completed: 'Đã hoàn tất',
  cancelled: 'Đã hủy'
};

// Chèn chữ người dùng/DB vào HTML an toàn
export const escapeHtml = (value) =>
  String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// '2026-10-13T08:00:00+00:00' → '13/10/2026'
export const formatDate = (iso) => (iso ? new Date(iso).toLocaleDateString('vi-VN') : '—');
