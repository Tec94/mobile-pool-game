// The Workshop's Shelf (docs/workshop-release-2.md): the six endpoints, the link page, the daily job, and what a ban, a merge
// and a deletion do to a maker's tables. Through the Worker's fetch over the real schema on node:sqlite (test/d1.mjs).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import worker from '../worker.js';
import { d1 } from './d1.mjs';
import { sql } from '../scripts/admin.mjs';
import { RULES, TERMS } from '../../src/online/protocol.ts';
import { generated } from '../../src/online/names.ts';
import { codeOf, freeTable, MOST, readCode } from '../../src/workshop/format.ts';
import { houseStroke, run } from '../../src/workshop/level.ts';

const DAY = 24 * 3600e3, open = () => ({ limit: async () => ({ success: true }) });
const J = 'J'.repeat(26), A = 'A'.repeat(26), B = 'B'.repeat(26), C = 'C'.repeat(26), K = 'K'.repeat(26), W = 'W'.repeat(26);
// Jack (the staff), Ana, Ben and Cy are 13 or more, K is a child, W's age is not known.
async function setup(more = {}) {
  const DB = d1(), env = { DB, SAVES: open(), CREATE: open(), REDEEM: open(), RC_SECRET: 'off', ...more }, p = {};
  for (const [id, name, band] of [[J, 'Jack', 'adult'], [A, 'Ana', 'adult'], [B, 'Ben', '13to15'], [C, 'Cal', '16to17'], [K, undefined, 'under13'], [W, undefined, 'unknown']])
    p[id] = (await call(env, '/api/profile', { id, terms: TERMS, band, name }))[1].pid;
  env.STAFF ??= ` ${p[J]}, 000000000000`;
  return { db: DB.db, env, p };
}
const call = async (env, path, body, headers = {}) => {
  const r = await worker.fetch(new Request(`https://runout.win${path}`, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body) }), env);
  return [r.status, await r.json()];
};
// Table n: the 1 on the line from the cue ball to the corner pocket, one stroke; a wall out of the way tells the tables apart.
const shot = houseStroke({ ang: Math.atan2(-1, -1), speed: 2, a: 0, b: -0.3, elev: 0 });
const table = (n = 0, more = {}) => ({ balls: [[0, 5588, 5588], [1, 2500, 2500]], pieces: [{ k: 'wall', at: [[15000, 1000 + n], [18000, 1000 + n]] }], goal: { kind: 0, ball: 1, shots: 3 }, proof: [shot], ...more });
const body = (id, n, more = {}) => ({ id, code: codeOf(table(n)), a: 3, b: 14, rules: RULES, ...more });
const post = (env, id, n, more) => call(env, '/api/table/post', body(id, n, more));
const rows = (db, sql = 'SELECT * FROM tables ORDER BY t, id') => db.prepare(sql).all().map(r => ({ ...r }));
// A table straight into the database: maker, state and more.
let made = 0;
const put = (db, pid, state = 1, { t = 1000 + made, flag = 0, ft = 0, ...x } = {}) => {
  const id = x.id ?? `T${String(++made).padStart(11, '0')}`;
  db.prepare('INSERT INTO tables (id, pid, code, hash, a, b, par, rules, t, state, flag, ft) VALUES (?, ?, ?, ?, 1, 2, 1, 1, ?, ?, ?, ?)').run(id, pid, codeOf(table(made)), `h${id}`, t, state, flag, ft);
  return id;
};
const stateOf = (db, id) => { const r = db.prepare('SELECT state, flag, ft FROM tables WHERE id = ?').get(id); return r ? [r.state, r.flag, r.ft] : null; };

test('the test table clears in one stroke', () => { assert.deepEqual(run(table()), { ok: true, used: 1 }); });

// --- Post
test('a proven table is posted: one row that waits, with its par, its name words and the maker', async () => {
  const { db, env, p } = await setup(), [status, { id }] = await post(env, A, 0);
  assert.equal(status, 200); assert.match(id, /^[0-9A-HJKMNP-TV-Z]{12}$/);
  const [{ hash, t, ...r }, more] = rows(db);
  assert.deepEqual([r, more], [{ id, pid: p[A], code: codeOf(table()), a: 3, b: 14, par: 1, rules: RULES, state: 0, flag: 0, ft: 0 }, undefined]);
  assert.ok(Math.abs(Date.now() - t) < 5000 && /^[0-9a-f]{64}$/.test(hash));
});

