const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const publicDir = path.join(__dirname, '../AI_Legal/public');
const source = (name) => fs.readFileSync(path.join(publicDir, name), 'utf8');
const dataUrl = (text) => 'data:text/javascript;base64,' + Buffer.from(text).toString('base64');
const pause = (ms = 10) => new Promise((resolve) => setTimeout(resolve, ms));
let serial = 0;
const storage = () => {
  const values = new Map();
  return { getItem: (key) => values.get(key) ?? null, setItem: (key, value) => values.set(key, value), removeItem: (key) => values.delete(key) };
};
const json = (data, status = 200) => new Response(JSON.stringify({ data, error: null }), { status });

async function setup({ expired = true, anonymous = false, sessionFailure = false, rejectResource = false } = {}) {
  const stats = { rotations: 0, sessions: 0, resources: [], replacements: [], sources: [] };
  delete globalThis.indexedDB;
  let tail = Promise.resolve();
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: {
    onLine: true, locks: { request: (_name, _options, task) => {
      const running = tail.then(task);
      tail = running.catch(() => {});
      return running;
    } }
  } });
  globalThis.BroadcastChannel = class { postMessage() {} close() {} };
  globalThis.localStorage = storage();
  globalThis.sessionStorage = storage();
  const user = { id: 'user-1', role: 'citizen', full_name: 'Nam' };
  sessionStorage.setItem('ai_legal_user', JSON.stringify(user));
  globalThis.window = new EventTarget();
  window.location = { pathname: '/user-dashboard', search: '', replace: (url) => stats.replacements.push(url), reload() {} };
  globalThis.document = new EventTarget();
  document.hidden = false;
  document.querySelectorAll = () => [];
  document.getElementById = () => null;
  globalThis.fetch = async (url) => {
    if (url === '/api/app-config') return new Response(JSON.stringify({ apiBaseUrl: 'http://localhost:8080' }));
    const target = new URL(url);
    if (target.pathname === '/api/users/auth/session') {
      stats.sessions += 1;
      if (sessionFailure) throw new TypeError('offline');
      await pause();
      if (anonymous) return json({ state: 'anonymous', code: 'INVALID_REFRESH_TOKEN', message: 'expired' });
      const rejected = target.searchParams.get('rejected_jti');
      const renewed = expired || rejected === stats.jti;
      if (renewed) {
        stats.rotations += 1;
        expired = false;
        stats.jti = 'generation-' + stats.rotations;
      }
      stats.jti ||= 'original';
      return json({ state: 'ready', user_id: user.id, jti: stats.jti, expires_in: 900, renewed });
    }
    assert.equal(expired, false, 'protected resource sent before readiness');
    stats.resources.push(target.pathname);
    if (rejectResource) return json(null, 401);
    return json(target.pathname === '/api/users/me' ? user : { items: [], count: 0 });
  };
  const coordinator = dataUrl(source('session-coordinator.mjs') + '\n// coordinator ' + (++serial));
  const query = dataUrl(source('api-query.mjs'));
  const authSource = source('auth-api.js')
    .replace("'/session-coordinator.mjs'", JSON.stringify(coordinator))
    .replace("'/api-query.mjs'", JSON.stringify(query));
  const authUrl = dataUrl(authSource + '\n// instance ' + (++serial));
  const auth = await import(authUrl);
  return { auth, authUrl, stats, expire: () => { expired = true; },
    setIdentity: (id) => { user.id = id; stats.jti = 'login-' + id; expired = false; }
  };
}

test('withQuery merges nested queries, replaces duplicate keys, preserves hash and false/zero', async () => {
  const { withQuery } = await import(dataUrl(source('api-query.mjs')));
  const result = withQuery(withQuery('/api/notifications#list', { limit: 10 }), { _t: 42, limit: 20, q: 'hồ sơ', zero: 0, flag: false, omit: null });
  const parsed = new URL(result, 'https://test.local');
  assert.equal(parsed.searchParams.get('limit'), '20');
  assert.equal(parsed.searchParams.getAll('limit').length, 1);
  assert.equal(parsed.searchParams.get('_t'), '42');
  assert.equal(parsed.searchParams.get('q'), 'hồ sơ');
  assert.equal(parsed.searchParams.get('zero'), '0');
  assert.equal(parsed.searchParams.get('flag'), 'false');
  assert.equal(parsed.hash, '#list');
  assert.equal(parsed.searchParams.has('omit'), false);
});

