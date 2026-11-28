import assert from 'node:assert/strict';
import { test } from 'node:test';
import { joined, token } from '../src/join.mjs';

test('the page says joined only for a 2xx answer whose JSON says ok: true', async () => {
  assert.equal(await joined(Response.json({ ok: true })), true);
  for (const r of [Response.json({ ok: false }), Response.json({}), new Response('<html>'), new Response(''), Response.json({ ok: true }, { status: 503 }), Response.json({ ok: 'true' })])
    assert.equal(await joined(r), false);
});
test('the page waits at most 800 ms for a Turnstile token, then sends without one', async () => {
  let t = performance.now();
  assert.equal(await token(() => ''), '');
  const waited = performance.now() - t;
  assert.ok(waited >= 700 && waited < 1100, `${waited} ms`);
  t = performance.now(); const ready = t + 250;
  assert.equal(await token(() => (performance.now() > ready ? 'tok' : '')), 'tok');
  assert.ok(performance.now() - t < 500); // a token that comes is sent at once
});