test('the par is the number of strokes of the proof', async () => {
  const { db, env } = await setup(), near = houseStroke({ ang: Math.atan2(1, 1), speed: 0.3, a: 0, b: 0, elev: 0 }); // a short stroke back along the same line, then the pot
  assert.equal((await call(env, '/api/table/post', { ...body(A, 0), code: codeOf(table(0, { proof: [near, shot] })) }))[0], 200); assert.equal(rows(db)[0].par, 2);
});

// The store (RevenueCat) and the proof cost the most: neither runs for a post that is refused before it. The proof is seen by its answer.
test('a post is refused in the order of the spec, and the store is not asked before its turn', async t => {
  let asked = 0, owned = false; t.mock.method(globalThis, 'fetch', async () => { asked++; return Response.json({ active_entitlements: { items: owned ? [{ entitlement_id: 'entla34ce55f09' }] : [] } }); });
  const { db, env, p } = await setup({ RC_SECRET: 'key' });
  const miss = { ...table(50), proof: [houseStroke({ ang: 1, speed: 1, a: 0, b: 0, elev: 0 })] }, wrong = codeOf(miss); // a good code whose proof does not clear
  const no = async (want, id, more, why) => { assert.deepEqual(await call(env, '/api/table/post', { ...body(id, 50), code: wrong, ...more }), want, why ?? JSON.stringify(more)); assert.equal(asked, 0, 'the store'); };
  // 1. the shape, for anyone
  for (const more of [{ a: 32 }, { a: -1 }, { b: 1.5 }, { b: '3' }, { a: undefined }, { rules: undefined }, { rules: '1' }, { code: 7 }, { code: undefined }]) await no([400, { error: 'body' }], K, more);
  await no([400, { error: 'id' }], 'short', {});
  for (const rules of [0, RULES + 1, 99]) await no([400, { error: 'rules', rules: RULES }], K, { rules, code: 'nonsense' }, 'the answer carries the server\'s number');
  // 2. the maker
  db.prepare("INSERT INTO bans VALUES ('id', ?, 1)").run(K); await no([403, { error: 'banned' }], K, { code: 'nonsense' });
  await no([403, { error: 'profile' }], 'X'.repeat(26), { code: 'nonsense' });
  await no([403, { error: 'age' }], W, { code: 'nonsense' }); db.prepare('DELETE FROM bans').run(); await no([403, { error: 'age' }], K, { code: 'nonsense' });
  // 3. the table
  const inWall = { ...table(), pieces: [{ k: 'post', at: [[2500, 2500]] }] };
  for (const code of ['nonsense', '', codeOf(freeTable(table().balls)), codeOf(table(0, { proof: [] })), codeOf(inWall), `${codeOf(table())}A`]) await no([400, { error: 'code' }], A, { code });
  assert.ok(readCode(codeOf(inWall)), 'a draft with a ball in a post reads, and is not playable');
  // 4. the same table, whatever its proof
  env.RC_SECRET = 'off'; const [, { id }] = await post(env, B, 50); env.RC_SECRET = 'key';
  await no([409, { error: 'same' }], A, {}, 'waiting'); db.prepare('UPDATE tables SET state = 1').run(); await no([409, { error: 'same' }], A, {}, 'on the Shelf');
  db.prepare('UPDATE tables SET state = 2').run(); await no([409, { error: 'removed' }], A, {}, 'removed');
  const most = () => { for (let k = 0; k < 12; k++) put(db, p[A], k % 2, { t: Date.now() }); }; most(); await no([409, { error: 'removed' }], A, {}, 'the same table comes before the limits'); db.prepare('DELETE FROM tables WHERE id = ?').run(id);
  // 5. the limits
  await no([409, { error: 'full' }], A, {}, '12 on the Shelf comes before 5 a day');
  db.prepare('DELETE FROM tables').run(); for (let k = 0; k < 5; k++) put(db, p[A], 2, { t: Date.now() - DAY + 60_000 }); await no([429, { error: 'day' }], A, {});
  // 6. the full game, then 7. the proof
  db.prepare('UPDATE tables SET t = t - 120000').run();
  assert.deepEqual(await call(env, '/api/table/post', { ...body(A, 50), code: wrong }), [403, { error: 'locked' }]); assert.equal(asked, 1);
  owned = true; assert.deepEqual(await call(env, '/api/table/post', { ...body(A, 50), code: wrong }), [400, { error: 'proof' }]); assert.equal(asked, 2);
  assert.equal((await post(env, A, 50))[0], 200, 'and with a proof that clears it is posted');
});

