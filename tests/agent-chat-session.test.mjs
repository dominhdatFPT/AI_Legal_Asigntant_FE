import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  ACTIVE_CONV_STORAGE_PREFIX,
  CHAT_SYNC_CHANNEL,
  NEW_CHAT_SENTINEL,
  clearAllConversationPointers,
  createChatSyncChannel,
  isNotFoundOrForbidden,
  isValidConversationId,
  pickResumeCandidates,
  readConversationPointer,
  resolveInitialConversation,
  writeConversationPointer,
} from '../AI_Legal/public/agent-chat-session.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const publicDir = path.join(__dirname, '../AI_Legal/public');
const readPublic = (name) => fs.readFileSync(path.join(publicDir, name), 'utf8');
const toDataUrl = (code) => 'data:text/javascript;base64,' + Buffer.from(code, 'utf8').toString('base64');

const UUID_1 = '11111111-1111-4111-8111-111111111111';
const UUID_2 = '22222222-2222-4222-8222-222222222222';
const UUID_3 = '33333333-3333-4333-8333-333333333333';
const USER_1 = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const USER_2 = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';

function createMemoryStorage() {
  const map = new Map();
  return {
    get length() { return map.size; },
    key: (index) => Array.from(map.keys())[index] ?? null,
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => { map.set(k, String(v)); },
    removeItem: (k) => { map.delete(k); },
    _map: map,
  };
}

test('pointer storage validates UUID/sentinel, rejects tampered values, and sweeps all users', () => {
  const storage = createMemoryStorage();

  assert.equal(isValidConversationId(UUID_1), true);
  assert.equal(isValidConversationId('not-a-uuid'), false);
  assert.equal(isValidConversationId('<script>alert(1)</script>'), false);

  writeConversationPointer(USER_1, UUID_1, storage);
  assert.equal(readConversationPointer(USER_1, storage), UUID_1);

  writeConversationPointer(USER_1, NEW_CHAT_SENTINEL, storage);
  assert.equal(readConversationPointer(USER_1, storage), NEW_CHAT_SENTINEL);

  // Tampered / malformed value in storage is rejected and cleaned up
  storage.setItem(`${ACTIVE_CONV_STORAGE_PREFIX}${USER_1}`, '../../etc/passwd');
  assert.equal(readConversationPointer(USER_1, storage), null);
  assert.equal(storage.getItem(`${ACTIVE_CONV_STORAGE_PREFIX}${USER_1}`), null);

  // Multi-user sweep removes every chat pointer while keeping unrelated keys
  writeConversationPointer(USER_1, UUID_1, storage);
  writeConversationPointer(USER_2, UUID_2, storage);
  storage.setItem('unrelated_key', 'keep');

  clearAllConversationPointers(storage);

  assert.equal(readConversationPointer(USER_1, storage), null);
  assert.equal(readConversationPointer(USER_2, storage), null);
  assert.equal(storage.getItem('unrelated_key'), 'keep');
});

test('isNotFoundOrForbidden matches only conversation-loss codes, not DOCUMENT_NOT_FOUND or other 403s', () => {
  assert.equal(isNotFoundOrForbidden({ status: 404, code: 'CONVERSATION_NOT_FOUND' }), true);
  assert.equal(isNotFoundOrForbidden({ status: 403, code: 'CONVERSATION_FORBIDDEN' }), true);
  assert.equal(isNotFoundOrForbidden({ status: 404, code: 'DOCUMENT_NOT_FOUND' }), false);
  assert.equal(isNotFoundOrForbidden({ status: 403, code: 'backend/http-403' }), false);
});

