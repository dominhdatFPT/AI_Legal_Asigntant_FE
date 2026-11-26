const express = require('express');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const app = express();
const port = process.env.PORT || 3000;
const pagesDirectory = path.join(__dirname, 'pages');

const SECURITY_HEADERS = {
  'content-security-policy': "frame-ancestors 'self'",
  'permissions-policy': 'unload=*', // ONLYOFFICE and its embedded plugins need unload.
  'referrer-policy': 'strict-origin-when-cross-origin',
  'x-content-type-options': 'nosniff',
  'x-frame-options': 'SAMEORIGIN'
};

app.use((req, res, next) => {
  res.set(SECURITY_HEADERS);
  next();
});

// Nén gzip nhẹ không cần thư viện ngoài cho HTML/JS/CSS/JSON >= 1KB khi trình duyệt gửi Accept-Encoding: gzip.
const COMPRESSIBLE_TYPE = /^(?:text\/|application\/(?:json|javascript|xml)|image\/svg\+xml)/i;
app.use((req, res, next) => {
  if (req.method === 'HEAD' || !/\bgzip\b/i.test(req.headers['accept-encoding'] || '')) {
    return next();
  }
  const origWrite = res.write.bind(res);
  const origEnd = res.end.bind(res);
  let gzipStream = null;
  let passthrough = false;
  let decided = false;

  const shouldCompress = (chunkSize) => {
    if (res.statusCode < 200 || res.statusCode >= 300 || res.statusCode === 204 || res.statusCode === 206) return false;
    if (res.getHeader('content-encoding')) return false;
    const cc = String(res.getHeader('cache-control') || '');
    if (/\bno-transform\b/i.test(cc)) return false;
    const ct = String(res.getHeader('content-type') || '');
    if (!COMPRESSIBLE_TYPE.test(ct) || /text\/event-stream/i.test(ct)) return false;
    const knownLength = Number(res.getHeader('content-length'));
    if (Number.isFinite(knownLength) && knownLength > 0 && knownLength < 1024) return false;
    if (!Number.isFinite(knownLength) && chunkSize !== null && chunkSize < 1024) return false;
    return true;
  };

  const startGzip = () => {
    res.removeHeader('content-length');
    res.setHeader('Content-Encoding', 'gzip');
    res.vary('Accept-Encoding');
    gzipStream = zlib.createGzip({ level: 5 });
    gzipStream.on('data', (buf) => origWrite(buf));
    gzipStream.on('drain', () => res.emit('drain'));
    gzipStream.on('end', () => origEnd());
    gzipStream.on('error', () => {
      if (!res.writableEnded) origEnd();
    });
    res.once('close', () => {
      if (gzipStream && !gzipStream.destroyed) gzipStream.destroy();
    });
  };

  res.write = (chunk, encoding, cb) => {
    if (!decided) {
      decided = true;
      if (shouldCompress(null)) startGzip();
      else passthrough = true;
    }
    if (gzipStream) return gzipStream.write(chunk, encoding, cb);
    return origWrite(chunk, encoding, cb);
  };

  res.end = (chunk, encoding, cb) => {
    if (typeof chunk === 'function') { cb = chunk; chunk = undefined; encoding = undefined; }
    else if (typeof encoding === 'function') { cb = encoding; encoding = undefined; }
    if (!decided) {
      decided = true;
      const buf = chunk === undefined || chunk === null
        ? null
        : (Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk), typeof encoding === 'string' ? encoding : 'utf8'));
      if (buf && shouldCompress(buf.length)) {
        res.removeHeader('content-length');
        res.setHeader('Content-Encoding', 'gzip');
        res.vary('Accept-Encoding');
        const compressed = zlib.gzipSync(buf, { level: 5 });
        res.setHeader('Content-Length', compressed.length);
        return origEnd(compressed, cb);
      }
      passthrough = true;
    }
    if (gzipStream) {
      if (chunk !== undefined && chunk !== null) gzipStream.write(chunk, encoding);
      if (cb) gzipStream.once('end', cb);
      gzipStream.end();
      return res;
    }
    return origEnd(chunk, encoding, cb);
  };
  next();
});

app.use((req, res, next) => {
  const url = req.originalUrl;
  if (/^\/api\/(?:contracts|procedures)(?=[/?\\]|$)/i.test(url) && /\.\.|%2e|\\/i.test(url)) {
    return res.status(400).json({ error: 'Invalid proxy URL' });
  }
  next();
});

