// Run: npm test. Progress between devices (src/account/account.ts): every data-safety rule of the crossplatform spec,
// with the files, the server and the screen faked, and a maxed-out save measured against the server's cap.
import assert from 'node:assert';
import test from 'node:test';
import { adopt, B32, clean, FILES, forget, gift, link, load, makeId, pull, push, readAccount, redeem, refused } from './account.ts';
import { CUE_IDS } from '../progress/cues.ts';
import { readStash } from '../progress/stash.ts';
import { FEATS, NEW } from '../progress/profile.ts';
import { SCENARIOS } from '../scenarios/data.ts';
import { LESSONS } from '../learn/lessons.ts';
import { addDays } from '../daily/daily.ts';
import { newRun, recordMatch } from '../tournament/bracket.ts';
import { snapshot } from '../tournament/fixtures.mjs';
const eq = (a, b, msg) => assert.deepStrictEqual(a, b, msg);

const ID = 'A'.repeat(26), ID2 = 'B'.repeat(26), DAMAGED = undefined;
const prof = xp => JSON.stringify({ ...NEW, xp });
// A phone: files by name (a key holding undefined = damaged), the account, a table or a menu, and the server's answers in
// order. s.fail = names whose writes fail; s.nokeep = the account save fails. A stash not waiting unless given (none: waiting, account.ts waits).
function phone(files = {}, acc = {}, answers = []) {
  const disk = { stash: '{}', ...files }, calls = [], writes = [], s = { menu: true, fail: [], nokeep: false, a: { v: 1, id: ID, full: false, rev: 3, dirty: false, sync: true, ...acc } };
  const io = {
    acc: () => s.a, keep: a => (s.nokeep ? false : ((s.a = a), true)), last: null,
    load: n => (n in disk ? disk[n] : null),
    write: (n, t) => (s.fail.includes(n) ? false : (writes.push(n), (disk[n] = t), true)),
    drop: n => (s.fail.includes(n) ? false : (writes.push('-' + n), delete disk[n], true)),
    menu: () => s.menu,
    api: async (path, body) => { calls.push([path, body]); const r = answers.shift(); return typeof r === 'function' ? r() : r ?? null; },
  };
  return { io, disk, calls, writes, s };
}
// A bundle with a stash ('{}': not waiting) unless given.
const bundle = (o = {}) => ({ profile: null, scenarios: null, daily: null, learn: null, tournament: null, stash: '{}', ...o });
// The bundle of an app or a server from before the stash (src/progress/stash.ts): the five files, no stash key at all.
const old = (o = {}) => { const { stash, ...five } = bundle(o); return five; };

test('ids and codes: made from random bytes, typed forgivingly', () => {
  const id = makeId(Uint8Array.from({ length: 26 }, (_, i) => i * 37));
  assert.equal(id.length, 26); assert(clean(id, 26) === id, 'a made id is valid');
  eq(makeId(new Uint8Array(26).fill(255)), 'Z'.repeat(26), 'b & 31: every byte maps');
  eq(clean('ab cd-ef gh', 8), 'ABCDEFGH', 'spaces, dashes and lower case');
  eq(clean('oOiIlL01', 8), '00111101', 'O reads as 0, I and L as 1 (Crockford)');
  eq([clean('ABCDEFG', 8), clean('ABCDEFGHJ', 8), clean('ABCDEFGU', 8), clean(7, 8)], [null, null, null, null], 'wrong length, U, not text');
  assert(!B32.includes('U') && B32.length === 32);
});

test('the account file: new, kept, or damaged (not saved over)', () => {
  const fresh = readAccount(null, () => ID);
  eq(fresh, { v: 1, id: ID, full: false, rev: 0, dirty: true, sync: false }, 'first launch: a new account, sync off');
  const kept = { v: 1, id: ID2, full: true, rev: 9, dirty: false, sync: true };
  eq(readAccount(JSON.stringify(kept), () => ID), kept, 'read back as saved');
  eq(readAccount(JSON.stringify({ ...kept, synced: true }), () => ID), { ...kept, synced: true }, 'the iOS receipt sync mark is kept (src/account/unlock.ts)');
  eq(readAccount(JSON.stringify({ ...kept, pass: 5e12, seen: 4e12 }), () => ID), { ...kept, pass: 5e12, seen: 4e12 }, 'the week pass end and the last server time are kept (unlock.ts)');
  eq(readAccount(JSON.stringify({ ...kept, pass: '5', seen: -1 }), () => ID), kept, 'a bad pass end or server time is dropped');
  eq([readAccount(JSON.stringify({ ...kept, old: false }), () => ID).old, readAccount(JSON.stringify({ ...kept, old: 1 }), () => ID).old], [false, undefined], 'the paid-app guess is kept, only as a boolean');
  for (const t of [undefined, '{"id":"short","rev":1}', '{"id":"' + ID + '","rev":-1}'])
    eq(readAccount(t, () => ID2), { v: 1, id: ID2, full: false, rev: 0, dirty: true, sync: false }, `damaged ${t}: a new id, sync off`);
});

