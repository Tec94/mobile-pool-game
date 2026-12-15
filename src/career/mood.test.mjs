// Run: npm test   (a reactive opponent's mood, src/career/mood.ts: SPEC "Modules" Mood, "Scouting cards" coaster, nerves, hot)
import assert from 'node:assert';
import test from 'node:test';
import { newGame } from '../rules/rules.ts';
import { calm, meter, mood, moodOf, rated, seenOf } from './mood.ts';

// What a ruling shows the mood (mood.ts Seen), plain: each side's own balls left (the player's first), whether the shot
// ruled was the AI's, whether it potted and the AI shoots again, and whether the AI's turn starts now hooked.
const seen = (balls = [7, 7], more = {}) => ({ balls, shot: false, again: false, hooked: false, ...more });
const drive = (def, ...all) => all.reduce((m, x) => mood(def, m, x), calm(def));

const SAL = { id: 'coaster', lead: 3, under: -0.4, over: 0.4 };
test('coaster: under its rating until the player leads by N balls, then over it, for the rest of the rack', () => {
  assert.strictEqual(calm(SAL).off, -0.4, 'a new rack: coasting');
  assert.strictEqual(drive(SAL, seen([5, 7])).off, -0.4, 'two up: still coasting');
  assert.strictEqual(drive(SAL, seen([4, 6])).off, -0.4, 'three potted each way but two up: coasting');
  assert.strictEqual(drive(SAL, seen([4, 7])).off, 0.4, 'three up: awake');
  assert.strictEqual(drive(SAL, seen([4, 7]), seen([4, 5])).off, 0.4, 'he wakes for good: the lead cut to one does not put him back to sleep');
  assert.strictEqual(drive({ ...SAL, lead: 2, under: -0.2, over: 0.6 }, seen([5, 7])).off, 0.6, 'N and the offsets are the stage\'s');
  assert.strictEqual(drive(SAL, seen([7, 4])).off, -0.4, 'the AI three up: coasting');
});

const RHEA = { id: 'nerves', shots: 2, under: -0.5 };
test('nerves: a turn that starts hooked plays its next two shots lower; a second hook inside them does not stack', () => {
  const hook = seen(undefined, { hooked: true }), mine = seen(undefined, { shot: true }), potted = seen(undefined, { shot: true, again: true }), you = seen();
  assert.strictEqual(calm(RHEA).off, 0, 'calm');
  assert.strictEqual(drive(RHEA, hook).off, -0.5, 'hooked at the start of the turn: the next shot plays lower');
  assert.strictEqual(drive(RHEA, hook, potted).off, -0.5, 'the second shot too');
  assert.strictEqual(drive(RHEA, hook, potted, potted).off, 0, 'the third shot plays at the rating');
  assert.strictEqual(drive(RHEA, hook, mine, you).off, -0.5, 'a shot lost to a miss counts; the player\'s shots do not');
  assert.strictEqual(drive(RHEA, hook, mine, hook).off, -0.5, 'hooked again inside the two');
  assert.strictEqual(drive(RHEA, hook, mine, hook, potted).off, 0, '...does not stack: still two shots in all');
  assert.strictEqual(drive(RHEA, hook, mine, mine, hook).off, -0.5, 'hooked again after the two: two more');
  assert.strictEqual(drive({ ...RHEA, shots: 1, under: -0.2 }, hook).off, -0.2, 'the size is the stage\'s');
  assert.strictEqual(drive({ ...RHEA, shots: 1 }, hook, potted).off, 0, 'and so is the count');
});