// Navbar chung cho các trang người dùng: một nguồn (partials/user-header.html), chèn vào chỗ <!-- user-header -->
// của trang và đánh dấu sẵn mục đang chọn theo URL, nên khi chuyển trang navbar không nháy hay nhảy.
const userHeaderFile = path.join(__dirname, 'partials', 'user-header.html');
const userFooterFile = path.join(__dirname, 'partials', 'user-footer.html');
const USER_NAV_ACTIVE = {
  '/user-dashboard': 'tong-quan-ho-so',
  '/application-submission': 'document-storages',
  '/document-storages': 'document-storages',
  '/form-library': 'document-storages',
  '/document-viewer': 'document-storages',
  '/location-search': 'location-search',
  '/lawyer-registration': 'dang-ky-luat-su',
  '/chatbox': 'chatbox',
  '/support': 'ho-tro',
  '/account': 'account',
  '/detail-information': 'account'
};
// Trang xem được khi chưa đăng nhập: user-header.js tự điền người dùng hoặc hiện nút Đăng nhập.
const PUBLIC_USER_PAGES = new Set(['/document-viewer']);
const USER_FONT_LINK = '<link href="https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;500;600;700&amp;display=swap" rel="stylesheet">';
// Chọn hướng chuyển động theo thứ tự mục trên navbar user, trên cả hai đầu của MPA transition.
const USER_PAGE_TRANSITION = `<script>
(() => {
  const order = {
    '/user-dashboard': 0,
    '/document-storages': 1, '/form-library': 1, '/xem-mau-don': 1, '/application-submission': 1,
    '/location-search': 2,
    '/lawyer-registration': 3,
    '/chatbox': 4,
    '/support': 5,
    '/account': 6, '/detail-information': 6
  };
  const applyDirection = (event) => {
    const transition = event.viewTransition;
    const activation = event.activation || window.navigation?.activation;
    if (!transition?.types || !activation?.from?.url || !activation.entry?.url) return;
    const fromIndex = order[new URL(activation.from.url).pathname];
    const toIndex = order[new URL(activation.entry.url).pathname];
    if (fromIndex === undefined || toIndex === undefined || fromIndex === toIndex) return;
    transition.types.add(toIndex > fromIndex ? 'user-slide-forward' : 'user-slide-backward');
  };
  window.addEventListener('pageswap', applyDirection);
  window.addEventListener('pagereveal', applyDirection);
})();
</script>`;
// Đã có user nhớ tạm trong tab (auth-api.js) thì hiện trang ngay từ lần vẽ đầu, không nháy trắng chờ kiểm tra đăng nhập.
// Chỉ production mới nhớ HTML/partial trong RAM (file không đổi sau deploy); dev đọc lại mỗi lần để sửa là thấy ngay.
const pageFileCache = new Map();
const readPageFile = (file) => {
  if (process.env.NODE_ENV !== 'production') return fs.readFileSync(file, 'utf8');
  if (!pageFileCache.has(file)) pageFileCache.set(file, fs.readFileSync(file, 'utf8'));
  return pageFileCache.get(file);
};

// Địa chỉ Gateway trình duyệt sẽ gọi (dùng chung cho /api/app-config và script nhúng trong trang).
const resolveApiBaseUrl = (req) => {
  const configuredBase = (process.env.BACKEND_URL || `${req.protocol}://${req.hostname}:8080`).replace(/\/+$/, '');
  return /^http:\/\/(localhost|127\.0\.0\.1|\[::1\])$/i.test(configuredBase) ? `${configuredBase}:8080` : configuredBase;
};

// Nhúng sẵn API base vào <head> để auth-api.js khỏi gọi /api/app-config.
// Chỉ nhúng khi BACKEND_URL cấu hình tường minh hoặc loopback chuẩn (localhost / 127.0.0.1) — không bao giờ tin Host header tùy ý (chống XSS).
const SAFE_LOOPBACK_BASES = {
  localhost: 'http://localhost:8080',
  '127.0.0.1': 'http://127.0.0.1:8080'
};
const withApiBase = (html, req) => {
  let targetBase = null;
  if (process.env.BACKEND_URL) {
    targetBase = resolveApiBaseUrl(req);
  } else if (req.protocol === 'http' && Object.hasOwn(SAFE_LOOPBACK_BASES, req.hostname)) {
    targetBase = SAFE_LOOPBACK_BASES[req.hostname];
  }
  if (!targetBase) return html;
  const value = JSON.stringify(targetBase).replace(/</g, '\\u003c');
  return html.replace('<head>', () => `<head><script>globalThis.__API_BASE_URL__=${value}</script>`);
};

const USER_HEADER_CORE = '<link rel="stylesheet" href="/user-header.css">'
  + USER_PAGE_TRANSITION
  + '<style>html.has-user body{visibility:visible!important}</style>'
  + '<script>try{if(sessionStorage.getItem("ai_legal_user"))document.documentElement.classList.add("has-user")}catch(e){}</script>';

// Trang Tạo hồ sơ: tải sớm nội dung form và các module form ngay khi trình duyệt đọc <head>,
// thay vì đợi user-dashboard-navigation.js chạy sau khi phân tích xong trang.
const PAGE_PRELOADS = {
  '/application-submission': '<link rel="preload" href="/api/application-submission-view" as="fetch" crossorigin>'
    + ['/form-template-service.js', '/form-renderer.js', '/form-blocks.js', '/field-rules.js', '/admin-api.js']
      .map((href) => `<link rel="modulepreload" href="${href}">`).join('')
};

const sendUserPage = (fileName) => (req, res, next) => {
  try {
    const active = USER_NAV_ACTIVE[req.path];
    let header = readPageFile(userHeaderFile)
      .replace(`class="unav-link" data-path="${active}"`, `class="unav-link is-active" aria-current="page" data-path="${active}"`);
    if (PUBLIC_USER_PAGES.has(req.path)) header = header.replace('<header class="unav"', '<header class="unav" data-public');
    const rawPage = readPageFile(path.join(pagesDirectory, fileName));
    const headSnippet = rawPage.includes('family=Be+Vietnam+Pro')
      ? USER_HEADER_CORE
      : `${USER_FONT_LINK}${USER_HEADER_CORE}`;
    const page = rawPage
      .replace('</head>', `${PAGE_PRELOADS[req.path] || ''}${headSnippet}</head>`)
      .replace('<!-- user-header -->', header)
      .replace('<!-- user-footer -->', readPageFile(userFooterFile));
    res.type('html').send(withApiBase(page, req));
  } catch (error) {
    next(error);
  }
};

const publicDirectory = path.join(__dirname, '..', 'public');
// Cache dài (immutable) cho ảnh, thumbnail WebP và PNG/PDF mẫu. JS/CSS dùng max-age + stale-while-revalidate
// để chuyển trang dùng disk cache ngay (0 request 304 thừa) mà vẫn cập nhật mượt sau deploy.
const LONG_CACHE_STATIC = /^(?:images\/|reference-templates\/(?:thumbs\/.+\.webp|.+\.(?:png|pdf))$)/;
const ASSET_CACHE_STATIC = /\.(?:css|js|mjs|lottie)$/i;
const ASSET_CACHE_HEADER = process.env.NODE_ENV === 'production'
  ? 'public, max-age=3600, stale-while-revalidate=86400'
  : 'public, max-age=60, stale-while-revalidate=300';
