import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const publicDir = path.join(__dirname, '../AI_Legal/public');
const readPublic = (name) => fs.readFileSync(path.join(publicDir, name), 'utf8');
const toDataUrl = (code) => 'data:text/javascript;base64,' + Buffer.from(code, 'utf8').toString('base64');

let seq = 0;

async function loadAuthApi({ fetchImpl } = {}) {
  const store = () => {
    const map = new Map();
    return {
      getItem: (k) => map.get(k) ?? null,
      setItem: (k, v) => map.set(k, String(v)),
      removeItem: (k) => map.delete(k),
    };
  };
  delete globalThis.indexedDB;
  let lockTail = Promise.resolve();
  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    value: {
      onLine: true,
      locks: {
        request: (_n, _o, fn) => {
          const p = lockTail.then(fn);
          lockTail = p.catch(() => {});
          return p;
        },
      },
    },
  });
  globalThis.BroadcastChannel = class { postMessage() {} close() {} };
  globalThis.localStorage = store();
  globalThis.sessionStorage = store();
  sessionStorage.setItem('ai_legal_user', JSON.stringify({ id: 'u-1', role: 'citizen', full_name: 'An' }));
  globalThis.window = new EventTarget();
  window.location = { pathname: '/user-dashboard', search: '', replace() {}, reload() {} };
  globalThis.document = new EventTarget();
  document.hidden = false;
  document.querySelectorAll = () => [];
  document.getElementById = () => null;

  globalThis.fetch = async (url, init) => {
    if (url === '/api/app-config') {
      return new Response(JSON.stringify({ apiBaseUrl: 'http://localhost:8080' }), { status: 200 });
    }
    const target = new URL(url);
    if (target.pathname === '/api/users/auth/session') {
      return new Response(JSON.stringify({
        data: { state: 'ready', user_id: 'u-1', jti: 'jti-1', expires_in: 900, renewed: false },
        error: null,
      }), { status: 200, headers: { 'Content-Type': 'application/json' } });
    }
    if (fetchImpl) return fetchImpl(target, init);
    return new Response(JSON.stringify({ data: {}, error: null }), { status: 200 });
  };

  const coordinator = toDataUrl(readPublic('session-coordinator.mjs') + `\n// ${++seq}`);
  const query = toDataUrl(readPublic('api-query.mjs'));
  const authSource = readPublic('auth-api.js')
    .replace("'/session-coordinator.mjs'", JSON.stringify(coordinator))
    .replace("'/api-query.mjs'", JSON.stringify(query));
  return import(toDataUrl(authSource + `\n// ${++seq}`));
}

test('parseSseFrames handles split UTF-8 chunks, CRLF boundaries, comments, and final flush', async () => {
  const { parseSseFrames } = await loadAuthApi();
  const state = { buffer: '' };

  assert.deepEqual(parseSseFrames(': ping\r\n\r\nevent: delta\r\ndata: {"text":"Điều ', state), []);
  assert.deepEqual(parseSseFrames('328"}\r', state), []);
  const events1 = parseSseFrames('\n\r\n', state);
  assert.deepEqual(events1, [{ event: 'delta', data: { text: 'Điều 328' } }]);

  const state2 = { buffer: '' };
  const e1 = parseSseFrames('event: delta\ndata: {"text":"Quyền "}\n\nevent: do', state2);
  assert.deepEqual(e1, [{ event: 'delta', data: { text: 'Quyền ' } }]);
  const e2 = parseSseFrames('ne\ndata: {"user_message":{"id":"1"},"assistant_message":{"id":"2"}}', state2, true);
  assert.deepEqual(e2, [{
    event: 'done',
    data: { user_message: { id: '1' }, assistant_message: { id: '2' } },
  }]);
});