test('pull: a null never replaces a file, a damaged file is never written over, and nothing is marked dirty', async () => {
  const p = phone({ profile: prof(10), daily: DAMAGED, learn: '["aim"]' }, {}, [{ status: 200, body: { rev: 5, data: bundle({ profile: prof(50), daily: '{"stars":{}}', learn: null }) } }]);
  eq(await pull(p.io), true, 'files written');
  eq([p.disk.profile, p.disk.daily, p.disk.learn], [prof(50), DAMAGED, '["aim"]'], 'profile replaced; damaged daily and null learn untouched');
  eq(p.writes, ['profile'], 'only the profile was written, through the pull write');
  const ok = phone({ profile: prof(10) }, {}, [{ status: 200, body: { rev: 5, data: bundle({ profile: prof(50) }) } }]);
  eq([await pull(ok.io), ok.s.a], [true, { v: 1, id: ID, full: false, rev: 5, dirty: false, sync: true }], 'the rev moves, dirty stays false');
  const same = phone({ profile: prof(10) }, { rev: 5 }, [{ status: 200, body: { rev: 5, data: bundle({ profile: prof(50) }) } }]);
  eq([await pull(same.io), same.writes], [false, []], 'same rev: nothing new');
  const bad = phone({ profile: prof(10) }, {}, [{ status: 200, body: { rev: 5, data: bundle({ learn: '{"not":"a list"}' }) } }]);
  eq([await pull(bad.io), bad.writes, bad.s.a.rev], [null, [], 3], 'a file the game cannot read is refused whole');
  const twice = phone({ profile: prof(50) }, { rev: 2 }, [{ status: 200, body: { rev: 5, data: bundle({ profile: prof(50) }) } }]);
  eq([await pull(twice.io), twice.writes, twice.s.a.rev], [false, [], 5], 'the same text is not written again');
});

test('push: only when synced and dirty, never while a file is damaged', async () => {
  const ok = phone({ profile: prof(10) }, { dirty: true }, [{ status: 200, body: { rev: 4 } }]);
  await push(ok.io);
  eq(ok.calls, [['/api/save', { id: ID, rev: 3, data: bundle({ profile: prof(10) }) }]], 'the bundle at the held rev');
  eq([ok.s.a.rev, ok.s.a.dirty], [4, false]);
  const hurt = phone({ profile: prof(10), scenarios: DAMAGED }, { dirty: true });
  await push(hurt.io); eq([hurt.calls, hurt.s.a.dirty], [[], true], 'damaged: no push, still dirty');
  for (const acc of [{ dirty: false }, { dirty: true, sync: false }]) { const p = phone({ profile: prof(1) }, acc); await push(p.io); eq(p.calls, [], JSON.stringify(acc)); }
  // A save while the push is out: the push stored the older bundle, so the phone stays dirty.
  const late = phone({ profile: prof(10) }, { dirty: true }, [() => { late.disk.profile = prof(20); return { status: 200, body: { rev: 4 } }; }]);
  await push(late.io); eq([late.s.a.rev, late.s.a.dirty], [4, true]);
});

test('no push or pull while a table is on screen, and an answer that comes back to a table writes nothing', async () => {
  const p = phone({ profile: prof(10) }, { dirty: true }); p.s.menu = false;
  eq([await push(p.io), await pull(p.io), p.calls], [false, null, []], 'nothing sent');
  const q = phone({ profile: prof(10) }, {}, [() => { q.s.menu = false; return { status: 200, body: { rev: 5, data: bundle({ profile: prof(50) }) } }; }]);
  eq([await pull(q.io), q.writes, q.s.a.rev], [null, [], 3], 'a table started while the pull was out: tried again later');
  const r = phone({ profile: prof(10) }, { dirty: true }, [() => { r.s.menu = false; return { status: 409, body: { rev: 7, data: bundle({ profile: prof(50) }) } }; }]);
  eq([await push(r.io), r.writes], [false, []], 'a conflict that comes back to a table writes nothing');
});