app.use(express.static(publicDirectory, {
  setHeaders: (res, filePath) => {
    const rel = path.relative(publicDirectory, filePath).split(path.sep).join('/');
    if (LONG_CACHE_STATIC.test(rel)) {
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    } else if (ASSET_CACHE_STATIC.test(rel)) {
      res.setHeader('Cache-Control', ASSET_CACHE_HEADER);
    }
  }
}));
app.get('/favicon.ico', (req, res) => res.status(204).end());

// Shell chung cho các trang quản trị: một nguồn (partials/admin-sidebar.html + admin-topbar.html) chèn vào
// hai vị trí đánh dấu của trang, đánh dấu sẵn mục đang mở theo data-path nên sidebar không lặp ở từng trang.
const adminSidebarFile = path.join(__dirname, 'partials', 'admin-sidebar.html');
const adminTopbarFile = path.join(__dirname, 'partials', 'admin-topbar.html');
const ADMIN_NAV_ACTIVE = {
  '/dashboard': 'tong-quan',
  '/landforms': 'ho-so-dat-dai',
  '/land-forms': 'ho-so-dat-dai',
  '/businessforms': 'ho-so-ho-kinh-doanh',
  '/business-form-templates': 'ho-so-ho-kinh-doanh',
  '/user-management': 'quan-ly-nguoi-dung',
  '/lawyer-management': 'quan-ly-luat-su',
  '/admin-reports': 'bao-cao-ho-tro',
  '/admin-broadcasts': 'thong-bao-he-thong'
};

const sendAdminPage = (fileName) => (req, res, next) => {
  try {
    const active = ADMIN_NAV_ACTIVE[req.path];
    const sidebar = readPageFile(adminSidebarFile)
      .replace(`data-path="${active}"`, `data-path="${active}" aria-current="page"`);
    const topbar = readPageFile(adminTopbarFile);
    const page = readPageFile(path.join(pagesDirectory, fileName))
      .replace('<!-- admin-sidebar -->', sidebar)
      .replace('<!-- admin-topbar -->', topbar);
    res.type('html').send(withApiBase(page, req));
  } catch (error) {
    next(error);
  }
};

// Public reference library and page previews. Cached in-memory with single-flight coalescing & SWR.
let referenceCatalogCache = null;
let referenceCatalogCacheKey = '';
let referenceCatalogCacheTime = 0;
let referenceCatalogInFlight = null;
let referenceCatalogInFlightKey = '';

let customTemplatesCache = null;
let customTemplatesCacheKey = '';
let customTemplatesCacheTime = 0;
let customTemplatesInFlight = null;
let customTemplatesInFlightKey = '';

let mergedCatalogCache = null;
let mergedCatalogCacheSig = '';

let bundledCatalogSnapshot = null;
const CATALOG_CACHE_TTL = 120000; // 2 minutes fresh
const CATALOG_STALE_TTL = 900000; // 15 minutes stale-while-revalidate
const CUSTOM_TEMPLATES_TTL = 60000; // 1 minute fresh
const CUSTOM_TEMPLATES_STALE_TTL = 600000; // 10 minutes stale-while-revalidate

const DOMAIN_LABELS = {
  land: 'Đất đai & Bất động sản',
  business: 'Doanh nghiệp & Hộ kinh doanh',
  cooperative: 'Hợp tác xã',
  social_insurance: 'Bảo hiểm xã hội'
};
const FALLBACK_PROCEDURE_CODES = {
  'coop-branch-registration': 'HTX-001',
  'vat-declaration': 'DN-012',
  'household-certificate-reissue': 'HKD-003',
  'social-insurance-authorization': 'BHXH-001',
  'land-allocation-rental': 'DD-013',
  'land-dispute-mediation': 'DD-014',
  'land-survey': 'DD-015',
  'agricultural-land-term-confirmation': 'DD-016',
  'land-allocation-method-change': 'DD-017',
  'topsoil-plan': 'DD-022'
};

const normalizeCatalogSearch = (value) =>
  String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[đĐ]/g, 'd').toLowerCase().trim();

const proceduresOfItem = (item) =>
  item.procedures || [{ key: item.procedure, code: item.procedure_code ?? FALLBACK_PROCEDURE_CODES[item.procedure] ?? item.procedure, name: item.procedure_name }];

const groupLabelOf = (group) => {
  const code = group?.code || group?.procedure_code || FALLBACK_PROCEDURE_CODES[group?.key] || FALLBACK_PROCEDURE_CODES[group?.procedure] || '';
  const name = (group?.name || '').trim();
  if (!code) return name;
  if (!name || name === code) return code;
  return `${code} · ${name}`;
};

// Quét 1 lần danh sách thumbnail WebP nén (~18 KB) thay cho ảnh scan PNG gốc (~300-550 KB).
const thumbFiles = (() => {
  try {
    const dir = path.join(publicDirectory, 'reference-templates', 'thumbs');
    return new Set(fs.readdirSync(dir).filter((f) => f.endsWith('.webp')));
  } catch {
    return new Set();
  }
})();

const resolveItemThumb = (item) => {
  const firstPage = Array.isArray(item?.pages) ? item.pages[0] : null;
  if (typeof firstPage === 'string') {
    const match = firstPage.match(/^\/reference-templates\/([a-z0-9-]+)\.png$/i);
    if (match && thumbFiles.has(`${match[1]}.webp`)) {
      return `/reference-templates/thumbs/${match[1]}.webp`;
    }
    return firstPage;
  }
  return null;
};

// Bỏ Connection: close để dùng lại kết nối keep-alive; đổi lại, socket cũ có thể bị backend đóng giữa chừng.
// GET là idempotent nên thử lại đúng 1 lần khi lỗi mạng/socket (không thử lại khi đã hết thời gian chờ).
const fetchGetWithRetry = async (url, options) => {
  try {
    return await fetch(url, options);
  } catch (err) {
    if (options.signal?.aborted) throw err;
    return fetch(url, options);
  }
};