test('the staff have no limit; the 13th table and the 6th of a day are refused to all others', async () => {
  const { db, env, p } = await setup();
  for (let k = 0; k < 12; k++) { put(db, p[J], 1, { t: Date.now() }); put(db, p[A], 1, { t: 1 }); }
  assert.equal((await post(env, J, 900))[0], 200); assert.deepEqual(await post(env, A, 901), [409, { error: 'full' }]);
  for (let k = 0; k < 5; k++) assert.equal((await post(env, B, 910 + k))[0], 200);
  assert.deepEqual(await post(env, B, 920), [429, { error: 'day' }]);
  for (let k = 0; k < 12; k++) put(db, p[C], 2, { t: 1 }); assert.equal((await post(env, C, 930))[0], 200, 'removed tables hold no place');
});

// Both posts are held at the store until both have passed the checks before it: the write alone keeps the limits.
test('two posts at once at a limit, and two of the same table at once: one passes', async t => {
  const { db, env, p } = await setup({ RC_SECRET: 'key' }); let held = [];
  t.mock.method(globalThis, 'fetch', () => new Promise(go => { held.push(() => go(Response.json({ active_entitlements: { items: [{ entitlement_id: 'entla34ce55f09' }] } }))); if (held.length === 2) { for (const f of held) f(); held = []; } }));
  const both = async (...posts) => (await Promise.all(posts)).map(r => r[0] === 200 ? 200 : r).sort((x, y) => (x === 200 ? -1 : 1));
  for (let k = 0; k < 11; k++) put(db, p[A], 1, { t: 1 });
  assert.deepEqual(await both(post(env, A, 700), post(env, A, 701)), [200, [409, { error: 'full' }]]); assert.equal(rows(db).length, 12);
  for (let k = 0; k < 4; k++) put(db, p[B], 2, { t: Date.now() });
  assert.deepEqual(await both(post(env, B, 702), post(env, B, 703)), [200, [409, { error: 'full' }]], 'five in a day');
  assert.deepEqual(await both(post(env, C, 704), post(env, J, 704)), [200, [409, { error: 'same' }]]);
});

test('a post whose account is deleted while the store is asked leaves no table', async t => {
  const { db, env } = await setup({ RC_SECRET: 'key' });
  t.mock.method(globalThis, 'fetch', async () => { await call(env, '/api/forget', { id: A }); return Response.json({ active_entitlements: { items: [{ entitlement_id: 'entla34ce55f09' }] } }); });
  assert.notEqual((await post(env, A, 0))[0], 200); assert.deepEqual(rows(db), []);
});

test('the largest post body fits its cap, and a bigger one is a 413; the other five keep 1 KB', async () => {
  const { env } = await setup(), code = 'A'.repeat(MOST.text), largest = JSON.stringify({ id: A, code, a: 31, b: 31, rules: 999 });
  assert.deepEqual(await call(env, '/api/table/post', JSON.parse(largest)), [400, { error: 'rules', rules: RULES }], `${largest.length} bytes are read`);
  assert.deepEqual(await call(env, '/api/table/post', { ...JSON.parse(largest), pad: 'x'.repeat(900) }), [413, { error: 'size' }]);
  for (const path of ['/api/tables', '/api/table', '/api/table/report', '/api/table/remove', '/api/table/judge']) assert.deepEqual(await call(env, path, { id: A, pad: 'x'.repeat(1024) }), [413, { error: 'size' }], path);
});

