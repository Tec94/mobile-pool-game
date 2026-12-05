// The online profile (#246): /api/profile for the owner, /api/player for everyone, through the Worker's fetch over
// the real schema on node:sqlite (test/d1.mjs).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import worker from '../worker.js';
import { d1 } from './d1.mjs';
import { TERMS } from '../../src/online/protocol.ts';
import { generated } from '../../src/online/names.ts';

const open = () => ({ limit: async () => ({ success: true }) });
const setup = (more = {}) => { const DB = d1(); return { db: DB.db, env: { DB, SAVES: open(), CREATE: open(), ...more } }; };
const call = (env, path, body, headers = {}, method = 'POST') => worker.fetch(new Request(`https://runout.win${path}`,
  { method, headers: { 'content-type': 'application/json', ...headers }, body: body === undefined || typeof body === 'string' ? body : JSON.stringify(body) }), env);
const ID = '0123456789ABCDEFGHJKMNPQRS', PID = /^[0-9A-HJKMNP-TV-Z]{12}$/, CODE = /^[0-9A-HJKMNP-TV-Z]{8}$/;
const profile = async (env, body) => { const r = await call(env, '/api/profile', { id: ID, ...body }); return [r.status, await r.json()]; };
const player = async (env, pid) => { const r = await call(env, '/api/player', { pid }); return [r.status, await r.json()]; };

test('a player accepts the terms with a band, gets a public id and a generated name, then picks a name others see', async () => {
  const { env } = setup();
  const [s, me] = await profile(env, { terms: TERMS, band: 'adult' });
  assert.equal(s, 200); assert.match(me.pid, PID); assert.match(me.code, CODE);
  assert.deepEqual(me, { pid: me.pid, code: me.code, name: generated(me.pid), band: 'adult', named: false });
  assert.deepEqual(await profile(env, { name: '  Jack   Pool ' }), [200, { pid: me.pid, code: me.code, name: 'Jack Pool', band: 'adult', named: true }]);
  assert.deepEqual(await player(env, me.pid.toLowerCase()), [200, { pid: me.pid, name: 'Jack Pool' }]);
  assert.deepEqual(await profile(env, {}), [200, { pid: me.pid, code: me.code, name: 'Jack Pool', band: 'adult', named: true }], 'a read: the same id and code, no new row');
});

const count = db => db.prepare('SELECT COUNT(*) n FROM players').get().n;
test('no profile is made or written before the terms are accepted, and a new terms version asks again', async () => {
  const { env, db } = setup();
  for (const body of [{}, { band: 'adult' }, { name: 'Jack' }, { terms: TERMS - 1 }, { terms: TERMS + 1 }, { terms: String(TERMS) }, { terms: true }])
    assert.deepEqual(await profile(env, body), [403, { error: 'terms' }], JSON.stringify(body));
  assert.equal(count(db), 0);
  const [, me] = await profile(env, { terms: TERMS, name: 'Jack' }); // accepted in the same call: the name goes in
  assert.equal(me.name, 'Jack');
  assert.equal((await profile(env, {}))[0], 200, 'accepted once is enough');
  db.prepare('UPDATE players SET terms = ?').run(TERMS - 1); // the text changed since
  assert.deepEqual(await profile(env, { name: 'Jill' }), [403, { error: 'terms' }]);
  assert.deepEqual(await player(env, me.pid), [200, { pid: me.pid, name: 'Jack' }], 'the refused name was not stored');
  assert.deepEqual((await profile(env, { terms: TERMS, name: 'Jill' }))[1].name, 'Jill');
  assert.deepEqual(await profile(env, { terms: TERMS }), [200, { ...me, name: 'Jill' }], 'a replayed acceptance makes no second profile');
  assert.equal(count(db), 1);
});

