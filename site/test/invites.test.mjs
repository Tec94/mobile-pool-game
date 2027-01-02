// Invites (#249): POST /api/invite { id, to, game, race, callAll, stats? } | { id, accept } | { id, decline }, POST /api/invites
// { id } lists. Through the Worker's fetch over the real schema on node:sqlite (test/d1.mjs).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import worker from '../worker.js';
import { d1 } from './d1.mjs';
import { TERMS } from '../../src/online/protocol.ts';
import { generated } from '../../src/online/names.ts';

const open = () => ({ limit: async () => ({ success: true }) });
const setup = () => { const DB = d1(); return { db: DB.db, env: { DB, SAVES: open(), CREATE: open(), REDEEM: open() } }; };
const call = async (env, path, body, headers = {}) => {
  const r = await worker.fetch(new Request(`https://runout.win${path}`, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: typeof body === 'string' ? body : JSON.stringify(body) }), env);
  return [r.status, await r.json()];
};
const player = async (env, id, name) => ({ id, ...(await call(env, '/api/profile', { id, terms: TERMS, band: 'adult', name }))[1] });
const A = 'A'.repeat(26), B = 'B'.repeat(26), C = 'C'.repeat(26);
const RULES = { game: 9, race: 2, callAll: false };
const invite = (env, p, to, rules = RULES) => call(env, '/api/invite', { id: p.id, to: to.pid, ...rules });
const list = (env, p) => call(env, '/api/invites', { id: p.id });
// Alice and Bob are friends, Carol is no one's.
async function three() {
  const s = setup(), a = await player(s.env, A, 'Alice'), b = await player(s.env, B, 'Bob'), c = await player(s.env, C, 'Carol');
  await call(s.env, '/api/friend', { id: A, add: b.code });
  return { ...s, a, b, c };
}

test('a host invites a friend, the friend sees the invite with its rules and accepts it: both have the match', async () => {
  const { env, db, a, b } = await three();
  const [s, { match }] = await invite(env, a, b);
  assert.equal(s, 200); assert.match(match, /^[0-9A-HJKMNP-TV-Z]{8}$/);
  assert.deepEqual(await list(env, b), [200, { invites: [{ match, from: { pid: a.pid, name: 'Alice' }, game: 9, race: 2, callAll: false, stats: 'equal', async: false }] }]);
  assert.deepEqual(await list(env, a), [200, { invites: [] }], 'the host is not invited');
  assert.deepEqual(await call(env, '/api/invite', { id: B, accept: match.toLowerCase() }), [200, { match }]);
  assert.deepEqual(await list(env, b), [200, { invites: [] }], 'taken');
  const row = db.prepare('SELECT host, guest, game, race, call_all, accepted IS NOT NULL AS took, typeof(seed) AS seed FROM matches').get();
  assert.deepEqual({ ...row }, { host: a.pid, guest: b.pid, game: 9, race: 2, call_all: 0, took: 1, seed: 'integer' });
});

test('only a friend nobody blocked can be invited, and only the guest can accept', async () => {
  const { env, a, b, c } = await three();
  assert.deepEqual(await invite(env, a, c), [404, { error: 'none' }], 'not a friend');
  assert.deepEqual(await invite(env, a, a), [400, { error: 'self' }]);
  const [, { match }] = await invite(env, a, b);
  assert.deepEqual(await call(env, '/api/invite', { id: C, accept: match }), [404, { error: 'none' }], 'another player');
  assert.deepEqual(await call(env, '/api/invite', { id: A, accept: match }), [404, { error: 'none' }], 'the host');
  await call(env, '/api/friend', { id: A, block: b.pid }); // blocked after the invite: it cannot be taken
  assert.deepEqual(await call(env, '/api/invite', { id: B, accept: match }), [404, { error: 'none' }]);
  assert.deepEqual(await invite(env, b, a), [404, { error: 'none' }], 'nor sent back');
});

test('a block takes an open invite off the guest\'s list, whoever blocked', async () => {
  for (const [who, them] of [['b', 'a'], ['a', 'b']]) {
    const p = await three();
    await invite(p.env, p.a, p.b);
    await call(p.env, '/api/friend', { id: p[who].id, block: p[them].pid });
    assert.deepEqual(await list(p.env, p.b), [200, { invites: [] }], `${who} blocked`);
  }
});

test('a new invite replaces the open one; the guest declines, the host takes it back; an old one is gone', async () => {
  const { env, db, a, b } = await three();
  const [, { match: first }] = await invite(env, a, b), [, { match }] = await invite(env, a, b, { game: 8, race: 1, callAll: true, stats: 'own' });
  assert.deepEqual((await list(env, b))[1].invites.map(i => [i.match, i.game, i.race, i.callAll, i.stats]), [[match, 8, 1, true, 'own']]);
  assert.deepEqual(await call(env, '/api/invite', { id: B, accept: first }), [404, { error: 'none' }]);
  assert.deepEqual(await call(env, '/api/invite', { id: B, decline: match }), [200, { invites: [] }]);
  const [, { match: again }] = await invite(env, a, b);
  assert.deepEqual(await call(env, '/api/invite', { id: A, decline: again }), [200, { invites: [] }]);
  assert.equal(db.prepare('SELECT COUNT(*) n FROM matches').get().n, 0);
  const [, { match: old }] = await invite(env, a, b);
  db.prepare('UPDATE matches SET created = created - 3600001').run();
  assert.deepEqual(await list(env, b), [200, { invites: [] }]);
  assert.deepEqual(await call(env, '/api/invite', { id: B, accept: old }), [404, { error: 'none' }]);
});

