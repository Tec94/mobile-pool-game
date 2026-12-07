// Run: npm test. The cloud save's queue, timer and mark (src/account/sync.ts) with fake files, fetch and clock.
import assert from 'node:assert';
import test from 'node:test';
import { PUSH_MS, syncer } from './sync.ts';
const eq = (a, b, msg) => assert.deepStrictEqual(a, b, msg);
const ID = 'A'.repeat(26), tick = () => new Promise(r => setImmediate(r));

// A phone: files, a fetch that answers from a list (or waits for a hand-released answer), and a clock run by hand.
function phone(acc, answers = [], files = { profile: '{"xp":5}' }) {
  const disk = { account: JSON.stringify({ v: 1, id: ID, full: false, rev: 3, dirty: false, sync: true, ...acc }), ...files }, calls = [], sent = [], timers = [], s = { nokeep: false, reloads: 0, remounts: 0 };
  const c = syncer({
    load: n => (n in disk ? disk[n] : null), // a key holding undefined = damaged
    save: (n, o) => (n === 'account' && s.nokeep ? false : ((disk[n] = JSON.stringify(o)), true)),
    drop: n => (delete disk[n], true), random: n => new Uint8Array(n), reload: () => { s.reloads++; }, base: '',
    fetch: async (url, init) => { calls.push([url, init.method]); sent.push(JSON.parse(init.body)); const a = answers.shift(); const r = typeof a === 'function' ? await a() : a; if (!r) throw Error('offline'); return { status: r.status, json: async () => r.body }; },
    after: (f, ms) => (timers.push({ f, ms, on: true }), timers.length - 1), cancel: t => { if (timers[t]) timers[t].on = false; },
  });
  c.onPulled(() => { s.remounts++; });
  const run = () => { const live = timers.filter(t => t.on && t.ms === PUSH_MS); live.forEach(t => { t.on = false; t.f(); }); return live.length; };
  return { c, disk, calls, sent, timers, run, s };
}

test('a save marks the account dirty, in memory even when the account cannot be saved', () => {
  const p = phone({ sync: false });
  p.c.stale(); eq([p.c.account().dirty, JSON.parse(p.disk.account).dirty], [true, true]);
  const q = phone({ sync: false }); q.s.nokeep = true;
  q.c.stale(); eq([q.c.account().dirty, JSON.parse(q.disk.account).dirty], [true, false], 'not saved, still dirty in memory');
});

test('the push waits 5 s after the last save, and only on a menu', async () => {
  const p = phone({}, [{ status: 200, body: { rev: 4 } }]);
  p.c.stale(); eq(p.timers.filter(t => t.on && t.ms === PUSH_MS).length, 1, 'a 5 s timer');
  p.c.stale(); eq(p.timers.filter(t => t.on && t.ms === PUSH_MS).length, 1, 'a second save starts it again');
  p.run(); await tick(); eq(p.calls, [], 'a table is on screen: no push');
  p.c.onMenu(true); eq(p.calls, [], 'back on a menu: the timer again, no push yet');
  p.run(); await tick(); await tick();
  eq([p.calls, p.c.account().rev, p.c.account().dirty], [[['/api/save', 'PUT']], 4, false]);
  const n = phone({ sync: false }); n.c.stale(); eq(n.timers.length, 0, 'not linked: no timer');
});

test('calls go one at a time, in order', async () => {
  let release; const slow = new Promise(r => { release = r; });
  const p = phone({}, [() => slow, { status: 200, body: { ok: true } }]);
  p.c.onMenu(true);
  const a = p.c.link(), b = p.c.forget();
  await tick(); eq(p.calls.map(c => c[0]), ['/api/link'], 'the delete waits for the link');
  release({ status: 200, body: { code: 'ABCD1234', expires: 9 } });
  eq(await a, { code: 'ABCD1234', expires: 9 }); eq(await b, true);
  eq(p.calls.map(c => c[0]), ['/api/link', '/api/forget']);
});

test('a pull put off by a table runs at the next menu', async () => {
  const p = phone({}, [{ status: 404, body: {} }]);
  p.c.wake(); await tick(); eq(p.calls, [], 'a table on screen');
  p.c.onMenu(true); await tick(); eq(p.calls, [['/api/load', 'POST']]);
});

test('a save the server will not take stops the pushes this session', async () => {
  const p = phone({ dirty: true }, [{ status: 413, body: {} }]);
  p.c.onMenu(true); p.run(); await tick(); await tick();
  eq([p.c.stuck(), p.calls.length], ['size', 1]);
  p.c.stale(); p.run(); await tick(); eq(p.calls.length, 1, 'no retry loop');
});

test('round 2 B: a link whose push lost a conflict reloads the files it wrote', async () => {
  const p = phone({ dirty: true }, [{ status: 409, body: { rev: 9, data: { profile: '{"xp":50}', scenarios: null, daily: null, learn: null, tournament: null } } }, { status: 200, body: { code: 'ABCD1234', expires: 9 } }]);
  p.c.onMenu(true);
  eq(await p.c.link(), { code: 'ABCD1234', expires: 9 });
  eq([JSON.parse(p.disk.profile).xp, p.s.reloads, p.s.remounts], [50, 1, 1], 'the server copy is read again, not saved over');
});