test('parallel dashboard requests and cached protectPage wait for one readiness operation', async () => {
  const { auth, stats } = await setup();
  const [user, ...responses] = await Promise.all([
    auth.protectPage(['citizen', 'lawyer']),
    auth.authRequest('/api/notifications?limit=10'),
    auth.authRequest('/api/notifications/unread-count'),
    auth.authRequest('/api/procedures/applications/me?page=1&page_size=10')
  ]);
  assert.equal(user.id, 'user-1');
  assert.ok(responses.every((response) => response.ok));
  assert.equal(stats.rotations, 1);
  assert.equal(stats.sessions, 1);
  assert.equal(stats.resources.length, 4);
});

test('two tabs use latest cookies after acquiring the shared lock', async () => {
  const { auth, authUrl, stats } = await setup();
  const otherTab = await import(dataUrl(Buffer.from(authUrl.split(',')[1], 'base64').toString() + '\n// other tab'));
  await Promise.all([auth.ensureSession(), otherTab.ensureSession()]);
  assert.equal(stats.rotations, 1);
  assert.equal(stats.sessions, 2);
});

test('terminal session sends no protected request and clears cached identity', async () => {
  const { auth, stats } = await setup({ anonymous: true });
  const responses = await Promise.all([auth.authRequest('/api/users/me'), auth.authRequest('/api/notifications')]);
  assert.ok(responses.every((response) => response.status === 401));
  assert.equal(stats.resources.length, 0);
  assert.equal(stats.sessions, 1);
  assert.equal(sessionStorage.getItem('ai_legal_user'), null);
});

test('ambiguous network failure preserves cached identity and sends no protected request', async () => {
  const { auth, stats } = await setup({ sessionFailure: true });
  assert.equal((await auth.authRequest('/api/users/me')).status, 503);
  assert.equal(stats.resources.length, 0);
  assert.ok(sessionStorage.getItem('ai_legal_user'));
});

test('a resource rejecting a fresh generation cannot cause a refresh loop', async () => {
  const { auth, stats } = await setup({ expired: false, rejectResource: true });
  assert.equal((await auth.authRequest('/api/users/me')).status, 401);
  const rotations = stats.rotations;
  assert.equal((await auth.authRequest('/api/notifications')).status, 401);
  assert.equal(stats.rotations, rotations);
  assert.equal(stats.resources.length, 2);
});

test('aborted caller does not cancel shared readiness or send its resource', async () => {
  const { auth, stats } = await setup();
  const controller = new AbortController();
  const aborted = auth.authRequest('/api/aborted', { signal: controller.signal });
  const active = auth.authRequest('/api/active');
  controller.abort();
  await assert.rejects(aborted, { name: 'AbortError' });
  assert.equal((await active).status, 200);
  assert.deepEqual(stats.resources, ['/api/active']);
  assert.equal(stats.rotations, 1);
});

test('SSE opens only after readiness, closes native reconnect, and prepares again before reconnect', async () => {
  const { authUrl, stats, expire } = await setup();
  const timers = new Map();
  let nextTimer = 0;
  globalThis.__authStreamTimers = {
    set(fn, ms) { const id = ++nextTimer; timers.set(id, { fn, ms }); return id; },
    clear(id) { timers.delete(id); }
  };
  globalThis.EventSource = class {
    constructor(url, options) { this.url = url; this.options = options; this.closed = false; stats.sources.push(this); }
    addEventListener() {}
    close() { this.closed = true; }
  };
  const streamSource = "const setTimeout = globalThis.__authStreamTimers.set; const clearTimeout = globalThis.__authStreamTimers.clear;\n"
    + source('auth-stream.js').replace("'/auth-api.js'", JSON.stringify(authUrl));
  const { openAuthenticatedEventSource } = await import(dataUrl(streamSource));
  const stop = openAuthenticatedEventSource('/api/notifications/stream', {});
  try {
    assert.equal(stats.sources.length, 0);
    await pause(30);
    assert.equal(stats.sources.length, 1);
    assert.equal(stats.rotations, 1);
    assert.equal(stats.sources[0].options.withCredentials, true);
    stats.sources[0].onopen();
    expire();
    stats.sources[0].onerror();
    assert.equal(stats.sources[0].closed, true);
    const retry = [...timers.values()].find((timer) => timer.ms === 1000);
    assert.ok(retry);
    retry.fn();
    await pause(30);
    assert.equal(stats.sources.length, 2);
    assert.equal(stats.rotations, 2);
  } finally { stop(); }
});

