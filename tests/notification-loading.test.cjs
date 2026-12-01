const { test } = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');

const app = require('../AI_Legal/src/index.js');

const publicDir = path.join(__dirname, '../AI_Legal/public');
const source = (name) => fs.readFileSync(path.join(publicDir, name), 'utf8');
const dataUrl = (text) => 'data:text/javascript;base64,' + Buffer.from(text).toString('base64');
const pause = (ms = 20) => new Promise((resolve) => setTimeout(resolve, ms));
const json = (data, status = 200, error = null) => new Response(JSON.stringify({ data, error }), { status });

let serial = 0;

const createNode = (tag) => {
  const children = [];
  const listeners = new Map();
  return {
    tagName: tag.toUpperCase(),
    className: '',
    textContent: '',
    hidden: false,
    disabled: false,
    href: '',
    dataset: {},
    style: {},
    children,
    listeners,
    setAttribute() {},
    getAttribute() { return ''; },
    getBoundingClientRect() { return { left: 100, right: 200 }; },
    querySelector() { return null; },
    querySelectorAll() { return []; },
    addEventListener(type, fn) {
      if (!listeners.has(type)) listeners.set(type, []);
      listeners.get(type).push(fn);
    },
    click() {
      const event = { button: 0, preventDefault() {}, composedPath() { return []; } };
      for (const fn of listeners.get('click') || []) fn(event);
    },
    append(...nodes) { children.push(...nodes); },
    replaceChildren(...nodes) { children.splice(0, children.length, ...nodes); },
    focus() {}
  };
};