const loadBundledCatalogSnapshot = () => {
  if (!bundledCatalogSnapshot) {
    const file = path.join(__dirname, '..', 'public', 'reference-templates', 'catalog.json');
    bundledCatalogSnapshot = JSON.parse(fs.readFileSync(file, 'utf8'));
  }
  return bundledCatalogSnapshot;
};

const invalidateCatalogMemory = ({ reference = false, custom = false } = {}) => {
  if (reference) {
    referenceCatalogCache = null;
    referenceCatalogCacheTime = 0;
  }
  if (custom) {
    customTemplatesCache = null;
    customTemplatesCacheTime = 0;
  }
  mergedCatalogCache = null;
  mergedCatalogCacheSig = '';
};

const refreshReferenceCatalog = (backendBase) => {
  if (referenceCatalogInFlight && referenceCatalogInFlightKey === backendBase) {
    return referenceCatalogInFlight;
  }
  const task = (async () => {
    let payload;
    const items = [];
    for (let page = 1; ; page += 1) {
      const response = await fetchGetWithRetry(`${backendBase}/api/contracts/reference-catalog?page=${page}&page_size=100`, {
        signal: AbortSignal.timeout(15000), headers: { Accept: 'application/json' }
      });
      const result = response.ok ? await response.json() : null;
      if (!result?.data?.read_only || !Array.isArray(result.data.items)) throw new Error('Unavailable');
      payload ||= result;
      items.push(...result.data.items);
      if (page >= (result.data.pagination?.total_pages || 1)) break;
      if (!result.data.items.length || page >= 1000) throw new Error('Invalid pagination');
    }
    payload.data.items = items;
    referenceCatalogCache = payload;
    referenceCatalogCacheKey = backendBase;
    referenceCatalogCacheTime = Date.now();
    mergedCatalogCache = null;
    mergedCatalogCacheSig = '';
    return payload;
  })();
  referenceCatalogInFlight = task;
  referenceCatalogInFlightKey = backendBase;
  task.finally(() => {
    if (referenceCatalogInFlight === task) {
      referenceCatalogInFlight = null;
      referenceCatalogInFlightKey = '';
    }
  }).catch(() => {});
  return task;
};

const getReferenceCatalogPayload = async (backendBase, refresh = false) => {
  const now = Date.now();
  const hasCache = Boolean(referenceCatalogCache && referenceCatalogCacheKey === backendBase);
  const age = now - referenceCatalogCacheTime;
  if (!refresh && hasCache && age < CATALOG_CACHE_TTL) {
    return { payload: referenceCatalogCache, source: 'memory-cache' };
  }
  if (!refresh && hasCache && age < CATALOG_STALE_TTL) {
    refreshReferenceCatalog(backendBase).catch(() => {});
    return { payload: referenceCatalogCache, source: 'memory-cache' };
  }
  try {
    const payload = await refreshReferenceCatalog(backendBase);
    return { payload, source: 'contract-api' };
  } catch (err) {
    if (hasCache) {
      return { payload: referenceCatalogCache, source: 'stale-cache' };
    }
    try {
      const snapshot = loadBundledCatalogSnapshot();
      return {
        payload: {
          data: {
            items: snapshot.items, domains: snapshot.domains, classifications: snapshot.classifications,
            counts: snapshot.counts, revision: snapshot.revision, read_only: snapshot.read_only
          },
          error: null
        },
        source: 'bundled-contract-snapshot'
      };
    } catch {
      throw err;
    }
  }
};

const refreshCustomTemplates = (backendBase) => {
  if (customTemplatesInFlight && customTemplatesInFlightKey === backendBase) {
    return customTemplatesInFlight;
  }
  const task = (async () => {
    const response = await fetchGetWithRetry(`${backendBase}/api/procedures/form-templates?compact=true&page_size=200`, {
      signal: AbortSignal.timeout(10000), headers: { Accept: 'application/json' }
    });
    const result = response.ok ? await response.json() : null;
    const items = Array.isArray(result?.data?.items) ? result.data.items : [];
    customTemplatesCache = items;
    customTemplatesCacheKey = backendBase;
    customTemplatesCacheTime = Date.now();
    mergedCatalogCache = null;
    mergedCatalogCacheSig = '';
    return items;
  })();
  customTemplatesInFlight = task;
  customTemplatesInFlightKey = backendBase;
  task.finally(() => {
    if (customTemplatesInFlight === task) {
      customTemplatesInFlight = null;
      customTemplatesInFlightKey = '';
    }
  }).catch(() => {});
  return task;
};

const getPublishedCustomTemplates = async (backendBase, refresh = false) => {
  const now = Date.now();
  const hasCache = Boolean(customTemplatesCache && customTemplatesCacheKey === backendBase);
  const age = now - customTemplatesCacheTime;
  if (!refresh && hasCache && age < CUSTOM_TEMPLATES_TTL) return customTemplatesCache;
  if (!refresh && hasCache && age < CUSTOM_TEMPLATES_STALE_TTL) {
    refreshCustomTemplates(backendBase).catch(() => {});
    return customTemplatesCache;
  }
  try {
    return await refreshCustomTemplates(backendBase);
  } catch {
    return hasCache ? customTemplatesCache : [];
  }
};