test('an under-13 host is shown by the generated name', async () => {
  const { env, db, a, b } = await three();
  db.prepare("UPDATE players SET band = 'under13' WHERE pid = ?").run(a.pid);
  await invite(env, a, b);
  assert.equal((await list(env, b))[1].invites[0].from.name, generated(a.pid));
});

test('bad input is refused before any query; no terms, no invites; the saves API rules hold', async () => {
  const { env, a, b } = await three();
  const shut = { ...env, DB: { prepare: () => { throw Error('queried'); }, batch: () => { throw Error('queried'); } } };
  for (const body of [{ id: A }, { id: A, to: b.pid, accept: 'ABCD1234', ...RULES }, { id: 'x', to: b.pid, ...RULES }, { id: A, to: 'nope', ...RULES },
    { id: A, accept: 'ABCD123' }, { id: A, decline: 5 }, { id: A, to: b.pid, ...RULES, game: 7 }, { id: A, to: b.pid, ...RULES, race: 4 },
    { id: A, to: b.pid, ...RULES, race: 1.5 }, { id: A, to: b.pid, ...RULES, callAll: 'yes' }, { id: A, to: b.pid, game: 8, race: 1 },
    { id: A, to: b.pid, ...RULES, stats: 'mine' }, { id: A, to: b.pid, ...RULES, stats: true }])
    assert.equal((await call(shut, '/api/invite', body))[0], 400, JSON.stringify(body));
  assert.equal((await call(shut, '/api/invites', {}))[0], 400);
  assert.deepEqual(await call(env, '/api/invites', { id: 'D'.repeat(26) }), [403, { error: 'terms' }]);
  assert.equal((await call(env, '/api/invite', { id: A, to: b.pid, ...RULES }, { origin: 'https://evil.test' }))[0], 403);
  assert.equal((await call(env, '/api/invite', { id: A, to: b.pid, ...RULES, pad: 'x'.repeat(1100) }))[0], 413);
  assert.equal((await call({ ...env, SAVES: { limit: async () => ({ success: false }) } }, '/api/invites', { id: A }))[0], 429);
  const made = { ...env, CREATE: { limit: async () => ({ success: false }) } }; // an invite makes a row, as a new player does
  assert.deepEqual(await invite(made, a, b), [429, { error: 'slow' }], 'an invite');
  for (const body of [{ id: B, accept: 'ABCD1234' }, { id: B, decline: 'ABCD1234' }]) assert.notEqual((await call(made, '/api/invite', body))[0], 429, JSON.stringify(body));
  const r = await worker.fetch(new Request('https://runout.win/api/invite'), env);
  assert.deepEqual([r.status, r.headers.get('allow')], [405, 'POST']);
  assert.deepEqual(await call({ ...env, DB: { prepare: () => { throw Error('no table'); } } }, '/api/invites', { id: A }), [503, { error: 'db' }]);
});

// A tap sent twice, or sent again after an answer lost on the way (the app then reads "no connection").
test('an accept sent again answers the same match, and a taken back or ended one is still gone', async () => {
  const { env, db, a, b, c } = await three();
  const [, { match }] = await invite(env, a, b), accept = (p, code = match) => call(env, '/api/invite', { id: p.id, accept: code });
  assert.deepEqual([await accept(b), await accept(b)], [[200, { match }], [200, { match }]]);
  assert.deepEqual([await accept(c), await accept(a)], [[404, { error: 'none' }], [404, { error: 'none' }]], 'the guest only');
  db.prepare('UPDATE matches SET ended = 1, winner = 0').run();
  assert.deepEqual(await accept(b), [404, { error: 'none' }], 'over');
});

test('two accepts at once both get the match; one that raced the host taking it back gets none', async () => {
  for (const [other, want] of [['accept', 200], ['decline', 404]]) {
    const { env, a, b } = await three(), [, { match }] = await invite(env, a, b), prepare = env.DB.prepare;
    let raced = false;
    env.DB.prepare = sql => { const q = prepare(sql); return !raced && sql.startsWith('UPDATE matches SET accepted') ? { bind: (...v) => ({ run: async () => { raced = true; await call(env, '/api/invite', { id: other === 'accept' ? B : A, [other]: match }); return q.bind(...v).run(); } }) } : q; };
    assert.equal((await call(env, '/api/invite', { id: B, accept: match }))[0], want, other);
    assert.ok(raced);
  }
});

test('an invite sent again is the same match, taken by the friend meanwhile or not; with other rules, or later, a new one', async () => {
  const { env, db, a, b } = await three(), n = () => db.prepare('SELECT COUNT(*) AS n FROM matches').get().n;
  const [, { match }] = await invite(env, a, b);
  assert.deepEqual([await invite(env, a, b), n()], [[200, { match }], 1], 'still open');
  await call(env, '/api/invite', { id: B, accept: match });
  assert.deepEqual([await invite(env, a, b), n()], [[200, { match }], 1], 'taken: the friend waits in it');
  assert.notEqual((await invite(env, a, b, { ...RULES, race: 3 }))[1].match, match, 'other rules');
  db.prepare('UPDATE matches SET created = created - 120001').run();
  assert.notEqual((await invite(env, a, b))[1].match, match, 'two minutes on');
  await call(env, '/api/friend', { id: B, block: a.pid });
  assert.deepEqual(await invite(env, a, b), [404, { error: 'none' }], 'blocked: none, as for a stranger');
});
