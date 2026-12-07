// Run: npm test. Optional sign-in on the device (src/account/signin.ts): the code, the proof, the keep-which-progress
// question, and taking the login's id, with the files and the server faked as in account.test.mjs.
import assert from 'node:assert';
import test from 'node:test';
import { readAccount } from './account.ts';
import { sendCode, signIn } from './signin.ts';
const eq = (a, b, msg) => assert.deepStrictEqual(a, b, msg);

const ID = 'A'.repeat(26), ID2 = 'B'.repeat(26), prof = xp => JSON.stringify({ xp });
const bundle = (o = {}) => ({ profile: null, scenarios: null, daily: null, learn: null, tournament: null, stash: null, ...o });
// A phone: files by name, the account, the server's answers in order, and what was taken (adopt).
function phone(files = {}, acc = {}, answers = []) {
  const disk = { ...files }, calls = [], taken = [], s = { a: { v: 1, id: ID, full: false, rev: 3, dirty: false, sync: true, ...acc } };
  const io = {
    acc: () => s.a, keep: a => ((s.a = a), true), last: null, menu: () => true,
    load: n => (n in disk ? disk[n] : null), write: (n, t) => ((disk[n] = t), true), drop: n => (delete disk[n], true),
    api: async (path, body) => { calls.push([path, body]); return answers.shift() ?? null; },
  };
  const take = f => { taken.push(f); s.a = { ...s.a, id: f.id }; return true; };
  return { io, take, calls, taken, s };
}
const APPLE = { provider: 'apple', token: 'tok' }, EMAIL = { provider: 'email', email: 'jack@example.com', code: '123456' };

test('the code: sent for the address as typed, each refusal a reason', async () => {
  const p = phone({}, {}, [{ status: 200, body: { ok: true } }, { status: 400, body: { error: 'email' } }, { status: 429, body: { error: 'slow' } }, { status: 429, body: { error: 'later' } }, { status: 503, body: {} }]);
  eq(await sendCode(' jack@example.com ', p.io), true);
  eq(p.calls, [['/api/code', { email: 'jack@example.com' }]]);
  eq([await sendCode('x', p.io), await sendCode('x', p.io), await sendCode('x', p.io), await sendCode('x', p.io), await sendCode('x', p.io)], ['email', 'slow', 'later', 'offline', 'offline'],
    'later: the address had its codes for the hour or the day, not a minute\'s wait');
});

test('a login this id holds, or a new one: signed in here, nothing moves, the provider is remembered and merged cleared', async () => {
  const p = phone({ profile: prof(50) }, { merged: true }, [{ status: 200, body: { id: ID } }]);
  eq(await signIn(EMAIL, p.io, p.take), true);
  eq(p.calls, [['/api/signin', { id: ID, ...EMAIL, keep: undefined }]]);
  eq([p.s.a.login, 'merged' in p.s.a, p.taken], ['email', false, []]);
  eq(readAccount(JSON.stringify(p.s.a), () => ID2).login, 'email', 'kept in the account file');
  eq([readAccount(JSON.stringify({ ...p.s.a, login: 'facebook', merged: true }), () => ID2).login, readAccount(JSON.stringify({ ...p.s.a, merged: true }), () => ID2).merged], [undefined, true]);
});

test('a new device with no progress takes the login\'s progress unasked', async () => {
  const there = { rev: 4, data: bundle({ profile: prof(900) }) };
  const p = phone({}, {}, [{ status: 409, body: { error: 'choose', theirs: 900 } }, { status: 200, body: { id: ID2, moved: false } }, { status: 200, body: there }]);
  eq(await signIn(APPLE, p.io, p.take), true);
  eq(p.calls.map(c => [c[0], c[1].keep, c[1].id]), [['/api/signin', undefined, ID], ['/api/signin', 'login', ID], ['/api/load', undefined, ID2]]);
  eq(p.taken, [{ id: ID2, ...there, mine: 0, theirs: 900 }]);
  eq([p.s.a.id, p.s.a.login], [ID2, 'apple']);
});

test('a device with progress is asked, with both totals; its answer goes back as keep', async () => {
  const p = phone({ profile: prof(120) }, {}, [{ status: 409, body: { error: 'choose', theirs: 900 } }, { status: 200, body: { id: ID, moved: false } }]);
  eq(await signIn(APPLE, p.io, p.take), { mine: 120, theirs: 900 });
  eq(p.s.a.login, undefined, 'not signed in yet');
  eq(await signIn(APPLE, p.io, p.take, 'device'), true);
  eq([p.calls[1][1].keep, p.s.a.id, p.s.a.login, p.taken], ['device', ID, 'apple', []]);
  const odd = phone({ profile: prof(1) }, {}, [{ status: 409, body: { error: 'choose', theirs: 'lots' } }]);
  eq(await signIn(APPLE, odd.io, odd.take), { mine: 1, theirs: 0 }, 'a total that is not a number reads 0');
});

test('a device with the unlock takes the login\'s id (the server moved the unlock); a login with no save gives an empty one', async () => {
  const there = { rev: 2, data: bundle({ profile: prof(10) }) };
  const p = phone({ profile: prof(5) }, { full: true }, [{ status: 200, body: { id: ID2, moved: true } }, { status: 200, body: there }]);
  eq(await signIn(APPLE, p.io, p.take, 'login'), true);
  eq(p.taken.map(f => f.id), [ID2]);
  const none = phone({}, {}, [{ status: 200, body: { id: ID2 } }, { status: 404, body: {} }]);
  eq(await signIn(APPLE, none.io, none.take, 'login'), true);
  eq(none.taken, [{ id: ID2, rev: 0, data: bundle(), mine: 0, theirs: 0 }]);
  const down = phone({}, {}, [{ status: 200, body: { id: ID2 } }, null]);
  eq([await signIn(APPLE, down.io, down.take, 'login'), down.taken], ['offline', []], 'no answer for the save: try again (the server answers the same id)');
  eq([down.s.a.login, down.s.a.merged, down.s.a.sync], [undefined, true, false], 'not signed in: this id is dropped now, so the screens ask again');
  const sad = phone({}, {}, [{ status: 200, body: { id: ID2 } }, { status: 200, body: there }]), take = sad.take; sad.take = f => (take(f), false);
  eq([await signIn(APPLE, sad.io, sad.take, 'login'), sad.s.a.login, sad.s.a.merged], ['offline', undefined, true], 'an adopt that fails: not signed in either');
  eq([p.s.a.login, 'merged' in p.s.a], ['apple', false], 'taken: signed in, merged cleared');
});