const buildCustomCatalogItem = (t, classifications) => {
  const domainCode = t.domain === 'dat_dai' ? 'land' : 'business';
  const formCode = (t.content?.code || t.code || '').trim();
  const formCodeLabel = formCode ? (formCode.toLowerCase().startsWith('mẫu') ? formCode : `Mẫu số ${formCode}`) : '';
  const matchedProc = (classifications || []).find((c) =>
    t.procedure_id && (c.procedure_id === t.procedure_id || c.key === t.procedure_id || c.code === t.procedure_id)
  );
  const procKey = matchedProc ? matchedProc.key : (t.procedure_id || 'general');
  const procCode = matchedProc ? (matchedProc.code || formCodeLabel) : formCodeLabel;
  const procName = matchedProc ? matchedProc.name : (formCodeLabel || 'Mẫu đơn dùng chung');
  return {
    id: t.id,
    number: 9000,
    name: t.name,
    description: t.content?.description || 'Biểu mẫu do quản trị viên ban hành, dùng để tham khảo và đối chiếu.',
    domain: domainCode,
    procedure: procKey,
    procedure_code: procCode,
    procedure_name: procName,
    procedures: [{ key: procKey, code: procCode, name: procName }],
    page_count: 1,
    format: t.has_reference_pdf ? 'PDF tham khảo' : 'PDF · Word',
    pdf: `/api/procedures/form-templates/${t.id}/reference-pdf`,
    word_url: `/api/procedures/form-templates/${t.id}/document`,
    pages: [],
    page_dimensions: [],
    content_status: 'source',
    view_only: true,
    can_fill: false,
    is_custom_form: true
  };
};

const getMergedCatalog = async (backendBase, refresh = false) => {
  const [refResult, customItems] = await Promise.all([
    getReferenceCatalogPayload(backendBase, refresh),
    getPublishedCustomTemplates(backendBase, refresh)
  ]);
  const sig = `${backendBase}|${refResult.source}|${referenceCatalogCacheTime}|${customTemplatesCacheTime}|${customItems.length}`;
  if (!refresh && mergedCatalogCache && mergedCatalogCacheSig === sig) {
    return mergedCatalogCache;
  }
  const refData = refResult.payload.data;
  const classifications = Array.isArray(refData.classifications) ? refData.classifications : [];
  const domains = Array.isArray(refData.domains) ? refData.domains : [];
  const merged = [...(refData.items || [])];

  // Chỉ số hóa O(1) để gộp & khử trùng lặp không rơi vào O(n*m)
  const existingCodes = new Set();
  const existingKeys = new Set();
  const existingNames = new Set();
  for (const it of merged) {
    if (it.procedure_code) existingCodes.add(it.procedure_code);
    if (it.procedure) existingKeys.add(it.procedure);
    for (const p of (it.procedures || [])) {
      if (p?.code) existingCodes.add(p.code);
      if (p?.key) existingKeys.add(p.key);
    }
    const normName = normalizeCatalogSearch(it.name);
    if (normName) existingNames.add(normName);
  }

  for (const t of customItems) {
    const candidate = buildCustomCatalogItem(t, classifications);
    const normCustomName = normalizeCatalogSearch(candidate.name);
    const duplicate = (candidate.procedure_code && existingCodes.has(candidate.procedure_code))
      || (candidate.procedure && existingKeys.has(candidate.procedure))
      || (normCustomName && existingNames.has(normCustomName));
    if (duplicate) continue;
    merged.push(candidate);
    if (candidate.procedure_code) existingCodes.add(candidate.procedure_code);
    if (candidate.procedure) existingKeys.add(candidate.procedure);
    if (normCustomName) existingNames.add(normCustomName);
  }

  const indexed = merged.map((item) => {
    const procs = proceduresOfItem(item);
    return {
      item,
      procs,
      searchText: normalizeCatalogSearch(
        `${item.name} ${item.description || ''} ${item.source_filename || ''} ${DOMAIN_LABELS[item.domain] || ''} ${procs.map(groupLabelOf).join(' ')}`
      )
    };
  });

  mergedCatalogCache = { indexed, domains, classifications, source: refResult.source, rawRefItems: refData.items || [] };
  mergedCatalogCacheSig = sig;
  return mergedCatalogCache;
};

app.get('/api/reference-catalog', async (req, res) => {
  const refresh = req.query.refresh === '1';
  const backendBase = (process.env.BACKEND_URL || 'http://127.0.0.1:8080').replace(/\/+$/, '');
  try {
    const { payload, source } = await getReferenceCatalogPayload(backendBase, refresh);
    res.set('X-Reference-Catalog-Source', source);
    res.set('Cache-Control', source === 'stale-cache' ? 'no-cache' : 'public, max-age=60, s-maxage=3600, stale-while-revalidate=86400');
    return res.json(payload);
  } catch (err) {
    console.warn('[Catalog] Cannot fetch from backend API:', err.message);
    return res.status(503).json({ data: null, error: { code: 'REFERENCE_CATALOG_UNAVAILABLE', message: 'Kho mẫu từ cơ sở dữ liệu chưa sẵn sàng.' } });
  }
});

