import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createServer } from 'node:http';
import { test } from 'node:test';
import { verify } from '../scripts/verify.mjs';

// A stand-in for runout.win: each path answers as the table says.
const got = [];
const serve = async routes => {
  const s = createServer((req, res) => {
    let body = ''; req.on('data', c => { body += c; }).on('end', () => {
      got.push({ method: req.method, url: req.url, type: req.headers['content-type'], body });
      const r = routes[req.url] || [404]; if (r === 'hang') return; const [status, out = '', headers = {}] = r; res.writeHead(status, headers).end(out);
    });
  });
  await new Promise(r => s.listen(0, '127.0.0.1', r));
  return { base: `http://127.0.0.1:${s.address().port}`, close: () => { s.closeAllConnections(); s.close(); } }; // a hung request must not hold the test
};
const good = { '/.well-known/apple-app-site-association': [200, '{"appclips":{"apps":["T.x"]}}', { 'content-type': 'application/json' }], '/': [200, 'page'], '/play/': [200, 'match'],
  '/api/join': [400, '{"ok":false,"error":"email"}', { 'content-type': 'application/json', 'cache-control': 'no-store' }] };

test('a site that answers all four is verified, and the join check posts a bad email that stores no row', async () => {
  const s = await serve(good); got.length = 0;
  try { assert.deepEqual(await verify(s.base), []); } finally { s.close(); }
  assert.deepEqual(got.find(g => g.url === '/api/join'), { method: 'POST', url: '/api/join', type: 'application/json', body: '{"email":"x"}' });
});
test('a join check that is not a JSON 400 with no-store is named', async () => {
  const json = { 'content-type': 'application/json' };
  for (const [answer, why] of [[[200, '{"ok":true}', { ...json, 'cache-control': 'no-store' }], /200/], [[400, '{"ok":false}', json], /no-store/], [[400, '<html>', { 'cache-control': 'no-store' }], /JSON/], [[404], /404/]]) {
    const s = await serve({ ...good, '/api/join': answer });
    try {
      const bad = await verify(s.base);
      assert.equal(bad.length, 1, bad.join('\n')); assert.ok(bad[0].startsWith(`${s.base}/api/join: `), bad[0]); assert.match(bad[0], why);
    } finally { s.close(); }
  }
});
test('a page that never answers fails after the timeout instead of holding the check', { timeout: 5000 }, async () => {
  const s = await serve({ ...good, '/play/': 'hang' }), t = performance.now();
  try {
    const bad = await verify(s.base, 200);
    assert.equal(bad.length, 1, bad.join('\n')); assert.ok(bad[0].startsWith(`${s.base}/play/: `), bad[0]);
    assert.ok(performance.now() - t < 2000);
  } finally { s.close(); }
});
test('the script loads with no script path in process.argv (node -e)', () => {
  const r = spawnSync(process.execPath, ['--input-type=module', '-e', `await import(${JSON.stringify(new URL('../scripts/verify.mjs', import.meta.url).href)})`], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
});
test('each broken page is named: a 404, a redirect, an App Clip file that is not JSON', async () => {
  const s = await serve({ ...good, '/.well-known/apple-app-site-association': [200, '<html>'], '/play/': [404], '/': [301, '', { location: '/x' }] });
  try {
    const bad = await verify(s.base);
    assert.equal(bad.length, 3, bad.join('\n'));
    const at = path => bad.find(b => b.startsWith(`${s.base}${path}: `)) || '';
    assert.match(at('/.well-known/apple-app-site-association'), /JSON/);
    assert.match(at('/play/'), /404/);
    assert.match(at('/'), /301/);
  } finally { s.close(); }
});
test('a site that does not answer is a failure, not a crash', async () => {
  const s = await serve(good); s.close();
  await new Promise(r => setTimeout(r, 50));
  assert.equal((await verify(s.base)).length, 4);
});