test('conflict: more total XP wins the whole bundle, ties to the server, the loser goes to .lost', async () => {
  // Pull finds a newer rev while dirty; the server has more XP: its files replace these, these go to .lost.
  const a = phone({ profile: prof(10), learn: '["aim"]' }, { dirty: true }, [{ status: 200, body: { rev: 6, data: bundle({ profile: prof(90), learn: '["aim","power"]' }) } }]);
  eq(await pull(a.io), true);
  eq([a.disk.profile, a.disk['profile.lost'], a.disk.learn, a.disk['learn.lost']], [prof(90), prof(10), '["aim","power"]', '["aim"]']);
  eq([a.s.a.rev, a.s.a.dirty], [6, false]);
  // A tie goes to the server.
  const t = phone({ profile: prof(50) }, { dirty: true }, [{ status: 409, body: { rev: 6, data: bundle({ profile: JSON.stringify({ ...NEW, xp: 50, coins: 1 }) }) } }]);
  eq(await push(t.io), true); eq([JSON.parse(t.disk.profile).coins, t.disk['profile.lost']], [1, prof(50)], 'tie: the server wins');
  // A 409 where this phone has more XP: the server's files go to .lost, this bundle stays dirty at the server's rev for the next push.
  const w = phone({ profile: prof(500) }, { dirty: true }, [{ status: 409, body: { rev: 8, data: bundle({ profile: prof(90), daily: '{"stars":{}}' }) } }]);
  eq(await push(w.io), true);
  eq([w.disk.profile, w.disk['profile.lost'], w.disk['daily.lost'], w.disk.daily], [prof(500), prof(90), '{"stars":{}}', '{"stars":{}}'], 'the Daily this phone never had comes too, as the server keeps it');
  eq([w.s.a.rev, w.s.a.dirty], [8, true]);
  // Not dirty: no conflict, no .lost.
  const n = phone({ profile: prof(500) }, {}, [{ status: 200, body: { rev: 8, data: bundle({ profile: prof(900) }) } }]);
  await pull(n.io); eq([n.disk.profile, 'profile.lost' in n.disk], [prof(900), false], 'not dirty: the server copy is simply newer');
  // Not marked dirty, and more XP here: the mark of a save was lost (the account not saved, the app killed), so it is a change like any other.
  const m = phone({ profile: prof(500) }, {}, [{ status: 200, body: { rev: 8, data: bundle({ profile: prof(90) }) } }]);
  await pull(m.io); eq([m.disk.profile, m.s.a.rev, m.s.a.dirty], [prof(500), 8, true], 'the lost mark: this phone wins, and pushes');
});

test('link: sync on, the save pushed first, a code back; nothing to link from damaged files', async () => {
  const p = phone({ profile: prof(10) }, { sync: false, rev: 0, dirty: true }, [{ status: 200, body: { rev: 1 } }, { status: 200, body: { code: 'ABCD1234', expires: 99 } }]);
  eq(await link(p.io), { code: 'ABCD1234', expires: 99 });
  eq(p.calls.map(c => c[0]), ['/api/save', '/api/link']); eq([p.s.a.sync, p.s.a.rev, p.s.a.dirty], [true, 1, false]);
  const d = phone({ profile: DAMAGED }, { sync: false, rev: 0 }, [{ status: 404, body: {} }]);
  eq(await link(d.io), 'damaged');
  // The save was deleted from another device: pushed again, once.
  const g = phone({ profile: prof(10) }, {}, [{ status: 404, body: {} }, { status: 200, body: { rev: 1 } }, { status: 200, body: { code: 'ABCD1234', expires: 9 } }]);
  eq([await link(g.io), g.calls.map(c => c[0])], [{ code: 'ABCD1234', expires: 9 }, ['/api/link', '/api/save', '/api/link']]);
  eq(await link(phone({}, {}, [{ status: 429, body: {} }]).io), 'slow'); eq(await link(phone({}, {}, []).io), 'offline');
});

test('gift code: the server grants this account the unlock; wrong or spent says so', async () => {
  const p = phone({}, {}, [{ status: 200, body: { ok: true } }]);
  eq(await gift(' abcd-2345-wxyz ', p.io), true);
  eq(p.calls, [['/api/gift', { id: ID, code: 'ABCD2345WXYZ' }]], 'cleaned as link codes are, with this account\'s id');
  eq(await gift('ABCD2345WXYZ', phone({}, {}, [{ status: 404, body: { error: 'none' } }]).io), 'gift', 'wrong or spent');
  eq(await gift('ABCD2345', phone().io), 'gift', 'not a gift code: no call');
  eq(await gift('ABCD2345WXYZ', phone({}, {}, [{ status: 429, body: {} }]).io), 'slow');
  eq(await gift('ABCD2345WXYZ', phone({}, {}, [{ status: 503, body: {} }]).io), 'offline', 'RevenueCat down: try again');
  eq(await gift('ABCD2345WXYZ', phone().io), 'offline');
});

