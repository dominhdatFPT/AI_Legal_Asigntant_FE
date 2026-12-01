const { test } = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const zlib = require('node:zlib');

const app = require('../AI_Legal/src/index.js');
const root = path.join(__dirname, '../AI_Legal');
const publicDir = path.join(root, 'public');
const catalog = JSON.parse(fs.readFileSync(path.join(publicDir, 'reference-templates/catalog.json'), 'utf8'));

function rawRequest(server, urlPath, headers = {}) {
  return new Promise((resolve, reject) => {
    const req = http.request({
      hostname: '127.0.0.1',
      port: server.address().port,
      path: urlPath,
      method: 'GET',
      headers
    }, (res) => {
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('error', reject);
      res.on('end', () => resolve({
        status: res.statusCode,
        headers: res.headers,
        buffer: Buffer.concat(chunks)
      }));
    });
    req.on('error', reject);
    req.end();
  });
}

test('GET /api/reference-catalog/page paginates server-side, attaches WebP thumbs, merges custom templates, strips heavy fields & gzips', async (t) => {
  const previousBackend = process.env.BACKEND_URL;
  const upstreamCalls = [];
  const upstream = http.createServer((req, res) => {
    upstreamCalls.push({ url: req.url, cookie: req.headers.cookie, auth: req.headers.authorization });
    res.setHeader('Content-Type', 'application/json');
    if (req.url.startsWith('/api/contracts/reference-catalog')) {
      return res.end(JSON.stringify({ data: catalog, error: null }));
    }
    if (req.url === '/api/procedures/form-templates' || req.url.startsWith('/api/procedures/form-templates?')) {
      return res.end(JSON.stringify({
        data: {
          items: [
            {
              id: 'custom-tpl-1',
              name: 'Đơn kiến nghị riêng biệt của quản trị viên',
              domain: 'dat_dai',
              procedure_id: 'DD-999',
              content: { code: 'DD-999', description: 'Biểu mẫu kiểm thử.' },
              has_reference_pdf: true
            }
          ],
          total: 1
        },
        error: null
      }));
    }
    res.statusCode = 404;
    res.end('{}');
  });
  const server = http.createServer(app);
  await Promise.all([
    new Promise((r) => upstream.listen(0, '127.0.0.1', r)),
    new Promise((r) => server.listen(0, '127.0.0.1', r))
  ]);
  process.env.BACKEND_URL = `http://127.0.0.1:${upstream.address().port}`;
  t.after(async () => {
    if (previousBackend === undefined) delete process.env.BACKEND_URL;
    else process.env.BACKEND_URL = previousBackend;
    await Promise.all([server, upstream].map((s) => new Promise((r) => { s.close(r); s.closeAllConnections(); })));
  });

  // 1. Page 1 with Accept-Encoding: gzip and user headers (must NOT be forwarded upstream)
  const page1Res = await rawRequest(server, '/api/reference-catalog/page?page=1&page_size=12&include_meta=1', {
    'Accept-Encoding': 'gzip',
    Cookie: 'access_token=secret',
    Authorization: 'Bearer secret'
  });
  assert.equal(page1Res.status, 200);
  assert.equal(page1Res.headers['content-encoding'], 'gzip');
  const page1 = JSON.parse(zlib.gunzipSync(page1Res.buffer).toString('utf8'));
  assert.equal(page1.data.items.length, 12);
  assert.equal(page1.data.pagination.page, 1);
  assert.equal(page1.data.pagination.total, 31); // 30 reference + 1 custom
  assert.equal(page1.data.pagination.total_pages, 3);
  assert.ok(Array.isArray(page1.data.domains) && page1.data.domains.length >= 2);
  assert.ok(Array.isArray(page1.data.procedure_choices) && page1.data.procedure_choices.length > 0);

  // Heavy fields stripped & WebP thumbnail attached
  const firstItem = page1.data.items[0];
  assert.match(firstItem.thumb, /^\/reference-templates\/thumbs\/[a-z0-9-]+\.webp$/);
  assert.equal(firstItem.text, undefined);
  assert.equal(firstItem.page_dimensions, undefined);
  assert.equal(firstItem.pages, undefined);
  assert.equal(firstItem.source_sha256, undefined);

  // Upstream received compact=true for custom templates and ZERO user auth/cookies
  assert.ok(upstreamCalls.some((c) => c.url.includes('/api/procedures/form-templates?compact=true')));
  assert.ok(upstreamCalls.every((c) => !c.cookie && !c.auth));

  // Verify WebP thumbnail actually serves with 1-year immutable cache
  const thumbRes = await rawRequest(server, firstItem.thumb);
  assert.equal(thumbRes.status, 200);
  assert.match(thumbRes.headers['content-type'], /image\/webp/);
  assert.match(thumbRes.headers['cache-control'], /immutable/);
  assert.ok(thumbRes.buffer.length > 100 && thumbRes.buffer.length < 60000);

  // 2. Page 3 with include_meta=0 omits domains/procedure_choices and includes merged custom item
  const page3Res = await rawRequest(server, '/api/reference-catalog/page?page=3&page_size=12&include_meta=0');
  const page3 = JSON.parse(page3Res.buffer.toString('utf8'));
  assert.equal(page3.data.items.length, 7);
  assert.equal(page3.data.domains, undefined);
  assert.equal(page3.data.procedure_choices, undefined);
  assert.ok(page3.data.items.some((it) => it.id === 'custom-tpl-1' && it.is_custom_form === true));

  // 3. Accent-insensitive Vietnamese search works server-side
  const searchRes = await rawRequest(server, '/api/reference-catalog/page?q=MAT+BANG+thue&include_meta=0');
  const searchData = JSON.parse(searchRes.buffer.toString('utf8'));
  assert.equal(searchData.data.pagination.total, 1);

  // 4. Single-item endpoint returns ONLY 1 item with full pages[] and rejects bad IDs
  const targetId = catalog.items[0].id;
  const itemRes = await rawRequest(server, `/api/reference-catalog/item/${targetId}`);
  assert.equal(itemRes.status, 200);
  const itemPayload = JSON.parse(itemRes.buffer.toString('utf8'));
  assert.equal(itemPayload.data.item.id, targetId);
  assert.ok(Array.isArray(itemPayload.data.item.pages) && itemPayload.data.item.pages.length === catalog.items[0].page_count);

  const missingRes = await rawRequest(server, '/api/reference-catalog/item/does-not-exist-999');
  assert.equal(missingRes.status, 404);
  const traversalRes = await rawRequest(server, '/api/reference-catalog/item/..%2Fsecret');
  assert.equal(traversalRes.status, 404);
});

