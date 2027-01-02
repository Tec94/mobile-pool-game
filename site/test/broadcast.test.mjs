// Gifts and news to every player: the SQL of scripts/broadcast.mjs over the real schema (test/d1.mjs), through the
// Worker's fetch, to what the game reads (src/account/broadcast.ts).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readBroadcast } from '../../src/account/broadcast.ts';
import { end, list, send } from '../scripts/broadcast.mjs';
import worker from '../worker.js';
import { d1 } from './d1.mjs';

const iso = ms => new Date(ms).toISOString(), HOUR = 36e5;
const B = (more = {}) => ({ id: 'new-year', title: "Jack's gift", text: 'Thanks for playing.', loot: [{ kind: 'coins', n: 500 }, { kind: 'piece', id: 'whisper', n: 5 }], ends: iso(Date.now() + HOUR), ...more });
const setup = (ok = true) => { const DB = d1(); return { DB, env: { DB, SAVES: { limit: async () => ({ success: ok }) } } }; };
const get = async (env, method = 'GET') => { const r = await worker.fetch(new Request('https://runout.win/api/broadcasts', { method }), env); return [r.status, method === 'GET' ? await r.json() : null, r.headers]; };

test('one sent is in the answer, as the game reads it, and never cached', async () => {
  const { DB, env } = setup();
  DB.db.exec(send(B()));
  const [status, { broadcasts: [b, ...more] }, headers] = await get(env);
  assert.deepEqual([status, more.length, headers.get('cache-control')], [200, 0, 'no-store']);
  assert.deepEqual({ ...readBroadcast(b), ends: 0 }, { id: 'new-year', title: "Jack's gift", text: 'Thanks for playing.', loot: [{ kind: 'coins', n: 500 }, { kind: 'piece', id: 'whisper', n: 5, rarity: 0 }], ends: 0 });
});
test('only the ones on now are in it: not one to come, not one over, and not one ended early', async () => {
  const { DB, env } = setup(), now = Date.now(), ids = async () => (await get(env))[1].broadcasts.map(b => b.id);
  DB.db.exec(send(B({ id: 'later', starts: iso(now + HOUR), ends: iso(now + 2 * HOUR) })));
  DB.db.exec(send(B({ id: 'over', starts: iso(now - 3 * HOUR), ends: iso(now - 2 * HOUR) }), now - 3 * HOUR));
  DB.db.exec(send(B({ id: 'first' }), now - 1000)); DB.db.exec(send(B({ id: 'second' }), now - 500));
  assert.deepEqual(await ids(), ['first', 'second']);
  assert.equal(DB.db.prepare(end('first', Date.now())).all().length, 1);
  assert.deepEqual(await ids(), ['second']);
  assert.equal(DB.db.prepare(end('first', Date.now())).all().length, 0, 'over already: nothing to end');
  assert.equal(DB.db.prepare(list()).all().length, 4);
});
test('the script refuses what the game would not show, a date with no zone, a past or far end, and an id twice', () => {
  const now = Date.now(), { DB } = setup(), no = (more, re) => assert.throws(() => send(B(more), now), re, JSON.stringify(more));
  no({ title: 'x'.repeat(31) }, /refused/); no({ loot: [{ kind: 'diamonds', n: 101 }] }, /refused/); no({ loot: [{ kind: 'unlock', n: 1 }] }, /refused/); no({ id: "x'; DROP" }, /refused/);
  no({ ends: '2027-01-10T23:00:00' }, /zone/); no({ ends: undefined }, /zone/); no({ starts: 'soon' }, /zone/);
  no({ ends: iso(now - 1) }, /ends/); no({ ends: iso(now + 40 * 864e5) }, /ends/); no({ starts: iso(now + 2 * HOUR) }, /ends/);
  assert.throws(() => end("a' OR 1=1"), /not an id/);
  DB.db.exec(send(B())); assert.throws(() => DB.db.exec(send(B())), /UNIQUE/);
  assert.throws(() => DB.db.exec(send(B({ id: 'eaten' })).replace(/"/g, '')), /CHECK/, 'SQL whose quotes a shell ate goes in nowhere');
});
test('nobody can write one; too many calls, or no table yet, give an error the game takes as none', async () => {
  const { env } = setup();
  assert.equal((await get(env, 'POST'))[0], 405);
  assert.equal((await get(setup(false).env))[0], 429);
  const { DB, env: bare } = setup(); DB.db.exec('DROP TABLE broadcasts');
  assert.equal((await get(bare))[0], 503);
});
