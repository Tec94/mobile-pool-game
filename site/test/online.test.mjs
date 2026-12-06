import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { build } from 'esbuild';
import worker from '../worker.js';
import { invalid, MATCH, stale, valid } from '../../src/online/fixtures.ts';
import { GOLDEN, PROTOCOL } from '../../src/online/protocol.ts';
import { replay } from '../../src/online/replay.ts';

const call = (method, body, headers = {}) => worker.fetch(new Request('https://runout.win/api/version',
  { method, headers: { 'content-type': 'application/json', ...headers }, body: body === undefined || typeof body === 'string' ? body : JSON.stringify(body) }), {});
const hello = valid.find(m => m.t === 'hello');

test('GET /api/version answers the protocol and the golden hashes, never cached', async () => {
  const r = await call('GET');
  assert.deepEqual([r.status, await r.json()], [200, { protocol: PROTOCOL, golden: GOLDEN }]);
  assert.equal(r.headers.get('cache-control'), 'no-store');
});
const UPDATE = 'This copy of Runout is out of date. Update it to play online.', LATER = 'Online play is being updated. Try again in a few minutes.';
test('a current hello is let in; a stale one gets the version error and a sentence for the player', async () => {
  assert.deepEqual([(await call('POST', hello)).status, await (await call('POST', hello)).json()], [200, { ok: true }]);
  for (const h of stale) {
    const r = await call('POST', h), body = await r.json();
    assert.equal(r.status, 409, JSON.stringify(h));
    // A client newer than this server is not told to update: the server is behind.
    assert.deepEqual(body, { error: 'version', protocol: PROTOCOL, golden: GOLDEN, message: h.v > PROTOCOL ? LATER : UPDATE });
  }
  assert.ok(stale.some(h => h.v > PROTOCOL) && stale.some(h => h.v < PROTOCOL), 'the fixtures cover both directions');
});
test('a hello from another protocol is told about the version whatever else it carries', async () => {
  for (const [h, message] of [[{ ...hello, v: PROTOCOL + 1, room: 'abc' }, LATER], [{ t: 'hello', v: 2e6 }, LATER], [{ t: 'hello', v: 0, golden: 'old' }, UPDATE]]) {
    const r = await call('POST', h);
    assert.deepEqual([r.status, (await r.json()).message], [409, message], JSON.stringify(h));
  }
});
// A hello of this protocol must be well formed; another protocol's hello is answered above.
const otherHello = m => m?.t === 'hello' && typeof m.v === 'number' && m.v !== PROTOCOL;
test('anything but a well-formed hello is a 400 (or 413 past 1 KB)', async () => {
  for (const m of [...invalid.filter(m => !otherHello(m)), ...valid.filter(m => m.t !== 'hello')]) assert.ok([400, 413].includes((await call('POST', m)).status), JSON.stringify(m));
  assert.equal((await call('POST', 'not json')).status, 400);
});
test('the saves API rules: foreign origin 403, a big body 413, other methods 405 with allow', async () => {
  assert.equal((await call('POST', hello, { origin: 'https://evil.test' })).status, 403);
  assert.equal((await call('POST', hello, { origin: 'https://runout.win' })).status, 200);
  assert.equal((await call('POST', { ...hello, pad: 'x'.repeat(2000) })).status, 413);
  const r = await call('PUT', hello);
  assert.deepEqual([r.status, r.headers.get('allow')], [405, 'GET, POST']);
});

// The match server replays shots inside the Worker's bundle: it must reach the hash the app reaches. wrangler deploys
// its own esbuild bundle, unminified; this one is minified, the stricter case (renamed names, folded constants).
test('the bundled Worker replays a recorded match to the app\'s hash', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'worker-')), out = join(dir, 'worker.mjs');
  try {
    await build({ entryPoints: [fileURLToPath(new URL('../worker.js', import.meta.url))], bundle: true, format: 'esm', minify: true, target: 'es2022', outfile: out, logLevel: 'silent' });
    const bundled = await import(pathToFileURL(out).href);
    for (const plays of [MATCH, MATCH.slice(0, 3)]) assert.equal(bundled.replay(8, plays), replay(8, plays));
    assert.equal(bundled.replay(8, MATCH), '7e1f9ab5c8493369');
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