test('redeem and recovery key: found for the player to confirm, then adopted whole; refused on a device with the unlock', async () => {
  const there = { status: 200, body: { rev: 4, data: bundle({ profile: prof(300), scenarios: '{"a":7}' }) } };
  const p = phone({ profile: prof(120), scenarios: '{"b":1}', tournament: '{"v":1}' }, { id: ID, sync: false, rev: 0, dirty: true }, [{ status: 200, body: { id: ID2 } }, there]);
  const id = await redeem(' abcd-1234 ', p.io), f = await load(id, p.io, 'code');
  eq(p.calls, [['/api/redeem', { code: 'ABCD1234' }], ['/api/load', { id: ID2 }]]);
  eq([f.mine, f.theirs], [120, 300], 'both XP totals, for the confirmation');
  eq(adopt(f, p.io), true);
  eq(p.s.a, { v: 1, id: ID2, full: false, rev: 4, dirty: false, sync: true }, 'the linked id, its rev, sync on, not dirty');
  eq([p.disk.profile, p.disk['profile.lost'], p.disk['scenarios.lost'], p.disk['tournament.lost']], [prof(300), prof(120), '{"b":1}', '{"v":1}'], 'this phone\'s files go to .lost');
  eq('tournament' in p.disk, false, 'a run the linked save has none of is gone: it cannot be paid into the linked account');
  eq(await redeem('ABCD1234', phone({}, {}, [{ status: 404, body: {} }]).io), 'code', 'wrong or spent');
  eq(await redeem('ABC', phone().io), 'code', 'not a code: no call');
  eq(await load(ID2.toLowerCase(), phone({}, {}, [{ status: 404, body: {} }]).io), 'key', 'no save for that key');
  eq((await load(ID2, phone({}, {}, [there]).io)).id, ID2);
  const full = phone({}, { full: true });
  eq([await redeem('ABCD1234', full.io), await load(ID2, full.io), full.calls], ['full', 'full', []], 'this device has the unlock: refused before any call');
  eq([refused(true, false), refused(true, true), refused(false, false)], [true, false, false], 'only a full device adopting an id without the unlock');
});

test('a code or a key leaves a sign-in behind: adopt drops login (that login is another id\'s) and merged (a dropped id\'s device under 13 links back this way)', () => {
  const f = { id: ID2, rev: 2, data: bundle({ profile: prof(5) }), mine: 0, theirs: 5 };
  const p = phone({}, { login: 'apple', merged: true, sync: false });
  eq(adopt(f, p.io), true);
  eq(p.s.a, { v: 1, id: ID2, full: false, rev: 2, dirty: false, sync: true }, 'not signed in, not merged, synced');
});

test('finding 1: Start again over a damaged file never replaces the server copy', async () => {
  // The profile is damaged; a pull takes the other files but holds rev 0, dirty.
  const p = phone({ profile: DAMAGED, learn: '["aim"]' }, { rev: 3 }, [{ status: 200, body: { rev: 9, data: bundle({ profile: prof(800), learn: '["aim","power"]' }) } }]);
  await pull(p.io);
  eq([p.disk.profile, p.disk.learn, p.s.a.rev, p.s.a.dirty], [DAMAGED, '["aim","power"]', 0, true]);
  // Start again: a fresh profile. The push goes at rev 0, gets a 409, and the XP rule gives the server's good copy back.
  p.disk.profile = prof(0);
  p.io.api = async (path, body) => (eq([path, body.rev], ['/api/save', 0]), { status: 409, body: { rev: 9, data: bundle({ profile: prof(800), learn: '["aim","power"]' }) } });
  eq(await push(p.io), true);
  eq([p.disk.profile, p.s.a.rev, p.s.a.dirty], [prof(800), 9, false]);
  // adopt over a damaged file: rev 0 too.
  const d = phone({ profile: DAMAGED }, {}); adopt({ id: ID2, rev: 2, data: bundle({ profile: prof(5), daily: '{"stars":{}}' }), mine: 0, theirs: 5 }, d.io);
  eq([d.disk.profile, d.disk.daily, d.s.a.rev, d.s.a.dirty], [DAMAGED, '{"stars":{}}', 0, true], 'adopting never writes over a damaged file, nor holds the rev');
});

test('finding 2: a failed write while adopting keeps rev 0, so the next pull takes the server copy again', async () => {
  const p = phone({ profile: prof(10), learn: '["aim"]' }, { sync: false });
  p.s.fail = ['learn'];
  const f = { id: ID2, rev: 6, data: bundle({ profile: prof(90), learn: '["aim","power"]' }), mine: 10, theirs: 90 };
  eq(adopt(f, p.io), true);
  eq([p.s.a.id, p.s.a.rev, p.s.a.dirty, p.disk.learn], [ID2, 0, false, '["aim"]']);
  p.s.fail = []; p.io.api = async () => ({ status: 200, body: { rev: 6, data: f.data } });
  eq(await pull(p.io), true); eq([p.disk.learn, p.s.a.rev], ['["aim","power"]', 6], 'taken again');
  // A .lost that cannot be written: nothing changes at all.
  const q = phone({ profile: prof(10) }, { sync: false }); q.s.fail = ['profile.lost'];
  eq([adopt(f, q.io), q.s.a.id, q.disk.profile], [false, ID, prof(10)]);
  // The account cannot be saved: no file is written.
  const r = phone({ profile: prof(10) }, { sync: false }); r.s.nokeep = true;
  eq([adopt(f, r.io), r.disk.profile], [false, prof(10)]);
  // A failed write in a pull keeps the rev, so the next pull tries again.
  const s = phone({ profile: prof(10) }, {}, [{ status: 200, body: { rev: 7, data: bundle({ profile: prof(90) }) } }]); s.s.fail = ['profile'];
  await pull(s.io); eq(s.s.a.rev, 3);
});

