import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';
import worker from '../worker.js';

// The real SQL on SQLite, as D1 runs it, behind D1's run / first / all / batch.
const schema = readFileSync(new URL('../schema.sql', import.meta.url), 'utf8');
const fresh = () => { const db = new DatabaseSync(':memory:'); db.exec(schema); return db; };
const d1 = db => ({
  prepare: sql => ({ bind: (...v) => ({
    run: async () => ({ success: true, meta: { changes: Number(db.prepare(sql).run(...v).changes) } }),
    first: async () => db.prepare(sql).get(...v) ?? null,
    all: async () => ({ success: true, results: db.prepare(sql).all(...v) }),
  }) }),
  batch: async stmts => { db.exec('BEGIN'); try { const r = []; for (const s of stmts) r.push(await s.run()); db.exec('COMMIT'); return r; } catch (e) { db.exec('ROLLBACK'); throw e; } },
});
const open = () => ({ limit: async () => ({ success: true }) });
const setup = (db = fresh(), more = {}) => ({ db, env: { DB: d1(db), SAVES: open(), CREATE: open(), REDEEM: open(), ...more } });
const call = (env, method, path, body, headers = {}) => worker.fetch(new Request(`https://runout.win${path}`,
  { method, headers: { 'content-type': 'application/json', ...headers }, body: body === undefined || typeof body === 'string' ? body : JSON.stringify(body) }), env);
const ID = '0123456789ABCDEFGHJKMNPQRS', DATA = { profile: '{"xp":10}', scenarios: null, daily: null, learn: '[1]', tournament: null };
const put = (env, rev, data = DATA, id = ID) => call(env, 'PUT', '/api/save', { id, rev, data });
const load = (env, id = ID) => call(env, 'POST', '/api/load', { id });
const count = (db, table) => db.prepare(`SELECT COUNT(*) n FROM ${table}`).get().n;

// The first rev of a save is the time it was made: the clock stands still here.
const T = Date.now(); Date.now = () => T;

test('a save is made at the time\'s rev, the same rev stores and goes up by one, another rev gets 409 and the server copy', async () => {
  const { env, db } = setup();
  let r = await put(env, 0, DATA, ID.toLowerCase()); // lower case is the same id
  assert.equal(r.status, 200); assert.deepEqual(await r.json(), { rev: T });
  assert.equal(r.headers.get('cache-control'), 'no-store'); assert.equal(r.headers.get('x-content-type-options'), 'nosniff');
  const two = { ...DATA, profile: '{"xp":20}', daily: '[1,2]', stash: null }; // stored with every file, the stash too
  r = await put(env, T, two); assert.deepEqual([r.status, await r.json()], [200, { rev: T + 1 }]);
  r = await put(env, T, DATA); // a device that missed the second rev
  assert.equal(r.status, 409); assert.deepEqual(await r.json(), { rev: T + 1, data: two });
  r = await put(env, 0, DATA); // a second device that made no save yet
  assert.deepEqual([r.status, await r.json()], [409, { rev: T + 1, data: two }]);
  r = await load(env, ID.toLowerCase());
  assert.deepEqual([r.status, await r.json()], [200, { rev: T + 1, data: two }]);
  assert.equal((await load(env, 'Z'.repeat(26))).status, 404);
  assert.match(db.prepare('SELECT updated_at FROM saves').get().updated_at, /^\d{4}-\d\d-\d\dT/);
});

test('a null file keeps the stored one; a string replaces it', async () => {
  const { env } = setup();
  const full = { profile: '{"xp":1}', scenarios: '{"a":1}', daily: '[3]', learn: '"l"', tournament: '{"t":true}', stash: '{"diamonds":1}' };
  await put(env, 0, full);
  const some = { profile: '{"xp":2}', scenarios: null, daily: null, learn: null, tournament: null };
  assert.deepEqual(await (await put(env, T, some)).json(), { rev: T + 1 });
  assert.deepEqual(await (await load(env)).json(), { rev: T + 1, data: { ...full, profile: '{"xp":2}' } });
  const stale = await put(env, T, { ...some, daily: '[9]' }); // a refused write changes nothing
  assert.deepEqual(await stale.json(), { rev: T + 1, data: { ...full, profile: '{"xp":2}' } });
});