test('missing lock APIs fail closed without an unlocked refresh', async () => {
  const { auth, stats } = await setup();
  navigator.locks = undefined;
  const response = await auth.authRequest('/api/users/me');
  assert.equal(response.status, 503);
  assert.equal(stats.sessions, 0);
  assert.equal(stats.resources.length, 0);
  assert.ok(sessionStorage.getItem('ai_legal_user'));
});

// Deterministic IndexedDB transaction scheduler: separate open connections share one store.
function indexedDBDouble({ failOpen = false, abortNext = false } = {}) {
  const queued = [];
  let active = null;
  let initialized = false;
  const stats = { opened: 0, completed: 0, aborted: 0 };
  const start = () => {
    if (active || !queued.length) return;
    active = queued.shift();
    active.tick();
  };
  return {
    stats,
    open() {
      const request = {};
      setImmediate(() => {
        if (failOpen) { request.error = new Error('IDB unavailable'); request.onerror?.(); return; }
        stats.opened += 1;
        request.result = {
          createObjectStore(name) { assert.equal(name, 'mutex'); },
          close() {},
          transaction(name, mode) {
            assert.equal(name, 'mutex');
            assert.equal(mode, 'readwrite');
            const requests = [];
            let scheduled = false;
            const tx = {
              objectStore: () => ({ get(key) {
                assert.equal(key, 'session');
                const reading = {};
                requests.push(reading);
                if (active === tx) tx.tick();
                return reading;
              } }),
              tick() {
                if (scheduled) return;
                scheduled = true;
                setImmediate(() => {
                  scheduled = false;
                  if (abortNext) {
                    abortNext = false;
                    stats.aborted += 1;
                    tx.error = new Error('IDB aborted');
                    active = null;
                    tx.onabort?.();
                    start();
                    return;
                  }
                  const reading = requests.shift();
                  if (reading) reading.onsuccess?.();
                  if (requests.length) tx.tick();
                  else {
                    stats.completed += 1;
                    active = null;
                    tx.oncomplete?.();
                    start();
                  }
                });
              },
            };
            queued.push(tx);
            setImmediate(start);
            return tx;
          },
        };
        if (!initialized) { initialized = true; request.onupgradeneeded?.(); }
        request.onsuccess?.();
      });
      return request;
    },
  };
}

const deferred = () => {
  let resolve;
  const promise = new Promise((done) => { resolve = done; });
  return { promise, resolve };
};
const anotherTab = (authUrl) => {
  const coordinator = dataUrl(source('session-coordinator.mjs') + '\n// tab coordinator ' + (++serial));
  const code = Buffer.from(authUrl.split(',')[1], 'base64').toString()
    .replace(/import \{ createSessionCoordinator \} from "[^"]+";/,
      'import { createSessionCoordinator } from ' + JSON.stringify(coordinator) + ';');
  return import(dataUrl(code + '\n// tab ' + (++serial)));
};