test('all six: a merged account and a deleted one get 410, a foreign page 403, GET 405; post and report have their own second limiter', async () => {
  const { db, env } = await setup(), t = 'T'.repeat(12);
  const six = { '/api/tables': { tab: 'shelf' }, '/api/table': { t }, '/api/table/post': body(A, 0), '/api/table/report': { t }, '/api/table/remove': { t }, '/api/table/judge': { t, keep: true } };
  for (const [table, error] of [['merged', 'merged'], ['deleted', 'deleted']]) {
    db.prepare(`INSERT INTO ${table} VALUES (?, 'then')`).run(A);
    for (const [path, b] of Object.entries(six)) assert.deepEqual(await call(env, path, { ...b, id: A }), [410, { error }], path);
    db.prepare(`DELETE FROM ${table}`).run();
  }
  for (const [path, b] of Object.entries(six)) {
    assert.equal((await call(env, path, { ...b, id: A }, { origin: 'https://evil.test' }))[0], 403, path);
    assert.equal((await worker.fetch(new Request(`https://runout.win${path}`), env)).status, 405, path);
    assert.deepEqual(await call(env, path, { ...b, id: 'x' }), [400, { error: 'id' }], path);
  }
  const shut = { limit: async () => ({ success: false }) };
  assert.deepEqual(await call({ ...env, CREATE: shut }, '/api/table/post', body(A, 0)), [429, { error: 'slow' }]);
  assert.deepEqual(await call({ ...env, REDEEM: shut }, '/api/table/report', { t }), [429, { error: 'slow' }]);
});