const VIV = { id: 'hot', step: 0.2, top: 0.6 };
test('hot: each pot in a row raises it, a miss resets it', () => {
  const potted = seen(undefined, { shot: true, again: true }), miss = seen(undefined, { shot: true }), you = seen();
  assert.strictEqual(calm(VIV).off, 0, 'cold');
  assert.deepStrictEqual([1, 2, 3].map(k => drive(VIV, ...Array(k).fill(potted)).off.toFixed(2)), ['0.20', '0.40', '0.60'], 'each pot in a row raises it a step');
  assert.strictEqual(drive(VIV, potted, potted, potted, potted).off, 0.6, 'up to its top');
  assert.strictEqual(drive(VIV, potted, potted, miss).off, 0, 'a miss resets it');
  assert.strictEqual(drive(VIV, potted, potted, miss, you, potted).off, 0.2, 'a new run starts from one');
  assert.strictEqual(drive({ ...VIV, step: 0.1 }, potted).off, 0.1, 'the step is the stage\'s');
});

test('seenOf: what a ruling shows the mood, from the rules before and after it and the table after it', () => {
  const mk = (x, y) => ({ x, y, vx: 0, vy: 0, wx: 0, wy: 0, wz: 0, on: true });
  const B = [mk(0.5, 0.5), mk(1.2, 0.5), mk(0.8, 0.5)], ids = [0, 1, 9]; // the 9 covers all of the 1 (rules.test.mjs, Escape Artist)
  const play = (turn, more = {}) => ({ ...newGame(8), phase: 'play', hand: false, solids: 1, turn, balls: [1, 2, 9, 10, 11], ...more }); // the AI on solids: 2 left, the player 3
  assert.deepStrictEqual(seenOf(play(0), play(1), B, ids), { balls: [3, 2], shot: false, again: false, hooked: true }, 'the AI\'s turn starts with no line to a solid: hooked');
  assert.strictEqual(seenOf(play(0), play(1, { hand: 'any' }), B, ids).hooked, false, 'ball in hand is never hooked');
  assert.strictEqual(seenOf(play(1), play(1), B, ids).hooked, false, 'hooked only at the start of the turn, not after a pot of its own');
  assert.strictEqual(seenOf(play(0), play(1), [mk(0.5, 0.5), mk(1.2, 0.5), mk(0.8, 0.9)], ids).hooked, false, 'an open line: not hooked');
  assert.deepStrictEqual([seenOf(play(1), play(1), B, ids), seenOf(play(1), play(0), B, ids), seenOf(play(1), play(0, { foul: true }), B, ids)].map(x => [x.shot, x.again]),
    [[true, true], [true, false], [true, false]], 'the AI\'s shot: it pots and shoots again, or the turn goes');
  assert.deepStrictEqual(seenOf(play(0), play(0), B, ids).shot, false, 'the player\'s shot is not the AI\'s');
  assert.strictEqual(seenOf(play(1, { choice: [{ hand: true }] }), play(1), B, ids).shot, false, 'the AI\'s choice (choose()) is no shot');
  assert.deepStrictEqual(seenOf(play(0, { solids: -1 }), play(0, { solids: -1 }), B, ids).balls, [7, 7], 'an open table: no lead');
});

// A long match of rulings, the same for every mood: a hook, pots, misses, the player pulling ahead.
const SEQ = [seen([7, 7], { hooked: true }), seen([7, 6], { shot: true, again: true }), seen([7, 6], { shot: true }), seen([6, 6]), seen([5, 6]),
  seen([5, 6], { hooked: true }), seen([5, 5], { shot: true, again: true }), seen([5, 4], { shot: true, again: true }), seen([5, 4], { shot: true, again: true }),
  seen([5, 4], { shot: true, again: true }), seen([5, 4], { shot: true }), seen([3, 4]), seen([2, 4]), seen([1, 4]), seen([1, 3], { hooked: true }), seen([1, 3], { shot: true })];
test('the meter shows the state the AI thinks with: lit only when it plays over its rating, and its label says which way', () => {
  for (const def of [SAL, RHEA, VIV]) {
    let m = calm(def), ways = new Set();
    for (const x of [null, ...SEQ]) {
      if (x) m = mood(def, m, x);
      const t = meter(def, m), way = m.off > 0 ? 'over' : m.off < 0 ? 'under' : 'at';
      ways.add(way);
      assert.strictEqual(!t.dim, m.off > 0, `${def.id}: lit with off ${m.off}`);
      assert.ok(t.label.includes(`${way} rating`), `${def.id}: "${t.label}" says ${way} with off ${m.off}`);
    }
    assert.ok(ways.size >= 2, `${def.id}: the match moves the meter (${[...ways]})`);
  }
});