function setupDomAndFetch({ fetchOverride } = {}) {
  const requests = [];
  const sources = [];
  const timers = new Map();
  let nextTimer = 0;

  delete globalThis.indexedDB;
  let tail = Promise.resolve();
  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    value: {
      onLine: true,
      locks: {
        request: (_name, _options, task) => {
          const running = tail.then(task);
          tail = running.catch(() => {});
          return running;
        }
      }
    }
  });
  globalThis.BroadcastChannel = class { postMessage() {} close() {} };
  const store = () => {
    const map = new Map();
    return { getItem: (k) => map.get(k) ?? null, setItem: (k, v) => map.set(k, v), removeItem: (k) => map.delete(k) };
  };
  globalThis.localStorage = store();
  globalThis.sessionStorage = store();
  globalThis.window = new EventTarget();
  window.location = { pathname: '/user-dashboard', search: '', href: '', replace() {}, reload() {} };
  globalThis.location = window.location;
  globalThis.innerWidth = 1280;
  globalThis.innerHeight = 720;

  const root = createNode('div');
  root.dataset = {};
  globalThis.document = new EventTarget();
  document.hidden = false;
  document.documentElement = createNode('html');
  document.body = createNode('body');
  document.createElement = createNode;
  document.createElementNS = (_ns, tag) => createNode(tag);
  document.querySelector = () => null;
  document.querySelectorAll = (selector) => (selector === '[data-notification-bell]' ? [root] : []);

  globalThis.EventSource = class {
    constructor(url, options) {
      this.url = url;
      this.options = options;
      this.closed = false;
      this.readyState = 1;
      this._listeners = new Map();
      sources.push(this);
    }
    addEventListener(type, fn) {
      if (!this._listeners.has(type)) this._listeners.set(type, []);
      this._listeners.get(type).push(fn);
    }
    emit(type, data) {
      const event = { data: typeof data === 'string' ? data : JSON.stringify(data) };
      for (const fn of this._listeners.get(type) || []) fn(event);
    }
    close() {
      this.closed = true;
      this.readyState = 2;
    }
  };
  window.EventSource = globalThis.EventSource;

  globalThis.fetch = async (url, options = {}) => {
    if (url === '/api/app-config') return new Response(JSON.stringify({ apiBaseUrl: 'http://localhost:8080' }));
    const parsed = new URL(url);
    const fullPath = parsed.pathname + parsed.search;
    requests.push({ method: options.method || 'GET', path: fullPath, pathname: parsed.pathname, searchParams: parsed.searchParams });
    if (fetchOverride) {
      const custom = await fetchOverride(parsed, options, requests);
      if (custom) return custom;
    }
    if (parsed.pathname === '/api/users/auth/session') {
      return json({ state: 'ready', user_id: 'user-1', jti: 'jti-1', expires_in: 900, renewed: false });
    }
    if (parsed.pathname === '/api/users/me') {
      return json({ id: 'user-1', role: 'citizen', full_name: 'Nam' });
    }
    if (parsed.pathname === '/api/notifications') {
      return json({ items: [], has_more: false, unread_count: 0 });
    }
    if (parsed.pathname === '/api/admin/reports/summary') {
      return json({ pending: 3, in_review: 1, critical_open: 1 });
    }
    if (parsed.pathname === '/api/admin/broadcasts') {
      return json({
        items: [{ id: 'bc-1', status: 'sent', title: 'Test', content: 'Body', read_count: 2 }],
        total: 1,
        limit: 10,
        offset: 0,
        pagination: { page: 2, page_size: 10, total: 1, total_pages: 1 },
        summary: { sent: 1 }
      });
    }
    throw new Error(`Unexpected fetch: ${fullPath}`);
  };

  const timerShim = {
    setInterval: () => ++nextTimer,
    clearInterval: () => {},
    setTimeout: (fn, ms) => { const id = ++nextTimer; timers.set(id, { fn, ms }); return id; },
    clearTimeout: (id) => timers.delete(id)
  };

  const coordinatorUrl = dataUrl(source('session-coordinator.mjs') + `\n// c ${++serial}`);
  const queryUrl = dataUrl(source('api-query.mjs') + `\n// q ${++serial}`);
  const catalogUrl = dataUrl(source('support-catalog.js') + `\n// cat ${++serial}`);
  const authUrl = dataUrl(
    source('auth-api.js')
      .replace("'/session-coordinator.mjs'", JSON.stringify(coordinatorUrl))
      .replace("'/api-query.mjs'", JSON.stringify(queryUrl)) + `\n// a ${++serial}`
  );
  const supportUrl = dataUrl(
    source('support-api.js')
      .replace("'/auth-api.js'", JSON.stringify(authUrl))
      .replace("'/api-query.mjs'", JSON.stringify(queryUrl)) + `\n// s ${++serial}`
  );
  const reportUiUrl = dataUrl(
    source('report-ui.js')
      .replace("'/auth-api.js'", JSON.stringify(authUrl))
      .replace("'/support-api.js'", JSON.stringify(supportUrl))
      .replace("'/support-catalog.js'", JSON.stringify(catalogUrl)) + `\n// rui ${++serial}`
  );
  const streamUrl = dataUrl(
    `const setTimeout = globalThis.__notifTimers.setTimeout;\nconst clearTimeout = globalThis.__notifTimers.clearTimeout;\n` +
    source('auth-stream.js').replace("'/auth-api.js'", JSON.stringify(authUrl)) + `\n// st ${++serial}`
  );
  const bellUrl = dataUrl(
    `const setInterval = globalThis.__notifTimers.setInterval;\nconst clearInterval = globalThis.__notifTimers.clearInterval;\n` +
    source('notification-bell.js')
      .replace("'/support-api.js'", JSON.stringify(supportUrl))
      .replace("'/auth-api.js'", JSON.stringify(authUrl))
      .replace("'/auth-stream.js'", JSON.stringify(streamUrl))
      .replace('init().catch(() => {});', 'globalThis.__bellReady = init();') + `\n// b ${++serial}`
  );

  globalThis.__notifTimers = timerShim;
  return { root, requests, sources, timers, supportUrl, reportUiUrl, bellUrl };
}