test('data is exactly the game\'s files (the stash may be left out), each null or JSON text; rev is a whole number from 0', async () => {
  const { env, db } = setup();
  const { learn, ...four } = DATA;
  const bad = [[0, null], [0, []], [0, 'x'], [0, four], [0, { ...DATA, settings: '{}' }], [0, { ...four, settings: '{}' }], [0, { ...DATA, profile: 5 }],
    [0, { ...DATA, profile: '{nope' }], [0, { ...DATA, learn: {} }], [-1, DATA], [1.5, DATA], ['1', DATA], [undefined, DATA], [2 ** 53, DATA]];
  for (const [rev, data] of bad) assert.equal((await put(env, rev, data)).status, 400, JSON.stringify([rev, data]));
  for (const b of ['not json', 'null', '7', '']) assert.equal((await call(env, 'PUT', '/api/save', b)).status, 400, b);
  assert.equal(count(db, 'saves'), 0);
  assert.equal((await put(env, 0, { profile: '{}', scenarios: '[]', daily: 'null', learn: '"x"', tournament: null })).status, 200);
});

test('the stash (src/progress/stash.ts): a new app syncs it both ways; an app from before it still saves and loads, and never wipes it', async () => {
  const { env } = setup(), STASH = '{"diamonds":5,"paid":2}', six = { ...DATA, stash: STASH };
  assert.deepEqual([(await put(env, 0, six)).status, await (await load(env)).json()], [200, { rev: T, data: six }], 'a new app: stored and loaded');
  assert.equal((await put(env, T, { ...six, stash: null, profile: '{"xp":11}' })).status, 200);
  assert.deepEqual((await (await load(env)).json()).data, { ...six, profile: '{"xp":11}' }, 'a null stash keeps the stored one');
  const r = await put(env, T + 1, { ...DATA, profile: '{"xp":12}' }); // an app from before the stash: the five files only
  assert.deepEqual([r.status, (await (await load(env)).json()).data], [200, { ...six, profile: '{"xp":12}' }], 'an old app\'s push is taken and keeps the stash');
  assert.deepEqual((await (await put(env, T, DATA)).json()).data.stash, STASH, 'its 409 holds the stash, a key an old app passes over');
  const other = 'Z'.repeat(26);
  assert.deepEqual([(await put(env, 0, DATA, other)).status, (await (await load(env, other)).json()).data], [200, { ...DATA, stash: null }], 'an old app\'s first save: stored with no stash');
  for (const data of [{ ...DATA, stash: '{nope' }, { ...DATA, stash: 5 }]) assert.equal((await put(env, 3, data)).status, 400, JSON.stringify(data));
});

test('a bad id or code is refused before any query', async () => {
  const env = { ...setup().env, DB: { prepare: () => { throw Error('queried'); }, batch: () => { throw Error('queried'); } } };
  for (const id of ['', ID.slice(1), ID + '0', ID.replace('A', 'I'), ID.replace('A', 'O'), ID.replace('A', 'U'), ID.replace('A', 'L'), ID.replace('A', '-'), `${ID} `, 7, null]) {
    assert.equal((await put(env, 0, DATA, id)).status, 400, id);
    for (const p of ['/api/load', '/api/forget', '/api/link']) assert.equal((await call(env, 'POST', p, { id })).status, 400, `${p} ${id}`);
  }
  for (const code of ['', 'ABCDEFG', 'ABCDEFGHJ', 'ABCDEFGI', 'ABCDEFGU', 12345678, null])
    assert.equal((await call(env, 'POST', '/api/redeem', { code })).status, 400, String(code));
});

test('forget deletes the save and every code of that id, and nothing of another id', async () => {
  const { env, db } = setup(), other = 'Z'.repeat(26);
  await put(env, 0); await put(env, 0, DATA, other);
  const { code } = await (await call(env, 'POST', '/api/link', { id: ID })).json();
  await call(env, 'POST', '/api/link', { id: other });
  const r = await call(env, 'POST', '/api/forget', { id: ID.toLowerCase() });
  assert.deepEqual([r.status, await r.json()], [200, { ok: true }]);
  assert.equal((await load(env)).status, 404);
  assert.equal((await call(env, 'POST', '/api/redeem', { code })).status, 404);
  assert.deepEqual([count(db, 'saves'), count(db, 'codes')], [1, 1]);
  assert.equal((await call(env, 'POST', '/api/forget', { id: ID })).status, 200); // again: nothing left, still ok
});

test('link gives a one-use code for 10 minutes; redeem answers the id once, lower case too', async () => {
  const { env, db } = setup();
  await put(env, 0);
  const t = Date.now(), r = await call(env, 'POST', '/api/link', { id: ID.toLowerCase() });
  assert.equal(r.status, 200);
  const { code, expires } = await r.json();
  assert.match(code, /^[0-9A-HJKMNP-TV-Z]{8}$/);
  assert.ok(expires >= t + 600000 && expires <= Date.now() + 600000, `${expires - t}`);
  const redeem = c => call(env, 'POST', '/api/redeem', { code: c });
  const ok = await redeem(code.toLowerCase());
  assert.deepEqual([ok.status, await ok.json()], [200, { id: ID }]);
  assert.equal((await redeem(code)).status, 404); // used
  assert.equal(count(db, 'codes'), 0);
});