test('User pages enforce lazy-load facades, bundled FX, subsetted icon fonts, API base inline & static Cache-Control', async (t) => {
  const server = app.listen(0, '127.0.0.1');
  t.after(() => new Promise((r) => { server.close(r); server.closeAllConnections(); }));
  await once(server, 'listening');

  const dash = await rawRequest(server, '/user-dashboard');
  assert.equal(dash.status, 200);
  const dashHtml = dash.buffer.toString('utf8');
  assert.match(dashHtml, /globalThis\.__API_BASE_URL__="http:\/\/127\.0\.0\.1:8080"/);
  assert.match(dashHtml, /src="\/bundles\/user-shell-chat\.[0-9a-f]{10}\.js"/);
  assert.doesNotMatch(dashHtml, /href="\/admin-ai-chat\.css(?:\?src=[^"]*)?"/);
  assert.doesNotMatch(dashHtml, /src="\/admin-ai-chat\.js"/);
  assert.doesNotMatch(dashHtml, /src="\/report-ui\.js"/);
  assert.doesNotMatch(dashHtml, /src="\/notification-bell\.js"/);
  assert.match(dashHtml, /\/user-dashboard-fx\.js/);
  assert.match(dashHtml, /dong-son-drum-face-sm\.png/);

  const formLib = await rawRequest(server, '/form-library');
  const formLibHtml = formLib.buffer.toString('utf8');
  assert.doesNotMatch(formLibHtml, /fonts\.googleapis\.com/);
  assert.match(formLibHtml, /href="\/_assets\/form-library\.[0-9a-f]{10}\.css(?:\?src=[^"]*)?"/);
  assert.match(formLibHtml, /src="\/bundles\/page-form-library\.[0-9a-f]{10}\.js"/);

  const jsRes = await rawRequest(server, '/ai-chat-launcher.js');
  assert.equal(jsRes.status, 200);
  assert.match(jsRes.headers['cache-control'], /max-age=\d+/);
  assert.match(jsRes.headers['cache-control'], /stale-while-revalidate=/);

  // Admin legal documents page: consolidated into 1 immutable CSS bundle, 1 immutable JS bundle,
  // local WebP logo + favicon, self-hosted fonts, and zero Google Fonts / external logo / SVG data URIs.
  const legalPage = await rawRequest(server, '/admin-legal-documents');
  assert.equal(legalPage.status, 200);
  const legalHtml = legalPage.buffer.toString('utf8');
  assert.doesNotMatch(legalHtml, /fonts\.googleapis\.com|fonts\.gstatic\.com|lh3\.googleusercontent\.com/);
  assert.match(legalHtml, /<link rel="icon" href="\/images\/national-service-logo\.webp"/);
  const cssLinks = [...legalHtml.matchAll(/<link\b[^>]*rel="stylesheet"[^>]*href="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(cssLinks.length, 1);
  assert.match(cssLinks[0], /^\/_assets\/admin-legal-documents\.[0-9a-f]{10}\.css(?:\?src=[^"]*)?$/);
  const scriptSrcs = [...legalHtml.matchAll(/<script\b[^>]*src="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(scriptSrcs.length, 1);
  assert.match(scriptSrcs[0], /^\/bundles\/page-admin-legal-documents\.[0-9a-f]{10}\.js$/);

  const cssRes = await rawRequest(server, cssLinks[0], { 'Accept-Encoding': 'gzip' });
  assert.equal(cssRes.status, 200);
  assert.equal(cssRes.headers['content-encoding'], 'gzip');
  assert.match(cssRes.headers['cache-control'], /max-age=31536000/);
  assert.match(cssRes.headers['cache-control'], /immutable/);
  const cssBody = zlib.gunzipSync(cssRes.buffer).toString('utf8');
  assert.match(cssBody, /\/fonts\/be-vietnam-pro-400\.woff2/);
  assert.match(cssBody, /\/fonts\/material-symbols-outlined\.woff2/);
  assert.doesNotMatch(cssBody, /data:image\/svg\+xml/);

  const bundleRes = await rawRequest(server, scriptSrcs[0], { 'Accept-Encoding': 'gzip' });
  assert.equal(bundleRes.status, 200);
  assert.match(bundleRes.headers['cache-control'], /max-age=31536000/);
  assert.match(bundleRes.headers['cache-control'], /immutable/);

  const fontRes = await rawRequest(server, '/fonts/material-symbols-outlined.woff2');
  assert.equal(fontRes.status, 200);
  assert.match(fontRes.headers['cache-control'], /immutable/);

  const logoRes = await rawRequest(server, '/images/national-service-logo.webp');
  assert.equal(logoRes.status, 200);
  assert.match(logoRes.headers['cache-control'], /immutable/);
  assert.ok(logoRes.buffer.length < 10000);

  // Every route across the entire system enforces 1 immutable CSS bundle, 0 Google Fonts,
  // 0 external Unsplash/Google images, local favicon, and <= 3 static script tags.
  const allRoutes = [
    '/', '/login', '/signup', '/forgot-password', '/terms', '/__missing_route_check__',
    '/dashboard', '/land-form-templates', '/business-form-templates', '/form-template-editor',
    '/user-management', '/admin-legal-documents', '/admin-reports', '/admin-broadcasts',
    '/user-dashboard', '/application-submission', '/document-storages', '/form-library',
    '/document-viewer', '/location-search', '/lawyer-registration', '/chatbox',
    '/support', '/account', '/detail-information'
  ];
  for (const route of allRoutes) {
    const r = await rawRequest(server, route);
    assert.equal(r.status, route === '/__missing_route_check__' ? 404 : 200, `Unexpected status on ${route}`);
    const body = r.buffer.toString('utf8');
    assert.doesNotMatch(body, /fonts\.googleapis\.com|fonts\.gstatic\.com/, `External Google Font leaked on ${route}`);
    assert.doesNotMatch(body, /images\.unsplash\.com|lh3\.googleusercontent\.com/, `External image leaked on ${route}`);
    assert.match(body, /<link rel="icon" href="\/images\/national-service-logo\.webp"/, `Missing local favicon on ${route}`);
    const links = [...body.matchAll(/<link\b[^>]*rel="stylesheet"[^>]*href="([^"]+)"/g)].map((m) => m[1]);
    assert.equal(links.length, 1, `Expected 1 CSS bundle on ${route}, got ${links.length}`);
    assert.match(links[0], /^\/_assets\/[a-z0-9-]+\.[0-9a-f]{10}\.css(?:\?src=[^"]*)?$/, `Non-immutable CSS on ${route}`);
    const scripts = [...body.matchAll(/<script\b[^>]*src="([^"]+)"/g)].map((m) => m[1]);
    assert.ok(scripts.length <= 2, `Too many static <script src> tags on ${route}: ${scripts.join(', ')}`);
    for (const s of scripts) {
      assert.match(s, /^\/bundles\/[a-z0-9-]+\.[0-9a-f]{10}\.js$/, `Unbundled JS tag ${s} on ${route}`);
    }
  }
});

test('Startup API consolidation: /auth/session user skips /users/me and admin /notifications report_summary skips /reports/summary', async () => {
  const dataUrl = (text) => 'data:text/javascript;base64,' + Buffer.from(text).toString('base64');
  const storage = () => {
    const map = new Map();
    return {
      getItem: (k) => map.get(k) ?? null,
      setItem: (k, v) => map.set(k, v),
      removeItem: (k) => map.delete(k),
      get length() { return map.size; },
      key: (i) => Array.from(map.keys())[i] ?? null
    };
  };
  globalThis.localStorage = storage();
  globalThis.sessionStorage = storage();
  globalThis.BroadcastChannel = class { postMessage() {} close() {} };
  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    value: { onLine: true, locks: { request: (_n, _o, task) => task() } }
  });
  const calls = [];
  globalThis.window = new EventTarget();
  window.location = { pathname: '/admin-legal-documents', search: '', replace() {}, reload() {} };
  globalThis.document = new EventTarget();
  document.hidden = false;
  document.querySelectorAll = () => [];
  document.getElementById = () => null;
  globalThis.fetch = async (url) => {
    if (url === '/api/app-config') return new Response(JSON.stringify({ apiBaseUrl: 'http://localhost:8080' }));
    const parsed = new URL(url);
    calls.push(parsed.pathname);
    if (parsed.pathname === '/api/users/auth/session') {
      return new Response(JSON.stringify({
        data: {
          state: 'ready',
          jti: 'jti-admin-1',
          user_id: 'admin-1',
          expires_in: 900,
          renewed: false,
          user: { id: 'admin-1', role: 'admin', full_name: 'Quản trị viên' }
        },
        error: null
      }));
    }
    throw new Error('Unexpected fetch ' + parsed.pathname);
  };

  const coordUrl = dataUrl(fs.readFileSync(path.join(publicDir, 'session-coordinator.mjs'), 'utf8') + '\n// cons1');
  const queryUrl = dataUrl(fs.readFileSync(path.join(publicDir, 'api-query.mjs'), 'utf8') + '\n// cons1');
  const authSrc = fs.readFileSync(path.join(publicDir, 'auth-api.js'), 'utf8')
    .replace("'/session-coordinator.mjs'", JSON.stringify(coordUrl))
    .replace("'/api-query.mjs'", JSON.stringify(queryUrl));
  const auth = await import(dataUrl(authSrc + '\n// cons1'));

  const user = await auth.protectPage(['admin']);
  assert.equal(user.id, 'admin-1');
  assert.equal(user.role, 'admin');
  assert.deepEqual(calls, ['/api/users/auth/session']);
});

test('Web Storage hardening: no jti/notification PII persisted, legacy keys purged, and tampered role cannot bypass protectPage', async () => {
  const dataUrl = (text) => 'data:text/javascript;base64,' + Buffer.from(text).toString('base64');
  const storage = () => {
    const map = new Map();
    return {
      getItem: (k) => map.get(k) ?? null,
      setItem: (k, v) => map.set(k, v),
      removeItem: (k) => map.delete(k),
      get length() { return map.size; },
      key: (i) => Array.from(map.keys())[i] ?? null,
      keys: () => Array.from(map.keys())
    };
  };
  const ls = storage();
  const ss = storage();
  // Seed legacy / sensitive leftovers before loading auth-api & session-coordinator
  ls.setItem('ai_legal_support_db', '{"reports":[{"secret":"old"}]}');
  ss.setItem('ai-legal:session:v2:lease', '{"jti":"leaked-jti"}');
  ss.setItem('ai_legal_user_meta', '{"role":"admin"}');
  ss.setItem('ai_legal_notif_cache_v1', '{"items":[{"message":"private"}]}');
  ss.setItem('custom_templates_cache_v2', '{"items":[]}');
  ss.setItem('reference_catalog_cache_v2', '{"items":[]}');
  ss.setItem('ai_legal_breadcrumbs', '["click secret"]');
  // Attacker tampers ai_legal_user role to admin in sessionStorage
  ss.setItem('ai_legal_user', JSON.stringify({ id: 'u-1', role: 'admin', full_name: 'Fake Admin' }));

  globalThis.localStorage = ls;
  globalThis.sessionStorage = ss;
  globalThis.BroadcastChannel = class { postMessage() {} close() {} };
  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    value: { onLine: true, locks: { request: (_n, _o, task) => task() } }
  });

  const redirects = [];
  globalThis.window = new EventTarget();
  window.location = { pathname: '/dashboard', search: '', replace: (u) => redirects.push(u), reload() {} };
  globalThis.document = new EventTarget();
  document.hidden = false;
  document.querySelectorAll = () => [];
  document.getElementById = () => null;
  globalThis.fetch = async (url) => {
    if (url === '/api/app-config') return new Response(JSON.stringify({ apiBaseUrl: 'http://localhost:8080' }));
    const parsed = new URL(url);
    if (parsed.pathname === '/api/users/auth/session') {
      return new Response(JSON.stringify({ data: { state: 'ready', jti: 'secret-jti-123', user_id: 'u-1', expires_in: 900, renewed: false }, error: null }));
    }
    if (parsed.pathname === '/api/users/me') {
      // Authoritative backend says user is actually citizen, NOT admin!
      return new Response(JSON.stringify({ data: { id: 'u-1', role: 'citizen', full_name: 'Công dân thật' }, error: null }));
    }
    throw new Error('Unexpected fetch ' + url);
  };

  const coordUrl = dataUrl(fs.readFileSync(path.join(publicDir, 'session-coordinator.mjs'), 'utf8') + '\n// sec');
  const queryUrl = dataUrl(fs.readFileSync(path.join(publicDir, 'api-query.mjs'), 'utf8') + '\n// sec');
  const authSrc = fs.readFileSync(path.join(publicDir, 'auth-api.js'), 'utf8')
    .replace("'/session-coordinator.mjs'", JSON.stringify(coordUrl))
    .replace("'/api-query.mjs'", JSON.stringify(queryUrl));
  const auth = await import(dataUrl(authSrc + '\n// sec'));

  // 1. Legacy keys purged immediately on module boot
  assert.equal(ls.getItem('ai_legal_support_db'), null);
  assert.equal(ss.getItem('ai-legal:session:v2:lease'), null);
  assert.equal(ss.getItem('ai_legal_user_meta'), null);
  assert.equal(ss.getItem('ai_legal_notif_cache_v1'), null);
  assert.equal(ss.getItem('custom_templates_cache_v2'), null);
  assert.equal(ss.getItem('reference_catalog_cache_v2'), null);

  // 2. Tampered sessionStorage role='admin' MUST NOT bypass protectPage(['admin'])
  const pendingProtect = auth.protectPage(['admin']);
  await new Promise((r) => setTimeout(r, 30));
  assert.deepEqual(redirects, ['/user-dashboard']);
  assert.equal(ss.getItem('ai-legal:session:v2:lease'), null, 'jti must never be persisted to sessionStorage');
  assert.equal(ss.getItem('ai_legal_user_meta'), null);

  // 3. clearSession wipes breadcrumbs, user cache and chat pointers completely
  ss.setItem('ai_legal_active_conv_u-1', 'conv-1');
  auth.clearSession();
  assert.equal(ss.getItem('ai_legal_breadcrumbs'), null);
  assert.equal(ss.getItem('ai_legal_user'), null);
  assert.equal(ss.getItem('ai_legal_active_conv_u-1'), null);
  void pendingProtect;
});
