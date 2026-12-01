// Run: npm test. Progress between devices (src/account/account.ts): every data-safety rule of the crossplatform spec,
// with the files, the server and the screen faked, and a maxed-out save measured against the server's 32 KB cap.
import assert from 'node:assert';
import test from 'node:test';
import { adopt, B32, clean, FILES, forget, link, makeId, pull, push, readAccount, recover, redeem, refused } from './account.ts';
import { CUE_IDS } from '../progress/cues.ts';
import { FEATS, NEW } from '../progress/profile.ts';
import { SCENARIOS } from '../scenarios/data.ts';
import { LESSONS } from '../learn/lessons.ts';
import { addDays } from '../daily/daily.ts';
import { newRun, recordMatch } from '../tournament/bracket.ts';
import { snapshot } from '../tournament/fixtures.mjs';
const eq = (a, b, msg) => assert.deepStrictEqual(a, b, msg);

const ID = 'A'.repeat(26), ID2 = 'B'.repeat(26), DAMAGED = undefined;
const prof = xp => JSON.stringify({ ...NEW, xp });
// A phone: files by name (a key holding undefined = damaged), the account, a table or a menu, and the server's answers in order.
function phone(files = {}, acc = {}, answers = []) {
  const disk = { ...files }, calls = [], writes = [], s = { menu: true, a: { v: 1, id: ID, full: false, rev: 3, dirty: false, sync: true, ...acc } };
  const io = {
    acc: () => s.a, keep: a => ((s.a = a), true),
    load: n => (n in disk ? disk[n] : null),
    write: (n, t) => (writes.push(n), (disk[n] = t), true),
    menu: () => s.menu,
    api: async (path, body) => { calls.push([path, body]); const r = answers.shift(); return typeof r === 'function' ? r() : r ?? null; },
  };
  return { io, disk, calls, writes, s };
}
const bundle = (o = {}) => ({ profile: null, scenarios: null, daily: null, learn: null, tournament: null, ...o });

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
  eq(fresh, { a: { v: 1, id: ID, full: false, rev: 0, dirty: true, sync: false }, made: true }, 'first launch: a new account to save, sync off');
  const kept = { v: 1, id: ID2, full: true, rev: 9, dirty: false, sync: true };
  eq(readAccount(JSON.stringify(kept), () => ID), { a: kept, made: false }, 'read back as saved');
  for (const t of [undefined, '{"id":"short","rev":1}', '{"id":"' + ID + '","rev":-1}'])
    eq(readAccount(t, () => ID2), { a: { v: 1, id: ID2, full: false, rev: 0, dirty: true, sync: false }, made: false }, `damaged ${t}: a new id, sync off, not saved`);
});

