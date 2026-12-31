// Run: npm test. Ranked (#256): Glicko-2, the visible tier and its points, and the seasons.
import assert from 'node:assert/strict';
import { forAll } from '../forall.mjs';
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

test('any ratings (bounded: seeds): a win lifts and a loss lowers, an upset moves more, the deviation narrows, and a season of games stays finite', () => forAll(2000, d => {
  const one = () => ({ r: d.real(100, 3200), rd: d.real(25, 350), vol: d.real(0.03, 0.12) }), me = one(), foe = one(), won = glicko(me, [[foe, 1]]), lost = glicko(me, [[foe, 0]]);
  assert(won.r > me.r - 1e-9 && lost.r < me.r + 1e-9 && [won, lost].every(x => x.rd > 0 && x.rd < Math.hypot(me.rd, 173.7178 * x.vol) + 1e-9 && x.vol > 0 && x.vol < 1), JSON.stringify({ me, foe, won, lost }));
  assert(glicko(me, [[{ ...foe, r: foe.r + 200 }, 1]]).r >= won.r - 1e-9, 'a win over a stronger player moves less');
  let a = { ...START }, b = { ...START }, pa = d.real(1000, 2300), pb = 1500; const p = d.of([0, 0.2, 0.5, 1]); // two players, a season of games: a wins p of them
  for (let i = 0; i < 60; i++) {
    const w = d.bool(p) ? 1 : 0, was = a.r, x = glicko(a, [[b, w]]), y = glicko(b, [[a, 1 - w]]), to = follow(pa, was, x.r); pb = follow(pb, b.r, y.r);
    assert(w ? to >= pa : to <= pa, 'the points move against the result'); assert(Math.abs(x.r - to) <= Math.abs(was - pa) + 1e-6, 'the points drift from the rating');
    const line = ratedLine(pa, [to, pb], 0, 8), up = tierOf(to) !== tierOf(pa); assert(up ? line.startsWith(w ? 'Promoted' : 'Down') : w || to === pa ? !line.includes('−') : !line.includes('+'), `${pa} to ${to}: ${line}`);
    a = x; b = y; pa = to;
  }
  assert([a.r, a.rd, a.vol, pa].every(Number.isFinite) && Math.abs(a.r) < 6000, JSON.stringify(a));
}));
test('every tenth of a point from 0 to 3000: the tier never falls as the points rise, and its share is a whole 0 to 99', () => {
  const names = ['Bronze', 'Silver', 'Gold', 'Platinum', 'Diamond', 'Master']; let was = -1, share = 0;
  for (let i = 0; i <= 30000; i++) { const t = names.indexOf(tierOf(i / 10)), s = inTier(i / 10); assert(t >= was && (t > was || s === null || s >= share), `${i / 10}`); if (s === null) assert.equal(t, 5); else assert(Number.isInteger(s) && s >= 0 && s <= 99, `${i / 10}: ${s}%`); was = t; share = s ?? 0; }
});
test('every hour from 2025 to 2040 is in a season, 1 or later, and seasons come one after the other', () => {
  let was = 1; for (let t = Date.UTC(2025, 0, 1); t < Date.UTC(2040, 0, 1); t += 3600_000) { const s = seasonOf(t); assert(s === was || s === was + 1, `${new Date(t).toISOString()}: ${s} after ${was}`); was = s; }
});
