// Run: npm test. Friend cups (#262, src/online/cup.ts): the seeding, the bracket with its byes, the walkover of a match
// nobody finished, how far a player got, and the pay of a cup match and of a finish place.
import assert from 'node:assert/strict';
import test from 'node:test';
import { cupPrize, cupStakes, finish, ORDER, results, seeded, sideOf, sizeOf, walkover } from './cup.ts';
import { online } from '../progress/pay.ts';
import { isCupView } from './protocol.ts';
import { cupOwe, gain, liveOwe, NEW, readProfile } from '../progress/profile.ts';

test('seeding: the highest level first, ties in an order drawn from the cup\'s seed, the same for the same seed', () => {
  const ps = [{ pid: 'a', level: 3 }, { pid: 'b', level: 9 }, { pid: 'c', level: 3 }, { pid: 'd', level: 1 }, { pid: 'e', level: 3 }];
  const order = seed => seeded(ps, seed).map(p => p.pid);
  for (let seed = 1; seed < 40; seed++) {
    const o = order(seed);
    assert.equal(o[0], 'b'); assert.equal(o[4], 'd');
    assert.deepEqual([...o.slice(1, 4)].sort(), ['a', 'c', 'e']);
    assert.deepEqual(order(seed), o);
  }
  assert(new Set(Array.from({ length: 40 }, (_, k) => order(k).join())).size > 1, 'the tie order moves with the seed');
});

test('the bracket: 4 players in a 4, 5 to 8 in an 8, seed 1 meets the lowest and seeds 1 and 2 meet only in the final', () => {
  assert.deepEqual([4, 5, 7, 8].map(sizeOf), [4, 8, 8, 8]);
  assert.deepEqual(ORDER[4], [0, 3, 1, 2]);
  assert.deepEqual(ORDER[8], [0, 7, 3, 4, 1, 6, 2, 5]);
});

test('byes go to the top seeds; a bye is a result with no match, and the next round waits for both sides', () => {
  // 5 players in an 8: seeds 1, 2 and 3 (0, 1, 2) have byes; 4 plays 5
  const res = results(8, 5, []);
  assert.deepEqual(res, [{ w: 0, bye: true }, null, { w: 0, bye: true }, { w: 0, bye: true }, null, null, null]);
  assert.deepEqual(sideOf(8, res, 5), [1, 2], 'the second semifinal is known: seeds 2 and 3');
  assert.deepEqual(sideOf(8, res, 4), [0, null], 'the first waits on 4 against 5');
  const on = results(8, 5, [, { w: 1 }, , , { w: 0 }]);
  assert.deepEqual(sideOf(8, on, 4), [0, 4], 'seed 5 won through');
  assert.deepEqual(on[4], { w: 0 });
  assert.deepEqual(results(4, 4, []), [null, null, null], 'four players: no bye');
  assert.deepEqual(results(8, 7, []).map(r => r?.bye ?? false), [true, false, false, false, false, false, false], 'seven: one bye, to seed 1');
});

test('a walkover: live, 15 min after the match was made with a seat that never came, the one who came wins, neither: the higher seed', () => {
  const made = 1000, row = (came, more = {}) => ({ created: made, came, async: 0, turn: null, due: null, ...more }), min = 60_000;
  assert.equal(walkover(row(1), made + 15 * min - 1, 1), null, 'not yet');
  assert.equal(walkover(row(1), made + 15 * min, 1), 0, 'the host came');
  assert.equal(walkover(row(2), made + 15 * min, 0), 1, 'the guest came');
  assert.equal(walkover(row(0), made + 15 * min, 1), 1, 'nobody: the higher seed');
  assert.equal(walkover(row(3), made + 15 * min, 1), null, 'both came: it is played');
  assert.equal(walkover(row(3), made + 24 * 60 * min, 1), 1, 'both came and left it a day: the higher seed, so a cup never stalls');
});

test('a walkover turn by turn: past the turn\'s day (and 5 min for the match server to end it first), the player to play loses', () => {
  const due = 5000, row = (came, turn) => ({ created: 0, came, async: 1, turn, due }), min = 60_000;
  assert.equal(walkover(row(1, 1), due + 5 * min - 1, 0), null);
  assert.equal(walkover(row(1, 1), due + 5 * min, 0), 0, 'the guest did not play their turn');
  assert.equal(walkover(row(3, 0), due + 5 * min, 0), 1, 'the host did not');
  assert.equal(walkover(row(0, 0), due + 5 * min, 1), 1, 'nobody opened it: the higher seed');
});

test('how far a player got: a bye counts as a round come through, never as a match won', () => {
  // 6 players in an 8: seeds 0 and 1 have byes
  const res = results(8, 6, [, { w: 0 }, , { w: 1 }, { w: 1 }, { w: 0 }, { w: 0 }]); // 3 beat 4; 5 beat 2; the semis: 3 beat 0, 1 beat 5; the final: 3 beats 1
  assert.deepEqual(finish(8, res, 0), { won: 0, reached: 1, done: true }, 'top seed: a bye, then out at once');
  assert.deepEqual(finish(8, res, 1), { won: 1, reached: 2, done: true }, 'a bye and a semi won: runner-up');
  assert.deepEqual(finish(8, res, 3), { won: 3, reached: 3, done: true }, 'champion');
  assert.deepEqual(finish(8, res, 4), { won: 0, reached: 0, done: true });
  assert.deepEqual(finish(8, results(8, 6, [, { w: 0 }]), 3), { won: 1, reached: 1, done: false }, 'still in');
});