test('pickResumeCandidates prioritizes titled conversations and bounds candidate count', () => {
  const items = [
    { id: UUID_1, title: null },
    { id: 'bad-id', title: 'Invalid' },
    { id: UUID_2, title: 'Thủ tục sang tên sổ đỏ' },
    { id: UUID_3, title: 'Đăng ký hộ kinh doanh' },
  ];

  const picked = pickResumeCandidates(items, { maxCandidates: 2 });
  assert.deepEqual(picked.map((x) => x.id), [UUID_2, UUID_3]);

  const excluded = pickResumeCandidates(items, { excludeIds: [UUID_2], maxCandidates: 2 });
  assert.deepEqual(excluded.map((x) => x.id), [UUID_3, UUID_1]);
});

test('resolveInitialConversation resumes latest non-empty server thread on fresh tab/re-login', async () => {
  const storage = createMemoryStorage();
  const calls = [];

  const result = await resolveInitialConversation({
    resolveUserId: async () => USER_1,
    getCurrentUserId: () => USER_1,
    storage,
    listConversations: async (opts) => {
      calls.push(['list', opts.page, opts.pageSize, opts.quiet]);
      return {
        items: [
          { id: UUID_1, title: null, updated_at: '2026-11-22T07:05:00Z' }, // orphaned failed draft
          { id: UUID_2, title: 'Sang tên sổ đỏ', updated_at: '2026-11-22T07:00:00Z' },
        ],
        pagination: { page: 1, page_size: 20, total: 2, total_pages: 1 },
      };
    },
    getConversation: async (id, opts) => {
      calls.push(['get', id, opts.quiet]);
      return {
        id,
        title: 'Sang tên sổ đỏ',
        updated_at: '2026-11-22T07:00:00Z',
        messages: [
          { id: 'm1', role: 'user', content: 'Sang tên sổ đỏ cần gì?' },
          { id: 'm2', role: 'assistant', content: 'Theo Luật Đất đai 2024...' },
        ],
      };
    },
  });

  assert.equal(result.mode, 'resumed');
  assert.equal(result.source, 'latest');
  assert.equal(result.conversation.id, UUID_2);
  assert.equal(result.history.items.length, 2);
  assert.equal(readConversationPointer(USER_1, storage), UUID_2);
  // Prioritized titled UUID_2 directly, skipped orphaned null-title UUID_1
  assert.deepEqual(calls, [
    ['list', 1, 20, true],
    ['get', UUID_2, true],
  ]);
});

test('resolveInitialConversation respects explicit NEW_CHAT_SENTINEL without network calls', async () => {
  const storage = createMemoryStorage();
  writeConversationPointer(USER_1, NEW_CHAT_SENTINEL, storage);
  let networkCalls = 0;

  const result = await resolveInitialConversation({
    resolveUserId: async () => USER_1,
    getCurrentUserId: () => USER_1,
    storage,
    listConversations: async () => { networkCalls += 1; return { items: [] }; },
    getConversation: async () => { networkCalls += 1; return null; },
  });

  assert.equal(result.mode, 'new');
  assert.equal(networkCalls, 0);
});

test('resolveInitialConversation falls back to server latest if saved pointer was deleted (404)', async () => {
  const storage = createMemoryStorage();
  writeConversationPointer(USER_1, UUID_1, storage);
  const calls = [];

  const result = await resolveInitialConversation({
    resolveUserId: async () => USER_1,
    getCurrentUserId: () => USER_1,
    storage,
    getConversation: async (id) => {
      calls.push(id);
      if (id === UUID_1) {
        throw Object.assign(new Error('Not found'), { status: 404, code: 'CONVERSATION_NOT_FOUND' });
      }
      return {
        id: UUID_2,
        title: 'Hội thoại còn lại',
        messages: [{ id: 'm1', role: 'user', content: 'Hỏi' }],
      };
    },
    listConversations: async () => ({
      items: [{ id: UUID_2, title: 'Hội thoại còn lại' }],
      pagination: { page: 1, page_size: 20, total: 1, total_pages: 1 },
    }),
  });

  assert.equal(result.mode, 'resumed');
  assert.equal(result.source, 'latest');
  assert.equal(result.conversation.id, UUID_2);
  assert.equal(readConversationPointer(USER_1, storage), UUID_2);
  assert.deepEqual(calls, [UUID_1, UUID_2]);
});