// --- The lists
const list = (env, id, tab, more) => call(env, '/api/tables', { id, tab, ...more });
const ids = r => r[1].rows?.map(x => x.id);
test('the shelf: a row carries the maker\'s shown name, "Runout" for the staff, and what is hidden is left out', async () => {
  const { db, env, p } = await setup();
  const ana = put(db, p[A], 1, { t: 5 }), jack = put(db, p[J], 1, { t: 4, flag: 1, ft: 9 }), kid = put(db, p[K], 1, { t: 3 }), cy = put(db, p[C], 1, { t: 2 });
  put(db, p[A], 0); put(db, p[A], 2);
  const row = (id, t, by, pid, n) => ({ id, code: codeOf(table(n)), a: 1, b: 2, par: 1, t, by, pid }), n = made - 6;
  assert.deepEqual(await list(env, B, 'shelf'), [200, { rows: [row(ana, 5, 'Ana', p[A], n + 1), row(jack, 4, 'Runout', p[J], n + 2), row(kid, 3, generated(p[K]), p[K], n + 3), row(cy, 2, 'Cal', p[C], n + 4)] }]);
  await call(env, '/api/friend', { id: B, block: p[A] }); await call(env, '/api/friend', { id: C, block: p[B] });
  assert.deepEqual(ids(await list(env, B, 'shelf')), [jack, kid], 'blocked, either way');
  await call(env, '/api/table/report', { id: B, t: kid }); assert.deepEqual(ids(await list(env, B, 'shelf')), [jack], 'reported by the caller');
  assert.deepEqual(ids(await list(env, A, 'shelf')), [ana, jack, kid, cy], 'and still there for another');
});
test('the shelf leaves out a banned maker, by the id and by a login that moved to it', async () => {
  const { db, env, p } = await setup(), ana = put(db, p[A]), cy = put(db, p[C]), wait = put(db, p[C], 0);
  db.prepare("INSERT INTO bans VALUES ('id', ?, 1)").run(A); assert.deepEqual(ids(await list(env, B, 'shelf')), [cy]);
  db.prepare("INSERT INTO logins (provider, subject, id, created_at) VALUES ('email', 'c@x', ?, 'then')").run(C); db.prepare("INSERT INTO bans VALUES ('email', 'c@x', 1)").run();
  assert.deepEqual(ids(await list(env, B, 'shelf')), []); assert.deepEqual(ids(await list(env, J, 'waiting')), [], 'nor does one wait');
  for (const t of [ana, cy, wait]) assert.equal((await call(env, '/api/table', { t }))[0], 404);
});
test('who may read which list', async () => {
  const { db, env } = await setup(), X = 'X'.repeat(26);
  assert.deepEqual(await list(env, X, 'shelf'), [403, { error: 'profile' }]); assert.deepEqual(await list(env, X, 'mine'), [403, { error: 'profile' }]);
  for (const id of [K, W]) { assert.deepEqual(await list(env, id, 'shelf'), [403, { error: 'age' }]); assert.equal((await list(env, id, 'mine'))[0], 200); }
  for (const id of [A, K, X]) assert.deepEqual(await list(env, id, 'waiting'), [404, { error: 'none' }]);
  db.prepare("INSERT INTO bans VALUES ('id', ?, 1)").run(A); db.prepare("INSERT INTO bans VALUES ('id', ?, 1)").run(X);
  for (const id of [A, X]) for (const tab of ['shelf', 'mine']) assert.deepEqual(await list(env, id, tab), [403, { error: 'banned' }], `${id[0]} ${tab}`);
  db.prepare('UPDATE players SET terms = 0 WHERE id = ?').run(B); assert.deepEqual(await list(env, B, 'shelf'), [403, { error: 'profile' }], 'terms that changed');
  for (const [id, tab] of [[C, 'mine'], [J, 'waiting']]) assert.ok((await post(env, id, 940 + id.charCodeAt(0), { tab }))[1].id, 'a tab means nothing to a post');
  assert.deepEqual(await list(env, C, 'top'), [400, { error: 'body' }]);
});
test('the pages: 12 rows, newest first, each table once', async () => {
  const { db, env, p } = await setup(), want = [];
  for (let k = 0; k < 30; k++) want.push([Math.floor(k / 5), put(db, p[A], 1, { t: Math.floor(k / 5) })]); // five a time: the id orders them
  want.sort((x, y) => y[0] - x[0] || (x[1] < y[1] ? -1 : 1));
  const got = [], sizes = []; let after;
  do { const [, r] = await list(env, B, 'shelf', after && { after }); got.push(...r.rows.map(x => x.id)); sizes.push(r.rows.length); after = r.next; } while (after);
  assert.deepEqual(got, want.map(x => x[1])); assert.deepEqual(sizes, [12, 12, 6]);
  for (const bad of [5, null, [], ['x', want[0][1]], [1, 'x'], [1]]) assert.deepEqual(await list(env, B, 'shelf', { after: bad }), [400, { error: 'body' }], JSON.stringify(bad));
  assert.deepEqual(ids(await list(env, B, 'shelf', { after: [5, want[0][1].toLowerCase()] })), want.slice(1, 13).map(x => x[1]), 'an id is read in either case');
});
test('mine: the maker\'s own rows in every state, 100 at the most, and the staff told so', async () => {
  const { db, env, p } = await setup(), rows = [put(db, p[A], 0), put(db, p[A], 1, { flag: 1, ft: 1 }), put(db, p[A], 2)]; put(db, p[B]);
  assert.deepEqual(await list(env, A, 'mine'), [200, { pid: p[A], rows: [[rows[2], 2, 0], [rows[1], 1, 1], [rows[0], 0, 0]].map(([id, state, flag]) => ({ id, state, flag, code: state < 2 ? db.prepare('SELECT code FROM tables WHERE id = ?').get(id).code : null })) }], 'a removed one without its code: no card is matched to it');
  assert.deepEqual(await list(env, J, 'mine'), [200, { pid: p[J], rows: [], staff: true }]);
  for (let k = 0; k < 101; k++) put(db, p[C], 2);
  assert.equal(ids(await list(env, C, 'mine')).length, 100);
});
test('waiting: what waits and what is reported, the oldest first, 50 at the most', async () => {
  const { db, env, p } = await setup(), late = put(db, p[A], 0, { t: 9 }), told = put(db, p[B], 1, { t: 5, flag: 1, ft: 1 }), first = put(db, p[A], 0, { t: 1 });
  put(db, p[A], 1); put(db, p[A], 1, { flag: 2 }); put(db, p[A], 2, { flag: 1 });
  const [status, { rows }] = await list(env, J, 'waiting');
  assert.deepEqual([status, rows.map(r => [r.id, r.state, r.flag, r.by])], [200, [[first, 0, 0, 'Ana'], [told, 1, 1, 'Ben'], [late, 0, 0, 'Ana']]]);
  for (let k = 0; k < 60; k++) put(db, p[A], 0, { t: 100 + k });
  assert.equal(ids(await list(env, J, 'waiting')).length, 50);
});
test('with no STAFF set nobody is staff and the Shelf works', async () => {
  const { db, env, p } = await setup({ STAFF: '' }), id = put(db, p[J]);
  assert.deepEqual((await list(env, B, 'shelf'))[1].rows.map(r => [r.id, r.by]), [[id, 'Jack']]);
  assert.deepEqual(await list(env, J, 'mine'), [200, { pid: p[J], rows: [{ id, state: 1, flag: 0, code: db.prepare('SELECT code FROM tables WHERE id = ?').get(id).code }] }]);
  assert.equal((await list(env, J, 'waiting'))[0], 404); assert.equal((await call(env, '/api/table', { t: 'new' }))[0], 404);
});