// Lazy-load phân trang phía server cho trang Mẫu đơn chung (/document-storages):
// chỉ trả về đúng trang đang xem (mặc định 12 mẫu) + đường dẫn thumbnail WebP nhẹ (~18KB) thay vì đổ toàn bộ kho mẫu.
app.get('/api/reference-catalog/page', async (req, res) => {
  const refresh = req.query.refresh === '1';
  const includeMeta = req.query.include_meta !== '0';
  const page = Math.max(1, parseInt(String(req.query.page || '1'), 10) || 1);
  const pageSize = Math.min(48, Math.max(1, parseInt(String(req.query.page_size || '12'), 10) || 12));
  const domainFilter = typeof req.query.domain === 'string' ? req.query.domain.trim() : '';
  const procedureFilter = typeof req.query.procedure === 'string' ? req.query.procedure.trim() : '';
  const queryText = typeof req.query.q === 'string' ? req.query.q.slice(0, 200) : '';
  const words = normalizeCatalogSearch(queryText).split(/\s+/).filter(Boolean);
  const backendBase = (process.env.BACKEND_URL || 'http://127.0.0.1:8080').replace(/\/+$/, '');

  try {
    const merged = await getMergedCatalog(backendBase, refresh);
    const domainRows = domainFilter
      ? merged.indexed.filter((entry) => entry.item.domain === domainFilter)
      : merged.indexed;

    let procedureChoices;
    if (includeMeta) {
      const choiceMap = new Map();
      for (const entry of domainRows) {
        for (const group of entry.procs) {
          choiceMap.set(group.key, groupLabelOf(group));
        }
      }
      procedureChoices = Array.from(choiceMap.entries()).sort((a, b) => a[1].localeCompare(b[1], 'vi'));
    }

    const matches = domainRows.filter((entry) =>
      (!procedureFilter || entry.procs.some((p) => p.key === procedureFilter || p.code === procedureFilter))
      && (!words.length || words.every((w) => entry.searchText.includes(w)))
    );

    const total = matches.length;
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const safePage = Math.min(page, totalPages);
    const first = (safePage - 1) * pageSize;
    const pageItems = matches.slice(first, first + pageSize).map(({ item, procs }) => ({
      id: item.id,
      name: item.name,
      description: item.description || '',
      domain: item.domain,
      procedure: item.procedure,
      procedure_code: item.procedure_code || '',
      procedure_name: item.procedure_name || '',
      procedures: procs,
      page_count: item.page_count || 1,
      format: item.format || 'PDF',
      thumb: resolveItemThumb(item),
      preview: Array.isArray(item.pages) && item.pages[0] ? item.pages[0] : null,
      pdf: item.pdf || null,
      is_custom_form: Boolean(item.is_custom_form)
    }));

    const data = {
      items: pageItems,
      pagination: { page: safePage, page_size: pageSize, total, total_pages: totalPages },
      ...(includeMeta ? { domains: merged.domains, procedure_choices: procedureChoices } : {})
    };
    res.set('X-Reference-Catalog-Source', merged.source);
    res.set('Cache-Control', refresh ? 'no-cache' : 'public, max-age=60, s-maxage=300, stale-while-revalidate=3600');
    return res.json({ data, error: null });
  } catch (err) {
    console.warn('[CatalogPage] Cannot load page:', err.message);
    return res.status(503).json({ data: null, error: { code: 'REFERENCE_CATALOG_UNAVAILABLE', message: 'Kho mẫu từ cơ sở dữ liệu chưa sẵn sàng.' } });
  }
});

// Tải chi tiết đúng 1 biểu mẫu cho trang Xem mẫu (/document-viewer) thay vì kéo toàn bộ danh mục 30+ mẫu.
app.get('/api/reference-catalog/item/:id', async (req, res) => {
  const id = String(req.params.id || '').trim();
  if (!/^[A-Za-z0-9_-]{1,120}$/.test(id)) return res.sendStatus(404);
  const backendBase = (process.env.BACKEND_URL || 'http://127.0.0.1:8080').replace(/\/+$/, '');
  try {
    const merged = await getMergedCatalog(backendBase, false);
    const refMatch = merged.rawRefItems.find((entry) => entry.id === id);
    if (refMatch) {
      const relevantClassifications = merged.classifications.filter((c) =>
        c.key === refMatch.procedure || c.code === refMatch.procedure_code || c.procedure_id === refMatch.procedure_id
      );
      res.set('Cache-Control', 'public, max-age=60, s-maxage=300, stale-while-revalidate=3600');
      return res.json({ data: { item: refMatch, classifications: relevantClassifications }, error: null });
    }

    const mergedMatch = merged.indexed.find((entry) => entry.item.id === id)?.item || null;
    let customRaw = null;
    if (!mergedMatch) {
      const customRes = await fetchGetWithRetry(`${backendBase}/api/procedures/form-templates/${encodeURIComponent(id)}`, {
        signal: AbortSignal.timeout(10000), headers: { Accept: 'application/json' }
      }).catch(() => null);
      if (customRes?.ok) {
        const json = await customRes.json().catch(() => null);
        if (json?.data && typeof json.data.id === 'string' && typeof json.data.name === 'string') {
          customRaw = json.data;
        }
      }
    }

    const customItem = mergedMatch || (customRaw ? buildCustomCatalogItem(customRaw, merged.classifications) : null);
    if (!customItem) return res.status(404).json({ data: null, error: { code: 'NOT_FOUND', message: 'Không tìm thấy mẫu.' } });

    // Nếu thủ tục của mẫu tự tạo đã có bản PDF tham khảo chính thức nhiều trang trong kho thì ưu tiên bản đó.
    const linkedRef = merged.rawRefItems.find((it) =>
      (customItem.procedure_code && (it.procedure_code === customItem.procedure_code || (it.procedures || []).some((p) => p.code === customItem.procedure_code)))
      || (customItem.procedure && (it.procedure === customItem.procedure || (it.procedures || []).some((p) => p.key === customItem.procedure)))
    );
    const finalItem = (linkedRef && Array.isArray(linkedRef.pages) && linkedRef.pages.length > 0) ? linkedRef : customItem;
    const relevantClassifications = merged.classifications.filter((c) =>
      c.key === finalItem.procedure || c.code === finalItem.procedure_code || c.procedure_id === finalItem.procedure_id
    );
    res.set('Cache-Control', 'public, max-age=60, s-maxage=300, stale-while-revalidate=3600');
    return res.json({ data: { item: finalItem, classifications: relevantClassifications }, error: null });
  } catch (err) {
    console.warn('[CatalogItem] Cannot load item:', err.message);
    return res.status(503).json({ data: null, error: { code: 'REFERENCE_CATALOG_UNAVAILABLE', message: 'Chưa tải được tài liệu.' } });
  }
});

