// Run: npm test. Ranked (#256): Glicko-2, the visible tier and its points, and the seasons.
import assert from 'node:assert/strict';
import test from 'node:test';
import { follow, glicko, inTier, ratedLine, seasonOf, shownPts, START, tierOf } from './rating.ts';

const near = (got, want, eps, what) => assert.ok(Math.abs(got - want) <= eps, `${what}: ${got}, want ${want}`);

test('Glicko-2 moves a rating as Glickman\'s worked example does (glicko.net/glicko/glicko2.pdf)', () => {
  const me = { r: 1500, rd: 200, vol: 0.06 };
  const after = glicko(me, [[{ r: 1400, rd: 30, vol: 0.06 }, 1], [{ r: 1550, rd: 100, vol: 0.06 }, 0], [{ r: 1700, rd: 300, vol: 0.06 }, 0]]);
  near(after.r, 1464.06, 0.01, 'r');
  near(after.rd, 151.52, 0.01, 'rd');
  near(after.vol, 0.05999, 0.00001, 'vol');
});

test('a new player starts at 1500 with a wide deviation; a win between new players moves each the same way round', () => {
  assert.deepEqual(START, { r: 1500, rd: 350, vol: 0.06 });
  const w = glicko(START, [[START, 1]]), l = glicko(START, [[START, 0]]);
  near(w.r - 1500, 1500 - l.r, 1e-9, 'symmetric');
  assert.ok(w.r > 1600 && w.rd < 350, `${w.r} ${w.rd}`);
});

test('the visible tier is the season points\' band: a new player is Silver', () => {
  assert.deepEqual([1000, 1399, 1400, 1500, 1549, 1550, 1700, 1850, 2000, 2600].map(tierOf),
    ['Bronze', 'Bronze', 'Silver', 'Silver', 'Silver', 'Gold', 'Platinum', 'Diamond', 'Master', 'Master']);
});

test('season points move with the rating, and climb back to it twice as fast on a win after a reset', () => {
  assert.equal(follow(1500, 1500, 1520), 1520, 'level with the rating: the same change');
  assert.equal(follow(1600, 1700, 1710), 1660, 'below it, a win: the change and half the gap left');
  assert.equal(follow(1600, 1700, 1690), 1590, 'below it, a loss: only the change');
  assert.equal(follow(1450, 1300, 1290), 1365, 'above it, a loss: the change and half the gap');
  assert.equal(follow(1450, 1300, 1310), 1460, 'above it, a win: only the change');
});

test('seasons are 10 weeks from Monday 2026-12-07 UTC', () => { // the reset itself is the weekly cron's (site/test/ranked.test.mjs)
  for (const [at, want] of [['2026-12-06T23:59:59Z', 1], ['2026-12-07T00:00:00Z', 1], ['2027-02-14T23:59:59Z', 1], ['2027-02-15T00:00:00Z', 2], ['2027-04-26T00:00:00Z', 3]])
    assert.equal(seasonOf(Date.parse(at)), want, at);
});

test('the points stay hidden: a tier shows as how far through it the player is; Master, which has no top, as itself', () => {
  assert.deepEqual([1000, 1325, 1400, 1401, 1549, 1550, 1925, 2000, 2600].map(inTier), [0, 50, 0, 0, 99, 0, 50, null, null], 'floored: never 100% short of the next tier');
  assert.deepEqual([1325, 1625, 2600].map(shownPts), ['Bronze · 50%', 'Gold · 50%', 'Master']);
});

test('a ranked result reads as the tier and the change through it, a promotion or a demotion called out; or as waiting, or not counted', () => {
  assert.equal(ratedLine(1562, [1490, 1580], 1), 'Gold · 20% (+12%)');
  assert.equal(ratedLine(1500, [1490, 1562], 1), 'Promoted to Gold · 8%');
  assert.equal(ratedLine(1560, [1540, 1562], 0), 'Down to Silver · 93%');
  assert.equal(ratedLine(1500, [1490, 1562], 0), 'Silver · 60% (−6%)');
  assert.deepEqual([ratedLine(2100, [2112, 0], 0), ratedLine(2100, [2090, 0], 0)], ['Master (up)', 'Master (down)']);
  assert.equal(ratedLine(1500, null, 0), 'Rating the match…');
  assert.equal(ratedLine(1500, false, 0, 9), 'Not rated: you two had a rated 9-ball match today.', 'the pair cap is a game\'s');
  assert.equal(ratedLine(1500, [1499.5, 0], 0), 'Silver · 66% (−0%)', 'a loss under 1% keeps its sign');
});