test('a filtered name is refused with the filter\'s reason and changes nothing', async () => {
  const { env } = setup();
  const [, me] = await profile(env, { terms: TERMS, band: 'adult', name: 'Jack' });
  for (const name of ['f u c k', 'sh1t', 'ab', 'Jack!', 'x'.repeat(17), 5, null, ['Jack']]) {
    const [s, b] = await profile(env, { name });
    assert.equal(s, 400, JSON.stringify(name)); assert.equal(b.error, 'name'); assert.match(b.reason, /\w/);
  }
  assert.match((await profile(env, { name: 'f u c k' }))[1].reason, /another name/i);
  assert.deepEqual(await player(env, me.pid), [200, { pid: me.pid, name: 'Jack' }]);
});

test('an under-13 player has no typed name: none is stored, others and the player see the generated one', async () => {
  const { env, db } = setup();
  const [, me] = await profile(env, { terms: TERMS, band: 'under13' });
  assert.deepEqual(me, { pid: me.pid, code: me.code, name: generated(me.pid), band: 'under13', named: false });
  assert.deepEqual(await profile(env, { name: 'Jack' }), [403, { error: 'age' }]);
  assert.deepEqual(await profile(env, { terms: TERMS, band: 'under13', name: 'Jack' }), [403, { error: 'age' }]);
  assert.deepEqual(await player(env, me.pid), [200, { pid: me.pid, name: generated(me.pid) }]);
  assert.equal(db.prepare('SELECT name FROM players').get().name, null);
  db.prepare("UPDATE players SET name = 'Typed'").run(); // a name stored by an older build: still never served
  assert.deepEqual(await player(env, me.pid), [200, { pid: me.pid, name: generated(me.pid) }]);
});

test('a known band is kept; an unknown one learns under 13 and loses its typed name', async () => {
  const { env, db } = setup();
  const [, me] = await profile(env, { terms: TERMS, name: 'Jack' });
  assert.equal(me.band, 'unknown');
  assert.deepEqual(await profile(env, { band: 'under13' }), [200, { pid: me.pid, code: me.code, name: generated(me.pid), band: 'under13', named: false }]);
  assert.equal(db.prepare('SELECT name FROM players').get().name, null);
  assert.equal((await profile(env, { band: 'adult' }))[1].band, 'under13', 'no older band later');
  const other = setup().env;
  await call(other, '/api/profile', { id: ID, terms: TERMS, band: '16to17' });
  for (const band of ['adult', 'under13', 'unknown']) assert.equal((await profile(other, { band }))[1].band, '16to17', band);
});

test('the secret id is in no answer: the public id is another random id, and reads by others never carry it', async () => {
  const { env } = setup();
  const r = await call(env, '/api/profile', { id: ID, terms: TERMS, band: 'adult', name: 'Jack' }), text = await r.text(), { pid } = JSON.parse(text);
  assert.ok(!text.includes(ID), 'not even to its owner, who sent it');
  assert.notEqual(pid, ID); assert.doesNotMatch(pid, /^[0-9A-HJKMNP-TV-Z]{26}$/);
  const pids = new Set([pid]), codes = new Set([JSON.parse(text).code]);
  for (const id of ['Z'.repeat(26), 'Y'.repeat(26)]) { const b = await (await call(env, '/api/profile', { id, terms: TERMS })).json(); pids.add(b.pid); codes.add(b.code); }
  assert.equal(pids.size, 3, 'each player their own'); assert.equal(codes.size, 3, 'and their own friend code');
  for (const body of [{ pid }, { pid: pid.toLowerCase() }, { pid: ID }, { pid: ID.slice(0, 12) }, { id: ID }]) {
    const t = await (await call(env, '/api/player', body)).text();
    assert.ok(!t.includes(ID) && !t.includes(ID.toLowerCase()), `${JSON.stringify(body)}: ${t}`);
  }
});