app.get('/api/reference-assets/:assetName', async (req, res) => {
  const { assetName } = req.params;
  if (!/^[a-z0-9-]+\.(png|pdf)$/.test(assetName) || assetName.length > 180) return res.sendStatus(404);
  const backendBase = (process.env.BACKEND_URL || 'http://127.0.0.1:8080').replace(/\/+$/, '');
  try {
    const response = await fetchGetWithRetry(`${backendBase}/api/contracts/reference-assets/${assetName}`, {
      signal: AbortSignal.timeout(15000)
    });
    if (!response.ok) return res.sendStatus(response.status === 404 ? 404 : 503);
    const mediaType = assetName.endsWith('.pdf') ? 'application/pdf' : 'image/png';
    if (response.headers.get('content-type')?.split(';')[0] !== mediaType) throw new Error('Invalid asset');
    const body = Buffer.from(await response.arrayBuffer());
    res.set('Content-Type', mediaType);
    res.set('Content-Disposition', `inline; filename="${assetName}"`);
    res.set('X-Content-Type-Options', 'nosniff');
    res.set('Cache-Control', 'public, max-age=86400, stale-while-revalidate=604800');
    return res.send(body);
  } catch {
    return res.sendStatus(503);
  }
});

const PROXY_REQUEST_HEADERS = [
  'cookie', 'authorization', 'content-type', 'accept', 'x-request-id', 'idempotency-key'
];
const PROXY_RESPONSE_HEADERS_TO_SKIP = new Set([
  'connection', 'content-length', 'transfer-encoding', 'content-encoding',
  'keep-alive', 'proxy-authenticate', 'proxy-authorization', 'te', 'trailer', 'upgrade'
]);

// Proxy Contract and Procedure APIs through the gateway.
const proxyApi = (service, onMutation) => async (req, res) => {
  const backendBase = (process.env.BACKEND_URL || 'http://127.0.0.1:8080').replace(/\/+$/, '');
  const hasBodyMethod = req.method !== 'GET' && req.method !== 'HEAD';
  const headers = {};
  for (const name of PROXY_REQUEST_HEADERS) {
    const value = req.get(name);
    if (value !== undefined) headers[name] = value;
  }

  try {
    const fetchOptions = {
      method: req.method,
      headers,
      signal: AbortSignal.timeout(30000)
    };
    if (hasBodyMethod && (Number(req.get('content-length')) > 0 || req.get('transfer-encoding'))) {
      fetchOptions.body = req;
      fetchOptions.duplex = 'half';
    }

    const response = await fetch(`${backendBase}${req.originalUrl}`, fetchOptions);
    if (hasBodyMethod && response.ok) onMutation?.();

    const buffer = Buffer.from(await response.arrayBuffer());
    const connectionHeaders = (response.headers.get('connection') || '')
      .toLowerCase().split(',').map((name) => name.trim());
    for (const [name, value] of response.headers) {
      if (PROXY_RESPONSE_HEADERS_TO_SKIP.has(name) || connectionHeaders.includes(name) ||
          Object.hasOwn(SECURITY_HEADERS, name) || name === 'set-cookie') continue;
      res.setHeader(name, value);
    }
    for (const cookie of response.headers.getSetCookie()) res.append('Set-Cookie', cookie);

    res.status(response.status);
    return req.method === 'HEAD' ? res.end() : res.send(buffer);
  } catch (err) {
    console.warn(`[Proxy] ${req.baseUrl} error:`, err.message);
    return res.status(503).json({ error: `Backend ${service} service unreachable` });
  }
};

app.use('/api/contracts', proxyApi('contract', () => {
  invalidateCatalogMemory({ reference: true });
}));
app.use('/api/procedures', proxyApi('procedure', () => {
  invalidateCatalogMemory({ custom: true });
}));

app.get('/', (req, res) => {
  res.sendFile(path.join(pagesDirectory, 'welcome.html'));
});

// Đăng nhập và Đăng ký là hai khung trên cùng một trang; đường dẫn quyết định khung nào nằm trước.
app.get(['/login', '/signup'], (req, res) => {
  res.sendFile(path.join(pagesDirectory, 'auth.html'));
});

// Điều khoản sử dụng & Chính sách bảo vệ dữ liệu cá nhân (link từ trang Đăng ký).
app.get('/dieu-khoan', (req, res) => {
  res.sendFile(path.join(pagesDirectory, 'dieu-khoan.html'));
});

app.get('/forgot-password', (req, res) => {
  res.sendFile(path.join(pagesDirectory, 'forgot-password.html'));
});

// Bộ nhớ đệm (in-memory cache) cấu hình Firebase để tránh đọc đĩa và parse regex mỗi request
let cachedFirebaseConfig = null;

app.get('/api/app-config', (req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json({ apiBaseUrl: resolveApiBaseUrl(req) });
});