test('notification-bell keeps live SSE across pageshow/visibility and skips duplicate initial open refresh', async () => {
  const { requests, sources, timers, bellUrl } = setupDomAndFetch();
  await import(bellUrl);
  await globalThis.__bellReady;
  await pause(40);

  const notifCalls = () => requests.filter((r) => r.pathname === '/api/notifications');
  const unreadCalls = () => requests.filter((r) => r.pathname === '/api/notifications/unread-count');
  const sessionCalls = () => requests.filter((r) => r.pathname === '/api/users/auth/session');

  assert.equal(notifCalls().length, 1);
  assert.equal(notifCalls()[0].path, '/api/notifications?limit=10');
  assert.equal(notifCalls()[0].searchParams.has('_t'), false);
  assert.equal(unreadCalls().length, 0);
  assert.equal(sessionCalls().length, 1);
  assert.equal(sources.length, 1);

  sources[0].onopen();
  await pause(20);
  assert.equal(notifCalls().length, 1);

  // Initial non-persisted pageshow + visible visibilitychange MUST NOT tear down live EventSource!
  const nonPersistedShow = new Event('pageshow');
  nonPersistedShow.persisted = false;
  window.dispatchEvent(nonPersistedShow);
  document.hidden = false;
  document.dispatchEvent(new Event('visibilitychange'));
  await pause(20);
  assert.equal(sources.length, 1);
  assert.equal(sources[0].closed, false);
  assert.equal(sessionCalls().length, 1);

  // Incoming SSE notification prepends immediately without refetching GET /api/notifications!
  sources[0].emit('notification', {
    id: 'notif-live-1',
    title: 'Hồ sơ đã duyệt',
    message: 'Chúc mừng',
    icon: 'check-circle',
    action_url: '/user-dashboard',
    is_read: false,
    created_at: new Date().toISOString()
  });
  await pause(20);
  assert.equal(notifCalls().length, 1);

  // Disconnect + reconnect MUST trigger 1 catch-up refresh.
  sources[0].onerror();
  const retry = [...timers.values()].find((t) => t.ms === 1000);
  assert.ok(retry);
  retry.fn();
  await pause(30);
  assert.equal(sources.length, 2);
  sources[1].onopen();
  await pause(20);
  assert.equal(notifCalls().length, 2);
});

test('notification-bell maps all BE icons, handles markAll/hide failures gracefully, and disables old broadcast / link', async () => {
  let failMarkAll = true;
  let failHide = true;
  const now = new Date().toISOString();
  const { root, bellUrl } = setupDomAndFetch({
    fetchOverride: async (parsed) => {
      if (parsed.pathname === '/api/notifications') {
        return json({
          items: [
            { id: 'n-doc', title: 'Tài liệu', message: 'OCR xong', icon: 'file-text', action_url: '/detail-information', is_read: false, created_at: now },
            { id: 'n-ok', title: 'Chấp nhận', message: 'OK', icon: 'check-circle', action_url: '/support?tab=mine&report=r1', is_read: false, created_at: now },
            { id: 'n-rej', title: 'Từ chối', message: 'No', icon: 'x-circle', action_url: '/support?tab=mine&report=r1', is_read: false, created_at: now },
            { id: 'n-res', title: 'Khắc phục', message: 'Fixed', icon: 'shield-check', action_url: '/support?tab=mine&report=r1', is_read: false, created_at: now },
            { id: 'n-crit', title: 'Khẩn', message: 'Critical', icon: 'alert-octagon', action_url: '/admin-reports?report=r2', priority: 'critical', is_read: false, created_at: now },
            { id: 'n-bc', event_type: 'broadcast.published', title: 'Broadcast cũ', message: 'Bảo trì', icon: 'megaphone', action_url: '/', is_read: false, created_at: now }
          ],
          has_more: false,
          unread_count: 6
        });
      }
      if (parsed.pathname === '/api/notifications/read-all' && failMarkAll) {
        return json(null, 500, { code: 'INTERNAL_ERROR', message: 'Lỗi' });
      }
      if (parsed.pathname.startsWith('/api/notifications/') && failHide) {
        return json(null, 500, { code: 'INTERNAL_ERROR', message: 'Lỗi' });
      }
      return null;
    }
  });

  await import(bellUrl);
  await globalThis.__bellReady;
  await pause(40);

  const panel = root.children[1];
  const head = panel.children[0];
  const markAllBtn = head.children[1];
  const list = panel.children[1];
  assert.equal(list.children.length, 6);

  const iconClasses = list.children.map((li) => li.children[0].children[0].className);
  assert.deepEqual(iconClasses, [
    'nbell-icon nbell-icon--document',
    'nbell-icon nbell-icon--check',
    'nbell-icon nbell-icon--alert',
    'nbell-icon nbell-icon--check',
    'nbell-icon nbell-icon--alert',
    'nbell-icon nbell-icon--campaign'
  ]);

  // Old broadcast action_url="/" must render a button (non-navigating), not <a href="/">
  const bcAction = list.children[5].children[0];
  assert.equal(bcAction.tagName, 'BUTTON');
  assert.equal(bcAction.href, '');

  // Failed markAll must restore button enabled & keep items unread
  markAllBtn.click();
  await pause(20);
  assert.equal(markAllBtn.disabled, false);

  // Failed hide (500) must NOT remove item & must re-enable hide button
  const firstHideBtn = list.children[0].children[1];
  firstHideBtn.click();
  await pause(20);
  assert.equal(list.children.length, 6);
  assert.equal(firstHideBtn.disabled, false);
});

