// Run: npm test   (the Career progress model: stars, fails, gates, the next stage and what a try pays)
import assert from 'node:assert';
import test from 'node:test';
import { CAREER } from '../progress/economy.ts';
import { readStash } from '../progress/stash.ts';
import { chapterOpen, chapterStars, idOf, matchStars, next, payable, place, stageOpen, theirsLeft, tried } from './progress.ts';

const NONE = { stars: {}, fails: {}, out: [] }, PAY = { xp: 101, coins: 41 };
const first = id => { const { c, n } = place(id), s = CAREER.chapters[c].stages[n]; return [...s.first, ...(s.reward ? CAREER.chapters[c].reward : [])]; };
// every stage of the chapters before c at three stars
const full = c => ({ ...NONE, stars: Object.fromEntries(CAREER.chapters.slice(0, c).flatMap((_, k) => Array.from({ length: 10 }, (_, n) => [idOf(k, n), 7]))) });

test('a stage id names its chapter and number, and nothing else does', () => {
  assert.strictEqual(idOf(0, 0), 'garage-1'); assert.strictEqual(idOf(5, 9), 'penthouse-10');
  assert.deepStrictEqual([place('garage-1'), place('bar-10')], [{ c: 0, n: 0 }, { c: 1, n: 9 }]);
  for (const id of ['garage-0', 'garage-11', 'garage-1.5', 'attic-1', 'garage', 'garage-01', '']) assert.strictEqual(place(id), null, id);
});

test('star bits are OR-ed across tries, and each new star pays its diamonds once', () => {
  const a = tried(NONE, 'garage-3', 1, PAY);
  assert.deepStrictEqual([a.career.stars, a.stars, a.drops.filter(d => d.kind === 'diamonds')], [{ 'garage-3': 1 }, 1, [{ kind: 'diamonds', n: CAREER.star }]], 'the pass: one star');
  const b = tried(a.career, 'garage-3', 1 | 4, PAY);
  assert.deepStrictEqual([b.career.stars, b.stars, b.drops], [{ 'garage-3': 5 }, 1, [{ kind: 'diamonds', n: CAREER.star }]], 'a replay with the margin: the third star is new, the first is not paid again');
  const c = tried(b.career, 'garage-3', 1 | 2, PAY);
  assert.deepStrictEqual([c.career.stars, c.stars], [{ 'garage-3': 7 }, 1], 'the bits add up to all three');
  const d = tried(c.career, 'garage-3', 7, PAY);
  assert.deepStrictEqual([d.career.stars, d.stars, d.drops], [{ 'garage-3': 7 }, 0, []], 'three stars held: a perfect replay earns none and drops nothing');
  const e = tried(NONE, 'garage-3', 7, PAY);
  assert.deepStrictEqual([e.stars, e.drops[0]], [3, { kind: 'diamonds', n: 3 * CAREER.star }], 'three at once: three times the diamonds');
  assert.deepStrictEqual(tried(NONE, 'garage-3', 15, PAY).career.stars, { 'garage-3': 7 }, 'only the three star bits are kept');
  assert.throws(() => tried(NONE, 'attic-1', 1, PAY), /no Career stage attic-1/, 'a stage that is not there is never paid');
});

test('the first clear is given with the try that first passes, and never again', () => {
  const a = tried(NONE, 'garage-1', 1, PAY);
  assert.deepStrictEqual([a.first, a.drops], [true, [{ kind: 'diamonds', n: CAREER.star }, ...first('garage-1')]], 'the pass: the star and the first clear');
  const b = tried(a.career, 'garage-1', 7, PAY);
  assert.deepStrictEqual([b.first, b.drops], [false, [{ kind: 'diamonds', n: 2 * CAREER.star }]], 'cleared already: new stars only');
  const boss = tried(NONE, 'garage-10', 1, PAY);
  assert.deepStrictEqual(boss.drops.slice(1), [...CAREER.chapters[0].stages[9].first, ...CAREER.chapters[0].reward], 'a boss: its first clear and the chapter reward');
  assert.ok(CAREER.chapters[0].reward.length > 0);
});

test('a failed try earns nothing but its pay and raises fails; a pass resets it', () => {
  const a = tried(NONE, 'garage-1', 0, PAY);
  assert.deepStrictEqual([a.career, a.stars, a.first, a.drops, a.pay], [{ stars: {}, fails: { 'garage-1': 1 }, out: [] }, 0, false, [], PAY], 'a loss: no star, no first clear, the whole pay');
  const b = tried(a.career, 'garage-1', 6, PAY);
  assert.deepStrictEqual([b.career.fails, b.career.stars, b.stars], [{ 'garage-1': 2 }, {}, 0], 'goals met without the win are no stars: star 1 is the pass');
  const c = tried({ ...b.career, out: ['garage-1', 'garage-2'] }, 'garage-1', 1, PAY);
  assert.deepStrictEqual([c.career.fails, c.career.out, c.first], [{}, ['garage-2'], true], 'the pass: fails start again, the stage is no longer sat out, and its first clear comes');
});

test('a replay of a cleared stage pays the replay share, won or lost', () => {
  const k = { ...NONE, stars: { 'garage-1': 1 } };
  assert.deepStrictEqual(tried(k, 'garage-1', 1, PAY).pay, { xp: 51, coins: 21 }, 'half of 101 and 41, to the nearest');
  assert.deepStrictEqual(tried(k, 'garage-1', 1, { xp: 100, coins: 40 }).pay, { xp: 50, coins: 20 }, 'half');
  assert.deepStrictEqual(tried(k, 'garage-1', 0, { xp: 100, coins: 40 }).pay, { xp: 50, coins: 20 }, 'a lost replay too');
  assert.deepStrictEqual(tried(k, 'garage-2', 1, PAY).pay, PAY, 'another stage, not cleared: the whole pay');
  assert.strictEqual(tried(k, 'garage-1', 1, PAY).replay, true); assert.strictEqual(tried(NONE, 'garage-1', 1, PAY).replay, false);
});

