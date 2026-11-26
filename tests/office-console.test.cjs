const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const app = require('../AI_Legal/src/index.js');

test('API config corrects bare loopback URLs without changing explicit ports or deployments', async () => {
  const source = fs.readFileSync(path.join(__dirname, '../AI_Legal/public/auth-api.js'), 'utf8')
    .split('const RETRYABLE_STATUSES')[0].replace('export const getApiBaseUrl', 'const getApiBaseUrl');
  for (const [configured, expected] of [
    ['http://localhost/', 'http://localhost:8080'],
    ['http://127.0.0.1', 'http://127.0.0.1:8080'],
    ['http://[::1]', 'http://[::1]:8080'],
    ['http://localhost:80', 'http://localhost:80'],
    ['http://localhost:9000/', 'http://localhost:9000'],
    ['https://api.example.com/', 'https://api.example.com'],
    ['/backend/', '/backend'],
  ]) {
    let calls = 0;
    const context = vm.createContext({ fetch: async (url, options) => {
      calls++;
      assert.equal(url, '/api/app-config');
      assert.equal(options.cache, 'no-store');
      return { ok: true, json: async () => ({ apiBaseUrl: configured }) };
    } });
    vm.runInContext(source, context);
    assert.equal(await vm.runInContext('getApiBaseUrl()', context), expected);
    assert.equal(calls, 1);
  }
});

test('frontend sends the iframe policy and never caches backend configuration', async (t) => {
  const previous = process.env.BACKEND_URL;
  process.env.BACKEND_URL = 'http://localhost';
  const server = app.listen(0, '127.0.0.1');
  t.after(() => {
    server.closeAllConnections();
    server.close();
    if (previous === undefined) delete process.env.BACKEND_URL;
    else process.env.BACKEND_URL = previous;
  });
  await new Promise((resolve, reject) => {
    server.once('listening', resolve);
    server.once('error', reject);
  });
  const base = `http://127.0.0.1:${server.address().port}`;
  const config = await fetch(`${base}/api/app-config`);
  assert.equal(config.headers.get('cache-control'), 'no-store');
  assert.equal((await config.json()).apiBaseUrl, 'http://localhost:8080');
  const page = await fetch(`${base}/form-templates-admin.js`);
  assert.equal(page.status, 200);
  assert.equal(page.headers.get('permissions-policy'), 'unload=*');
});