test('round 2 A: a file damaged at launch lets go of the rev before any pull', () => {
  const p = phone({ rev: 4 }, [], { profile: undefined });
  eq([p.c.account().rev, p.c.account().dirty, JSON.parse(p.disk.account).rev], [0, true, 0]);
});

test('a 410 for this account\'s own id marks it merged and stops syncing; one for another id (a typed key) does not', async () => {
  const p = phone({ dirty: true }, [{ status: 410, body: { error: 'merged' } }, { status: 410, body: { error: 'merged' } }]);
  eq(await p.c.load('B'.repeat(26)), 'merged', 'a recovery key of a dropped id');
  eq(p.c.account().merged, undefined);
  p.c.onMenu(true); p.run(); await tick(); await tick();
  eq([p.c.account().merged, p.c.account().sync, JSON.parse(p.disk.account).merged], [true, false, true]);
  p.c.stale(); p.run(); await tick(); eq(p.calls.length, 2, 'no more pushes');
});

test('sign-in goes through the queue; the login\'s id is adopted and the app remounts', async () => {
  const there = { rev: 2, data: { profile: '{"xp":9}', scenarios: null, daily: null, learn: null, tournament: null } };
  const p = phone({ sync: false }, [{ status: 200, body: { ok: true } }, { status: 200, body: { id: 'B'.repeat(26) } }, { status: 200, body: there }], { profile: '{"xp":0}' });
  eq(await p.c.sendCode('jack@example.com'), true);
  eq(await p.c.signIn({ provider: 'email', email: 'jack@example.com', code: '123456' }, 'login'), true);
  eq(p.calls.map(c => c[0]), ['/api/code', '/api/signin', '/api/load']);
  eq([p.c.account().id, p.c.account().login, p.c.account().sync, p.s.remounts, p.c.takeLinked()], ['B'.repeat(26), 'email', true, 1, true]);
});

test('a sign-in on this id with sync off pushes the save next, so a new device restores it', async () => {
  const p = phone({ sync: false, dirty: true, rev: 0 }, [{ status: 200, body: { id: ID } }, { status: 200, body: { rev: 1 } }], { profile: '{"xp":40}' });
  p.c.onMenu(true);
  eq(await p.c.signIn({ provider: 'apple', token: 't' }), true);
  await tick(); await tick();
  eq([p.calls.map(c => c[0]), p.c.account().rev, p.c.account().dirty], [['/api/signin', '/api/save'], 1, false]);
});

// #259: what a deletion leaves here, from this device's Delete account or a 410 deleted on another device's id.
const cleared = p => [p.c.account(), JSON.parse(p.disk.online).terms];
const after = { v: 1, id: ID, full: false, rev: 0, dirty: true, sync: false, deleted: true };
test('a 410 deleted (the account was deleted on another device) signs out and stops syncing, as Delete account does', async () => {
  const p = phone({ dirty: true, login: 'apple' }, [{ status: 410, body: { error: 'deleted' } }], { profile: '{"xp":5}', online: '{"terms":1,"band":"adult"}' });
  p.c.onMenu(true); p.run(); await tick(); await tick();
  eq(cleared(p), [after, 0]);
  p.c.stale(); p.run(); await tick(); eq(p.calls.length, 1, 'no more pushes');
  const q = phone({ login: 'apple' }, [{ status: 200, body: { ok: true } }], { online: '{"terms":1,"band":"adult"}' });
  eq(await q.c.forget(), true); eq(cleared(q), [after, 0]);
});

test('deleted: only a call the player taps for (a code, a sign-in) sends again, and once one goes through it is not deleted', async () => {
  const p = phone({ ...after }, [{ status: 200, body: { rev: 1 } }, { status: 200, body: { code: 'ABCD1234', expires: 9 } }]);
  p.c.onMenu(true); p.c.stale(); p.run(); await tick(); eq(p.calls, [], 'sync off: nothing in the background');
  eq(await p.c.link(), { code: 'ABCD1234', expires: 9 });
  eq([p.sent.map(b => b.again), p.c.account().deleted], [[true, true], undefined], 'every call of the tap sends it; the save brings it back');
  const q = phone({ ...after }, [{ status: 200, body: { id: ID } }, { status: 200, body: { rev: 1 } }]);
  q.c.onMenu(true);
  eq(await q.c.signIn({ provider: 'apple', token: 't' }), true); await tick(); await tick();
  eq([q.sent.map(b => b.again), q.c.account().deleted, q.c.account().sync], [[true, undefined], undefined, true], 'the push after it sends none');
  const r = phone({ ...after, deleted: undefined }, [{ status: 200, body: { id: ID } }]);
  r.c.onMenu(true);
  eq(await r.c.signIn({ provider: 'apple', token: 't' }), true);
  eq(r.sent[0].again, true, 'also with no flag: deleted from another device, this one never heard, so its first tap is not told merged');
});