test('pull: a null never replaces a file, a damaged file is never written over, and nothing is marked dirty', async () => {
  const p = phone({ profile: prof(10), daily: DAMAGED, learn: '["aim"]' }, {}, [{ status: 200, body: { rev: 5, data: bundle({ profile: prof(50), daily: '{"stars":{}}', learn: null }) } }]);
  eq(await pull(p.io), true, 'files written');
  eq([p.disk.profile, p.disk.daily, p.disk.learn], [prof(50), DAMAGED, '["aim"]'], 'profile replaced; damaged daily and null learn untouched');
  eq(p.writes, ['profile'], 'only the profile was written, through the pull write');
  eq(p.s.a, { v: 1, id: ID, full: false, rev: 5, dirty: false, sync: true }, 'the rev moves, dirty stays false');
  const same = phone({ profile: prof(10) }, { rev: 5 }, [{ status: 200, body: { rev: 5, data: bundle({ profile: prof(50) }) } }]);
  eq([await pull(same.io), same.writes], [false, []], 'same rev: nothing new');
  const bad = phone({ profile: prof(10) }, {}, [{ status: 200, body: { rev: 5, data: bundle({ learn: '{"not":"a list"}' }) } }]);
  eq([await pull(bad.io), bad.writes, bad.s.a.rev], [null, [], 3], 'a file the game cannot read is refused whole');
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
  eq(await push(w.io), false);
  eq([w.disk.profile, w.disk['profile.lost'], w.disk['daily.lost'], w.disk.daily], [prof(500), prof(90), '{"stars":{}}', undefined]);
  eq([w.s.a.rev, w.s.a.dirty], [8, true]);
  // Not dirty: no conflict, no .lost.
  const n = phone({ profile: prof(500) }, {}, [{ status: 200, body: { rev: 8, data: bundle({ profile: prof(90) }) } }]);
  await pull(n.io); eq([n.disk.profile, 'profile.lost' in n.disk], [prof(90), false], 'not dirty: the server copy is simply newer');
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

test('redeem and recovery key: found for the player to confirm, then adopted; refused on a device with the unlock', async () => {
  const there = { status: 200, body: { rev: 4, data: bundle({ profile: prof(300), scenarios: '{"a":7}' }) } };
  const p = phone({ profile: prof(120), scenarios: '{"b":1}', daily: '{"stars":{}}' }, { id: ID, sync: false, rev: 0, dirty: true }, [{ status: 200, body: { id: ID2 } }, there]);
  const f = await redeem(' abcd-1234 ', p.io);
  eq(p.calls, [['/api/redeem', { code: 'ABCD1234' }], ['/api/load', { id: ID2 }]]);
  eq([f.mine, f.theirs], [120, 300], 'both XP totals, for the confirmation');
  eq(adopt(f, p.io), true);
  eq(p.s.a, { v: 1, id: ID2, full: false, rev: 4, dirty: false, sync: true }, 'the linked id, its rev, sync on, not dirty');
  eq([p.disk.profile, p.disk['profile.lost'], p.disk['scenarios.lost'], p.disk.daily, 'daily.lost' in p.disk], [prof(300), prof(120), '{"b":1}', '{"stars":{}}', false], 'replaced files go to .lost; a null keeps the local daily');
  eq(await redeem('ABCD1234', phone({}, {}, [{ status: 404, body: {} }]).io), 'code', 'wrong or spent');
  eq(await redeem('ABC', phone().io), 'code', 'not a code: no call');
  eq(await recover(ID2.toLowerCase(), phone({}, {}, [{ status: 404, body: {} }]).io), 'key', 'no save for that key');
  eq((await recover(ID2, phone({}, {}, [there]).io)).id, ID2);
  const full = phone({}, { full: true });
  eq([await redeem('ABCD1234', full.io), await recover(ID2, full.io), full.calls], ['full', 'full', []], 'this device has the unlock: refused before any call');
  eq([refused(true, false), refused(true, true), refused(false, false)], [true, false, false], 'only a full device adopting an id without the unlock');
  const d = phone({ profile: DAMAGED }, {}); adopt({ id: ID2, rev: 2, data: bundle({ profile: prof(5) }), mine: 0, theirs: 5 }, d.io);
  eq(d.disk.profile, DAMAGED, 'adopting never writes over a damaged file');
});

test('delete the cloud save: sync off, everything pushed again on the next link', async () => {
  const p = phone({}, { rev: 5 }, [{ status: 200, body: { ok: true } }]);
  eq(await forget(p.io), true); eq([p.s.a.sync, p.s.a.rev, p.s.a.dirty, p.s.a.id], [false, 0, true, ID]);
  const q = phone({}, { rev: 5 }); eq([await forget(q.io), q.s.a.sync], ['offline', true], 'no answer: nothing changes');
});

test('a maxed-out save fits the 32 KB cap of PUT /api/save', () => {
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
    learn: JSON.stringify(LESSONS.map(l => l.id)), tournament: JSON.stringify(run) };
  eq(Object.keys(data), [...FILES]);
  const bytes = Buffer.byteLength(JSON.stringify({ id: ID, rev: 123456, data }));
  console.log(`account: maxed-out save is ${bytes} bytes (${(bytes / 1024).toFixed(1)} KB) of 32768; files:`, Object.fromEntries(FILES.map(k => [k, data[k].length])));
  assert(bytes <= 32 * 1024, `${bytes} bytes`);
});
