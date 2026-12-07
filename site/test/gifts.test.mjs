// Gift codes (Jack 2026-12-07): POST /api/gift { id, code } spends a one-use code from the gifts table (only its SHA-256
// is stored) and grants the unlock through RevenueCat's v2 grant_entitlement, so it is no purchase and shows in no revenue
// chart. Through the Worker's fetch over the real schema on node:sqlite (test/d1.mjs); RevenueCat is a stubbed fetch.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import worker from '../worker.js';
import { d1 } from './d1.mjs';
import { hashOf, make, sqlOf } from '../scripts/gifts.mjs';

const open = () => ({ limit: async () => ({ success: true }) });
const X = 'X'.repeat(26), Y = 'Y'.repeat(26), CODE = 'ABCD2345WXYZ', OTHER = 'ZZZZ9999ZZZZ';
async function setup(more = {}) {
  const DB = d1(), env = { DB, REDEEM: open(), SAVES: open(), CREATE: open(), RC_SECRET: 'sk_test', ...more };
  DB.db.exec(sqlOf([CODE, OTHER]));
  return { env, db: DB.db };
}
const gift = async (env, body) => { const r = await worker.fetch(new Request('https://runout.win/api/gift', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }), env); return [r.status, await r.json()]; };
const used = (db, code) => db.prepare('SELECT id FROM gifts WHERE hash = ?').get(hashOf(code))?.id ?? null;

// RevenueCat: create a customer (201, or 409 when it exists) and grant an entitlement. down = every call fails.
function stub(t, { down = false, known = new Set() } = {}) {
  const real = globalThis.fetch, seen = [];
  globalThis.fetch = async (url, init = {}) => {
    const m = String(url).match(/^https:\/\/api\.revenuecat\.com\/v2\/projects\/projd82ae39b\/customers(?:\/(\w+)\/actions\/grant_entitlement)?$/);
    if (!m) throw Error(`unexpected fetch ${url}`);
    const body = JSON.parse(init.body);
    seen.push([m[1] ? 'grant' : 'make', m[1] ?? body.id, body, init.headers.authorization]);
    if (down) return new Response('{}', { status: 503 });
    if (!m[1]) { if (known.has(body.id)) return Response.json({}, { status: 409 }); known.add(body.id); return Response.json({ id: body.id }, { status: 201 }); }
    return known.has(m[1]) ? Response.json({ id: m[1] }) : Response.json({ type: 'resource_missing' }, { status: 404 });
  };
  t.after(() => { globalThis.fetch = real; });
  return seen;
}

test('a code grants the full entitlement for good, and is spent', async t => {
  const seen = stub(t), { env, db } = await setup();
  assert.deepEqual(await gift(env, { id: X.toLowerCase(), code: CODE.toLowerCase() }), [200, { ok: true }], 'lower case is taken');
  assert.equal(used(db, CODE), X);
  const [make, grant] = seen;
  assert.deepEqual(make.slice(0, 2), ['make', X], 'the customer is made first: the id may be new to RevenueCat');
  assert.deepEqual(grant.slice(0, 2), ['grant', X]);
  assert.equal(grant[2].entitlement_id, 'entla34ce55f09');
  assert.ok(grant[2].expires_at > Date.UTC(2120, 0, 1), 'for good: no end a player would meet');
  assert.equal(grant[3], 'Bearer sk_test');
  assert.deepEqual(await gift(env, { id: Y, code: CODE }), [404, { error: 'none' }], 'one use: another player cannot take it');
  assert.equal(used(db, CODE), X);
  assert.deepEqual(await gift(env, { id: X, code: CODE }), [200, { ok: true }], 'its own player again (an answer lost on the way): granted again, harmless');
});

test('a code nobody made, or a malformed one or id, gets nothing', async t => {
  const seen = stub(t), { env } = await setup();
  assert.deepEqual(await gift(env, { id: X, code: 'ABCD2345WXY0' }), [404, { error: 'none' }]);
  assert.deepEqual(await gift(env, { id: X, code: 'ABCD2345' }), [400, { error: 'code' }]);
  assert.deepEqual(await gift(env, { id: X, code: 'ABCD2345WXYU' }), [400, { error: 'code' }], 'U is not in the alphabet');
  assert.deepEqual(await gift(env, { id: 'short', code: CODE }), [400, { error: 'id' }]);
  assert.deepEqual(seen, [], 'RevenueCat never asked');
});

test('RevenueCat down: 503, and the code stays on that id, which tries again', async t => {
  stub(t, { down: true }); const { env, db } = await setup();
  assert.deepEqual(await gift(env, { id: X, code: CODE }), [503, { error: 'db' }]);
  assert.equal(used(db, CODE), X, 'kept: freeing it would let a racing request of the same id hand it on');
  stub(t);
  assert.deepEqual(await gift(env, { id: X, code: CODE }), [200, { ok: true }]);
  assert.deepEqual(await gift(env, { id: Y, code: CODE }), [404, { error: 'none' }]);
});

test('no RevenueCat key: fails closed (503); off (tests, local dev): spent with no call', async t => {
  const seen = stub(t);
  const a = await setup({ RC_SECRET: undefined });
  assert.deepEqual(await gift(a.env, { id: X, code: CODE }), [503, { error: 'db' }]);
  assert.equal(used(a.db, CODE), null);
  const b = await setup({ RC_SECRET: 'off' });
  assert.deepEqual(await gift(b.env, { id: X, code: CODE }), [200, { ok: true }]);
  assert.deepEqual(seen, []);
});

test('a key set with a BOM or a newline (a PowerShell pipe) still authorizes: the header is the bare key', async t => {
  const seen = stub(t), { env } = await setup({ RC_SECRET: '\uFEFFsk_test\r\n' });
  assert.deepEqual(await gift(env, { id: X, code: CODE }), [200, { ok: true }]);
  assert.deepEqual(seen.map(c => c[3]), ['Bearer sk_test', 'Bearer sk_test']);
});

test('guesses are rate limited as link codes are (REDEEM)', async t => {
  stub(t); const { env } = await setup({ REDEEM: { limit: async () => ({ success: false }) } });
  assert.deepEqual(await gift(env, { id: X, code: CODE }), [429, { error: 'slow' }]);
});

test('no gifts table on the live DB yet: 503, never a grant', async t => {
  const seen = stub(t), { env, db } = await setup();
  db.exec('DROP TABLE gifts');
  assert.deepEqual(await gift(env, { id: X, code: CODE }), [503, { error: 'db' }]);
  assert.deepEqual(seen, []);
});

test('the script makes distinct 12-char codes in the alphabet, and SQL of their hashes only', () => {
  const codes = make(20);
  assert.equal(new Set(codes).size, 20);
  for (const c of codes) assert.match(c, /^[0-9A-HJKMNP-TV-Z]{12}$/);
  const sql = sqlOf(codes);
  for (const c of codes) { assert.ok(!sql.includes(c), 'no code in the SQL'); assert.ok(sql.includes(hashOf(c))); }
  assert.match(hashOf(CODE), /^[0-9a-f]{64}$/);
});