test('fetchReportSummary deduplicates concurrent callers and fetchBroadcasts sends clean RESTful params', async () => {
  const { requests, supportUrl } = setupDomAndFetch();
  const { fetchBroadcasts, fetchReportSummary, invalidateReportSummaryCache } = await import(supportUrl);

  invalidateReportSummaryCache();
  const [s1, s2] = await Promise.all([fetchReportSummary(), fetchReportSummary()]);
  assert.equal(s1.pending, 3);
  assert.equal(s2.pending, 3);
  assert.equal(requests.filter((r) => r.pathname === '/api/admin/reports/summary').length, 1);

  const res = await fetchBroadcasts({ status: 'sent', page: 2, page_size: 10 });
  const bcCalls = requests.filter((r) => r.pathname === '/api/admin/broadcasts');
  assert.equal(bcCalls.length, 1);
  assert.equal(bcCalls[0].path, '/api/admin/broadcasts?status=sent&page=2&page_size=10');
  assert.equal(bcCalls[0].searchParams.has('_t'), false);
  assert.equal(res.summary.sent, 1);
  assert.equal(res.pagination.page, 2);
});

test('report-ui normalizeCatalog maps flat BE catalog into nested ticket categories and quick_error reasons', async () => {
  const { reportUiUrl } = setupDomAndFetch();
  const { normalizeCatalog } = await import(reportUiUrl);

  const ticketNorm = normalizeCatalog({
    categories: [
      { code: 'AI_ASSISTANT', name_vi: 'Trợ lý AI' },
      { code: 'EMPTY', name_vi: 'Trống' }
    ],
    ticket_reasons: [
      { code: 'AI_WRONG_ANSWER', category_code: 'AI_ASSISTANT', kind: 'ticket', name_vi: 'Trả lời sai' }
    ],
    quick_error_reasons: [{ code: 'QE_CANNOT_LOAD', kind: 'quick_error', name_vi: 'Không tải được' }]
  }, 'ticket');
  assert.equal(ticketNorm.categories.length, 1);
  assert.equal(ticketNorm.categories[0].reasons.length, 1);
  assert.equal(ticketNorm.categories[0].reasons[0].code, 'AI_WRONG_ANSWER');

  const qeNorm = normalizeCatalog({
    quick_error_reasons: [{ code: 'QE_CANNOT_LOAD', kind: 'quick_error', name_vi: 'Không tải được' }]
  }, 'quick_error');
  assert.equal(qeNorm.reasons.length, 1);
  assert.equal(qeNorm.reasons[0].code, 'QE_CANNOT_LOAD');
});