test('finding 4: a 409 that holds this phone\'s own last push takes the rev and stays dirty', async () => {
  const p = phone({ profile: prof(10) }, { dirty: true }, [null]); // the 200 was lost
  await push(p.io); eq([p.s.a.rev, p.s.a.dirty], [3, true]);
  p.io.api = async () => ({ status: 409, body: { rev: 4, data: bundle({ profile: prof(10), daily: '{"stars":{}}' }) } });
  eq(await push(p.io), true);
  eq([p.s.a.rev, p.s.a.dirty, 'profile.lost' in p.disk], [4, true, false], 'not lost to its own older push');
  eq(p.disk.daily, '{"stars":{}}', 'the Daily another phone made came too');
});

test('round 2 A: same rev, a damaged file, Start again: the push goes at rev 0 and the server copy comes back', async () => {
  const good = bundle({ profile: prof(800) });
  const p = phone({ profile: DAMAGED }, { rev: 4 }, [{ status: 200, body: { rev: 4, data: good } }]);
  await pull(p.io); eq([p.s.a.rev, p.s.a.dirty], [0, true], 'the pull at the same rev lets go of the rev');
  p.disk.profile = prof(0); // Start again
  p.io.api = async (path, body) => (eq([path, body.rev], ['/api/save', 0]), { status: 409, body: { rev: 4, data: good } });
  eq(await push(p.io), true); eq([p.disk.profile, p.s.a.rev, p.s.a.dirty], [prof(800), 4, false]);
  // No pull came first: the push itself lets go of the rev while the file is damaged.
  const q = phone({ profile: DAMAGED }, { rev: 4, dirty: true });
  eq(await push(q.io), false); eq([q.calls, q.s.a.rev, q.s.a.dirty], [[], 0, true]);
});

test('round 2 C: a lost 200, then a save, then a push: the phone keeps its newer files', async () => {
  const newer = JSON.stringify({ ...NEW, xp: 10, coins: 99 });
  const p = phone({ profile: prof(10) }, { dirty: true }, [null]); // the server took rev 4, the answer was lost
  await push(p.io);
  p.disk.profile = newer; // coins change, the same XP
  p.io.api = async (path, body) => (body.data.profile === newer ? { status: 409, body: { rev: 4, data: bundle({ profile: prof(10) }) } } : assert.fail('sent ' + body.data.profile));
  eq(await push(p.io), false);
  eq([p.disk.profile, p.s.a.rev, p.s.a.dirty, 'profile.lost' in p.disk], [newer, 4, true, false]);
});

test('round 2 D: a lost push of no files matches nothing', async () => {
  const p = phone({ stash: null }, { dirty: true }, [null]); // no stash file: a waiting one (account.ts waits)
  await push(p.io);
  p.disk.profile = prof(5);
  p.io.api = async () => ({ status: 409, body: { rev: 4, data: bundle({ profile: prof(50) }) } });
  eq(await push(p.io), true);
  eq([p.disk.profile, readStash(p.disk.stash).wait, p.s.a.rev, p.s.a.dirty], [prof(50), false, 4, true], 'the XP rule, not "my own push"; the stash met, dirty to push it');
});

test('413, 400 and 503: a save the server will not take says so; a fault is silent', async () => {
  for (const [status, want] of [[413, 'size'], [400, 'bad'], [503, false], [429, false]]) {
    const p = phone({ profile: prof(10) }, { dirty: true }, [{ status, body: {} }]);
    eq([await push(p.io), p.s.a.dirty], [want, true], String(status));
  }
  eq(await link(phone({ profile: prof(10) }, { dirty: true }, [{ status: 413, body: {} }]).io), 'size', 'link names it');
  eq(await link(phone({}, {}, [{ status: 503, body: {} }]).io), 'offline');
});

test('(b) .lost: one set per replace, never over a bigger earlier loss', async () => {
  const p = phone({ profile: prof(10), learn: '["aim"]', 'daily.lost': '{"old":1}' }, { dirty: true }, [{ status: 409, body: { rev: 6, data: bundle({ profile: prof(90) }) } }]);
  await push(p.io);
  eq([p.disk['profile.lost'], p.disk['learn.lost'], 'daily.lost' in p.disk], [prof(10), '["aim"]', false], 'the set holds this bundle only');
  const q = phone({ profile: prof(10), 'profile.lost': prof(5000) }, { dirty: true }, [{ status: 409, body: { rev: 6, data: bundle({ profile: prof(90) }) } }]);
  await push(q.io);
  eq([q.disk['profile.lost'], q.disk.profile], [prof(5000), prof(90)], 'a bigger loss stays');
});

test('delete the account (#259): sync off and signed out, the id kept, everything pushed again on the next link', async () => {
  const p = phone({}, { rev: 5, login: 'apple', merged: true }, [{ status: 200, body: { ok: true } }]);
  eq(await forget(p.io), true); eq(p.s.a, { v: 1, id: ID, full: false, rev: 0, dirty: true, sync: false, deleted: true });
  const q = phone({}, { rev: 5 }); eq([await forget(q.io), q.s.a.sync], ['offline', true], 'no answer: nothing changes');
  const r = phone({}, { rev: 5 }, [{ status: 200, body: { ok: true } }]); r.s.nokeep = true;
  eq(await forget(r.io), 'offline', 'deleted, but sync is still on here: said, so a retry turns it off before a push puts the save back');
});