test('bad input is refused before any query: ids, public ids, bands, bodies', async () => {
  const env = { ...setup().env, DB: { prepare: () => { throw Error('queried'); }, batch: () => { throw Error('queried'); } } };
  for (const id of ['', ID.slice(1), ID + '0', ID.replace('A', 'I'), `${ID} `, 7, null, undefined, [ID], { id: ID }])
    assert.equal((await call(env, '/api/profile', { id, terms: TERMS })).status, 400, String(id));
  for (const band of ['child', 'ADULT', 13, '', ['adult'], '__proto__'])
    assert.deepEqual([(await call(env, '/api/profile', { id: ID, terms: TERMS, band })).status], [400], String(band));
  for (const pid of ['', '0123456789A', '0123456789ABC', '0123456789AI', ID, 12, null, undefined, ['0123456789AB']])
    assert.equal((await call(env, '/api/player', { pid })).status, 400, String(pid));
  for (const p of ['/api/profile', '/api/player']) for (const b of ['not json', 'null', '7', '"x"', ''])
    assert.equal((await call(env, p, b)).status, 400, `${p} ${b}`);
});

test('an unknown public id is a 404', async () => {
  const { env } = setup();
  assert.deepEqual(await player(env, '0123456789AB'), [404, { error: 'none' }]);
});

test('the saves API rules: another site 403, over 1 KB 413, POST only, per address limits, new profiles under CREATE', async () => {
  const { env, db } = setup();
  for (const [p, b] of [['/api/profile', { id: ID, terms: TERMS }], ['/api/player', { pid: '0123456789AB' }]]) {
    assert.equal((await call(env, p, b, { origin: 'https://evil.test' })).status, 403, p);
    assert.equal((await call(env, p, { ...b, pad: 'x'.repeat(1100) })).status, 413, p);
    const r = await call(env, p, undefined, {}, 'GET');
    assert.deepEqual([r.status, r.headers.get('allow')], [405, 'POST'], p);
  }
  assert.equal(count(db), 0);
  assert.equal((await call(env, '/api/profile', { id: ID, terms: TERMS }, { origin: 'https://runout.win' })).status, 200, 'the web app is same origin');
  const shut = { limit: async () => ({ success: false }) }, slow = { ...env, SAVES: shut };
  assert.equal((await call(slow, '/api/profile', { id: ID })).status, 429);
  assert.equal((await call(slow, '/api/player', { pid: '0123456789AB' })).status, 429);
  const made = { ...env, CREATE: shut };
  assert.equal((await call(made, '/api/profile', { id: 'Z'.repeat(26), terms: TERMS })).status, 429, 'a new profile');
  assert.equal((await call(made, '/api/profile', { id: ID, terms: TERMS })).status, 200, 'an existing one');
  assert.equal(count(db), 1);
  const keys = [];
  await call({ ...env, SAVES: { limit: async k => (keys.push(k), { success: true }) } }, '/api/player', { pid: '0123456789AB' }, { 'cf-connecting-ip': '1.2.3.4' });
  assert.deepEqual(keys, [{ key: '1.2.3.4' }]);
});

test('a database without the players table, or one that fails, answers 503 and never ok', async () => {
  const { env, db } = setup(); db.exec('DROP TABLE players');
  const down = async () => { throw Error('D1 down'); };
  const fails = [env.DB, { prepare: () => ({ bind: () => ({ run: async () => ({ success: false }), first: down }) }) }];
  for (const DB of fails) for (const [p, b] of [['/api/profile', { id: ID, terms: TERMS }], ['/api/profile', { id: ID }], ['/api/player', { pid: '0123456789AB' }]]) {
    const r = await call({ ...env, DB }, p, b);
    assert.deepEqual([r.status, await r.json()], [503, { error: 'db' }], `${p} ${JSON.stringify(b)}`);
  }
  const insertFails = setup(); // the read works, the new row is not stored
  const DB = { prepare: sql => (/^INSERT/.test(sql) ? { bind: () => ({ run: async () => ({ success: false }) }) } : insertFails.env.DB.prepare(sql)) };
  assert.equal((await call({ ...insertFails.env, DB }, '/api/profile', { id: ID, terms: TERMS })).status, 503);
  const lost = { prepare: sql => (/^INSERT/.test(sql) ? { bind: () => ({ run: async () => ({ success: true }) }) } : insertFails.env.DB.prepare(sql)) }; // said stored, was not
  assert.deepEqual(await (await call({ ...insertFails.env, DB: lost }, '/api/profile', { id: ID, terms: TERMS })).json(), { error: 'db' });
});