test('resolveInitialConversation discards stale result if user switches account mid-flight', async () => {
  const storage = createMemoryStorage();
  let activeUid = USER_1;

  const result = await resolveInitialConversation({
    resolveUserId: async () => USER_1,
    getCurrentUserId: () => activeUid,
    storage,
    listConversations: async () => {
      activeUid = USER_2; // Account switched while request was in flight
      return {
        items: [{ id: UUID_1, title: 'Private User 1 Chat' }],
        pagination: { page: 1, page_size: 20, total: 1, total_pages: 1 },
      };
    },
    getConversation: async () => {
      throw new Error('should not fetch after identity drift');
    },
  });

  assert.equal(result.mode, 'stale');
  assert.equal(readConversationPointer(USER_1, storage), null);
  assert.equal(readConversationPointer(USER_2, storage), null);
});

test('resolveInitialConversation propagates transient 503 for retry and maps 401 to anonymous', async () => {
  const storage = createMemoryStorage();

  await assert.rejects(
    () => resolveInitialConversation({
      resolveUserId: async () => USER_1,
      getCurrentUserId: () => USER_1,
      storage,
      listConversations: async () => {
        throw Object.assign(new Error('Service down'), { status: 503, code: 'AI_SERVICE_ERROR' });
      },
      getConversation: async () => null,
    }),
    (err) => err.status === 503,
  );

  const anon = await resolveInitialConversation({
    resolveUserId: async () => USER_1,
    getCurrentUserId: () => USER_1,
    storage,
    listConversations: async () => {
      throw Object.assign(new Error('Unauthorized'), { status: 401, code: 'UNAUTHORIZED' });
    },
    getConversation: async () => null,
  });
  assert.equal(anon.mode, 'anonymous');
});

test('createChatSyncChannel relays only opaque IDs between distinct tabs and filters bad payloads', () => {
  const peers = new Set();
  class FakeBroadcastChannel {
    constructor(name) {
      this.name = name;
      this.onmessage = null;
      peers.add(this);
    }
    postMessage(data) {
      for (const peer of peers) {
        if (peer !== this && peer.name === this.name && peer.onmessage) {
          peer.onmessage({ data });
        }
      }
    }
    close() {
      peers.delete(this);
    }
  }

  const receivedA = [];
  const receivedB = [];
  const tabA = createChatSyncChannel({
    onEvent: (e) => receivedA.push(e),
    ChannelClass: FakeBroadcastChannel,
  });
  const tabB = createChatSyncChannel({
    onEvent: (e) => receivedB.push(e),
    ChannelClass: FakeBroadcastChannel,
  });

  tabA.publish('updated', USER_1, UUID_1);
  tabA.publish('deleted', USER_1, UUID_2);
  tabA.publish('updated', USER_1, 'invalid-id'); // rejected
  tabA.publish('unknown', USER_1, UUID_1); // rejected

  assert.deepEqual(receivedA, []);
  assert.deepEqual(receivedB, [
    { type: 'updated', userId: USER_1, conversationId: UUID_1 },
    { type: 'deleted', userId: USER_1, conversationId: UUID_2 },
  ]);

  tabA.close();
  tabB.close();
});