// --- One table, for a link
test('a link\'s table: shown rows only, and the maker\'s name only for a profile of 13 or more', async () => {
  const { db, env, p } = await setup(), t = put(db, p[A], 1, { t: 7 }), bare = { id: t, code: codeOf(table(made)), a: 1, b: 2, par: 1, t: 7 };
  for (const id of [undefined, K, W, 'X'.repeat(26)]) assert.deepEqual(await call(env, '/api/table', { t, id }), [200, bare], String(id));
  assert.deepEqual(await call(env, '/api/table', { t: t.toLowerCase(), id: B }), [200, { ...bare, by: 'Ana', pid: p[A] }]);
  db.prepare('UPDATE players SET terms = 0 WHERE id = ?').run(B); assert.deepEqual(await call(env, '/api/table', { t, id: B }), [200, bare], 'terms that changed');
  const hidden = [put(db, p[A], 0), put(db, p[A], 2), '0'.repeat(12)];
  for (const h of hidden) assert.deepEqual(await call(env, '/api/table', { t: h }), [404, { error: 'none' }]);
});
test('a bad id makes no database read', async () => {
  const { env } = await setup(); let reads = 0; const DB = { prepare: () => { reads++; throw Error('read'); } };
  for (const t of ['', 'x', 'I'.repeat(12), 'NEW', 5, null, undefined, `${'0'.repeat(12)}'`]) assert.deepEqual(await call({ ...env, DB }, '/api/table', { t }), [404, { error: 'none' }], String(t));
  for (const path of ['/t/x', '/t/NEW', "/t/'", `/t/${'0'.repeat(13)}`, `/t/${'0'.repeat(12)}/x`]) assert.equal((await worker.fetch(new Request(`https://runout.win${path}`), { ...env, DB, ASSETS: { fetch: async () => new Response('', { status: 404 }) } })).status, 404, path);
  assert.equal(reads, 0);
});
test('the word new: the newest shown table of the staff, or 404', async () => {
  const { db, env, p } = await setup(); put(db, p[A], 1, { t: 99 }); put(db, p[J], 0, { t: 50 });
  assert.equal((await call(env, '/api/table', { t: 'new' }))[0], 404);
  put(db, p[J], 1, { t: 10 }); const newest = put(db, p[J], 1, { t: 20 });
  assert.equal((await call(env, '/api/table', { t: 'new' }))[1].id, newest);
});
test('the link page sends the visitor to the web game with the id, and tells nothing of the table', async () => {
  const { env } = await setup(), page = async (path, init) => { const r = await worker.fetch(new Request(`https://runout.win${path}`, init), { ...env, DB: null }); return [r.status, await r.text(), r.headers]; };
  const id = '0123456789AB';
  for (const [path, to] of [[`/t/${id}`, id], [`/t/${id.toLowerCase()}`, id], [`/t/${id}.`, id], ['/t', 'new'], ['/t/', 'new']]) {
    const [status, html, headers] = await page(path);
    assert.equal(status, 200, path); assert.match(headers.get('content-type'), /^text\/html/); assert.equal(headers.get('x-robots-tag'), 'noindex'); assert.ok(html.includes(`content="0; url=/play/?t=${to}${to === 'new' ? '' : '&amp;ref=share'}"`), path);
  }
  assert.equal((await page(`/t/${id}`, { method: 'POST' }))[0], 405);
});