// Cấu hình Firebase (web config, công khai, không phải bí mật). Thứ tự ưu tiên:
//   1. Biến môi trường FIREBASE_CONFIG (JSON)
//   2. `const firebaseConfig = {...};` trong file .env (chạy local)
//   3. firebase-config.json đi kèm code (bản deploy Vercel không có .env)
const loadFirebaseConfig = () => {
  if (process.env.FIREBASE_CONFIG) {
    return JSON.parse(process.env.FIREBASE_CONFIG);
  }
  try {
    const configSource = fs.readFileSync(path.join(__dirname, '..', '..', '.env'), 'utf8');
    const configMatch = configSource.match(/const\s+firebaseConfig\s*=\s*(\{[\s\S]*?\})\s*;/);
    if (configMatch) {
      return JSON.parse(configMatch[1].replace(/([{,]\s*)([A-Za-z_$][\w$]*)\s*:/g, '$1"$2":'));
    }
  } catch {
    // Không có .env (vd. trên Vercel) → dùng file cấu hình đi kèm
  }
  return require('./firebase-config.json');
};

app.get('/api/firebase-config', (req, res) => {
  if (cachedFirebaseConfig) {
    res.set('Cache-Control', 'public, max-age=3600');
    return res.json(cachedFirebaseConfig);
  }

  try {
    const configObject = loadFirebaseConfig();
    const publicKeys = [
      'apiKey',
      'authDomain',
      'projectId',
      'storageBucket',
      'messagingSenderId',
      'appId',
      'measurementId'
    ];
    const publicConfig = Object.fromEntries(
      publicKeys
        .filter((key) => typeof configObject[key] === 'string')
        .map((key) => [key, configObject[key]])
    );

    if (!publicConfig.apiKey || !publicConfig.authDomain || !publicConfig.projectId || !publicConfig.appId) {
      return res.status(503).json({ error: 'Firebase configuration is incomplete.' });
    }

    cachedFirebaseConfig = publicConfig;
    res.set('Cache-Control', 'public, max-age=3600');
    return res.json(cachedFirebaseConfig);
  } catch {
    return res.status(503).json({ error: 'Firebase configuration could not be loaded.' });
  }
});

app.get('/dashboard', sendAdminPage('dashboard.html'));

app.get('/landforms', sendAdminPage('LandForms-admin.html'));
app.get('/land-forms', (req, res) => res.redirect(301, '/landforms'));

app.get('/detail-information', sendUserPage('detail-information.html'));

app.get('/user-management', sendAdminPage('user-management.html'));
app.get('/lawyer-management', sendAdminPage('lawyer-management.html'));
app.get('/admin-reports', sendAdminPage('admin-reports.html'));
app.get('/admin-broadcasts', sendAdminPage('admin-broadcasts.html'));
// Đường dẫn cũ / đường dẫn trong notification DB chuyển về route FE hiện hành
app.get('/report-management', (req, res) => res.redirect(301, '/admin-reports'));
app.get('/announcements', (req, res) => res.redirect(301, '/admin-broadcasts'));
app.get('/admin/reports', (req, res) => res.redirect(302, '/admin-reports'));
app.get('/admin/reports/:id', (req, res) => res.redirect(302, `/admin-reports?report=${encodeURIComponent(req.params.id)}`));
app.get('/documents', (req, res) => res.redirect(302, '/detail-information'));
app.get('/documents/:id', (req, res) => res.redirect(302, '/detail-information'));
app.get('/contracts', (req, res) => res.redirect(302, '/user-dashboard'));
app.get('/contracts/drafts/:id', (req, res) => res.redirect(302, '/user-dashboard'));
app.get('/procedures', (req, res) => res.redirect(302, '/user-dashboard'));
app.get('/procedures/records/:id', (req, res) => res.redirect(302, '/user-dashboard'));
app.get('/lawyer/dashboard', (req, res) => res.redirect(302, '/user-dashboard'));
// Keep the existing Procedure library available on its own route.
app.get('/form-library', sendUserPage('form-library.html'));

app.get('/businessforms', sendAdminPage('business-form-templates.html'));
app.get('/business-form-templates', (req, res) => res.redirect(301, '/businessforms'));

// Trang Thêm/Sửa mẫu đơn dùng chung cho Hồ sơ đất đai và Hồ sơ hộ kinh doanh.
app.get('/form-templates/editor', sendAdminPage('form-template-editor.html'));

app.get('/user-dashboard', sendUserPage('user-dashboard.html'));

app.get('/chatbox', sendUserPage('chatbox.html'));
app.get('/user-chatbox', (req, res) => res.redirect(301, '/chatbox'));

app.get('/location-search', sendUserPage('location-search.html'));

app.get('/account', sendUserPage('account.html'));

app.get('/support', sendUserPage('support.html'));
app.get('/report', (req, res) => res.redirect(301, '/support'));

app.get('/document-storages', sendUserPage('contract-catalog.html'));

app.get('/dien-mau-don', (req, res) => {
  const template = typeof req.query.template === 'string' ? `?template=${encodeURIComponent(req.query.template)}` : '';
  res.redirect(302, `/document-viewer${template}`);
});

app.get('/document-viewer', sendUserPage('contract-viewer.html'));

// Đường dẫn cũ của trang làm đơn (đã bỏ) chuyển về Tạo hồ sơ, giữ ?template=.
app.get('/lam-don', (req, res) => res.redirect(`/application-submission${req.query.template ? `?template=${encodeURIComponent(String(req.query.template))}` : ''}`));
// Bí danh tương thích cho đường dẫn điền mẫu đơn hiện tại.
app.get('/form-fill', (req, res) => res.redirect(`/application-submission${req.query.template ? `?template=${encodeURIComponent(String(req.query.template))}` : ''}`));

app.get('/lawyer-registration', sendUserPage('lawyer-registration.html'));

app.get('/api/application-submission-view', (req, res) => {
  res.sendFile(path.join(pagesDirectory, 'application-submission.html'));
});

app.get('/application-submission', sendUserPage('user-dashboard.html'));

// Đường dẫn cũ (bookmark, link đã gửi) chuyển sang tên mới, giữ nguyên tham số ?procedure=...
const renamedPaths = {
  '/applicationSubmission': '/application-submission',
  '/kho-mau-don-tham-khao': '/document-storages',
  '/document-templates': '/document-storages',
  '/land-forms': '/landforms',
  '/business-form-templates': '/businessforms',
  '/xem-mau-don': '/document-viewer'
};
Object.entries(renamedPaths).forEach(([oldPath, newPath]) => {
  app.get(oldPath, (req, res) => {
    res.redirect(301, req.originalUrl.replace(oldPath, newPath));
  });
});

// Trang 404 cho mọi đường dẫn không khớp ở trên; đường dẫn /api/ trả JSON.
app.use((req, res) => {
  if (req.path.startsWith('/api/')) return res.status(404).json({ message: 'Không tìm thấy' });
  res.status(404).sendFile(path.join(pagesDirectory, 'not-found.html'));
});

// Bắt đầu lắng nghe các kết nối
if (require.main === module) {
  app.listen(port, () => {
    console.log(`Server đang chạy tại http://localhost:${port}`);
    // Làm ấm bộ đệm kho mẫu ở nền ngay sau khi server sẵn sàng để lượt mở Mẫu đơn chung đầu tiên phản hồi tức thì.
    const backendBase = (process.env.BACKEND_URL || 'http://127.0.0.1:8080').replace(/\/+$/, '');
    setTimeout(() => {
      getMergedCatalog(backendBase, false).catch(() => {});
    }, 250).unref();
  });
}

module.exports = app;
