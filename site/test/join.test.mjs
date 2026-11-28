import assert from 'node:assert/strict';
import { test } from 'node:test';
import { joined } from '../src/join.mjs';

test('the page says joined only for a 2xx answer whose JSON says ok: true', async () => {
  assert.equal(await joined(Response.json({ ok: true })), true);
  for (const r of [Response.json({ ok: false }), Response.json({}), new Response('<html>'), new Response(''), Response.json({ ok: true }, { status: 503 }), Response.json({ ok: 'true' })])
    assert.equal(await joined(r), false);
});
