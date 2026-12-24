// Run: npm test. The weekly table (#263): the week, its rack seed, and the score of one visit, played again on the engine.
import assert from 'node:assert/strict';
import test from 'node:test';
import { newGame } from '../rules/rules.ts';
import { ended, isOn, points, run, split, weekKey, weekSeed } from './week.ts';
import { OVER_HOUSE, WEEK } from './fixtures.ts';

test('a week is the Monday (UTC) it starts on', () => {
  for (const [at, want] of [['2026-11-30T00:00:00Z', '2026-11-30'], ['2026-12-06T23:59:59.999Z', '2026-11-30'], ['2026-12-03T12:00:00Z', '2026-11-30'],
    ['2026-11-29T23:59:59.999Z', '2026-11-23'], ['2027-01-01T08:00:00Z', '2026-12-28']]) assert.equal(weekKey(Date.parse(at)), want, at);
});

test('a week is on from its Monday 00:00 UTC to the last moment before the next one', () => {
  const on = at => isOn('2026-11-30', Date.parse(at));
  assert.deepEqual(['2026-11-29T23:59:59.999Z', '2026-11-30T00:00:00Z', '2026-12-06T23:59:59.999Z', '2026-12-07T00:00:00Z'].map(on), [false, true, true, false]);
});

test('the seed is fixed for a week and new each week: FNV-1a 32 of "week#" and the week', () => {
  assert.equal(weekSeed('2026-11-30'), 85029263);
  assert.equal(weekSeed('2026-12-07'), 4013342574);
});

test('a real visit scores the balls it put down, then the fewest shots', () => {
  assert.equal(run(weekSeed(WEEK.week), WEEK.plays), 2 * 100 + 100 - 3);
});

test('a forged log is refused: a play after the visit ended, a visit not over, a stroke the House Cue cannot play', () => {
  const seed = weekSeed(WEEK.week), [brk, pot, miss] = WEEK.plays;
  // The opponent's shot passes the turn back, then a foul passes it again: a visit's end, but a second visit.
  assert.equal(run(seed, [...WEEK.plays, { call: 0, shot: { ang: 3, speed: 2, a: 0, b: 0 } }, { call: 0, shot: { ang: 0, speed: 0.1, a: 0, b: 0 } }]), null, 'shots after the turn passed');
  assert.equal(run(seed, [brk, pot]), null, 'stopped at the table: not a whole visit');
  // Each a whole visit on the stock CUE, which reaches further than the House Cue the app plays on.
  assert.equal(run(seed, OVER_HOUSE.plays), null, 'past the House Cue break speed');
  assert.equal(run(seed, [brk, { ...pot, shot: { ...pot.shot, speed: 4 } }, miss]), null, 'past the House Cue shot speed');
  assert.equal(run(seed, [brk, pot, { ...miss, shot: { ...miss.shot, a: 0.45 } }]), null, 'outside the House Cue tip ring');
  assert.equal(run(seed, [brk, { ...pot, at: [0.5, 0.5] }, miss]), null, 'a ball in hand the rules did not give');
  assert.equal(run(seed, []), null);
  assert.notDeepEqual(run(weekSeed('2026-12-07'), WEEK.plays), run(seed, WEEK.plays), 'another week\'s rack plays out otherwise');
});

test('the visit ends when the turn passes, the rack is over or the rules hand a choice; a lost rack scores 0', () => {
  const s = newGame(8);
  assert.equal(ended(s), false);
  assert.equal(ended({ ...s, turn: 1 }), true);
  assert.equal(ended({ ...s, phase: 'over', winner: 0 }), true);
  assert.equal(ended({ ...s, choice: [{ label: 'Break again', rack: true }] }), true);
  assert.equal(points({ ...s, balls: [], phase: 'over', winner: 0 }, 9), 1591, 'a run out: 15 balls in 9 shots');
  assert.equal(points({ ...s, balls: [1, 2, 8], phase: 'over', winner: 1 }, 5), 0, 'the 8 down early');
  assert.equal(points({ ...s, turn: 1 }, 1), 99, 'nothing down on the break still beats a lost rack');
  assert.ok(points({ ...s, balls: [1] }, 3) > points({ ...s, balls: [1] }, 4), 'fewer shots first');
});

test('a board score reads back as its balls and shots; 0 is a lost rack', () => {
  assert.deepEqual(split(297), [2, 3]);
  assert.deepEqual(split(1491), [14, 9]);
  assert.deepEqual(split(99), [0, 1]);
  assert.equal(split(0), null);
});