test('report-ui closes and empties the report dialog on session end and cancels a pending late showModal', async () => {
  const { reportUiUrl } = setupDomAndFetch();
  const dialogs = [];
  const baseCreate = document.createElement;
  document.createElement = (tag) => {
    const node = baseCreate(tag);
    if (tag === 'dialog') {
      Object.assign(node, { opened: false, showModal() { node.opened = true; }, close() { node.opened = false; } });
      dialogs.push(node);
    }
    return node;
  };
  const { openQuickError, openTicket } = await import(reportUiUrl);

  // openQuickError fills the dialog first, then awaits the catalog before showModal.
  const quick = openQuickError({ feature_code: 'AI_ASSISTANT' });
  const ticket = openTicket({ category: 'AI_ASSISTANT', heading: 'Báo lỗi câu trả lời AI', subtitle: '"trích dẫn bí mật"' });
  assert.equal(dialogs.length, 1);
  assert.ok(dialogs[0].children.length > 0);
  window.dispatchEvent(new CustomEvent('ai-legal:session-ended'));
  assert.equal(dialogs[0].children.length, 0);
  await Promise.all([quick, ticket]);
  assert.equal(dialogs[0].opened, false);
  assert.equal(dialogs[0].children.length, 0);
});

test('Express redirects legacy/BE notification URLs to valid FE routes without 404', async (t) => {
  const server = app.listen(0, '127.0.0.1');
  t.after(() => new Promise((resolve) => { server.close(resolve); server.closeAllConnections(); }));
  await once(server, 'listening');
  const getRedirect = (p) => new Promise((resolve, reject) => {
    const req = http.request({ hostname: '127.0.0.1', port: server.address().port, path: p, method: 'GET' }, (res) => {
      res.resume();
      res.on('end', () => resolve({ status: res.statusCode, location: res.headers.location }));
    });
    req.on('error', reject);
    req.end();
  });

  const checks = [
    ['/admin/reports/rpt-123', '/admin-reports?report=rpt-123'],
    ['/admin/reports', '/admin-reports'],
    ['/documents/doc-1', '/detail-information'],
    ['/contracts/drafts/c-1', '/user-dashboard'],
    ['/procedures/records/p-1', '/user-dashboard'],
    ['/lawyer/dashboard', '/user-dashboard']
  ];
  for (const [fromPath, expectedLoc] of checks) {
    const res = await getRedirect(fromPath);
    assert.equal(res.status, 302, `Expected 302 for ${fromPath}`);
    assert.equal(res.location, expectedLoc);
  }
});

test('notification-bell shows loading state before fetch finishes and preserves SSE arriving mid-refresh', async () => {
  let resolveFetch;
  const fetchPromise = new Promise((resolve) => { resolveFetch = resolve; });
  const { root, sources, bellUrl } = setupDomAndFetch({
    fetchOverride: async (parsed) => {
      if (parsed.pathname === '/api/notifications') return fetchPromise;
      return null;
    }
  });

  await import(bellUrl);
  await globalThis.__bellReady;
  await pause(20);

  // Before initial fetch resolves: badge & more must be hidden, list shows loading text
  const button = root.children[0];
  const badge = button.children[1];
  const panel = root.children[1];
  const list = panel.children[1];
  const more = panel.children[2];
  assert.equal(badge.hidden, true);
  assert.equal(more.hidden, true);
  assert.equal(list.children[0].textContent, 'Đang tải thông báo…');

  // SSE event arrives while initial GET /api/notifications is still in flight
  sources[0].emit('notification', {
    id: 'notif-mid-flight',
    title: 'Thông báo vừa phát',
    message: 'Đến trước khi fetchPage trả về',
    icon: 'megaphone',
    action_url: '',
    is_read: false,
    created_at: new Date().toISOString()
  });
  await pause(20);
  assert.equal(list.children.length, 1);
  assert.equal(badge.hidden, false);
  assert.equal(badge.textContent, '1');

  // Now older initial snapshot resolves without notif-mid-flight -> must NOT wipe out notif-mid-flight!
  resolveFetch(json({
    items: [{
      id: 'notif-older',
      title: 'Thông báo cũ hơn',
      message: 'Cũ',
      icon: 'bell',
      action_url: '',
      is_read: true,
      created_at: new Date(Date.now() - 60000).toISOString()
    }],
    has_more: false,
    unread_count: 0
  }));
  await pause(30);
  assert.equal(list.children.length, 2);
  assert.equal(badge.textContent, '1');
});