test('auth-api clearSession sweeps all chatbot session pointers across accounts', async () => {
  const storage = createMemoryStorage();
  const local = createMemoryStorage();
  storage.setItem('ai_legal_user', JSON.stringify({ id: USER_1, role: 'citizen' }));
  storage.setItem(`${ACTIVE_CONV_STORAGE_PREFIX}${USER_1}`, UUID_1);
  storage.setItem(`${ACTIVE_CONV_STORAGE_PREFIX}${USER_2}`, UUID_2);
  storage.setItem('other_state', 'stay');

  delete globalThis.indexedDB;
  globalThis.localStorage = local;
  globalThis.sessionStorage = storage;
  globalThis.BroadcastChannel = class { postMessage() {} close() {} };
  globalThis.window = new EventTarget();
  window.location = { pathname: '/user-dashboard', search: '', replace() {}, reload() {} };
  globalThis.document = new EventTarget();
  document.hidden = false;
  globalThis.fetch = async () => new Response(JSON.stringify({ apiBaseUrl: 'http://localhost:8080' }), { status: 200 });

  const coordinator = toDataUrl(readPublic('session-coordinator.mjs') + '\n// sweep');
  const query = toDataUrl(readPublic('api-query.mjs'));
  const authSource = readPublic('auth-api.js')
    .replace("'/session-coordinator.mjs'", JSON.stringify(coordinator))
    .replace("'/api-query.mjs'", JSON.stringify(query));
  const auth = await import(toDataUrl(authSource + '\n// sweep'));

  auth.clearSession();

  assert.equal(storage.getItem('ai_legal_user'), null);
  assert.equal(storage.getItem(`${ACTIVE_CONV_STORAGE_PREFIX}${USER_1}`), null);
  assert.equal(storage.getItem(`${ACTIVE_CONV_STORAGE_PREFIX}${USER_2}`), null);
  assert.equal(storage.getItem('other_state'), 'stay');
});

test('auth-api ensureSession ends the session (event + wipe) when the server user differs from the cached user', async () => {
  const storage = createMemoryStorage();
  const pointerKey = `${ACTIVE_CONV_STORAGE_PREFIX}${USER_1}`;
  storage.setItem('ai_legal_user', JSON.stringify({ id: USER_1, role: 'citizen' }));
  storage.setItem(pointerKey, UUID_1);

  delete globalThis.indexedDB;
  globalThis.localStorage = createMemoryStorage();
  globalThis.sessionStorage = storage;
  globalThis.BroadcastChannel = class { postMessage() {} close() {} };
  globalThis.window = new EventTarget();
  window.location = { pathname: '/user-dashboard', search: '', replace() {}, reload() {} };
  globalThis.document = new EventTarget();
  const navigatorDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  Object.defineProperty(globalThis, 'navigator', {
    value: { locks: { request: (_name, _opts, task) => task() } },
    configurable: true,
  });
  globalThis.fetch = async (url) => new Response(JSON.stringify(
    String(url).includes('/api/users/auth/session')
      ? { data: { state: 'ready', user_id: USER_2, jti: 'jti-b', expires_in: 900 } }
      : { apiBaseUrl: 'http://localhost:8080' },
  ), { status: 200 });

  let ended = 0;
  window.addEventListener('ai-legal:session-ended', () => { ended += 1; });

  try {
    const coordinator = toDataUrl(readPublic('session-coordinator.mjs') + '\n// switch');
    const query = toDataUrl(readPublic('api-query.mjs'));
    const authSource = readPublic('auth-api.js')
      .replace("'/session-coordinator.mjs'", JSON.stringify(coordinator))
      .replace("'/api-query.mjs'", JSON.stringify(query));
    const auth = await import(toDataUrl(authSource + '\n// switch'));

    const session = await auth.ensureSession();

    assert.equal(session.user_id, USER_2);
    assert.equal(ended, 1);
    assert.equal(auth.getCachedUserId(), null);
    assert.equal(storage.getItem(pointerKey), null);
  } finally {
    if (navigatorDescriptor) Object.defineProperty(globalThis, 'navigator', navigatorDescriptor);
    else delete globalThis.navigator;
  }
});

// ---------------------------------------------------------------------------
// Integration test for admin-ai-chat.js (launcher click -> server restore ->
// race-safe follow-up context continuation -> XSS-safe title -> session wipe)
// ---------------------------------------------------------------------------