for (const rejectedAttempt of [1, 2]) {
  for (const change of ['login', 'refresh']) {
    test(`stale 401 on attempt ${rejectedAttempt} after ${change} preserves the newer session`, async () => {
      const { auth, authUrl, stats, setIdentity } = await setup({ expired: false });
      await auth.ensureSession();
      const other = await anotherTab(authUrl);
      const waiting = deferred();
      const release = deferred();
      let attempts = 0;
      const backend = globalThis.fetch;
      globalThis.fetch = async (url, options) => {
        const pathname = url.startsWith('http') ? new URL(url).pathname : url;
        if (pathname === '/api/users/auth/login') {
          setIdentity('user-2');
          return json({ user: { id: 'user-2', role: 'citizen' } });
        }
        if (pathname === '/api/delayed') {
          attempts += 1;
          if (attempts === rejectedAttempt) { waiting.resolve(); await release.promise; }
          return json(null, 401);
        }
        return backend(url, options);
      };
      const oldRequest = auth.authRequest('/api/delayed');
      await waiting.promise;
      if (change === 'login') {
        auth.saveSession(await other.loginWithPassword('user-2', 'password'));
      } else {
        await other.ensureSession({ force: true, rejectedJti: stats.jti });
      }
      const sessionsBefore = stats.sessions;
      release.resolve();
      const result = await oldRequest;
      assert.equal(result.status, 503);
      assert.equal((await result.json()).error.code, 'auth/session-changed');
      assert.equal(stats.sessions, sessionsBefore, 'stale rejection must not send readiness/refresh');
      assert.equal(attempts, rejectedAttempt, 'must not replay an old request under new cookies');
      assert.ok(sessionStorage.getItem('ai_legal_user'));
      assert.equal((await auth.ensureSession()).state, 'ready');
    });
  }
}

for (const newId of ['user-1', 'user-2']) {
  test(`logout queued behind a login for ${newId} cannot revoke or clear it`, async () => {
    const { auth, authUrl, stats, setIdentity } = await setup({ expired: false });
    await auth.ensureSession();
    const other = await anotherTab(authUrl);
    const held = deferred();
    const release = deferred();
    const blocker = navigator.locks.request('ai-legal:session:v2', {}, async () => {
      held.resolve();
      await release.promise;
    });
    await held.promise;
    let logoutCalls = 0;
    const backend = globalThis.fetch;
    globalThis.fetch = async (url, options) => {
      const pathname = url.startsWith('http') ? new URL(url).pathname : url;
      if (pathname === '/api/users/auth/login') {
        setIdentity(newId);
        return json({ user: { id: newId, role: 'citizen' } });
      }
      if (pathname === '/api/users/auth/logout') { logoutCalls += 1; return json({ logged_out: true }); }
      return backend(url, options);
    };
    const login = other.loginWithPassword(newId, 'password');
    const logout = auth.logout();
    const rejected = assert.rejects(logout, { code: 'auth/session-changed' });
    release.resolve();
    await blocker;
    auth.saveSession(await login);
    await rejected;
    assert.equal(logoutCalls, 0);
    assert.deepEqual(stats.replacements, []);
    assert.equal(JSON.parse(sessionStorage.getItem('ai_legal_user')).id, newId);
    assert.equal((await auth.ensureSession()).user_id, newId);
  });
}

test('logout keeps readiness and network revocation in one exclusive lock', async () => {
  const { auth, authUrl, stats } = await setup({ expired: false });
  await auth.ensureSession();
  const other = await anotherTab(authUrl);
  const entered = deferred();
  const release = deferred();
  const order = [];
  const backend = globalThis.fetch;
  globalThis.fetch = async (url, options) => {
    const pathname = url.startsWith('http') ? new URL(url).pathname : url;
    if (pathname === '/api/users/auth/logout') {
      order.push('logout-start');
      entered.resolve();
      await release.promise;
      order.push('logout-end');
      return json({ logged_out: true });
    }
    if (pathname === '/api/users/auth/login') {
      order.push('login');
      return json({ user: { id: 'user-2', role: 'citizen' } });
    }
    return backend(url, options);
  };
  const logout = auth.logout();
  await entered.promise;
  const login = other.loginWithPassword('user-2', 'password');
  await pause();
  assert.deepEqual(order, ['logout-start']);
  release.resolve();
  await Promise.all([logout, login]);
  assert.deepEqual(order, ['logout-start', 'logout-end', 'login']);
  assert.deepEqual(stats.replacements, ['/login?loggedOut=1']);
});

test('IndexedDB fallback serializes separate tabs through network completion', async () => {
  const { auth, authUrl, stats } = await setup();
  navigator.locks = undefined;
  globalThis.indexedDB = indexedDBDouble();
  const other = await anotherTab(authUrl);
  await Promise.all([auth.ensureSession(), other.ensureSession()]);
  assert.equal(stats.sessions, 2);
  assert.equal(stats.rotations, 1);
  assert.equal(indexedDB.stats.completed, 2);
  assert.equal(indexedDB.stats.opened, 2);
});