test('support-api preserves structured 503 messages and openAttachment avoids duplicate downloads', async () => {
  const { supportUrl } = setupDomAndFetch({
    fetchOverride: async (parsed) => {
      if (parsed.pathname === '/api/admin/broadcasts') {
        return json(null, 503, { code: 'DATABASE_UNAVAILABLE', message: 'Dịch vụ thông báo tạm thời bận, vui lòng thử lại sau.' });
      }
      if (parsed.pathname === '/api/reports/attachments/att-1') {
        return new Response(new Uint8Array([137, 80, 78, 71]), { status: 200, headers: { 'Content-Type': 'image/png' } });
      }
      return null;
    }
  });
  const { apiRequest, openAttachment } = await import(supportUrl);

  // Structured 503 must preserve backendMessage and code (not become endpoint/missing)
  await assert.rejects(
    () => apiRequest('GET', '/api/admin/broadcasts'),
    (err) => err.code === 'DATABASE_UNAVAILABLE' && err.backendMessage.includes('tạm thời bận')
  );

  // openAttachment when window.open succeeds: severs opener, does NOT trigger duplicate download link
  const createdUrls = [];
  const origCreate = URL.createObjectURL;
  const origRevoke = URL.revokeObjectURL;
  URL.createObjectURL = () => { const u = 'blob:test-1'; createdUrls.push(u); return u; };
  URL.revokeObjectURL = () => {};
  try {
    const openedWin = { opener: window };
    let openArgs = null;
    window.open = (...args) => { openArgs = args; return openedWin; };
    let downloadClicks = 0;
    const origCreateElement = document.createElement;
    document.createElement = (tag) => {
      const node = origCreateElement(tag);
      node.remove = () => {};
      if (tag === 'a') node.click = () => { downloadClicks += 1; };
      return node;
    };

    await openAttachment('/api/reports/attachments/att-1', 'proof.png');
    assert.deepEqual(openArgs, ['blob:test-1', '_blank']);
    assert.equal(openedWin.opener, null);
    assert.equal(downloadClicks, 0);

    // When popup is blocked (window.open returns null), fallback download clicks once
    window.open = () => null;
    await openAttachment('/api/reports/attachments/att-1', 'proof.png');
    assert.equal(downloadClicks, 1);
  } finally {
    URL.createObjectURL = origCreate;
    URL.revokeObjectURL = origRevoke;
  }
});

test('notification-bell uses report_summary bundled inside /api/notifications for admin and skips /api/admin/reports/summary', async () => {
  const badgeNode = createNode('span');
  badgeNode.hidden = true;
  const { root, requests, bellUrl } = setupDomAndFetch({
    fetchOverride: async (parsed) => {
      if (parsed.pathname === '/api/users/me') {
        return json({ id: 'admin-1', role: 'admin', full_name: 'Admin' });
      }
      if (parsed.pathname === '/api/notifications') {
        return json({
          items: [],
          has_more: false,
          unread_count: 0,
          report_summary: { pending: 2, in_review: 3, critical_open: 0 }
        });
      }
      return null;
    }
  });
  const origQueryAll = document.querySelectorAll;
  document.querySelectorAll = (selector) => {
    if (selector === '[data-report-badge]') return [badgeNode];
    return origQueryAll(selector);
  };
  root.dataset.role = 'admin';

  await import(bellUrl);
  await globalThis.__bellReady;
  await pause(40);

  assert.equal(badgeNode.hidden, false);
  assert.equal(badgeNode.textContent, '5');
  assert.equal(requests.filter((r) => r.pathname === '/api/admin/reports/summary').length, 0);
});