function createMiniDom() {
  class MiniClassList {
    constructor(el) { this._el = el; this._set = new Set(); }
    _syncFromString(str) {
      this._set = new Set(String(str || '').split(/\s+/).filter(Boolean));
    }
    _toString() { return Array.from(this._set).join(' '); }
    add(...names) { names.forEach((n) => this._set.add(n)); }
    remove(...names) { names.forEach((n) => this._set.delete(n)); }
    contains(name) { return this._set.has(name); }
    toggle(name, force) {
      const next = force === undefined ? !this._set.has(name) : Boolean(force);
      if (next) this._set.add(name); else this._set.delete(name);
      return next;
    }
  }

  class MiniElement extends EventTarget {
    constructor(tagName) {
      super();
      this.tagName = String(tagName).toUpperCase();
      this.children = [];
      this.parentNode = null;
      this.attributes = new Map();
      this.dataset = {};
      this.style = {};
      this.classList = new MiniClassList(this);
      this.hidden = false;
      this.disabled = false;
      this.value = '';
      this.title = '';
      this.id = '';
      this.scrollTop = 0;
      this.scrollHeight = 100;
      this.clientHeight = 100;
      this.offsetWidth = 360;
      this.offsetHeight = 520;
      this._text = '';
      this._innerHTML = '';
    }
    get className() { return this.classList._toString(); }
    set className(v) { this.classList._syncFromString(v); }
    get textContent() {
      if (this.children.length === 0) return this._text;
      return this._text + this.children.map((c) => c.textContent).join('');
    }
    set textContent(v) {
      this._text = String(v ?? '');
      this._innerHTML = '';
      this.children = [];
    }
    get innerHTML() { return this._innerHTML; }
    set innerHTML(v) { this._innerHTML = String(v ?? ''); }
    setAttribute(k, v) {
      this.attributes.set(k, String(v));
      if (k === 'id') this.id = String(v);
    }
    getAttribute(k) { return this.attributes.get(k) ?? null; }
    removeAttribute(k) {
      this.attributes.delete(k);
      if (k === 'title') this.title = '';
    }
    append(...nodes) {
      for (const n of nodes) {
        if (typeof n === 'string') {
          this._text += n;
          continue;
        }
        if (!n) continue;
        n.parentNode = this;
        this.children.push(n);
      }
    }
    prepend(...nodes) {
      const valid = nodes.filter(Boolean);
      valid.forEach((n) => { if (typeof n === 'object') n.parentNode = this; });
      this.children.unshift(...valid);
    }
    appendChild(node) { this.append(node); return node; }
    remove() {
      if (!this.parentNode) return;
      const idx = this.parentNode.children.indexOf(this);
      if (idx >= 0) this.parentNode.children.splice(idx, 1);
      this.parentNode = null;
    }
    focus() { this.focused = true; }
    click() {
      const ev = new Event('click', { bubbles: true, cancelable: true });
      this.dispatchEvent(ev);
    }
    requestSubmit() {
      const ev = new Event('submit', { bubbles: true, cancelable: true });
      this.dispatchEvent(ev);
    }
    getBoundingClientRect() {
      return { left: 100, top: 600, right: 170, bottom: 670, width: 70, height: 70 };
    }
    matches(selector) {
      if (selector.startsWith('.')) return this.classList.contains(selector.slice(1));
      if (selector.startsWith('#')) return this.id === selector.slice(1);
      if (selector.startsWith('[') && selector.endsWith(']')) {
        const attr = selector.slice(1, -1);
        if (attr === 'data-query') return Boolean(this.dataset.query);
        return this.attributes.has(attr);
      }
      return this.tagName === selector.toUpperCase();
    }
    closest(selector) {
      let cur = this;
      while (cur) {
        if (cur.matches?.(selector)) return cur;
        cur = cur.parentNode;
      }
      return null;
    }
    querySelector(selector) {
      for (const child of this.children) {
        if (typeof child !== 'object') continue;
        if (child.matches?.(selector)) return child;
        const found = child.querySelector?.(selector);
        if (found) return found;
      }
      return null;
    }
    querySelectorAll(selector) {
      const out = [];
      const walk = (node) => {
        for (const child of node.children || []) {
          if (typeof child !== 'object') continue;
          if (child.matches?.(selector)) out.push(child);
          walk(child);
        }
      };
      walk(this);
      return out;
    }
  }

  const doc = new EventTarget();
  doc.readyState = 'complete';
  doc.documentElement = { dataset: { canReport: 'false' } };
  doc.head = new MiniElement('head');
  doc.body = new MiniElement('body');
  doc.createElement = (tag) => new MiniElement(tag);
  doc.createElementNS = (_ns, tag) => new MiniElement(tag);
  doc.createTextNode = (text) => {
    const t = new MiniElement('#text');
    t._text = String(text ?? '');
    return t;
  };
  doc.querySelector = (sel) => doc.body.querySelector(sel);
  doc.querySelectorAll = (sel) => doc.body.querySelectorAll(sel);
  return doc;
}