test('a cup match pays as a friend game times the round\'s stakes, as an AI cup\'s', () => {
  assert.deepEqual([0, 3, 4, 6].map(m => cupStakes(8, m)), [1.25, 1.25, 1.5, 2]);
  assert.deepEqual([0, 2].map(m => cupStakes(4, m)), [1.25, 1.5]);
  assert.deepEqual(online(true, 0, 2), { tier: 3, tour: 1.5 });
});

test('the prize by finish place: the City cup\'s, times 0.75; champion all, runner-up half, a semifinal of 8 a fifth, the first match lost nothing', () => {
  // City 210 XP a round, 3 rounds, best of 3 (x2.6): 1638 XP as the AI cup's title, 1228.5 here
  assert.deepEqual(cupPrize(8, 3, 3, 3), { xp: 1229, coins: 615 }, 'champion');
  assert.deepEqual(cupPrize(8, 3, 1, 2), { xp: 614, coins: 307 }, 'runner-up after a bye');
  assert.deepEqual(cupPrize(8, 3, 1, 1), { xp: 246, coins: 123 }, 'out in a semifinal of 8');
  assert.deepEqual(cupPrize(8, 3, 0, 1), { xp: 0, coins: 0 }, 'a bye, then out: no match won');
  assert.deepEqual(cupPrize(8, 1, 0, 0), { xp: 0, coins: 0 }, 'the first match lost');
  assert.deepEqual(cupPrize(4, 1, 2, 2), { xp: 315, coins: 158 }, 'champion of 4, best of 1');
  assert.deepEqual(cupPrize(4, 5, 1, 1), { xp: 662, coins: 331 }, 'runner-up of 4, best of 5');
});

test('a cup\'s prize is paid once, marked in the profile in the same save, and the mark survives a reload', () => {
  const prize = { xp: 614, coins: 307 }, a = cupOwe(NEW, 'AB12CD34', prize), q = a.mark(gain(NEW, a.owe).profile);
  assert.deepEqual([a.owe, q.xp, q.cups], [prize, 614, ['AB12CD34']]);
  assert.equal(cupOwe(q, 'AB12CD34', prize), null, 'paid');
  assert.equal(cupOwe(readProfile(JSON.stringify(q)), 'AB12CD34', prize), null, 'still paid after a reload');
  assert.deepEqual(cupOwe(q, 'ZZ12CD34', prize).owe, prize, 'another cup pays');
  const m = liveOwe(q, 'AB12CD34', prize).mark(q); assert.deepEqual([liveOwe(readProfile(JSON.stringify(m)), 'AB12CD34', prize), m.cups], [null, q.cups], 'a live match has its own list, kept after a reload too');
  let p = NEW; for (let k = 0; k < 25; k++) p = cupOwe(p, `C${k}`, prize).mark(p);
  assert.deepEqual([p.cups.length, p.cups[0], readProfile(JSON.stringify(p)).cups.length], [20, 'C5', 20], 'the last 20 kept');
});

test('a walkover whose winner never came counts as a round come through, never as a match won, as a bye', () => {
  // 4 players: seed 0 wins slot 0 by walkover (never came), then the final played
  const res = results(4, 4, [{ w: 0, wo: true }, { w: 0 }, { w: 0 }]);
  assert.deepEqual(res[0], { w: 0, wo: true });
  assert.deepEqual(finish(4, res, 0), { won: 1, reached: 2, done: true }, 'champion: the final won, the walkover not');
  assert.deepEqual(finish(4, results(4, 4, [{ w: 0, wo: true }, { w: 0, wo: true }, { w: 0, wo: true }]), 0), { won: 0, reached: 2, done: true }, 'nobody played: no match won');
  assert.deepEqual(cupPrize(4, 1, 0, 2), { xp: 0, coins: 0 }, 'so no prize');
});

test('a cup view is read only with a known bye and walkover mark and at most 8 entrants', () => {
  const e = k => ({ pid: `P${k}`, name: `N${k}`, in: true });
  const v = { cup: 'C', host: 'P0', game: 8, best: 1, callAll: false, async: false, state: 'on', entrants: [0, 1, 2, 3].map(e), size: 4, res: [{ w: 0, wo: true }, { w: 1, bye: true }, null], play: null };
  assert.equal(isCupView(v), true);
  assert.equal(isCupView({ ...v, res: [{ w: 0, bye: 1 }, null, null] }), false);
  assert.equal(isCupView({ ...v, res: [{ w: 0, wo: 'x' }, null, null] }), false);
  assert.equal(isCupView({ ...v, state: 'open', entrants: [0, 1, 2, 3, 4, 5, 6, 7, 8].map(e) }), false);
});