test('each refusal is a reason the screen can say, and nothing is kept', async () => {
  const cases = [[{ status: 401, body: { error: 'token' } }, 'token'], [{ status: 401, body: { error: 'code' } }, 'code'], [{ status: 403, body: { error: 'age' } }, 'age'],
    [{ status: 410, body: { error: 'merged' } }, 'merged'], [{ status: 403, body: { error: 'online' } }, 'online'], [{ status: 429, body: {} }, 'slow'], [{ status: 400, body: {} }, 'bad'], [{ status: 503, body: {} }, 'offline'], [null, 'offline'],
    [{ status: 200, body: { id: 'nope' } }, 'offline'], [{ status: 409, body: { error: 'retry' } }, 'retry'], [{ status: 409, body: {} }, 'offline']];
  for (const [r, why] of cases) { const p = phone({}, {}, [r]); eq([await signIn(EMAIL, p.io, p.take), p.s.a.login], [why, undefined], why); }
});

test('an answer already given is never asked again, and an account that cannot be saved is not signed in', async () => {
  const p = phone({ profile: prof(0) }, {}, [{ status: 409, body: { error: 'choose', theirs: 5 } }]);
  eq([await signIn(APPLE, p.io, p.take, 'login'), p.calls.length], ['offline', 1]);
  const q = phone({}, {}, [{ status: 200, body: { id: ID2 } }]); q.io.keep = () => false;
  eq([await signIn(APPLE, q.io, q.take), q.calls.length, q.taken], ['offline', 1, []]);
});

test('a device with sync off that signs in turns it on, dirty, so its save goes up and the login has it on a new device', async () => {
  for (const [answers, keep] of [[[{ status: 200, body: { id: ID } }]], [[{ status: 200, body: { id: ID, moved: false } }], 'device']]) {
    const p = phone({ profile: prof(40) }, { sync: false, dirty: false, rev: 0 }, answers);
    eq(await signIn(APPLE, p.io, p.take, keep), true);
    eq([p.s.a.sync, p.s.a.dirty, p.s.a.login], [true, true, 'apple'], keep ?? 'a new login');
  }
  const on = phone({}, { dirty: false }, [{ status: 200, body: { id: ID } }]);
  eq([await signIn(APPLE, on.io, on.take), on.s.a.dirty], [true, false], 'sync already on: nothing new to push');
});

test('a dropped id is asked like any device (the server\'s 409); keeping its own puts its files on the login\'s id', async () => {
  const there = { rev: 6, data: bundle({ profile: prof(900) }) }, mine = bundle({ profile: prof(50) });
  const p = phone({ profile: prof(50) }, { merged: true, sync: false }, [{ status: 409, body: { error: 'choose', theirs: 900 } }]);
  eq(await signIn(EMAIL, p.io, p.take), { mine: 50, theirs: 900 });
  eq([p.taken, p.s.a.login, p.s.a.merged], [[], undefined, true], 'nothing taken until the player answers');
  const keepOwn = phone({ profile: prof(50) }, { merged: true, sync: false }, [{ status: 200, body: { id: ID2 } }, { status: 200, body: there }]);
  eq(await signIn(EMAIL, keepOwn.io, keepOwn.take, 'device'), true);
  eq(keepOwn.taken, [{ id: ID2, rev: 6, data: mine, mine: 50, theirs: 900 }], 'the login\'s id at its rev, with this device\'s files');
  eq([keepOwn.s.a.id, keepOwn.s.a.dirty, keepOwn.s.a.login, 'merged' in keepOwn.s.a], [ID2, true, 'email', false], 'dirty: its push replaces the login\'s save');
  // No progress here: asked by the server, answered unasked here, and the code (one) is sent twice, the second time with keep.
  const fresh = phone({}, { merged: true, sync: false }, [{ status: 409, body: { error: 'choose', theirs: 900 } }, { status: 200, body: { id: ID2 } }, { status: 200, body: there }]);
  eq([await signIn(EMAIL, fresh.io, fresh.take), fresh.taken.map(f => f.id)], [true, [ID2]]);
  eq(fresh.calls.map(c => [c[0], c[1].code, c[1].keep]), [['/api/signin', '123456', undefined], ['/api/signin', '123456', 'login'], ['/api/load', undefined, undefined]]);
  // The server asks; a 200 for another id is its answer, so this device never asks after it (the code is spent by then).
  const told = phone({ profile: prof(50) }, { merged: true, sync: false }, [{ status: 200, body: { id: ID2 } }, { status: 200, body: there }]);
  eq([await signIn(EMAIL, told.io, told.take), told.taken.map(f => f.id)], [true, [ID2]]);
});

test('the device\'s age group goes with the proof: the server checks 13 and over with it when the id has no Online band', async () => {
  const p = phone({}, {}, [{ status: 200, body: { id: ID } }]);
  eq(await signIn({ ...APPLE, band: '16to17' }, p.io, p.take), true);
  eq(p.calls[0][1].band, '16to17');
});