test('admin-ai-chat resumes previous conversation on click, awaits in-flight restore before sending, and wipes on session end', async () => {
  const doc = createMiniDom();
  const storage = createMemoryStorage();
  const local = createMemoryStorage();
  const peers = new Set();
  class FakeBC {
    constructor(name) { this.name = name; this.onmessage = null; peers.add(this); }
    postMessage(data) {
      for (const p of peers) {
        if (p !== this && p.name === this.name && p.onmessage) p.onmessage({ data });
      }
    }
    close() { peers.delete(this); }
  }

  globalThis.document = doc;
  globalThis.window = new EventTarget();
  window.innerWidth = 1280;
  window.innerHeight = 800;
  window.setTimeout = setTimeout;
  window.clearTimeout = clearTimeout;
  window.matchMedia = () => ({ matches: false, addEventListener() {} });
  window.LegalChatUI = {
    renderLegalAnswer(bubble, text) { bubble.textContent = String(text); },
  };
  globalThis.requestAnimationFrame = (fn) => setTimeout(fn, 0);
  globalThis.cancelAnimationFrame = (id) => clearTimeout(id);
  globalThis.sessionStorage = storage;
  globalThis.localStorage = local;
  globalThis.BroadcastChannel = FakeBC;

  let releaseDetail;
  const detailGate = new Promise((resolve) => { releaseDetail = resolve; });
  const xssTitle = '<img src=x onerror=alert(1)> Sang tên sổ đỏ';
  const apiLog = [];

  const mockAuthModule = `
    export const getCachedUserId = () => globalThis.__testChatState.uid;
    export const fetchCurrentUser = async () => globalThis.__testChatState.uid ? { id: globalThis.__testChatState.uid } : null;
    export const listAgentConversations = async (opts) => globalThis.__testChatState.list(opts);
    export const getAgentConversation = async (id, opts) => globalThis.__testChatState.get(id, opts);
    export const createAgentConversation = async (opts) => globalThis.__testChatState.create(opts);
    export const deleteAgentConversation = async (id) => globalThis.__testChatState.del(id);
    export const sendAgentMessageStream = async (id, q, docs, opts) => globalThis.__testChatState.send(id, q, docs, opts);
    export const uploadAgentDocument = async () => 'doc-1';
  `;

  globalThis.__testChatState = {
    uid: USER_1,
    list: async () => {
      apiLog.push(['list']);
      return {
        items: [{ id: UUID_1, title: xssTitle, updated_at: '2026-11-22T07:00:00Z' }],
        pagination: { page: 1, page_size: 20, total: 1, total_pages: 1 },
      };
    },
    get: async (id) => {
      apiLog.push(['get', id]);
      await detailGate;
      return {
        id,
        title: xssTitle,
        updated_at: '2026-11-22T07:00:00Z',
        messages: [
          { id: 'm1', role: 'user', content: 'Thủ tục sang tên sổ đỏ?' },
          { id: 'm2', role: 'assistant', content: 'Cần hợp đồng công chứng và GCN.' },
        ],
      };
    },
    create: async () => {
      apiLog.push(['create']);
      return { id: UUID_3 };
    },
    del: async (id) => { apiLog.push(['del', id]); return true; },
    send: async (id, q, _docs, opts) => {
      apiLog.push(['send', id, q]);
      opts?.onDelta?.('Thời hạn không quá 10 ngày làm việc.');
      return {
        user_message: { id: 'm3', role: 'user', content: q, created_at: '2026-11-22T07:01:00Z' },
        assistant_message: {
          id: 'm4',
          role: 'assistant',
          content: 'Thời hạn không quá 10 ngày làm việc.',
          metadata: {},
          created_at: '2026-11-22T07:01:01Z',
        },
      };
    },
  };

  const sessionUrl = toDataUrl(readPublic('agent-chat-session.mjs') + '\n// ui-test');
  const authUrl = toDataUrl(mockAuthModule + '\n// ui-test');
  const widgetSource = readPublic('admin-ai-chat.js')
    .replace("'/auth-api.js'", JSON.stringify(authUrl))
    .replace("'/agent-chat-session.mjs'", JSON.stringify(sessionUrl))
    .replace("import('https://cdn.jsdelivr.net/npm/@lottiefiles/dotlottie-wc@0.9.28/dist/dotlottie-wc.js')", 'Promise.reject(new Error("offline"))');

  await import(toDataUrl(widgetSource + '\n// ui-test'));

  const launcher = doc.querySelector('#admin-ai-chat-toggle');
  const panel = doc.querySelector('#admin-ai-panel');
  const input = doc.querySelector('.admin-ai-input');
  const form = doc.querySelector('.admin-ai-composer');
  const messagesEl = doc.querySelector('.admin-ai-messages');
  const headerCopy = doc.querySelector('.admin-ai-header-copy');
  const subtitle = headerCopy.children[1];
  const newBtn = doc.querySelector('.admin-ai-new-btn');

  // 1. Click launcher -> opens panel, shows loading state (not welcome flash)
  launcher.click();
  assert.equal(panel.hidden, false);
  assert.ok(messagesEl.querySelector('.admin-ai-restore-loading'));

  // 2. Submit a follow-up question WHILE restore is still in flight
  input.value = 'Thế mất bao lâu?';
  form.requestSubmit();

  // Release server restore response now
  releaseDetail();
  await new Promise((r) => setTimeout(r, 30));

  // Verify NO duplicate createAgentConversation was called and follow-up used restored UUID_1!
  assert.deepEqual(apiLog, [
    ['list'],
    ['get', UUID_1],
    ['send', UUID_1, 'Thế mất bao lâu?'],
  ]);

  // Verify restored messages + new follow-up messages are all rendered in order
  const bubbles = messagesEl.querySelectorAll('.admin-ai-bubble').map((b) => b.textContent);
  assert.deepEqual(bubbles, [
    'Thủ tục sang tên sổ đỏ?',
    'Cần hợp đồng công chứng và GCN.',
    'Thế mất bao lâu?',
    'Thời hạn không quá 10 ngày làm việc.',
  ]);

  // Verify header subtitle shows active conversation context safely via textContent (zero innerHTML XSS)
  assert.equal(subtitle.textContent, `Đang tiếp tục: ${xssTitle}`);
  assert.equal(subtitle.innerHTML, '');
  // Zero localStorage leakage
  assert.equal(local.length, 0);
  assert.equal(readConversationPointer(USER_1, storage), UUID_1);

  // 2b. 404 DOCUMENT_NOT_FOUND is not a lost conversation: conversationId + pointer survive, retry reuses UUID_1
  const okSend = globalThis.__testChatState.send;
  globalThis.__testChatState.send = async (id) => {
    apiLog.push(['send-fail', id]);
    throw Object.assign(new Error('doc'), { status: 404, code: 'DOCUMENT_NOT_FOUND', backendMessage: 'Không tìm thấy tài liệu.' });
  };
  input.value = 'Còn gì nữa?';
  form.requestSubmit();
  await new Promise((r) => setTimeout(r, 30));
  globalThis.__testChatState.send = okSend;
  assert.equal(readConversationPointer(USER_1, storage), UUID_1);
  input.value = 'Còn gì nữa?';
  form.requestSubmit();
  await new Promise((r) => setTimeout(r, 30));
  assert.deepEqual(apiLog.slice(3), [['send-fail', UUID_1], ['send', UUID_1, 'Còn gì nữa?']]);

  // 2c. BFCache: pagehide closes the cross-tab channel; pageshow(persisted) reopens it, catches up, and receives peers again
  const peer = new FakeBC(CHAT_SYNC_CHANNEL);
  const otherTabUpdate = () => peer.postMessage({ type: 'updated', userId: USER_1, conversationId: UUID_1, originTabId: 'other-tab' });
  window.dispatchEvent(new Event('pagehide'));
  const beforeBfcache = apiLog.length;
  otherTabUpdate();
  await new Promise((r) => setTimeout(r, 30));
  assert.equal(apiLog.length, beforeBfcache);
  const restored = new Event('pageshow');
  restored.persisted = true;
  window.dispatchEvent(restored);
  await new Promise((r) => setTimeout(r, 30));
  assert.deepEqual(apiLog.slice(beforeBfcache), [['get', UUID_1]]);
  otherTabUpdate();
  await new Promise((r) => setTimeout(r, 30));
  assert.deepEqual(apiLog.slice(beforeBfcache), [['get', UUID_1], ['get', UUID_1]]);
  peer.close();

  // 2d. Admission rejections (413 QUESTION_TOO_LONG, 422 QUESTION_EXCEEDS_BUDGET) restore the draft; other errors do not
  const longDraft = 'Câu 1: tình huống rất dài cần tách thành từng vấn đề nhỏ hơn?';
  const rejectionCases = [
    { status: 413, code: 'QUESTION_TOO_LONG', restored: true },
    { status: 422, code: 'QUESTION_EXCEEDS_BUDGET', restored: true },
    { status: 503, code: 'AI_SERVICE_ERROR', restored: false },
  ];
  for (const failure of rejectionCases) {
    globalThis.__testChatState.send = async () => {
      throw Object.assign(new Error(failure.code), { status: failure.status, code: failure.code, backendMessage: 'Không gửi được.' });
    };
    input.value = longDraft;
    form.requestSubmit();
    await new Promise((r) => setTimeout(r, 30));
    assert.equal(input.value, failure.restored ? longDraft : '', `${failure.code}: draft ${failure.restored ? 'kept' : 'not restored'}`);
    input.value = '';
  }
  globalThis.__testChatState.send = okSend;

  // 3. Click "+ Cuộc trò chuyện mới" -> writes explicit NEW_CHAT_SENTINEL and resets header subtitle
  newBtn.click();
  assert.equal(readConversationPointer(USER_1, storage), NEW_CHAT_SENTINEL);
  assert.equal(subtitle.textContent, 'Tra cứu thủ tục đất đai và hộ kinh doanh');

  // 4. Session ended (logout) -> wipes storage, resets UI, hides panel
  input.value = 'Unsent draft secret';
  window.dispatchEvent(new CustomEvent('ai-legal:session-ended'));
  assert.equal(panel.hidden, true);
  assert.equal(input.value, '');
  assert.equal(readConversationPointer(USER_1, storage), null);
});
