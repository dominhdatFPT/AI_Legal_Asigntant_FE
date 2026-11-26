const assert = require('node:assert/strict');
const { once } = require('node:events');
const http = require('node:http');
const { test } = require('node:test');
const { gzipSync } = require('node:zlib');

const app = require('../AI_Legal/src/index.js');

function request(server, path, { method = 'GET', headers, body } = {}) {
  return new Promise((resolve, reject) => {
    // Passing the raw path keeps dot segments intact on the wire.
    const req = http.request({
      hostname: '127.0.0.1', port: server.address().port, path, method, headers
    }, (res) => {
      const chunks = [];
      res.on('data', (chunk) => chunks.push(chunk));
      res.on('error', reject);
      res.on('end', () => resolve({
        status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks).toString('utf8')
      }));
    });
    req.on('error', reject);
    req.end(body);
  });
}

test('Express rejects unsafe proxy URLs and forwards streamed requests safely', { timeout: 10000 }, async (t) => {
  const previousBackend = process.env.BACKEND_URL;
  const received = [];
  const upstream = http.createServer(async (req, res) => {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    received.push({
      method: req.method, path: req.url, headers: req.headers,
      body: Buffer.concat(chunks).toString('utf8')
    });
    const compressed = gzipSync('{"saved":true}');
    res.writeHead(201, {
      'Content-Type': 'application/json',
      'Content-Encoding': 'gzip',
      'Content-Length': compressed.length,
      'Permissions-Policy': 'unload=()',
      'X-Content-Type-Options': 'upstream-value',
      'X-Frame-Options': 'DENY'
    });
    res.end(compressed);
  }).listen(0, '127.0.0.1');
  const server = app.listen(0, '127.0.0.1');
  t.after(async () => {
    if (previousBackend === undefined) delete process.env.BACKEND_URL;
    else process.env.BACKEND_URL = previousBackend;
    await Promise.all([server, upstream].map((listener) => new Promise((resolve) => {
      listener.close(resolve);
      listener.closeAllConnections();
    })));
  });

  await Promise.all([once(upstream, 'listening'), once(server, 'listening')]);
  process.env.BACKEND_URL = 'http://127.0.0.1:' + upstream.address().port;

  for (const path of [
    '/api/contracts/../../api/users/me',
    '/api/procedures/%2e%2E/secret',
    '/api/contracts\\drafts',
    '/api/procedures/forms?q=%2E'
  ]) {
    const response = await request(server, path);
    assert.equal(response.status, 400, path);
  }
  assert.equal(received.length, 0);

  const body = JSON.stringify({ title: 'Hợp đồng mẫu' });
  const response = await request(server, '/api/contracts/drafts', {
    method: 'POST',
    headers: {
      Host: 'spoofed.example',
      'Content-Type': 'application/json',
      'Content-Length': Buffer.byteLength(body),
      Cookie: 'cookie=synthetic',
      Authorization: 'Bearer synthetic',
      Accept: 'application/json',
      'X-Request-ID': 'req-test',
      'Idempotency-Key': 'draft-test',
      'X-Forwarded-For': '203.0.113.7',
      'X-Forwarded-Host': 'spoofed.example',
      'X-Forwarded-Proto': 'https'
    },
    body
  });

  assert.equal(response.status, 201);
  assert.equal(response.body, '{"saved":true}');
  assert.equal(response.headers['content-encoding'], undefined);
  assert.equal(response.headers['transfer-encoding'], undefined);
  assert.equal(response.headers['content-length'], String(Buffer.byteLength(response.body)));
  assert.equal(response.headers['content-security-policy'], "frame-ancestors 'self'");
  assert.equal(response.headers['permissions-policy'], 'unload=*');
  assert.equal(response.headers['referrer-policy'], 'strict-origin-when-cross-origin');
  assert.equal(response.headers['x-content-type-options'], 'nosniff');
  assert.equal(response.headers['x-frame-options'], 'SAMEORIGIN');

  assert.equal(received.length, 1);
  const [forwarded] = received;
  assert.equal(forwarded.method, 'POST');
  assert.equal(forwarded.path, '/api/contracts/drafts');
  assert.equal(forwarded.body, body);
  assert.equal(forwarded.headers.host, '127.0.0.1:' + upstream.address().port);
  for (const name of ['x-forwarded-for', 'x-forwarded-host', 'x-forwarded-proto', 'content-length']) {
    assert.equal(forwarded.headers[name], undefined, name);
  }
  assert.equal(forwarded.headers['content-type'], 'application/json');
  assert.equal(forwarded.headers.cookie, 'cookie=synthetic');
  assert.equal(forwarded.headers.authorization, 'Bearer synthetic');
  assert.equal(forwarded.headers.accept, 'application/json');
  assert.equal(forwarded.headers['x-request-id'], 'req-test');
  assert.equal(forwarded.headers['idempotency-key'], 'draft-test');
});