// --- Report, take off, judge
const reports = db => rows(db, 'SELECT id, by FROM table_reports ORDER BY id, by');
test('a report: a row only for a profile of 13 or more that is not banned, one flag, and always the same answer', async () => {
  const { db, env, p } = await setup(), t = put(db, p[A]), tell = (id, to = t) => call(env, '/api/table/report', { t: to, id });
  for (const id of [undefined, K, W, 'X'.repeat(26)]) { assert.deepEqual(await tell(id), [200, { ok: true }]); assert.deepEqual(reports(db), [], String(id)); }
  const [state, flag, ft] = stateOf(db, t); assert.deepEqual([state, flag], [1, 1]); assert.ok(ft > 0);
  db.prepare('UPDATE tables SET ft = 5').run(); await tell(B); await tell(B);
  assert.deepEqual([reports(db), stateOf(db, t)], [[{ id: t, by: p[B] }], [1, 1, 5]], 'twice is one, and the first time stays');
  db.prepare("INSERT INTO bans VALUES ('id', ?, 1)").run(C); assert.deepEqual(await tell(C), [200, { ok: true }]); assert.equal(reports(db).length, 1);
  const quiet = [put(db, p[A], 0), put(db, p[A], 2), put(db, p[A], 1, { flag: 2 })];
  for (const q of [...quiet, '0'.repeat(12), 'x', undefined, 7]) assert.deepEqual(await tell(B, q ?? null), [200, { ok: true }]);
  assert.deepEqual(quiet.map(q => stateOf(db, q)), [[0, 0, 0], [2, 0, 0], [1, 2, 0]]);
  assert.deepEqual(reports(db).map(r => r.id).sort(), [t, quiet[2]].sort(), 'a row only for a shown table');
});
test('take off: only the maker\'s own table goes, with its reports; one the staff removed stays', async () => {
  const { db, env, p } = await setup(), off = (id, t) => call(env, '/api/table/remove', { id, t });
  const [shown, wait, gone] = [1, 0, 2].map(s => put(db, p[A], s)); await call(env, '/api/table/report', { id: B, t: shown }); db.prepare('INSERT INTO table_reports VALUES (?, ?, 1)').run(gone, p[B]);
  for (const id of [B, J, 'X'.repeat(26)]) assert.deepEqual(await off(id, shown), [404, { error: 'none' }]);
  for (const t of [gone, '0'.repeat(12), 'x']) assert.deepEqual(await off(A, t), [404, { error: 'none' }]);
  assert.equal(reports(db).length, 2);
  for (const t of [shown, wait]) assert.deepEqual(await off(A, t), [200, { ok: true }]);
  assert.deepEqual([rows(db).map(r => r.id), reports(db)], [[gone], [{ id: gone, by: p[B] }]]);
});
test('judge: the staff keep or remove; a table they removed cannot be kept, one kept after a report is not flagged again', async () => {
  const { db, env, p } = await setup(), judge = (id, t, keep, more) => call(env, '/api/table/judge', { id, t, keep, ...more });
  const some = () => [put(db, p[A], 0), put(db, p[A], 1), put(db, p[A], 1, { flag: 1, ft: 5 }), put(db, p[A], 0, { flag: 1, ft: 5 }), put(db, p[A], 2)];
  const kept = some(), out = some();
  for (const id of [A, 'X'.repeat(26)]) assert.deepEqual(await judge(id, kept[0], true, { pid: p[J], staff: true, STAFF: p[J] }), [404, { error: 'none' }]);
  assert.deepEqual(await list(env, A, 'waiting', { pid: p[J] }), [404, { error: 'none' }]);
  for (const t of kept.slice(0, 4)) assert.deepEqual(await judge(J, t, true), [200, { ok: true }]);
  for (const t of out.slice(0, 4)) assert.deepEqual(await judge(J, t, false), [200, { ok: true }]);
  assert.deepEqual(kept.map(t => stateOf(db, t)), [[1, 0, 0], [1, 0, 0], [1, 2, 0], [1, 2, 0], [2, 0, 0]]); assert.deepEqual(out.map(t => stateOf(db, t)[0]), [2, 2, 2, 2, 2]);
  for (const t of [kept[4], out[0], '0'.repeat(12), 'x']) for (const keep of [true, false]) assert.deepEqual(await judge(J, t, keep), [409, { error: 'gone' }]);
  assert.deepEqual(await judge(J, kept[0], 1), [400, { error: 'body' }]);
  await call(env, '/api/table/report', { id: B, t: kept[2] }); assert.deepEqual(stateOf(db, kept[2]), [1, 2, 0]);
});

// --- The daily job
const NOW = Date.parse('2026-12-29T00:00:00Z');
// send = the mail service (null: no binding at all)
const daily = async (env, send) => { const mail = []; const e = { ...env, FLAG_RULE: '{}', EMAIL: send === null ? undefined : { send: async m => { mail.push(m); await send?.(); } } };
  await assert.rejects(() => worker.scheduled({ scheduledTime: NOW }, e), 'the cost guard has no token here, and each step runs all the same'); return mail; };