test('a maxed-out save fits the 256 KB cap of PUT /api/save', () => {
  const r = (lo, hi) => lo + Math.random() * (hi - lo);
  const profile = { ...NEW, xp: 412345, coins: 98765, owned: [...CUE_IDS], cue: CUE_IDS[CUE_IDS.length - 1],
    feats: Object.fromEntries(Object.keys(FEATS).map(k => [k, { play: 999, scen: 99 }])),
    mastery: Object.fromEntries(CUE_IDS.map(id => [id, { xp: 99999, power: 3, spin: 3, aim: 3, paid: 12345 }])),
    rival: { 8: { rating: 5.873912345678901, matches: 812 }, 9: { rating: 4.12345678901234, matches: 409 } }, trophies: [3, 3, 3, 3],
    tour: { seed: 2147483000, xp: 1234, coins: 987 }, pp: { day: '2029-12-01', n: 3 }, aura: { run: 4, owed: true }, maxxed: 'spin', repaid: ['learn', 'stars'] };
  const first = '2026-12-01', days = 3 * 365, stars = {}; for (let i = 0; i < days; i++) stars[addDays(first, i)] = 7; // three years, every day played
  let run = newRun({ cup: 3, size: 8, best: 5, game: 8, callAll: true, bank: 2 }, 2147483000);
  run = recordMatch(recordMatch(run, true, [3, 2], { xp: 480, coins: 360 }), true, [3, 1], { xp: 520, coins: 400 });
  const snap = snapshot(8); snap.B = snap.B.map(b => ({ ...b, x: r(0, 2.2352), y: r(0, 1.1176) })); // a rack mid-match: full-precision floats
  run = { ...run, live: { score: [2, 2], table: snap } };
  const data = { profile: JSON.stringify(profile), scenarios: JSON.stringify(Object.fromEntries(SCENARIOS.map(s => [s.id, 7]))),
    daily: JSON.stringify({ firstDay: first, stars, chalk: { charges: 3, lastGrantDay: addDays(first, days), armed: true } }),
    learn: JSON.stringify(LESSONS.map(l => l.id)), tournament: JSON.stringify(run), stash: JSON.stringify({ diamonds: 1e9, paid: 50 }) };
  eq(Object.keys(data), [...FILES]);
  const bytes = Buffer.byteLength(JSON.stringify({ id: ID, rev: 123456, data }));
  console.log(`account: maxed-out save is ${bytes} bytes (${(bytes / 1024).toFixed(1)} KB) of 262144; files:`, Object.fromEntries(FILES.map(k => [k, data[k].length])));
  assert(bytes <= 256 * 1024, `${bytes} bytes`);
});

const stash = d => JSON.stringify({ diamonds: d, paid: 2 });
test('the stash syncs both ways like the other files; a null keeps the one here', async () => {
  const p = phone({ profile: prof(10), stash: stash(5) }, { dirty: true }, [{ status: 200, body: { rev: 4 } }]);
  await push(p.io); eq(p.calls[0][1].data.stash, stash(5), 'pushed with the bundle');
  const q = phone({ profile: prof(10), stash: stash(5) }, {}, [{ status: 200, body: { rev: 5, data: bundle({ profile: prof(50), stash: stash(15) }) } }]);
  eq([await pull(q.io), q.disk.stash], [true, stash(15)], 'pulled');
  const n = phone({ profile: prof(10), stash: stash(5) }, {}, [{ status: 200, body: { rev: 5, data: bundle({ profile: prof(50), stash: null }) } }]);
  eq([await pull(n.io), n.disk.stash], [true, stash(5)], 'a null stash keeps this one');
});

