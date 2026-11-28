import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { test } from 'node:test';
import { verify } from '../scripts/verify.mjs';

// A stand-in for runout.win: each path answers as the table says.
const serve = async routes => {
  const s = createServer((req, res) => { const [status, body = '', headers = {}] = routes[req.url] || [404]; res.writeHead(status, headers).end(body); });
  await new Promise(r => s.listen(0, '127.0.0.1', r));
  return { base: `http://127.0.0.1:${s.address().port}`, close: () => s.close() };
};
const good = { '/.well-known/apple-app-site-association': [200, '{"appclips":{"apps":["T.x"]}}', { 'content-type': 'application/json' }], '/': [200, 'page'], '/play/': [200, 'match'] };

test('a site that answers all three is verified', async () => {
  const s = await serve(good);
  try { assert.deepEqual(await verify(s.base), []); } finally { s.close(); }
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
  assert.equal((await verify(s.base)).length, 3);
});