test('a new link code ends the older ones of that id, not those of another id', async () => {
  const { env, db } = setup(), other = 'Z'.repeat(26);
  await put(env, 0); await put(env, 0, DATA, other);
  const link = async id => (await (await call(env, 'POST', '/api/link', { id })).json()).code;
  const first = await link(ID), theirs = await link(other), second = await link(ID);
  assert.equal(count(db, 'codes'), 2);
  assert.equal((await call(env, 'POST', '/api/redeem', { code: first })).status, 404);
  assert.deepEqual(await (await call(env, 'POST', '/api/redeem', { code: second })).json(), { id: ID });
  assert.deepEqual(await (await call(env, 'POST', '/api/redeem', { code: theirs })).json(), { id: other });
});

test('an expired code is refused, and every expired code is deleted on the way', async () => {
  const { env, db } = setup();
  await put(env, 0);
  const { code } = await (await call(env, 'POST', '/api/link', { id: ID })).json();
  db.prepare('INSERT INTO codes (code, id, expires_at) VALUES (?, ?, ?)').run('OLD00000', ID, Date.now() - 1);
  db.prepare('UPDATE codes SET expires_at = ?').run(Date.now()); // expires now: no longer good
  assert.equal((await call(env, 'POST', '/api/redeem', { code })).status, 404);
  assert.equal(count(db, 'codes'), 0);
});

test('link for an id with no save gives no code', async () => {
  const { env, db } = setup();
  const r = await call(env, 'POST', '/api/link', { id: ID });
  assert.deepEqual([r.status, await r.json()], [404, { error: 'none' }]);
  assert.equal(count(db, 'codes'), 0);
});

const each = [['PUT', '/api/save', { id: ID, rev: T, data: DATA }], ['POST', '/api/load', { id: ID }], ['POST', '/api/forget', { id: ID }], ['POST', '/api/link', { id: ID }], ['POST', '/api/redeem', { code: 'ABCDEFGH' }]];
test('a post from another site is refused; the same site and no Origin (the apps) are not', async () => {
  const { env, db } = setup();
  assert.equal((await put(env, 0)).status, 200);
  assert.equal((await call(env, 'PUT', '/api/save', { id: ID, rev: T, data: DATA }, { origin: 'https://runout.win' })).status, 200);
  for (const [m, p, b] of each) assert.equal((await call(env, m, p, b, { origin: 'https://evil.test' })).status, 403, p);
  assert.equal(count(db, 'saves'), 1);
});

test('each limit gives 429: SAVES for all but redeem, CREATE only for a new row, REDEEM for codes', async () => {
  const shut = { limit: async () => ({ success: false }) }, db = fresh();
  const { env } = setup(db, { CREATE: shut });
  assert.equal((await put(env, 0)).status, 429);
  assert.equal(count(db, 'saves'), 0);
  db.prepare('INSERT INTO saves VALUES (?, 1, ?, ?)').run(ID, JSON.stringify(DATA), 'x');
  assert.equal((await put(env, 1)).status, 200); // an update is no new row
  const saves = setup(db, { SAVES: shut }).env;
  for (const [m, p, b] of each.slice(0, 4)) assert.equal((await call(saves, m, p, b)).status, 429, p);
  assert.equal(count(db, 'saves'), 1);
  assert.equal((await call(saves, 'POST', '/api/redeem', { code: 'ABCDEFGH' })).status, 404); // its own limit
  const redeem = setup(db, { REDEEM: shut }).env;
  assert.equal((await call(redeem, 'POST', '/api/redeem', { code: 'ABCDEFGH' })).status, 429);
  const keys = []; // by address
  await call(setup(db, { SAVES: { limit: async k => (keys.push(k), { success: true }) } }).env, 'POST', '/api/load', { id: ID }, { 'cf-connecting-ip': '1.2.3.4' });
  assert.deepEqual(keys, [{ key: '1.2.3.4' }]);
});