test('the meter as drawn: the coaster fills toward the lead that wakes it, the nerves its shaky shots, the hot hand its run', () => {
  assert.deepStrictEqual([calm(SAL), drive(SAL, seen([5, 7])), drive(SAL, seen([4, 7]))].map(m => meter(SAL, m).text), ['○○○', '●●○', 'Awake']);
  assert.deepStrictEqual([calm(RHEA), drive(RHEA, seen(undefined, { hooked: true })), drive(RHEA, seen(undefined, { hooked: true }), seen(undefined, { shot: true }))].map(m => meter(RHEA, m).text), ['○○', '●●', '●○']);
  const potted = seen(undefined, { shot: true, again: true });
  assert.deepStrictEqual([calm(VIV), drive(VIV, potted), drive(VIV, potted, potted, potted, potted)].map(m => meter(VIV, m).text), ['○○○', '●○○', '●●●']);
});

test('a saved mood comes back as it was; a missing or damaged one is a calm one', () => {
  for (const def of [SAL, RHEA, VIV]) {
    const m = SEQ.slice(0, 9).reduce((a, x) => mood(def, a, x), calm(def));
    assert.deepStrictEqual(moodOf(def, JSON.parse(JSON.stringify(m))), m, `${def.id}: a relaunch restores it`);
    for (const bad of [undefined, null, 3, {}, { ...m, run: 'x' }, { ...m, awake: 1 }, { ...m, run: -5 }, { ...m, shaky: -1 }]) assert.deepStrictEqual(moodOf(def, bad), calm(def), `${def.id}: ${JSON.stringify(bad)}`);
  }
  assert.strictEqual(moodOf({ ...SAL, over: 0.9 }, drive(SAL, seen([4, 7]))).off, 0.9, 'the offset is the stage\'s now, not the one saved');
});

test('rated: the rating the AI thinks at is the stage\'s plus its mood\'s offset (useAiTurn.ts, mood.calib.mjs)', () => {
  assert.strictEqual(rated(2, drive(SAL, seen([4, 7]))), 2.4, 'awake: over');
  assert.strictEqual(rated(2, calm(SAL)), 1.6, 'coasting: under');
  assert.strictEqual(rated(2, null), 2, 'no mood: the stage\'s rating');
});

test('nerves in 9-ball (Nervous Ned, #331): hooked = no straight line to the lowest ball at the start of his turn; it rattles him for his shots', () => {
  const mk = (x, y) => ({ x, y, vx: 0, vy: 0, wx: 0, wy: 0, wz: 0, on: true });
  const ids = [0, 2, 5, 9], nine = (turn, more = {}) => ({ ...newGame(9), phase: 'play', hand: false, turn, balls: [2, 5, 9], ...more }); // the 2 is the lowest
  const hid = [mk(0.5, 0.5), mk(1.2, 0.5), mk(0.8, 0.5), mk(1.6, 0.9)], open = [mk(0.5, 0.5), mk(1.2, 0.5), mk(0.8, 0.9), mk(1.6, 0.9)];
  assert.deepStrictEqual([seenOf(nine(0), nine(1), hid, ids).hooked, seenOf(nine(0), nine(1), open, ids).hooked], [true, false], 'the 5 covers the 2: hooked; an open line to the 2: not');
  const NED = { id: 'nerves', shots: 2, under: -1 }, m = mood(NED, calm(NED), seenOf(nine(0), nine(1), hid, ids));
  assert.deepStrictEqual([m.shaky, m.off], [2, -1], 'rattled: his next two shots play a whole point under');
  assert.deepStrictEqual(seenOf(nine(0), nine(1), hid, ids).balls, [7, 7], '9-ball has no groups: no lead (so no coaster in 9-ball)');
});