test('sendAgentMessageStream streams Vietnamese deltas across chunk splits and resolves done payload', async () => {
  const sseText =
    'event: delta\ndata: {"text":"Căn cứ Điều 328 "}\n\n' +
    'event: delta\ndata: {"text":"Bộ luật Dân sự 2015."}\n\n' +
    'event: done\ndata: {"user_message":{"id":"m1","role":"user","content":"Hỏi"},"assistant_message":{"id":"m2","role":"assistant","content":"Căn cứ Điều 328 Bộ luật Dân sự 2015.","metadata":{"sources":{}}}}\n\n';
  const rawBytes = new TextEncoder().encode(sseText);
  // Split right inside multi-byte UTF-8 "Đ" / "ộ" characters to test TextDecoder { stream: true }
  const splitA = rawBytes.slice(0, 32);
  const splitB = rawBytes.slice(32, 75);
  const splitC = rawBytes.slice(75);

  const auth = await loadAuthApi({
    fetchImpl: async (target) => {
      assert.equal(target.pathname, '/api/agent/conversations/conv-1/messages/stream');
      const body = new ReadableStream({
        start(controller) {
          controller.enqueue(splitA);
          controller.enqueue(splitB);
          controller.enqueue(splitC);
          controller.close();
        },
      });
      return new Response(body, { status: 200, headers: { 'Content-Type': 'text/event-stream' } });
    },
  });

  const chunks = [];
  const statuses = [];
  const done = await auth.sendAgentMessageStream('conv-1', 'Đặt cọc?', null, {
    onStatus: (s) => statuses.push(s),
    onDelta: (t) => chunks.push(t),
  });
  assert.deepEqual(statuses, []);
  assert.equal(chunks.join(''), 'Căn cứ Điều 328 Bộ luật Dân sự 2015.');
  assert.equal(done.assistant_message.id, 'm2');
});

test('sendAgentMessageStream relays SSE status heartbeats without corrupting buffered complex answer', async () => {
  const sseText =
    'event: status\ndata: {"stage":"generating","message":"Đang tổng hợp phân tích pháp lý chi tiết…"}\n\n' +
    'event: delta\ndata: {"text":"## Kết luận ngắn\\nHợp đồng có hiệu lực [S1]."}\n\n' +
    'event: done\ndata: {"user_message":{"id":"u1"},"assistant_message":{"id":"a1","content":"## Kết luận ngắn\\nHợp đồng có hiệu lực [S1].","metadata":{}}}\n\n';
  const auth = await loadAuthApi({
    fetchImpl: async () => new Response(
      sseText,
      { status: 200, headers: { 'Content-Type': 'text/event-stream' } },
    ),
  });

  const statuses = [];
  const deltas = [];
  const done = await auth.sendAgentMessageStream('conv-1', 'Hồ sơ phức tạp?', null, {
    onStatus: (s) => statuses.push(s),
    onDelta: (t) => deltas.push(t),
  });
  assert.deepEqual(statuses, [{ stage: 'generating', message: 'Đang tổng hợp phân tích pháp lý chi tiết…' }]);
  assert.deepEqual(deltas, ['## Kết luận ngắn\nHợp đồng có hiệu lực [S1].']);
  assert.equal(done.assistant_message.id, 'a1');
});

test('sendAgentMessageStream throws structured error on SSE error event', async () => {
  const auth = await loadAuthApi({
    fetchImpl: async () => new Response(
      'event: error\ndata: {"code":"AI_SERVICE_ERROR","message":"Model bận"}\n\n',
      { status: 200, headers: { 'Content-Type': 'text/event-stream' } },
    ),
  });

  await assert.rejects(
    () => auth.sendAgentMessageStream('conv-1', 'test'),
    (err) => err.code === 'AI_SERVICE_ERROR' && err.backendMessage === 'Model bận',
  );
});

test('conversation CRUD helpers handle list, detail, and 204 delete', async () => {
  const seen = [];
  const auth = await loadAuthApi({
    fetchImpl: async (target, init) => {
      seen.push(`${init.method} ${target.pathname}${target.search}`);
      if (init.method === 'DELETE') return new Response(null, { status: 204 });
      if (target.pathname === '/api/agent/conversations') {
        return new Response(JSON.stringify({
          data: { items: [{ id: 'c1', title: 'Đặt cọc đất' }], pagination: { page: 1, page_size: 20, total: 1, total_pages: 1 } },
          error: null,
        }), { status: 200 });
      }
      return new Response(JSON.stringify({
        data: { id: 'c1', title: 'Đặt cọc đất', messages: [] },
        error: null,
      }), { status: 200 });
    },
  });

  const list = await auth.listAgentConversations({ page: 1, pageSize: 20 });
  assert.equal(list.items[0].id, 'c1');
  const detail = await auth.getAgentConversation('c1');
  assert.equal(detail.id, 'c1');
  assert.equal(await auth.deleteAgentConversation('c1'), true);
  assert.deepEqual(seen, [
    'GET /api/agent/conversations?page=1&page_size=20',
    'GET /api/agent/conversations/c1',
    'DELETE /api/agent/conversations/c1',
  ]);
});