test('a server from before the stash: its answers have no stash key, read as null; a push it refuses for the stash goes again without it', async () => {
  const p = phone({ profile: prof(10), stash: stash(5) }, {}, [{ status: 200, body: { rev: 5, data: old({ profile: prof(50) }) } }]);
  eq([await pull(p.io), p.disk.profile, p.disk.stash, p.s.a.rev], [true, prof(50), stash(5), 5], 'the pull is taken, the stash here kept');
  const two = [{ status: 400, body: { error: 'body' } }, { status: 200, body: { rev: 4 } }];
  const q = phone({ profile: prof(10), stash: stash(5) }, { dirty: true }, two);
  eq([await push(q.io), q.calls.map(c => Object.keys(c[1].data).length), q.s.a.rev, q.s.a.dirty], [false, [6, 5], 4, false], 'a 400: sent again with the five files it knows, and stored');
  eq(q.disk.stash, stash(5), 'the stash stays here');
  for (const body of [{ error: 'id' }, {}, null]) {
    const other = phone({ profile: prof(10), stash: stash(5) }, { dirty: true }, [{ status: 400, body }, { status: 200, body: { rev: 4 } }]);
    eq([await push(other.io), other.calls.length], ['bad', 1], `a 400 for another reason (${JSON.stringify(body)}) is not sent again`);
  }
  const bad = phone({ profile: prof(10), stash: stash(5) }, { dirty: true }, [{ status: 400, body: { error: 'body' } }, { status: 400, body: { error: 'body' } }]);
  eq([await push(bad.io), bad.calls.length], ['bad', 2], 'refused without the stash too: the save is bad, as before');
  const none = phone({ profile: prof(10) }, { dirty: true }, [{ status: 400, body: { error: 'body' } }, { status: 200, body: { rev: 4 } }]);
  eq([await push(none.io), none.calls.map(c => Object.keys(c[1].data).length), none.s.a.rev], [false, [6, 5], 4], 'no stash here: its null key is refused all the same, so it goes again too');
  // The five files sent again, the answer lost, then a save: the next 409 holds what was sent (no stash), so it is this
  // phone's own push, not a conflict: the rev is taken and the newer save pushed, nothing to .lost.
  const lostAnswer = phone({ profile: prof(10), stash: stash(5) }, { dirty: true }, [{ status: 400, body: { error: 'body' } }, null, { status: 400, body: { error: 'body' } }, { status: 409, body: { rev: 4, data: old({ profile: prof(10) }) } }]);
  await push(lostAnswer.io); lostAnswer.disk.profile = prof(20);
  eq([await push(lostAnswer.io), lostAnswer.s.a.rev, lostAnswer.s.a.dirty, lostAnswer.disk['profile.lost']], [false, 4, true, undefined], 'its own push: the rev taken, still dirty, nothing lost');
});

test('the stash goes with its bundle: the XP rule, .lost and adopt treat it like the other files', async () => {
  const a = phone({ profile: prof(10), stash: stash(5) }, { dirty: true }, [{ status: 409, body: { rev: 6, data: bundle({ profile: prof(90), stash: stash(40) }) } }]);
  eq(await push(a.io), true); eq([a.disk.stash, a.disk['stash.lost']], [stash(40), stash(5)], 'the server has more XP: its stash here, this one to .lost');
  const w = phone({ profile: prof(500), stash: stash(5) }, { dirty: true }, [{ status: 409, body: { rev: 8, data: bundle({ profile: prof(90), stash: stash(40) }) } }]);
  eq(await push(w.io), false); eq([w.disk.stash, w.disk['stash.lost']], [stash(5), stash(40)], 'this phone has more XP: its stash stays, the server\'s to .lost');
  const there = { status: 200, body: { rev: 4, data: old({ profile: prof(300) }) } };
  const p = phone({ profile: prof(120), stash: stash(5) }, { sync: false, rev: 0, dirty: true }, [there]);
  eq(adopt(await load(ID2, p.io), p.io), true);
  eq(['stash' in p.disk, p.disk['stash.lost']], [false, stash(5)], 'adopted whole: a save with no stash takes this one away, to .lost');
});

test('a push whose id changed while it was out is not sent again without the stash', async () => {
  const p = phone({ profile: prof(10), stash: stash(5) }, { dirty: true }, [() => { p.s.a = { ...p.s.a, id: ID2 }; return { status: 400, body: { error: 'body' } }; }, { status: 200, body: { rev: 4 } }]);
  eq([await push(p.io), p.calls.length, p.s.a.rev], [false, 1, 3], 'another id now: the old id\'s save is not sent again');
});

test('a server answer whose data is not an object is refused, never read', async () => {
  for (const data of ['x', 5, true]) {
    const p = phone({ profile: prof(10) }, {}, [{ status: 200, body: { rev: 5, data } }]);
    eq([await pull(p.io).catch(e => e.name), p.writes, p.s.a.rev], [null, [], 3], JSON.stringify(data));
  }
});