test('stages go in order inside a chapter; a sat-out stage counts as passed', () => {
  assert.deepStrictEqual(Array.from({ length: 10 }, (_, n) => stageOpen(NONE, 0, n)), [true, ...Array(9).fill(false)], 'a new save: stage 1 only');
  const one = { ...NONE, stars: { 'garage-1': 1 } };
  assert.deepStrictEqual([stageOpen(one, 0, 1), stageOpen(one, 0, 2)], [true, false], 'stage 1 cleared: stage 2 opens, stage 3 waits');
  assert.strictEqual(stageOpen({ ...one, out: ['garage-2'] }, 0, 2), true, 'stage 2 sat out: stage 3 opens');
  assert.strictEqual(stageOpen({ ...NONE, stars: { 'garage-1': 1, 'garage-3': 7 } }, 0, 3), false, 'a gap before it keeps a stage shut');
  assert.deepStrictEqual([next(NONE), next(one), next({ ...one, out: ['garage-2'] })], [{ c: 0, n: 0 }, { c: 0, n: 1 }, { c: 0, n: 2 }], 'the next stage: the first one open and not passed');
});

test('a chapter opens at its gate, on the stars of the chapters before it', () => {
  const gate = CAREER.chapters[1].gate, at = k => ({ ...NONE, stars: Object.fromEntries(Array.from({ length: Math.ceil(k / 3) }, (_, n) => [idOf(0, n), n < Math.floor(k / 3) ? 7 : [0, 1, 3][k % 3]])) });
  assert.strictEqual(chapterStars(at(gate), 0), gate); assert.strictEqual(chapterStars(at(gate - 1), 0), gate - 1);
  assert.deepStrictEqual([chapterOpen(NONE, 0), chapterOpen(at(gate - 1), 1), chapterOpen(at(gate), 1)], [true, false, true], `chapter 2 at ${gate} stars, not one fewer`);
  assert.strictEqual(chapterOpen({ ...NONE, stars: { [idOf(1, 0)]: 7, [idOf(1, 1)]: 7, [idOf(1, 2)]: 7, [idOf(1, 3)]: 7, [idOf(1, 4)]: 7 } }, 1), false, 'its own stars do not open it');
  assert.strictEqual(stageOpen(at(gate - 1), 1, 0), false, 'no stage of a shut chapter is open'); assert.strictEqual(stageOpen(at(gate), 1, 0), true);
  assert.deepStrictEqual(CAREER.chapters.map((_, c) => chapterOpen(full(c), c)), Array(6).fill(true), 'every chapter opens with the ones before it at three stars');
  assert.deepStrictEqual(next(full(1)), { c: 1, n: 0 }, 'chapter 1 done: the next stage is chapter 2\'s first');
  assert.strictEqual(next(full(6)), null, 'all 60 passed: none');
  assert.strictEqual(next({ ...NONE, stars: Object.fromEntries(Array.from({ length: 10 }, (_, n) => [idOf(0, n), 1])) }), null, 'chapter 1 passed under the gate of chapter 2: nothing open to play next');
});

test('a match\'s stars: the win, the themed goal, and the margin by balls in one rack or by racks in a longer race', () => {
  const m = CAREER.margin, r = { won: true, goal: false, left: 0, ahead: 1 };
  assert.strictEqual(matchStars(1, r), 1, 'a bare win'); assert.strictEqual(matchStars(1, { ...r, goal: true }), 3, 'with the goal');
  assert.deepStrictEqual([matchStars(1, { ...r, left: m.balls }), matchStars(1, { ...r, left: m.balls - 1 })], [5, 1], `one rack: ${m.balls} of theirs left, not one fewer`);
  assert.deepStrictEqual([matchStars(2, { ...r, left: 7, ahead: m.racks }), matchStars(2, { ...r, left: 7, ahead: m.racks - 1 })], [5, 1], `a race: ${m.racks} racks ahead, whatever is left on the table`);
  assert.strictEqual(matchStars(1, { ...r, ahead: m.racks }), 1, 'one rack is never won by racks');
  assert.strictEqual(matchStars(1, { won: false, goal: true, left: 7, ahead: 0 }), 0, 'a loss: none, whatever else');
  assert.strictEqual(matchStars(1, { won: true, goal: true, left: 7, ahead: 1 }), 7);
});

test('the opponent\'s balls left: their group still on the table, 7 while the table is open, never the 8', () => {
  assert.strictEqual(theirsLeft(-1, [1, 2, 8, 9]), 7, 'an open table');
  assert.strictEqual(theirsLeft(0, [8, 9, 10]), 2, 'the player has the solids: the stripes are theirs');
  assert.strictEqual(theirsLeft(1, [1, 2, 3, 8, 9]), 3, 'the opponent has the solids');
  assert.strictEqual(theirsLeft(0, [1, 2, 8]), 0, 'none of theirs left');
});

test('no stage starts while the stash waits for its first pull: its try could not be paid', () => {
  assert.strictEqual(payable(readStash(null)), true, 'a new save on a device that is not linked');
  assert.strictEqual(payable(readStash('{"wait":true}')), false, 'a linked device before its first pull');
  assert.strictEqual(payable({ ...readStash('{"wait":true}'), career: { stars: { 'garage-1': 7 }, fails: {}, out: [] } }), false, 'whatever its Career holds');
});