test('IndexedDB fallback releases its transaction after a rejected task', async () => {
  await setup();
  navigator.locks = undefined;
  globalThis.indexedDB = indexedDBDouble();
  const { withSessionLock } = await import(dataUrl(source('session-coordinator.mjs') + '\n// isolated ' + (++serial)));
  const order = [];
  const first = withSessionLock(async () => {
    order.push('first');
    await pause();
    throw new Error('network failed');
  });
  const second = withSessionLock(async () => { order.push('second'); return 42; });
  await assert.rejects(first, /network failed/);
  assert.equal(await second, 42);
  assert.deepEqual(order, ['first', 'second']);
  assert.equal(indexedDB.stats.completed, 2);
});

for (const failure of [{ failOpen: true }, { abortNext: true }]) {
  test(`IndexedDB failure ${JSON.stringify(failure)} sends no unlocked request`, async () => {
    const { auth, stats } = await setup();
    navigator.locks = undefined;
    globalThis.indexedDB = indexedDBDouble(failure);
    assert.equal((await auth.authRequest('/api/users/me')).status, 503);
    assert.equal(stats.sessions, 0);
    assert.equal(stats.resources.length, 0);
    assert.ok(sessionStorage.getItem('ai_legal_user'));
  });
}

test('unavailable generation storage fails closed even when Web Locks exist', async () => {
  const { auth, stats } = await setup();
  globalThis.localStorage = { getItem() { throw new Error('denied'); } };
  assert.equal((await auth.authRequest('/api/users/me')).status, 503);
  assert.equal(stats.sessions, 0);
  assert.ok(sessionStorage.getItem('ai_legal_user'));
});

test('first 401 rechecks its generation after waiting behind a login lock', async () => {
  const { auth, authUrl, stats, setIdentity } = await setup({ expired: false });
  await auth.ensureSession();
  const other = await anotherTab(authUrl);
  const held = deferred();
  const release = deferred();
  const blocker = navigator.locks.request('ai-legal:session:v2', {}, async () => {
    held.resolve();
    await release.promise;
  });
  await held.promise;
  const backend = globalThis.fetch;
  const rejected = deferred();
  globalThis.fetch = async (url, options) => {
    const pathname = url.startsWith('http') ? new URL(url).pathname : url;
    if (pathname === '/api/users/auth/login') {
      setIdentity('user-1');
      return json({ user: { id: 'user-1', role: 'citizen' } });
    }
    if (pathname === '/api/queued-rejection') { rejected.resolve(); return json(null, 401); }
    return backend(url, options);
  };
  const login = other.loginWithPassword('user-1', 'password');
  const request = auth.authRequest('/api/queued-rejection');
  await rejected.promise;
  await pause();
  const sessions = stats.sessions;
  release.resolve();
  await blocker;
  auth.saveSession(await login);
  assert.equal((await request).status, 503);
  assert.equal(stats.sessions, sessions);
  assert.ok(sessionStorage.getItem('ai_legal_user'));
});

test('final 401 checks actual cookies when no generation notification exists', async () => {
  const { auth, setIdentity } = await setup({ expired: false });
  const waiting = deferred();
  const release = deferred();
  let attempts = 0;
  const backend = globalThis.fetch;
  globalThis.fetch = async (url, options) => {
    if (url.endsWith('/api/delayed-cookies')) {
      attempts += 1;
      if (attempts === 2) { waiting.resolve(); await release.promise; }
      return json(null, 401);
    }
    return backend(url, options);
  };
  const old = auth.authRequest('/api/delayed-cookies');
  await waiting.promise;
  setIdentity('user-2');
  auth.saveSession({
    user: {
      id: 'user-2', role: 'citizen', full_name: 'Trần B',
      username: 'tranb', email: 'b@example.com', phone: '0901234567',
      has_citizen_profile: true, citizen_profile: { id_number: '001095012345' }
    }
  });
  release.resolve();
  assert.equal((await old).status, 503);
  assert.deepEqual(JSON.parse(sessionStorage.getItem('ai_legal_user')), {
    id: 'user-2', role: 'citizen', full_name: 'Trần B'
  });
  assert.equal((await auth.ensureSession()).user_id, 'user-2');
});