// A stash born on this device with no file while linked waits (src/progress.ts boot): an update at the same rev as the
// server never pulls the server's stash (same rev: nothing new), so its push must not replace the one another device filled.
const born = o => JSON.stringify({ diamonds: 25, paid: 6, ...o, wait: true });
const theirs = JSON.stringify({ diamonds: 20, paid: 5, levels: { ironwood: 5 }, pieces: { ironwood: 3 }, meter: { house: 250 }, moved: true });
test('Start again over a damaged stash on a linked device: a 409 with this profile ahead keeps the server\'s levels', async () => {
  const server = JSON.stringify({ diamonds: 40, paid: 5, levels: { house: 9, ironwood: 8 }, pieces: { house: 30 } });
  const p = phone({ profile: prof(500), stash: born({}) }, { dirty: true }, [{ status: 409, body: { rev: 4, data: bundle({ profile: prof(100), stash: server }) } }, { status: 200, body: { rev: 5 } }]);
  eq(await push(p.io), true, 'files written here');
  eq([p.calls[0][1].data.stash, readStash(p.disk.stash).levels, readStash(p.disk.stash).pieces, readStash(p.disk.stash).diamonds, p.disk.profile], [null, { house: 9, ironwood: 8 }, { house: 30 }, 40, prof(500)], 'this profile wins, the server\'s stash is kept here');
  await push(p.io);
  eq(readStash(p.calls[1][1].data.stash).levels, { house: 9, ironwood: 8 }, 'and pushed back: no level lost');
});
test('a waiting stash is never pushed: the server keeps its own', async () => {
  const p = phone({ profile: prof(10), stash: born({ pieces: { house: 2 } }) }, { dirty: true }, [{ status: 200, body: { rev: 4 } }]);
  await push(p.io);
  eq([p.calls[0][1].data.stash, p.s.a.dirty], [null, false], 'pushed with no stash, which keeps the server\'s');
});
test('a waiting stash meets the server\'s at the next pull, same rev too: the server\'s, with the gains of this one on top', async () => {
  // (a) the server has a stash, (c) after play offline: pieces and meter added, nothing lost; a meter past a piece makes one
  const p = phone({ profile: prof(10), stash: born({ pieces: { house: 2, ironwood: 1 }, meter: { house: 100 } }) }, {}, [{ status: 200, body: { rev: 3, data: bundle({ profile: prof(10), stash: theirs }) } }]);
  eq(await pull(p.io), true, 'the stash here was written: the app reads it again');
  eq(readStash(p.disk.stash), readStash(JSON.stringify({ diamonds: 20, paid: 5, levels: { ironwood: 5 }, pieces: { ironwood: 4, house: 3 }, meter: { house: 50 }, moved: true })),
    'the server\'s levels, mark and diamonds (the paid mark pays the rest at the next pay); 2 + 1 House pieces, 250 + 100 XP = a piece and 50');
  eq(p.s.a.dirty, true, 'dirty: the next push sends it');
  const q = phone({ profile: prof(10), stash: born({ pieces: { house: 2 } }) }, {}, [{ status: 200, body: { rev: 7, data: bundle({ profile: prof(40), stash: theirs }) } }]);
  eq([await pull(q.io), JSON.parse(q.disk.stash).pieces, q.disk.profile, q.s.a.rev, q.s.a.dirty, 'profile.lost' in q.disk], [true, { ironwood: 3, house: 2 }, prof(40), 7, true, false], 'a newer rev: the server\'s files taken, its stash with these gains, dirty, nothing to .lost');
  // (b) the server has none: the flag clears, and the stash is this one (the app then moves the tuning: progress.test)
  const n = phone({ profile: prof(10), stash: born({ pieces: { house: 2 } }) }, {}, [{ status: 200, body: { rev: 3, data: bundle({ profile: prof(10), stash: null }) } }]);
  eq([await pull(n.io), readStash(n.disk.stash), n.s.a.dirty], [true, readStash(JSON.stringify({ diamonds: 25, paid: 6, pieces: { house: 2 } })), true], 'no stash there: this one, no longer waiting, to be pushed');
  // no stash file at all (progress.ts boot waits in memory): the first pull settles it, same rev too
  const none = phone({ profile: prof(10), stash: null }, {}, [{ status: 200, body: { rev: 3, data: bundle({ profile: prof(10), stash: theirs }) } }]);
  eq([await pull(none.io), readStash(none.disk.stash), none.s.a.dirty], [true, readStash(theirs), true], 'no stash file, same rev: the first pull takes the server\'s');
  const bare = phone({ profile: prof(10), stash: null }, {}, [{ status: 200, body: { rev: 3, data: bundle({ profile: prof(10), stash: null }) } }]);
  eq([await pull(bare.io), readStash(bare.disk.stash)], [true, readStash(null)], 'no stash file and none there: a new one, not waiting (the app moves the tuning at the reload)');
  const ad = phone({ profile: prof(10), stash: born({}) }, { sync: false }, [{ status: 200, body: { rev: 3, data: bundle({ profile: prof(10), stash: null }) } }]);
  eq([adopt({ id: ID2, rev: 3, data: bundle({ profile: prof(10), stash: null }), mine: 10, theirs: 10 }, ad.io), 'stash' in ad.disk], [true, false], 'adopt with no stash there drops this one: a new wait');
  eq([await pull(ad.io), readStash(ad.disk.stash)], [true, readStash(null)], 'which the first pull ends');
  const hurt = phone({ profile: prof(10), stash: born({ pieces: { house: 2 } }), daily: DAMAGED }, {}, [{ status: 200, body: { rev: 3, data: bundle({ profile: prof(10), stash: theirs }) } }]);
  await pull(hurt.io); eq([hurt.disk.stash, hurt.s.a.rev], [born({ pieces: { house: 2 } }), 0], 'a damaged file here: no merge, still waiting (Start again first)');
  const f = phone({ profile: prof(10), stash: born({}) }, {}, [{ status: 200, body: { rev: 3, data: bundle({ profile: prof(10), stash: theirs }) } }]);
  f.s.nokeep = true;
  eq([await pull(f.io), f.disk.stash], [false, born({})], 'the account cannot be marked dirty: nothing written, still waiting');
});