test('the daily job hides a table that two profiles reported more than 48 hours ago, and no other', async t => {
  t.mock.method(console, 'error', () => {}); t.mock.method(globalThis, 'fetch', async () => { throw Error('no network'); });
  const { db, env, p } = await setup(), old = { flag: 1, ft: NOW - 2 * DAY - 1 }, told = (id, n) => { for (const by of [p[B], p[C]].slice(0, n)) db.prepare('INSERT INTO table_reports VALUES (?, ?, 1)').run(id, by); return id; };
  const hides = told(put(db, p[A], 1, old), 2);
  const stay = [told(put(db, p[A], 1, old), 1), told(put(db, p[J], 1, old), 2), told(put(db, p[A], 1, { flag: 2 }), 2), told(put(db, p[A], 1, { flag: 1, ft: NOW - 2 * DAY }), 2)];
  // the hide is slow here, so a mail that does not wait for it counts wrong
  const late = q => { const s = env.DB.prepare(q); return !q.startsWith('UPDATE tables SET state = 0') ? s : { bind: (...a) => ({ run: () => new Promise(go => setTimeout(go, 20)).then(() => s.bind(...a).run()) }) }; };
  const mail = await daily({ ...env, DB: { ...env.DB, prepare: late } });
  assert.deepEqual(stateOf(db, hides), [0, 1, old.ft]); for (const s of stay) assert.equal(stateOf(db, s)[0], 1);
  assert.deepEqual(mail.map(m => [m.to, m.text]), [['support@runout.win', '1 table waits, 3 reported.']], 'counted after the hide');
  db.prepare('UPDATE tables SET state = 1, flag = 1, ft = 1 WHERE pid = ?').run(p[J]); await daily({ ...env, STAFF: '' });
  assert.equal(stateOf(db, stay[1])[0], 0, 'with no staff the same table hides');
});
test('the daily mail: sent only when something waits, and one that fails is logged and stops nothing', async t => {
  const logs = []; t.mock.method(console, 'error', (...a) => logs.push(a.join(' '))); t.mock.method(globalThis, 'fetch', async () => { throw Error('no network'); });
  const { db, env, p } = await setup(); put(db, p[A], 1); put(db, p[A], 2, { flag: 1 }); put(db, p[A], 1, { flag: 2 });
  assert.deepEqual(await daily(env), []);
  for (let k = 0; k < 3; k++) put(db, p[A], 0); put(db, p[A], 1, { flag: 1, ft: NOW });
  assert.deepEqual((await daily({ ...env, ALERT_TO: 'me@x' })).map(m => [m.to, m.text]), [['me@x', '3 tables wait, 1 reported.']]);
  logs.length = 0; assert.equal((await daily(env, () => { throw Error('mail is down'); })).length, 1); assert.ok(logs.some(l => l.includes('mail is down')));
  logs.length = 0; await daily(env, null); assert.ok(logs.some(l => l.startsWith('shelf: mail not sent:')), 'no mail binding');
  db.prepare("INSERT INTO bans VALUES ('id', ?, 1)").run(A); assert.deepEqual(await daily(env), [], 'a banned maker\'s tables wait for nobody');
});

// --- A ban, a merge
test('npm run ban removes every table of the maker', async () => {
  const { db, p } = await setup(), mine = [0, 1, 2].map(s => put(db, p[A], s)), other = put(db, p[B]);
  db.exec(sql('ban', p[A]));
  assert.deepEqual([...mine, other].map(t => stateOf(db, t)[0]), [2, 2, 2, 1]);
});
test('a merge deletes the dropped account\'s tables, their reports and the reports it made', async () => {
  const { db, env, p } = await setup(), sent = [], e = { ...env, SEND: open(), SENDTOTAL: open(), SIGNIN: open(), EMAIL: { send: async m => sent.push(m) } };
  db.prepare("INSERT INTO logins (provider, subject, id, created_at) VALUES ('email', 'a@x.co', ?, 'then')").run(A);
  const theirs = put(db, p[A]), dropped = put(db, p[B]), other = put(db, p[C]);
  for (const [id, by] of [[theirs, p[C]], [dropped, p[C]], [other, p[B]], [other, p[A]]]) db.prepare('INSERT INTO table_reports VALUES (?, ?, 1)').run(id, by);
  await call(e, '/api/code', { email: 'a@x.co' }); const code = JSON.stringify(sent).match(/\b\d{6}\b/)[0];
  assert.deepEqual(await call(e, '/api/signin', { id: B, provider: 'email', email: 'a@x.co', code, keep: 'login' }), [200, { id: A, moved: false }]);
  assert.deepEqual(rows(db).map(r => r.id).sort(), [theirs, other].sort());
  assert.deepEqual(reports(db), [{ id: theirs, by: p[C] }, { id: other, by: p[A] }].sort((x, y) => x.id < y.id ? -1 : 1));
});