// A chunked body has no Content-Length: only counting what is read keeps a big one out.
const stream = (text, chunk = 4096) => new ReadableStream({ start(c) { const b = new TextEncoder().encode(text); for (let i = 0; i < b.length; i += chunk) c.enqueue(b.slice(i, i + chunk)); c.close(); } });
const chunked = (env, path, text) => worker.fetch(new Request(`https://runout.win${path}`, { method: path === '/api/save' ? 'PUT' : 'POST', body: stream(text), duplex: 'half' }), env);
const pad = (obj, n) => { const s = JSON.stringify(obj); return s.slice(0, -1) + ' '.repeat(n - s.length) + '}'; };
test('a save body is cut at 256 KB and the others at 1 KB, with or without Content-Length', async () => {
  const { env, db } = setup();
  assert.equal((await chunked(env, '/api/save', pad({ id: ID, rev: 0, data: DATA }, 256 * 1024 + 1))).status, 413);
  assert.equal(count(db, 'saves'), 0);
  assert.equal((await chunked(env, '/api/save', pad({ id: ID, rev: 0, data: DATA }, 256 * 1024))).status, 200);
  assert.equal((await chunked(env, '/api/save', pad({ id: ID, rev: T, data: { ...DATA, stash: '{"diamonds":5}' } }, 256 * 1024 + 1))).status, 413, 'the stash counts in the cap');
  for (const p of ['/api/load', '/api/forget', '/api/link']) assert.equal((await chunked(env, p, pad({ id: ID }, 1025))).status, 413, p);
  assert.equal((await chunked(env, '/api/redeem', pad({ code: 'ABCDEFGH' }, 1025))).status, 413);
  assert.equal((await chunked(env, '/api/link', pad({ id: ID }, 1024))).status, 200);
  assert.equal(count(db, 'saves'), 1);
  const body = new ReadableStream({ pull() { throw Error('read'); } });
  const r = await worker.fetch(new Request('https://runout.win/api/save', { method: 'PUT', headers: { 'content-length': String(256 * 1024 + 1) }, body, duplex: 'half' }), env);
  assert.equal(r.status, 413);
});

test('a database that fails, or has no saves tables yet, answers 503 and never ok; /api/join still works', async () => {
  const db = fresh(); db.exec('DROP TABLE saves; DROP TABLE codes');
  const down = async () => { throw Error('D1 down'); };
  const fails = [d1(db), { prepare: () => ({ bind: () => ({ run: async () => ({ success: false }), first: down, all: down }) }), batch: async () => [{ success: false }] }];
  for (const DB of fails) {
    const { env } = setup(undefined, { DB });
    for (const [m, p, b] of [...each, ['PUT', '/api/save', { id: ID, rev: 0, data: DATA }]]) {
      const r = await call(env, m, p, b);
      assert.deepEqual([r.status, await r.json()], [503, { error: 'db' }], `${m} ${p}`);
    }
  }
  const half = fresh(); // the UPDATE works, the read back fails
  const env = setup(half, { DB: { prepare: sql => /^SELECT/.test(sql) ? { bind: () => ({ first: down }) } : d1(half).prepare(sql) } }).env;
  assert.equal((await put(env, 0)).status, 503);
  const join = await call({ ...setup(db).env, LIMIT: open() }, 'POST', '/api/join', { email: 'still@x.co' });
  assert.equal(join.status, 200);
  assert.equal(count(db, 'signups'), 1);
});

test('a wrong method gets 405 and names the right one; no save path takes an id in the URL', async () => {
  const { env } = setup();
  for (const [m, p, allow] of [['GET', `/api/save?id=${ID}`, 'PUT'], ['POST', '/api/save', 'PUT'], ['GET', `/api/load?id=${ID}`, 'POST'], ['GET', '/api/forget', 'POST'], ['GET', '/api/link', 'POST'], ['PUT', '/api/redeem', 'POST']]) {
    const r = await call(env, m, p, m === 'GET' ? undefined : '{}');
    assert.equal(r.status, 405, `${m} ${p}`); assert.equal(r.headers.get('allow'), allow); assert.equal(r.headers.get('cache-control'), 'no-store');
  }
});

test('the save limits are in wrangler.jsonc, each with its own namespace', () => {
  const conf = JSON.parse(readFileSync(new URL('../wrangler.jsonc', import.meta.url), 'utf8').replace(/^\s*\/\/.*$/gm, ''));
  const by = Object.fromEntries(conf.ratelimits.map(r => [r.name, r.simple]));
  assert.deepEqual(by.CREATE, { limit: 5, period: 60 }); assert.deepEqual(by.REDEEM, { limit: 10, period: 60 });
  assert.deepEqual(by.SAVES, { limit: 60, period: 60 });
  const ids = conf.ratelimits.map(r => r.namespace_id); assert.equal(new Set(ids).size, ids.length);
});
