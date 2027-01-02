// Run: npm test   (the solo run, SPEC "E2": one pure step per shot, from the engine's shot record)
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { hooked, newGame } from '../rules/rules.ts';
import { bank, bonus, breaks, burnt, crossed, end, fewer, golden, lay, layoutAt, loanAt, greys, missed, onRing, racked, runStars, safety, start, step, struck, touches } from './run.ts';
import { STAGES } from './stages.ts';

const PLAY = { kind: 'run', table: { rack: 6 }, rule: 'lit', lives: 3, marks: [], targets: [12, 12, 15] };
const lit = r => r.marks.find(m => m.t === 'pocket' && m.lit).pocket;
// A shot's record: the first ball hit and the balls potted, each in its pocket. on = the object balls left on the table at rest.
const shot = (pots, first = pots[0]?.id ?? 1) => ({ first, pots, off: [] });
const table = on => [{ on: true }, ...Array.from({ length: 6 }, (_, i) => ({ on: i < on }))];

test('a pot in the lit pocket scores triple, any other pocket one', () => {
  const r = start(PLAY, 7), at = lit(r), other = (at + 1) % 6;
  assert.strictEqual(step(PLAY, r, shot([{ id: 1, pocket: at }]), table(5)).score, 3, 'the lit pocket');
  assert.strictEqual(step(PLAY, r, shot([{ id: 1, pocket: other }]), table(5)).score, 1, 'another pocket');
  assert.strictEqual(step(PLAY, r, shot([{ id: 1, pocket: at }, { id: 2, pocket: other }]), table(4)).score, 4, 'two pots on one shot: each by its own pocket');
});

test('the light moves to another pocket after every pot, never to a closed one; a shot with no pot leaves it', () => {
  const shut = { ...PLAY, marks: [0, 1, 2, 3].map(pocket => ({ t: 'pocket', pocket, closed: true })) };
  let r = start(shut, 3);
  const seen = [lit(r)];
  for (let i = 0; i < 30; i++) { const was = lit(r); r = { ...step(shut, r, shot([{ id: 1, pocket: 5 }]), table(5)), done: null }; assert.notStrictEqual(lit(r), was, 'it moves'); seen.push(lit(r)); }
  assert.deepStrictEqual([...new Set(seen)].sort(), [4, 5], 'pockets 0 to 3 are closed: only 4 and 5 are ever lit');
  assert.ok(r.marks.filter(m => m.closed).length === 4, 'the closed pockets stay marked');
  const a = start(PLAY, 9);
  assert.strictEqual(lit(step(PLAY, a, shot([]), table(6))), lit(a), 'no pot: the light stays');
});

test('the same seed and the same shots give the same run', () => {
  const shots = [[{ id: 1, pocket: 0 }], [], [{ id: 2, pocket: 3 }, { id: 3, pocket: 4 }], [{ id: 4, pocket: 1 }], [{ id: 5, pocket: 2 }]];
  const play = seed => shots.reduce((r, p, i) => step(PLAY, r, shot(p), table(6 - i)), start(PLAY, seed));
  assert.deepStrictEqual(play(42), play(42));
  const lits = Array.from({ length: 20 }, (_, s) => lit(start(PLAY, s)));
  assert.ok(new Set(lits).size > 3, 'a new seed lights another pocket first');
});

test('a miss or a foul costs a life; a foul scores nothing', () => {
  const r = start(PLAY, 5), at = lit(r);
  assert.deepStrictEqual([step(PLAY, r, shot([], 2), table(6)).lives, step(PLAY, r, shot([{ id: 1, pocket: at }]), table(5)).lives], [2, 3], 'no ball potted: a life; a pot: none');
  const scratch = step(PLAY, r, shot([{ id: 1, pocket: at }, { id: 0, pocket: 2 }]), table(5));
  assert.deepStrictEqual([scratch.lives, scratch.score, lit(scratch)], [2, 0, at], 'a scratch: a life, and its pot scores nothing and moves no light');
  assert.deepStrictEqual([step(PLAY, r, shot([], -1), table(6)).lives, step(PLAY, r, { first: 1, pots: [], off: [0] }, table(6)).lives], [2, 2], 'no ball hit, or the cue ball off the table: a foul');
  assert.strictEqual(step(PLAY, r, { first: 1, pots: [{ id: 1, pocket: at }], off: [2] }, table(4)).lives, 3, 'an object ball off the table with a pot: no foul');
  const jumped = step(PLAY, r, { first: 1, pots: [{ id: 1, pocket: at }], off: [0] }, table(5));
  assert.deepStrictEqual([jumped.lives, jumped.score], [2, 0], 'a pot with the cue ball off the table: a foul');
  assert.strictEqual(step({ ...PLAY, lives: 1 }, start({ ...PLAY, lives: 1 }, 5), shot([], 2), table(6)).done, 'fail', 'a stage of one life: the first miss ends it');
});

test('the streak counts pots in a row, and a miss or a foul ends it', () => {
  const shots = [[{ id: 1, pocket: 0 }], [{ id: 2, pocket: 1 }, { id: 3, pocket: 2 }], [], [{ id: 4, pocket: 3 }], [{ id: 5, pocket: 3 }, { id: 0, pocket: 4 }]];
  const streaks = []; shots.reduce((r, p) => { const n = step(PLAY, r, shot(p), table(6)); streaks.push(n.streak); return n; }, start(PLAY, 1));
  assert.deepStrictEqual(streaks, [1, 3, 0, 1, 0]);
});

// Plays shots (each a list of pots) from seed 1 with the light where the test says: pots name 'lit' or another pocket.
const run = (play, shots) => shots.reduce((r, p, i) => step(play, r, shot(p.map((x, k) => ({ id: k + 1, pocket: x === 'lit' ? lit(r) : (lit(r) + 1) % 6 }))), table(6 - shots.slice(0, i + 1).flat().length)), start(play, 1));

test('the run goes on until the table is empty or the lives are gone: a pass at the target, else a fail', () => {
  const six = n => Array.from({ length: 6 }, (_, i) => [i < n ? 'lit' : 'off']);
  assert.deepStrictEqual([run(PLAY, six(3)).done, run(PLAY, six(3)).score], ['pass', 12], 'the table cleared at 12: a pass');
  assert.deepStrictEqual([run(PLAY, six(2)).done, run(PLAY, six(2)).score], ['fail', 10], 'cleared under the target: a fail');
  assert.strictEqual(run(PLAY, six(3).slice(0, 5)).done, null, 'balls left and lives left: it goes on, past the target');
  assert.deepStrictEqual([run(PLAY, [[], [], []]).done, run(PLAY, [[], [], []]).lives], ['fail', 0], 'three misses: a fail at zero lives');
  const late = run(PLAY, [['lit'], ['lit'], ['lit'], ['lit'], [], [], []]);
  assert.deepStrictEqual([late.done, late.score, late.lives], ['pass', 12, 0], 'the lives gone after the target: a pass');
  assert.strictEqual(run(PLAY, [['lit'], ['lit'], ['lit'], ['lit'], [], []]).done, null, 'at the target with a life left: it goes on');
  const over = run(PLAY, [[], [], []]);
  assert.strictEqual(step(PLAY, over, shot([{ id: 1, pocket: 0 }]), table(5)), over, 'a run that is over takes no more shots');
  assert.strictEqual(run(PLAY, [['lit'], [], ['off']]).shots, 3, 'shots count every shot');
});

test('the Result key ends a run at the target as a pass, and not before', () => {
  const at = run(PLAY, [['lit'], ['lit'], ['lit'], ['lit']]), under = run(PLAY, [['lit'], ['lit'], ['lit']]);
  assert.deepStrictEqual([end(PLAY, at).done, end(PLAY, at).score], ['pass', 12]);
  assert.strictEqual(end(PLAY, under), under, 'under the target: it goes on');
  const done = run(PLAY, Array.from({ length: 6 }, () => ['lit']));
  assert.strictEqual(end(PLAY, done), done, 'a run that is over already: the same run, so it is not paid twice');
  const ended = end(PLAY, at);
  assert.strictEqual(step(PLAY, ended, shot([{ id: 5, pocket: lit(at) }]), table(1)), ended, 'the key tapped while a shot rolls: that shot gives the same run back when it rests, so the try is not finished twice (useCareerRun.ts shot)');
});

test('stars follow career.stars.meaning.arcade: the target, the second target with a life left, the third with no life lost', () => {
  const bits = shots => runStars(PLAY, end(PLAY, run(PLAY, shots)));
  assert.strictEqual(bits([['lit'], ['lit'], ['lit'], ['lit']]), 3, '12 with no life lost: the target and a life left, but 15 not reached');
  assert.strictEqual(bits([['lit'], ['lit'], ['lit'], ['lit'], ['lit']]), 7, '15 with no life lost: all three');
  assert.strictEqual(bits([[], ['lit'], ['lit'], ['lit'], ['lit'], ['lit']]), 3, '15, but a life lost: no third star');
  assert.strictEqual(bits([['lit'], ['lit'], ['lit'], ['lit'], [], [], []]), 1, '12, with the lives gone: the target alone');
  assert.strictEqual(bits([['lit'], ['lit'], [], [], []]), 0, 'a fail: none');
  assert.strictEqual(runStars({ ...PLAY, targets: [10, 14, 16] }, end(PLAY, run(PLAY, [['lit'], ['lit'], ['lit'], ['lit']]))), 1, 'the targets are the stage\'s own');
});

test('a try\'s seed lays its rack: the same seed the same balls, apart and clear of the cushions', () => {
  const L = 2.24, W = 1.12, R = 0.028575, a = lay(6, 11, L, W, R);
  assert.deepStrictEqual(a, lay(6, 11, L, W, R), 'the same seed: the same rack');
  assert.notDeepStrictEqual(a, lay(6, 12, L, W, R), 'another seed: another rack');
  assert.strictEqual(a.length, 6);
  for (let s = 0; s < 50; s++) {
    const b = lay(6, s, L, W, R);
    for (const [x, y] of b) assert.ok(x >= 6 * R && x <= L - 6 * R && y >= 6 * R && y <= W - 6 * R, `seed ${s}: clear of the cushions`);
    b.forEach(([x, y], i) => b.slice(i + 1).forEach(([u, v]) => assert.ok(Math.hypot(x - u, y - v) >= 4 * R, `seed ${s}: two balls apart`)));
  }
});

test('step is pure: no clock, no random number but the run\'s own, and nothing imported but types', () => {
  const was = [Math.random, Date.now, performance.now];
  Math.random = Date.now = performance.now = () => { throw new Error('not pure'); };
  try { run(PLAY, [['lit'], [], ['off'], ['lit']]); lay(6, 3, 2.24, 1.12, 0.028575); } finally { [Math.random, Date.now, performance.now] = was; }
  const code = readFileSync(new URL('run.ts', import.meta.url), 'utf8');
  assert.deepStrictEqual(code.match(/^import .*$/gm).filter(l => !l.startsWith('import type ')), [], 'type imports only: no engine');
});

// Three-Ball (solo, career.stars.meaning.solo): a rack of three, the score is the shot count, the break counted, fewer better.
const THREE = { kind: 'run', table: { rack: 3 }, rule: 'count', marks: [], targets: [7, 6, 5] };
const solo = (play, pots) => pots.reduce((r, n, i) => step(play, r, shot(Array.from({ length: n }, (_, k) => ({ id: k + 1, pocket: 0 }))), [{ on: true }, ...[1, 2, 3].map(b => ({ on: b > pots.slice(0, i + 1).reduce((a, x) => a + x, 0) }))]), start(play, 1));

test('Three-Ball: every shot counts, the break too; the rack cleared within the first target is a pass', () => {
  const five = solo(THREE, [0, 1, 0, 1, 1]);
  assert.deepStrictEqual([five.done, five.score, five.shots], ['pass', 5, 5], 'cleared in five shots, the break the first');
  assert.deepStrictEqual([solo(THREE, [1, 1, 1]).done, solo(THREE, [1, 1, 1]).score], ['pass', 3], 'a ball a shot from the break: three');
  assert.strictEqual(solo(THREE, [0, 0, 0, 0, 1, 1]).done, null, 'six shots, a ball left: it goes on');
  assert.deepStrictEqual([solo(THREE, [0, 0, 0, 0, 1, 1, 1]).done, solo(THREE, [0, 0, 0, 0, 1, 1, 1]).score], ['pass', 7], 'cleared on the seventh: a pass');
  assert.deepStrictEqual([solo(THREE, [0, 0, 0, 0, 1, 1, 0]).done, solo(THREE, [0, 0, 0, 0, 1, 1, 0]).score], ['fail', 7], 'seven shots and a ball left: it cannot pass, a fail');
});

test('Three-Ball: a foul (a ball off the table too) costs a shot more, as the ball in hand after it is worth one; its pot stays down', () => {
  const r = start(THREE, 1), on = n => [{ on: true }, ...[1, 2, 3].map(b => ({ on: b > 3 - n }))];
  const scratch = step(THREE, r, shot([{ id: 1, pocket: 0 }, { id: 0, pocket: 2 }]), on(2)), off = step(THREE, r, { first: 1, pots: [], off: [0] }, on(3));
  assert.deepStrictEqual([scratch.score, scratch.shots, off.score], [2, 1, 2], 'a scratch, or the cue ball off the table: two on the count, one shot played');
  assert.strictEqual(step(THREE, r, { first: 1, pots: [], off: [2] }, on(3)).score, 2, 'an object ball off the table: a foul, two on the count');
  const jumped = step(THREE, solo(THREE, [1, 1]), { first: 3, pots: [], off: [3] }, on(0));
  assert.deepStrictEqual([jumped.done, jumped.score], [null, 4], 'the last ball off the table: a foul, and the rack is not cleared (it is spotted again)');
  const six = solo(THREE, [0, 0, 0, 0, 1, 1]), last = step(THREE, six, shot([{ id: 3, pocket: 0 }, { id: 0, pocket: 1 }]), on(0));
  assert.deepStrictEqual([last.done, last.score], ['fail', 8], 'the last ball down on a scratch at six: eight on the count, a fail');
});

test('Three-Ball stars follow career.stars.meaning.solo: the pass at 7, a good score at 6, an expert one at 5; no Result key', () => {
  const bits = pots => runStars(THREE, end(THREE, solo(THREE, pots)));
  assert.deepStrictEqual([bits([0, 0, 0, 0, 1, 1, 1]), bits([0, 0, 0, 1, 1, 1]), bits([0, 0, 1, 1, 1]), bits([1, 1, 1]), bits([0, 0, 0, 0, 1, 1, 0])], [1, 3, 7, 7, 0]);
  const two = solo(THREE, [1, 1]);
  assert.strictEqual(end(THREE, two), two, 'fewer is better: a count is never ended early as a pass');
  for (const score of [7, 9]) { const left = { ...start(THREE, 1), score }; assert.strictEqual(end(THREE, left), left, `a count left at ${score}, at or over its target, is not a pass`); }
});

test('a crossing: the cue ball\'s move in one frame cuts the line of a gate, either way; a move short of it or past its posts does not', () => {
  const g = [{ t: 'gate', a: [1, 0.4], b: [1, 0.6] }];
  assert.deepStrictEqual([crossed(g, 0.9, 0.5, 1.1, 0.5), crossed(g, 1.1, 0.45, 0.95, 0.55)], [1, 1], 'through it, each way');
  assert.deepStrictEqual([crossed(g, 0.9, 0.5, 0.99, 0.5), crossed(g, 0.9, 0.7, 1.1, 0.7), crossed([], 0.9, 0.5, 1.1, 0.5)], [0, 0, 0], 'short of the line, past a post, no gate');
  assert.strictEqual(crossed([...g, { t: 'pocket', pocket: 1 }, { t: 'gate', a: [1.05, 0.4], b: [1.05, 0.6] }], 0.9, 0.5, 1.1, 0.5), 2, 'each gate cut counts; other marks are not gates');
  assert.deepStrictEqual([crossed(g, 0.9, 0.4, 1.1, 0.4), crossed(g, 1, 0.3, 1, 0.7)], [0, 0], 'over a post, or along the line: not between the posts');
  assert.strictEqual(crossed(g, 0.9, 0.5, 1, 0.5) + crossed(g, 1, 0.5, 1.1, 0.5), 1, 'a frame that ends on the line, and the next that leaves it: one crossing');
});

// Gates (arcade): six set shots, one try each; a make is the set shot's verdict (sets.ts setVerdict, by the host).
const GATES = { kind: 'run', table: { layouts: ['g1', 'g2', 'g3', 'g4', 'g5', 'g6'] }, rule: 'gate', marks: [], targets: [4, 5, 6] };
const kick = { first: 1, pots: [{ id: 1, pocket: 2 }], off: [], made: true }; // a make, as its verdict gave it
const one = [{ on: true }, { on: false }];
test('Gates: a set shot counts by its verdict alone; a pot the verdict refused (another pocket, no gate) is no make', () => {
  const r = start(GATES, 1), score = rec => step(GATES, r, rec, one).score;
  assert.deepStrictEqual([score(kick), score({ ...kick, made: false }), score({ ...kick, made: undefined })], [1, 0, 0]);
  assert.strictEqual(step(GATES, r, { ...kick, made: false }, [{ on: true }, { on: true }]).lives, 0, 'no lives to lose');
});

test('Gates: the try is the six shots; four makes pass, five and six are the stars; a left try at four is a pass', () => {
  const play = makes => makes.reduce((r, m) => step(GATES, r, { ...kick, made: !!m }, one), start(GATES, 1));
  assert.deepStrictEqual([play([1, 1, 1, 1, 1]).done, play([1, 1, 1, 1, 1]).score], [null, 5], 'five shots: one to go');
  assert.deepStrictEqual([0, 3, 4, 5, 6].map(n => { const r = play([1, 1, 1, 1, 1, 1].map((_, i) => i < n)); return [r.done, runStars(GATES, r)]; }),
    [['fail', 0], ['fail', 0], ['pass', 1], ['pass', 3], ['pass', 7]]);
  assert.deepStrictEqual([end(GATES, play([1, 1, 1, 1])).done, end(GATES, play([1, 1, 1])).done], ['pass', null], 'the Result key at four');
});

// Off the Rail (drill): five set bank shots; a make is the scenario's own verdict, which the host works out (run.ts imports no engine).
const DRILL = { kind: 'run', table: { layouts: ['b1', 'b2', 'b3', 'b4', 'b5'] }, rule: 'drill', cue: 'banker', marks: [], targets: [3, 4, 5] };
test('a drill counts the makes its verdicts give over its set shots: 3 of 5 passes, 4 and 5 are the stars', () => {
  const play = makes => makes.reduce((r, m) => step(DRILL, r, { pots: [], off: [], made: m }, one), start(DRILL, 1));
  assert.deepStrictEqual([2, 3, 4, 5].map(n => { const r = play([0, 1, 2, 3, 4].map(i => i < n)); return [r.done, r.score, runStars(DRILL, r)]; }),
    [['fail', 2, 0], ['pass', 3, 1], ['pass', 4, 3], ['pass', 5, 7]]);
});

// Second Look and Wall of Cues: the Hindsight takes a miss back, once a set shot (#331). Its pure seam: the shot up, the
// score and the cue of each shot are the run's alone, whichever screen hosts it.
const LOOK = { ...DRILL, cue: 'hindsight' }, WALL = { ...DRILL, cue: undefined, cues: ['banker', 'ram', 'coil', 'plumb', 'hindsight'] };
test('the Hindsight in a drill: a miss is taken back once a set shot, then the miss stands and the next shot is up', () => {
  const miss = { pots: [], off: [], made: false }, make = { ...miss, made: true };
  const a = step(LOOK, start(LOOK, 1), miss, one);
  assert.deepStrictEqual([a.back, a.shots, a.score, layoutAt(LOOK, a), a.done], [true, 0, 0, 0, null], 'taken back: no shot counted, the same set shot again');
  const b = step(LOOK, a, miss, one), c = step(LOOK, a, make, one);
  assert.deepStrictEqual([start(LOOK, 1), a, b, c].map(struck), [0, 1, 1, 1], 'saved as struck: the shot taken back is one, and its retry adds none');
  assert.deepStrictEqual([b.back, b.shots, b.score, layoutAt(LOOK, b)], [undefined, 1, 0, 1], 'missed again: it stands, the next set shot is up, its own take-back fresh');
  assert.deepStrictEqual([c.back, c.shots, c.score], [undefined, 1, 1], 'made on the take-back: it counts');
  assert.deepStrictEqual(step(LOOK, start(LOOK, 1), make, one), { ...start(LOOK, 1), score: 1, shots: 1 }, 'a make is never taken back');
  const all = [0, 1, 2, 3, 4].reduce(r => step(LOOK, step(LOOK, r, miss, one), make, one), start(LOOK, 1));
  assert.deepStrictEqual([all.done, all.score, runStars(LOOK, all)], ['pass', 5, 7], 'five misses, each taken back and made: 5 of 5');
  assert.strictEqual(step(DRILL, start(DRILL, 1), miss, one).shots, 1, 'on another cue a miss stands');
});
test('Wall of Cues: each set shot plays its own cue on loan, the Hindsight\'s alone taking a miss back', () => {
  assert.deepStrictEqual([0, 1, 2, 3, 4].map(k => loanAt(WALL, k)), WALL.cues, 'one cue a shot, in order');
  assert.deepStrictEqual([loanAt(DRILL, 3), loanAt(THREE, 0)], ['banker', undefined], 'a drill\'s one loan on every shot; none for a stage with no loan');
  const miss = { pots: [], off: [], made: false }, at4 = { ...start(WALL, 1), shots: 4, score: 2 };
  assert.deepStrictEqual([step(WALL, start(WALL, 1), miss, one).shots, step(WALL, at4, miss, one).back], [1, true], 'the Banker\'s miss stands; the Hindsight\'s is taken back');
});

test('Three-Ball\'s rack: three balls tight at the foot spot, the apex on it, none frozen into another', () => {
  const L = 2.2352, W = 1.1176, R = 0.028575, [a, b, c] = racked(3, L, W, R);
  assert.deepStrictEqual(a, [0.75 * L, W / 2], 'the apex on the foot spot');
  assert.ok(b[0] > a[0] && c[0] === b[0] && b[1] < W / 2 && c[1] > W / 2, 'two behind it, either side of the long string');
  for (const [p, q] of [[a, b], [a, c], [b, c]]) { const d = Math.hypot(p[0] - q[0], p[1] - q[1]); assert.ok(d > 2 * R && d < 2 * R + 1e-3, `apart by a hair: ${d}`); }
});

test('only Lit Pocket lights a pocket: a count, a drill or gates start with the stage\'s marks alone', () => {
  for (const play of [THREE, DRILL, GATES]) assert.deepStrictEqual(start(play, 7).marks, [], `${play.rule}: no lit pocket`);
  assert.strictEqual(start(PLAY, 7).marks.filter(m => m.lit).length, 1, 'Lit Pocket: one pocket lit');
});

// The Ghost (solo, career.stars.meaning.solo): racks of four to break, then ball in hand; a miss ends the rack; the score is
// the balls potted over the racks. The rack size and the rack count are stage data.
const GHOST = { kind: 'run', table: { rack: 4, racked: true, racks: 2 }, rule: 'ghost', marks: [], targets: [5, 7, 8] };
const pot = (...ids) => shot(ids.map(id => ({ id, pocket: 0 })));
// on = the rack's balls still on the table at rest, after the shot.
const rack4 = on => [{ on: true }, ...[1, 2, 3, 4].map(b => ({ on: b <= on }))];
const ghost = shots => shots.reduce((r, [rec, on]) => step(GHOST, r, rec, rack4(on)), start(GHOST, 1));

test('The Ghost: the score is the balls potted over the racks, and a miss after the break ends the rack', () => {
  const r = ghost([[pot(), 4], [pot(1), 3], [pot(2), 2], [pot(), 2]]);
  assert.deepStrictEqual([r.score, r.rack, r.brk, r.done], [2, 1, true, null], 'a dry break, two pots, a miss: two balls, and the next rack breaks');
  const two = ghost([[pot(), 4], [pot(1), 3], [pot(), 3], [pot(1, 2), 2], [pot(3, 4), 0]]);
  assert.deepStrictEqual([two.score, two.rack, two.done], [5, 2, 'pass'], 'the second rack: its break pots two, then a shot clears it; the last rack over: a pass at 5');
  assert.deepStrictEqual([ghost([[pot(), 4], [pot(), 4], [pot(), 4], [pot(), 4]]).done, ghost([[pot(), 4], [pot(), 4], [pot(), 4], [pot(), 4]]).score], ['fail', 0], 'two dry breaks and two misses: a fail at none');
});

test('The Ghost: a scratch on the break is not a miss, and its pots count; after the break a scratch is a miss', () => {
  const brk = step(GHOST, start(GHOST, 1), shot([{ id: 1, pocket: 2 }, { id: 0, pocket: 3 }]), rack4(3));
  assert.deepStrictEqual([brk.score, brk.rack, brk.brk], [1, 0, false], 'the rack goes on, the ball in hand');
  const later = step(GHOST, brk, shot([{ id: 2, pocket: 2 }, { id: 0, pocket: 3 }]), rack4(2));
  assert.deepStrictEqual([later.score, later.rack, later.brk], [1, 1, true], 'a scratch after the break: its pot scores nothing, and the rack is over');
});

test('The Ghost: the rack size and the rack count are stage data; the same seed and shots give the same score', () => {
  const three = { ...GHOST, table: { rack: 4, racked: true, racks: 3 } }, shots = [[pot(), 4], [pot(), 4], [pot(1), 3], [pot(), 3], [pot(1), 3], [pot(), 3]];
  const r = shots.reduce((r, [rec, on]) => step(three, r, rec, rack4(on)), start(three, 9));
  assert.deepStrictEqual([r.rack, r.done], [3, 'fail'], 'three racks: over at the third');
  assert.deepStrictEqual(ghost([[pot(), 4], [pot(1), 3]]), ghost([[pot(), 4], [pot(1), 3]]));
  assert.deepStrictEqual([runStars(GHOST, two(5)), runStars(GHOST, two(7)), runStars(GHOST, two(8)), runStars(GHOST, two(4))], [1, 3, 7, 0], 'stars at 5, 7 and 8 (career.stars.meaning.solo)');
});
// A Ghost try of two racks that pots n balls: the first rack's in its break and run, the rest in the second's.
function two(n) {
  const a = Math.min(4, n), b = n - a;
  return ghost([[pot(...[1, 2, 3, 4].slice(0, a)), 4 - a], ...(a < 4 ? [[pot(), 4 - a]] : []), [pot(...[1, 2, 3, 4].slice(0, b)), 4 - b], ...(b < 4 ? [[pot(), 4 - b]] : [])]);
}

// Hot Felt (arcade): a gold ring and a red ring. The cue ball's centre at rest inside gold: the next pot doubles; inside red:
// a life. A miss costs a life too, as every arcade stage's.
const FELT = { kind: 'run', table: { rack: 6 }, rule: 'felt', lives: 3, marks: [{ t: 'ring', at: [0.5, 0.5, 0.125], tone: 'gold' }, { t: 'ring', at: [1.5, 0.5, 0.125], tone: 'red' }], targets: [8, 8, 10] };
// The table at rest: the cue ball at (x, y), on = the object balls left.
const felt = (x, y, on = 6) => [{ on: true, x, y }, ...Array.from({ length: 6 }, (_, i) => ({ on: i < on, x: 0, y: 0 }))];
const AWAY = [1, 1];
test('Hot Felt: the cue ball stopped on gold doubles the next pot, and only the next', () => {
  const gold = step(FELT, start(FELT, 1), pot(1), felt(0.5, 0.5, 5));
  assert.deepStrictEqual([gold.score, gold.double], [1, true], 'this shot\'s pot scores one; the next doubles');
  const miss = step(FELT, gold, pot(), felt(...AWAY, 5));
  assert.deepStrictEqual([miss.double, miss.lives], [true, 2], 'a shot with no pot keeps the flag, and costs a life');
  const two = step(FELT, miss, pot(2, 3), felt(...AWAY, 3));
  assert.deepStrictEqual([two.score, two.double], [5, false], 'the next pot doubles (two balls: four points), then the flag is gone');
  assert.strictEqual(step(FELT, gold, pot(2), felt(0.5, 0.5, 4)).double, true, 'a doubled pot that stops on gold again: the next doubles too');
});

test('Hot Felt: the cue ball stopped on red costs a life; "on" is the centre inside the ring, its edge included', () => {
  const r = start(FELT, 1);
  assert.strictEqual(step(FELT, r, pot(1), felt(1.5, 0.5, 5)).lives, 2, 'on red: a life, though it potted');
  assert.strictEqual(step(FELT, r, pot(), felt(1.5, 0.5)).lives, 1, 'a miss that stops on red: two');
  assert.deepStrictEqual([1.625, 1.626].map(x => step(FELT, r, pot(1), felt(x, 0.5, 5)).lives), [2, 3], 'the centre on the edge is on; a millimetre past it is off');
  assert.deepStrictEqual([0.625, 0.626].map(x => step(FELT, r, pot(1), felt(x, 0.5, 5)).double), [true, false], 'gold\'s edge the same');
  const scratch = step(FELT, r, shot([{ id: 1, pocket: 0 }, { id: 0, pocket: 1 }]), [{ on: false, x: 1.5, y: 0.5 }, ...felt(0, 0, 5).slice(1)]);
  assert.deepStrictEqual([scratch.lives, scratch.score], [2, 0], 'a scratch stops on nothing: the foul\'s life only');
});

test('Hot Felt: a miss that stops on red at one life leaves none, not less; onRing says where the cue ball stopped', () => {
  const one = { ...start(FELT, 1), lives: 1 }, last = step(FELT, one, pot(), felt(1.5, 0.5));
  assert.deepStrictEqual([last.lives, last.done], [0, 'fail'], 'two lives due, one left: none left, and the try is over');
  assert.deepStrictEqual(['red', 'gold'].map(t => onRing(FELT.marks, { on: true, x: 1.5, y: 0.5 }, t)), [true, false], 'the host reads red from the table, as step does');
  assert.strictEqual(onRing(FELT.marks, { on: false, x: 1.5, y: 0.5 }, 'red'), false, 'a cue ball off the table is on no ring');
});

test('Hot Felt: the same seed and shots give the same score; stars follow career.stars.meaning.arcade', () => {
  const play = () => [[pot(1), felt(0.5, 0.5, 5)], [pot(2), felt(0.5, 0.5, 4)], [pot(3), felt(0.5, 0.5, 3)], [pot(4), felt(0.5, 0.5, 2)], [pot(5), felt(0.5, 0.5, 1)], [pot(6), felt(...AWAY, 0)]]
    .reduce((r, [rec, b]) => step(FELT, r, rec, b), start(FELT, 4));
  assert.deepStrictEqual(play(), play());
  assert.deepStrictEqual([play().score, play().done, runStars(FELT, play())], [11, 'pass', 7], 'one, then five doubled: 11, no life lost');
});

// Bank the Run (arcade): fifteen balls, three misses. The kth pot of a run adds k to it; Bank moves the run into the score;
// a miss loses the run and a life.
const BANK = { kind: 'run', table: { rack: 15 }, rule: 'bank', lives: 3, marks: [], targets: [30, 30, 45] };
const fifteen = on => [{ on: true }, ...Array.from({ length: 15 }, (_, i) => ({ on: i < on }))];
test('Bank the Run: each pot adds to the run, the kth pot k; Bank moves the run into the score', () => {
  const three = [pot(1), pot(2, 3)].reduce((r, rec, i) => step(BANK, r, rec, fifteen(14 - 2 * i)), start(BANK, 1));
  assert.deepStrictEqual([three.score, three.streak], [0, 3], 'three pots: a run of three, nothing banked yet');
  const banked = bank(three);
  assert.deepStrictEqual([banked.score, banked.streak], [6, 0], 'banked: 1 + 2 + 3');
  assert.strictEqual(bank(banked), banked, 'no run: Bank does nothing');
});

test('Bank the Run: a miss loses the run and a life; a banked run cannot be lost', () => {
  const run = step(BANK, start(BANK, 1), pot(1, 2), fifteen(13)), lost = step(BANK, run, pot(), fifteen(13));
  assert.deepStrictEqual([lost.score, lost.streak, lost.lives], [0, 0, 2], 'the run of two is lost, and a miss');
  const kept = step(BANK, bank(run), pot(), fifteen(13));
  assert.deepStrictEqual([kept.score, kept.lives], [3, 2], 'banked first: the miss costs a life, not the score');
  const foul = step(BANK, run, shot([{ id: 3, pocket: 0 }, { id: 0, pocket: 1 }]), fifteen(12));
  assert.deepStrictEqual([foul.score, foul.streak, foul.lives], [0, 0, 2], 'a scratch is a miss, its pot no part of the run');
  const out = [pot(), pot()].reduce((r, rec) => step(BANK, r, rec, fifteen(13)), bank(step(BANK, kept, pot(3), fifteen(12))));
  assert.deepStrictEqual([out.done, out.score], ['fail', 4], 'the misses gone: the try is over with the banked score');
  assert.strictEqual(bank({ ...run, done: 'pass' }).score, 0, 'a try that is over banks nothing');
});

test('Bank the Run: the table cleared banks the run; the Result key banks it too; same seed and shots, same score', () => {
  const clear = Array.from({ length: 15 }, (_, i) => pot(i + 1)).reduce((r, rec, i) => step(BANK, r, rec, fifteen(14 - i)), start(BANK, 1));
  assert.deepStrictEqual([clear.score, clear.streak, clear.done, runStars(BANK, clear)], [120, 0, 'pass', 7], 'fifteen in one run: 120, nothing left to risk');
  const eight = Array.from({ length: 8 }, (_, i) => pot(i + 1)).reduce((r, rec, i) => step(BANK, r, rec, fifteen(14 - i)), start(BANK, 1));
  assert.deepStrictEqual([end(BANK, eight).done, end(BANK, eight).score], ['pass', 36], 'at the target with the run banked: a pass');
  const play = () => [pot(1), pot(), pot(2, 3)].reduce((r, rec, i) => step(BANK, r, rec, fifteen(14 - i)), start(BANK, 5));
  assert.deepStrictEqual(play(), play());
});

// Hazard Balls (arcade): the listed balls are hazards. The cue ball touching one costs a life; one potted costs two; a
// shot with no other ball potted costs a life, as every arcade stage's. The worst of these counts, once a shot.
const HAZ = { kind: 'run', table: { rack: 9 }, rule: 'hazard', lives: 3, marks: [3, 6, 9].map(id => ({ t: 'ball', id, tone: 'grey' })), targets: [5, 5, 6] };
// touch = the balls the cue ball hit, in order (the host's, from the frames: useGameLoop.ts); on = the balls on before the shot.
const hz = (pots, touch, on = [1, 2, 3, 4, 5, 6, 7, 8, 9]) => [{ pots: pots.map(id => ({ id, pocket: 0 })), off: [], first: touch[0] ?? -1, touch }, [{ on: true }, ...[1, 2, 3, 4, 5, 6, 7, 8, 9].map(id => ({ on: on.includes(id) && !pots.includes(id) }))]];
const haz = (...shots) => shots.reduce((r, [rec, b]) => step(HAZ, r, rec, b), start(HAZ, 1));
test('Hazard Balls: a pot scores one; the cue ball touching a hazard costs a life, potting one costs two', () => {
  assert.deepStrictEqual([haz(hz([1], [1])).score, haz(hz([1], [1])).lives], [1, 3], 'a clean pot');
  assert.deepStrictEqual([haz(hz([1], [3, 1])).score, haz(hz([1], [3, 1])).lives], [1, 2], 'the cue ball touched the 3 on the way: a life, the pot still scores');
  assert.deepStrictEqual([haz(hz([1], [1, 6])).lives, haz(hz([2], [2, 3])).lives], [2, 2], 'a touch after the first hit counts too');
  assert.deepStrictEqual([haz(hz([1, 3], [1])).score, haz(hz([1, 3], [1])).lives], [1, 1], 'a hazard potted: two, and it scores nothing');
  assert.deepStrictEqual([haz(hz([3], [3])).lives, haz(hz([3, 6], [1])).lives], [1, 0], 'touched and potted: the two alone; two potted: four, to none left');
  assert.strictEqual(haz(hz([], [1])).lives, 2, 'no pot: a life');
  assert.strictEqual(haz(hz([], [3])).lives, 2, 'no pot and a touch: one life, not two');
});

test('Hazard Balls: a hazard hit by an object ball costs nothing; the run ends with the other balls gone', () => {
  // ids = the ball id at each place in the engine's table (the cue ball's 0); the 1 at place 1 knocks the 3 at place 2
  const ids = [0, 1, 3], knock = touches([{ t: 'bb', a: 0, b: 1 }, { t: 'rail', a: 1 }, { t: 'bb', a: 1, b: 2 }], ids);
  assert.deepStrictEqual(knock, [1], 'the 1 knocked the 3: the cue ball touched only the 1');
  assert.strictEqual(haz(hz([1], knock)).lives, 3, 'so the 3 costs nothing');
  assert.deepStrictEqual(touches([{ t: 'bb', a: 2, b: 0 }, { t: 'pocket', a: 0 }], ids), [3], 'a pair with the cue ball second: still the cue ball\'s touch');
  const all = haz(hz([1, 2], [1]), hz([4, 5], [4], [3, 4, 5, 6, 7, 8, 9]), hz([7, 8], [7], [3, 6, 7, 8, 9]));
  assert.deepStrictEqual([all.score, all.done, runStars(HAZ, all)], [6, 'pass', 7], 'the hazards are left on the table: it is over, no life lost');
  assert.deepStrictEqual(haz(hz([1], [3]), hz([], [1])), haz(hz([1], [3]), hz([], [1])), 'the same seed and shots: the same run');
  assert.strictEqual(haz(hz([3], [3]), hz([], [1])).done, 'fail', 'the lives gone: a fail');
});

test('Hazard Balls: greys says what the shot did to the grey balls, for the banner, whatever the lives left', () => {
  const marks = start(HAZ, 1).marks, g = (pots, touch) => { const { in: n, touch: t } = greys(marks, hz(pots, touch)[0]); return [n, t]; };
  assert.deepStrictEqual([g([1, 3], [1]), g([3], [1]), g([3, 6], [1])], [[1, false], [1, false], [2, false]], 'the greys potted');
  assert.deepStrictEqual([g([1], [3, 1]), g([], [3]), g([1], [1])], [[0, true], [0, true], [0, false]], 'the cue ball touched a grey, or did not');
});

// One Shot (arcade): set layouts; one shot must pot the listed count (the host's verdict, made); a miss is retried free on
// the same layout. The score is the layouts solved; star 3 wants each solved on its first try.
const ONE = { kind: 'run', table: { layouts: ['o1', 'o2', 'o3'] }, rule: 'oneshot', marks: [], targets: [2, 3, 3] };
const tries = makes => makes.reduce((r, m) => step(ONE, r, { pots: [], off: [], made: m }, one), start(ONE, 1));
test('One Shot: a miss is retried free on the same layout; a make moves to the next', () => {
  const miss = tries([false]);
  assert.deepStrictEqual([miss.score, miss.shots, miss.done, layoutAt(ONE, miss)], [0, 1, null, 0], 'a miss: no score, no life, the same layout again');
  const made = tries([false, true]);
  assert.deepStrictEqual([made.score, layoutAt(ONE, made)], [1, 1], 'solved on the retry: the next layout');
  assert.strictEqual(layoutAt(GATES, step(GATES, start(GATES, 1), { pots: [], off: [], made: false }, one)), 1, 'a gate shot is tried once: the next either way');
});

test('One Shot: the try is over with every layout solved; stars at 2, at 3, and at 3 each on its first try', () => {
  const all = tries([true, false, false, true, true]);
  assert.deepStrictEqual([all.done, all.score, runStars(ONE, all)], ['pass', 3, 3], 'three solved, one with retries: two stars');
  assert.deepStrictEqual([tries([true, true, true]).done, runStars(ONE, tries([true, true, true]))], ['pass', 7], 'three first tries: all three');
  const two = tries(Array(50).fill(false).concat([true, true]));
  assert.deepStrictEqual([two.done, runStars(ONE, end(ONE, two))], [null, 1], 'free retries never end the try; two solved, ended by the Result key: the pass');
  assert.deepStrictEqual(tries([false, true, true]), tries([false, true, true]), 'the same shots: the same run');
});

// High Run (solo): fifteen balls, each shot called (a pocket). A shot whose every pot is in the called pocket adds them
// to the run; a pot anywhere else (or no call) ends the run and adds nothing; a miss or a foul ends it and costs a miss.
// The score is the longest run.
const HIGH = { kind: 'run', table: { rack: 15 }, rule: 'high', lives: 3, marks: [], targets: [6, 8, 10] };
// A called shot: pots in pockets, call = the pocket called (-1 none); left = the balls left on the table after it.
const hi = (pots, call, left) => [{ first: pots[0]?.[0] ?? 1, pots: pots.map(([id, pocket]) => ({ id, pocket })), off: [], call }, fifteen(left)];
const high = (...shots) => shots.reduce((r, [rec, b]) => step(HIGH, r, rec, b), start(HIGH, 1));
test('High Run: a pot in the called pocket adds to the run; the score is the longest run', () => {
  const two = high(hi([[1, 2]], 2, 14), hi([[2, 4], [3, 4]], 4, 12));
  assert.deepStrictEqual([two.streak, two.score, two.lives], [3, 3, 3], 'one, then two in the called pocket: a run of three');
  const after = high(hi([[1, 2]], 2, 14), hi([[2, 4], [3, 4]], 4, 12), hi([], 1, 12), hi([[4, 0]], 0, 11));
  assert.deepStrictEqual([after.streak, after.score, after.lives], [1, 3, 2], 'a miss ends the run and costs a miss; the next run starts at one, the best stays three');
});

test('High Run: an uncalled pot ends the run and does not count; it costs no miss', () => {
  const r = high(hi([[1, 2]], 2, 14), hi([[2, 2]], 2, 13));
  const other = step(HIGH, r, ...hi([[3, 5]], 2, 12));
  assert.deepStrictEqual([other.streak, other.score, other.lives], [0, 2, 3], 'a pot in another pocket: the run is over, nothing added');
  const mixed = step(HIGH, r, ...hi([[3, 2], [4, 1]], 2, 11));
  assert.deepStrictEqual([mixed.streak, mixed.score], [0, 2], 'one in the called pocket and one not: the run is over, neither counts');
  const none = step(HIGH, start(HIGH, 1), ...hi([[1, 2]], -1, 14));
  assert.deepStrictEqual([none.streak, none.score], [0, 0], 'no call: no pot counts');
});

test('High Run: a foul ends the run and costs a miss, its pots no part of it; over at no misses left or the table clear', () => {
  const r = high(hi([[1, 2]], 2, 14));
  const scratch = step(HIGH, r, { first: 2, pots: [{ id: 2, pocket: 2 }, { id: 0, pocket: 3 }], off: [], call: 2 }, fifteen(13));
  assert.deepStrictEqual([scratch.streak, scratch.score, scratch.lives], [0, 1, 2], 'a scratch: the run over, a miss');
  const out = high(hi([], 1, 15), hi([], 1, 15), hi([], 1, 15));
  assert.deepStrictEqual([out.done, out.lives], ['fail', 0], 'three misses: a fail');
  const all = Array.from({ length: 15 }, (_, i) => hi([[i + 1, 0]], 0, 14 - i));
  assert.deepStrictEqual([high(...all).done, high(...all).score, runStars(HIGH, high(...all))], ['pass', 15, 7], 'fifteen in a row: the table clear');
});

test('High Run: stars by the score alone (career.stars.meaning.solo), the misses not asked; the same seed and shots, the same run', () => {
  // a run of n, then misses to the end of the try
  const best = n => high(...Array.from({ length: n }, (_, i) => hi([[i + 1, 0]], 0, 14 - i)), hi([], 1, 15 - n), hi([], 1, 15 - n), hi([], 1, 15 - n));
  assert.deepStrictEqual([5, 6, 8, 10].map(n => runStars(HIGH, best(n))), [0, 1, 3, 7], 'a run of 6 passes, 8 and 10 the stars, with every miss spent');
  assert.deepStrictEqual(best(7), best(7));
});

// Six for Six (arcade, a count: fewer is better): six balls, one in each pocket. A pocket closes once a ball goes in;
// a ball into a closed pocket, or two into one pocket on one shot, fails the try. Twelve shots; a foul counts two.
const SIX = { kind: 'run', table: { rack: 6 }, rule: 'six', marks: [], targets: [12, 11, 8] };
const six = on => [{ on: true }, ...Array.from({ length: 6 }, (_, i) => ({ on: i < on }))];
// shots = each shot's pots as [id, pocket]; the balls go down in id order.
const sixes = shots => { let down = 0; return shots.reduce((r, p) => { down += p.filter(([id]) => id).length; return step(SIX, r, { first: 1, pots: p.map(([id, pocket]) => ({ id, pocket })), off: [] }, six(6 - down)); }, start(SIX, 1)); };
const shutOf = r => r.marks.filter(m => m.t === 'pocket' && m.closed).map(m => m.pocket).sort();
test('Six for Six: a pocket closes once a ball goes in it; one in each of the six clears it, a shot a ball', () => {
  const two = sixes([[[1, 0]], [], [[2, 3]]]);
  assert.deepStrictEqual([two.score, shutOf(two), two.done], [3, [0, 3], null], 'three shots, two pockets closed');
  const all = sixes([0, 1, 2, 3, 4, 5].map(k => [[k + 1, k]]));
  assert.deepStrictEqual([all.done, all.score, runStars(SIX, all)], ['pass', 6, 7], 'six shots, six pockets: all three stars');
  const two1 = sixes([[[1, 0], [2, 1]]]);
  assert.deepStrictEqual([shutOf(two1), two1.done], [[0, 1], null], 'two balls in two open pockets on one shot: both close');
});

test('Six for Six: a ball into a closed pocket, or two into one pocket on one shot, fails the try', () => {
  assert.strictEqual(sixes([[[1, 0]], [[2, 0]]]).done, 'fail', 'the second ball into the closed pocket');
  assert.strictEqual(sixes([[[1, 0], [2, 0]]]).done, 'fail', 'two into one open pocket on one shot');
  assert.strictEqual(sixes([[[1, 0]], [[2, 0], [0, 1]]]).done, 'fail', 'a ball into a closed pocket on a scratch: a fail all the same');
});

test('Six for Six: a scratch costs a shot more; twelve shots and a ball left fail; no Result key', () => {
  const s = sixes([[[1, 0], [0, 4]]]);
  assert.deepStrictEqual([s.score, s.shots, shutOf(s)], [2, 1, [0]], 'a scratch: two on the count, and the ball it potted still closes its pocket');
  assert.deepStrictEqual([sixes(Array(12).fill([])).done, sixes(Array(11).fill([])).done], ['fail', null], 'out of shots with balls left: a fail; one shot left: it goes on');
  const late = sixes([...Array(6).fill([]), ...[0, 1, 2, 3, 4, 5].map(k => [[k + 1, k]])]);
  assert.deepStrictEqual([late.done, late.score, runStars(SIX, late)], ['pass', 12, 1], 'cleared on the twelfth: the pass alone');
  const bits = n => runStars(SIX, sixes([...Array(n - 6).fill([]), ...[0, 1, 2, 3, 4, 5].map(k => [[k + 1, k]])]));
  assert.deepStrictEqual([11, 9, 8].map(bits), [3, 3, 7], 'a shot left: star 2; in 8: star 3');
  const mid = sixes([[[1, 0]]]);
  assert.deepStrictEqual(sixes([[[1, 0]], [], [[2, 5]]]), sixes([[[1, 0]], [], [[2, 5]]]), 'the same shots: the same run');
  assert.strictEqual(end(SIX, mid), mid, 'fewer is better: never ended early by the Result key');
});

// Golden Ball (arcade): seven balls, one gold (a ball mark). Each pot scores one; the gold scores five when it goes
// last: alone on the table before the shot. Three lives: a miss or a foul costs one.
const GOLD = { kind: 'run', table: { rack: 7 }, rule: 'gold', lives: 3, marks: [{ t: 'ball', id: 4, tone: 'gold' }], targets: [7, 7, 11] };
const seven = on => [{ on: true }, ...[1, 2, 3, 4, 5, 6, 7].map(id => ({ on: on.includes(id) }))];
// shots = each shot's pots (ids); the balls not yet potted stay on.
const golds = (...shots) => { let on = [1, 2, 3, 4, 5, 6, 7]; return shots.reduce((r, ids) => { on = on.filter(id => !ids.includes(id)); return step(GOLD, r, pot(...ids), seven(on)); }, start(GOLD, 1)); };
test('Golden Ball: a pot scores one; the gold scores five only when it goes last', () => {
  assert.deepStrictEqual([golds([1]).score, golds([4]).score], [1, 1], 'an ordinary ball, and the gold potted early: one each');
  const last = golds([1, 2], [3, 5], [6, 7], [4]);
  assert.deepStrictEqual([last.score, last.done, runStars(GOLD, last)], [11, 'pass', 7], 'the gold alone, potted last: five, eleven in all');
  const early = golds([4], [1, 2, 3], [5, 6, 7]);
  assert.deepStrictEqual([early.score, early.done, runStars(GOLD, early)], [7, 'pass', 3], 'the gold early: the pass with a life left, no third star');
  assert.strictEqual(golds([1, 2, 3], [5, 6], [4, 7]).score, 7, 'the gold with the last other ball on one shot: not last, one');
  const jumped = step(GOLD, golds([1, 2, 3], [5, 6]), { ...pot(4), off: [7] }, seven([]));
  assert.deepStrictEqual([jumped.score, jumped.done], [6, 'fail'], 'the gold as the last other ball leaves the table: not last, one (review 326 r1 #1)');
});

test('Golden Ball: a miss or a foul costs a life, a foul\'s pots score nothing; lives stop at none', () => {
  const miss = golds([]);
  assert.deepStrictEqual([miss.lives, miss.score], [2, 0], 'a miss: a life');
  const scratch = step(GOLD, start(GOLD, 1), shot([{ id: 1, pocket: 0 }, { id: 0, pocket: 1 }]), seven([2, 3, 4, 5, 6, 7]));
  assert.deepStrictEqual([scratch.lives, scratch.score], [2, 0], 'a scratch: a life, its pot nothing');
  const out = golds([], [], []);
  assert.deepStrictEqual([out.lives, out.done], [0, 'fail'], 'three misses: none left, a fail');
  assert.deepStrictEqual(golds([1], [], [4]), golds([1], [], [4]), 'the same seed and shots: the same run');
});

test('the break of a tight rack: each rack of The Ghost, the first shot of Three-Ball, never a table laid loose', () => {
  const at = shots => breaks(GHOST, ghost(shots)), three = { kind: 'run', table: { rack: 3, racked: true }, rule: 'count', marks: [], targets: [7, 6, 5] };
  assert.deepStrictEqual([at([]), at([[pot(), 4]]), at([[pot(), 4], [pot(1), 3]]), at([[pot(), 4], [pot(), 4]])], [true, false, false, true], 'The Ghost: the start, after a break, on a run, the next rack');
  assert.deepStrictEqual([breaks(three, start(three, 1)), breaks(three, step(three, start(three, 1), pot(), rack4(3))), breaks(PLAY, start(PLAY, 1))], [true, false, false], 'Three-Ball once, Lit Pocket never');
});
// Ghost with a Safety (solo): The Ghost (rack and racks stage data), plus a safety: after the break, a shot with no pot
// and no foul that leaves the cue ball hidden from the lowest ball (hid: the host's rules.ts hooked() on the table at
// rest, with a 9-ball state) gives the ball in hand, and the rack goes on.
const SAFE = { kind: 'run', table: { rack: 4, racked: true, racks: 2, safety: true }, rule: 'ghost', marks: [], targets: [5, 7, 8] };
const safe = shots => shots.reduce((r, [rec, on]) => step(SAFE, r, rec, rack4(on)), start(SAFE, 1));
const hid = (rec, h = true) => ({ ...rec, hid: h });
test('Ghost with a Safety: a dry shot that hides the cue ball keeps the rack, with the ball in hand', () => {
  const r = safe([[pot(1), 3], [hid(pot(), true), 3]]);
  assert.deepStrictEqual([r.rack, r.brk, r.score, r.shots, safety(SAFE, safe([[pot(1), 3]]), hid(pot()))], [0, false, 1, 2, true], 'the safety: the rack goes on, a shot played');
  const on = safe([[pot(1), 3], [hid(pot()), 3], [pot(2), 2]]);
  assert.deepStrictEqual([on.score, on.rack], [2, 0], 'the shot after the safety pots: the run goes on');
  assert.deepStrictEqual([safe([[pot(1), 3], [hid(pot(), false), 3]]).rack], [1], 'a miss that leaves a ball in view: the rack is over');
});

test('Ghost with a Safety: a foul is never a safety; nor a break, nor a pot; nor a safety on The Ghost', () => {
  const brk = safe([[pot(1), 3]]);
  const scratch = step(SAFE, brk, hid(shot([{ id: 0, pocket: 1 }], 2)), rack4(3));
  assert.deepStrictEqual([scratch.rack, safety(SAFE, brk, hid(shot([{ id: 0, pocket: 1 }], 2)))], [1, false], 'a scratch, hidden or not: the rack is over');
  assert.strictEqual(step(SAFE, brk, hid({ first: -1, pots: [], off: [] }), rack4(3)).rack, 1, 'no ball hit: a foul, the rack over');
  assert.strictEqual(step(SAFE, brk, hid({ first: 2, pots: [], off: [0] }), rack4(3)).rack, 1, 'the cue ball off the table: a foul');
  assert.strictEqual(safety(SAFE, start(SAFE, 1), hid(pot())), false, 'the break gives the ball in hand anyway: no safety');
  assert.strictEqual(safety(SAFE, brk, hid(pot(2))), false, 'a pot is no safety: the run goes on as it is');
  assert.deepStrictEqual([step(GHOST, brk, hid(pot()), rack4(3)).rack, safety(GHOST, brk, hid(pot()))], [1, false], 'The Ghost has no safety: a miss ends the rack, hidden or not');
});

// The host's hide test (useCareerRun.ts hid): hooked() with a 9-ball state of the balls on, so the lowest is the ball to
// hide. With 1 to 7 all legal on the run table's 8-ball state the nearest ball is always in view (QA 326 D1).
test('Ghost with a Safety: a ball between the cue ball and the lowest hides it; the run table\'s own state never can', () => {
  const at = (x, y, on = true) => ({ x, y, vx: 0, vy: 0, wx: 0, wy: 0, wz: 0, on }), ids = [0, 1, 2, 3];
  const B = [at(0.5, 0.5), at(0.8, 0.5), at(0.6, 0.5), at(0.5, 0.9)]; // the 2 between the cue ball and the 1; the 3 in view
  const nine = B => ({ ...newGame(8, 0, false), phase: 'play', hand: false, game: 9, balls: ids.filter((id, i) => id && B[i].on) });
  assert.strictEqual(hooked(B, ids, nine(B)), true, 'the 1 is hidden: a safety');
  assert.strictEqual(hooked(B, ids, { ...newGame(8, 0, false), phase: 'play', hand: false, balls: [1, 2, 3] }), false, 'every ball legal: the 2 is in view');
  assert.strictEqual(hooked([B[0], B[1], at(0.6, 0.5, false), B[3]], ids, nine(B)), false, 'nothing between: the 1 is in view');
  const off = [B[0], at(0.8, 0.5, false), B[2], at(0.7, 0.5)]; // the 1 potted: the 2 is the lowest, in view
  assert.strictEqual(hooked(off, ids, nine(off)), false, 'the lowest follows the table');
});

test('Ghost with a Safety: the same seed and shots give the same score; stars as The Ghost\'s', () => {
  const shots = [[pot(1, 2), 2], [hid(pot()), 2], [pot(3, 4), 0], [pot(1), 3], [pot(), 3]];
  assert.deepStrictEqual(safe(shots), safe(shots));
  assert.deepStrictEqual([safe(shots).score, safe(shots).done, runStars(SAFE, safe(shots))], [5, 'pass', 1], 'five over two racks, a safety between: the pass');
});

// Run It Up (arcade): fifteen balls, sixteen shots, no lives. The next pot pays 1 + the pots in a row before it; the
// lowest-numbered ball on the table pays double. bonus() is what the HUD shows before a shot, and what step pays.
const UP = { kind: 'run', table: { rack: 15, shots: 16 }, rule: 'runup', marks: [], targets: [25, 40, 60] };
// shots = each shot's pots (ids); the balls not yet potted stay on.
const ups = (...shots) => { let on = Array.from({ length: 15 }, (_, i) => i + 1); return shots.reduce((r, ids) => { on = on.filter(id => !ids.includes(id)); return step(UP, r, pot(...ids), [{ on: true }, ...Array.from({ length: 15 }, (_, i) => ({ on: on.includes(i + 1) }))]); }, start(UP, 1)); };
test('Run It Up: pots in a row pay more, the lowest ball on the table double', () => {
  assert.deepStrictEqual(bonus(start(UP, 1)), { next: 1, low: 1 }, 'a new try: the next pot pays one, the 1 doubles');
  assert.deepStrictEqual([ups([5]).score, ups([5], [6]).score, ups([5], [6], [7]).score], [1, 3, 6], 'not the lowest: 1, then 2, then 3');
  assert.deepStrictEqual([ups([1]).score, ups([5], [1]).score], [2, 5], 'the lowest: double (1 x 2; then 2 x 2)');
  assert.deepStrictEqual([ups([5], [], [6]).score, ups([5], [], [6]).streak], [2, 1], 'a miss ends the row: the next pays one again');
  assert.deepStrictEqual(bonus(ups([1], [2])), { next: 3, low: 3 }, 'the 1 and 2 down: the 3 is the lowest');
  assert.strictEqual(ups([5, 1]).score, 1 + 2 * 2, 'two on one shot: the first pays the bonus, the second one more, the lowest doubled');
});

test('Run It Up: the bonus shown before each shot is the bonus paid for it', () => {
  const shots = [[2], [1], [3], [], [7], [4], [5, 6], [], [8]];
  let r = start(UP, 1), on = Array.from({ length: 15 }, (_, i) => i + 1);
  for (const ids of shots) {
    const shown = bonus(r), paid = ids.reduce((a, id, k) => a + (shown.next + k) * (id === shown.low ? 2 : 1), 0);
    on = on.filter(id => !ids.includes(id));
    const n = step(UP, r, pot(...ids), [{ on: true }, ...Array.from({ length: 15 }, (_, i) => ({ on: on.includes(i + 1) }))]);
    assert.strictEqual(n.score - r.score, paid, `shot ${ids}: shown ${JSON.stringify(shown)}`);
    r = n;
  }
  assert.strictEqual(r.score, 1 + 4 + 6 + 1 + 4 + (6 + 4) + 2, 'the sum, by hand: 1, 2x2, 3x2, a miss, 1, 2x2, 3x2 and 4, a miss, 1x2');
});

test('Run It Up: a foul pays nothing and ends the row; sixteen shots or the table clear end the try; same shots, same run', () => {
  const r = ups([5]), foul = step(UP, r, shot([{ id: 6, pocket: 0 }, { id: 0, pocket: 1 }]), fifteen(13));
  assert.deepStrictEqual([foul.score, foul.streak], [1, 0], 'a scratch: its pot pays nothing');
  const sixteen = ups(...Array(15).fill([]), []);
  assert.deepStrictEqual([ups(...Array(15).fill([])).done, sixteen.done], [null, 'fail'], 'the sixteenth shot ends it');
  const all = ups(...Array.from({ length: 15 }, (_, i) => [i + 1]));
  assert.deepStrictEqual([all.done, all.score, runStars(UP, all)], ['pass', 240, 7], 'fifteen in a row, each the lowest: 2 x (1 + ... + 15)');
  assert.deepStrictEqual(ups([3], [1, 2], []), ups([3], [1, 2], []));
});

// Fuse Balls (arcade): six balls, each with a fuse in shots (its ball mark). Each shot, potted or not, every ball still
// on the table loses one; a ball at none costs a life and comes off (burnt: the host takes it off). A pot scores one;
// a miss costs nothing, a foul a life. Three lives.
const FUSE = { kind: 'run', table: { rack: 6 }, rule: 'fuse', lives: 3, marks: [2, 3, 4, 5, 6, 7].map((fuse, i) => ({ t: 'ball', id: i + 1, fuse })), targets: [4, 4, 6] };
const fuseOf = r => Object.fromEntries(r.marks.filter(m => m.fuse !== undefined).map(m => [m.id, m.fuse]));
// shots = each shot's pots (ids); the balls not potted and not burnt stay on.
const fuses = (...shots) => { let r = start(FUSE, 1), gone = []; for (const ids of shots) { gone.push(...ids); const b = [{ on: true }, ...[1, 2, 3, 4, 5, 6].map(id => ({ on: !gone.includes(id) }))]; gone.push(...burnt(r.marks, b)); r = step(FUSE, r, pot(...ids), b); } return r; };
test('Fuse Balls: every ball on the table loses a fuse each shot, potted or not; a pot scores one', () => {
  const one = fuses([1]);
  assert.deepStrictEqual([one.score, one.lives, fuseOf(one)], [1, 3, { 2: 2, 3: 3, 4: 4, 5: 5, 6: 6 }], 'the 1 potted: its fuse gone with it, the others one less');
  const miss = fuses([]);
  assert.deepStrictEqual([miss.lives, fuseOf(miss)], [3, { 1: 1, 2: 2, 3: 3, 4: 4, 5: 5, 6: 6 }], 'a miss costs no life; the fuses fall all the same');
});

test('Fuse Balls: a ball whose fuse reaches none costs a life and comes off the table', () => {
  const b = [{ on: true }, ...[1, 2, 3, 4, 5, 6].map(() => ({ on: true }))], once = step(FUSE, start(FUSE, 1), pot(), b);
  assert.deepStrictEqual([burnt(start(FUSE, 1).marks, b), burnt(once.marks, b)], [[], [1]], 'the 1 (fuse 2) burns on the second shot');
  const two = fuses([], []);
  assert.deepStrictEqual([two.lives, fuseOf(two)[1], two.done], [2, undefined, null], 'its life lost, its mark gone');
  const late = fuses([], [], [], [], [], []);
  assert.deepStrictEqual([late.lives, late.done, late.score], [0, 'fail', 0], 'the 1, 2 and 3 burnt: no lives, a fail');
  const scratch = step(FUSE, start(FUSE, 1), shot([{ id: 1, pocket: 0 }, { id: 0, pocket: 2 }]), [{ on: false }, { on: false }, ...[2, 3, 4, 5, 6].map(() => ({ on: true }))]);
  assert.deepStrictEqual([scratch.lives, scratch.score], [2, 0], 'a foul: a life, and its pot scores nothing');
  assert.strictEqual(step(FUSE, { ...start(FUSE, 1), lives: 1 }, shot([{ id: 0, pocket: 2 }]), b.map((x, i) => ({ on: i > 0 }))).lives, 0, 'never under none');
});

test('Fuse Balls: the try ends with the table empty; the fuses are stage data; the same seed and shots, the same run', () => {
  const all = fuses([1], [2], [3], [4], [5], [6]);
  assert.deepStrictEqual([all.done, all.score, runStars(FUSE, all)], ['pass', 6, 7], 'each in time: all six, no life lost');
  const lost = fuses([], [], [2], [3, 4], [5, 6]);
  assert.deepStrictEqual([lost.done, lost.score, lost.lives, runStars(FUSE, lost)], ['pass', 5, 2, 3], 'the 1 burnt: five and a life left');
  const long = { ...FUSE, marks: FUSE.marks.map(m => ({ ...m, fuse: 9 })) };
  assert.strictEqual(Array(4).fill(0).reduce(r => step(long, r, pot(), [{ on: true }, ...[1, 2, 3, 4, 5, 6].map(() => ({ on: true }))]), start(long, 1)).lives, 3, 'longer fuses: four misses burn nothing');
  assert.deepStrictEqual(fuses([], [2], []), fuses([], [2], []));
  const end1 = fuses([2], [3, 4, 5, 6]);
  assert.deepStrictEqual([end1.done, end1.score, end1.lives], ['pass', 5, 2], 'the last ball burns out: the table is empty, the try over');
  assert.deepStrictEqual(golden(FUSE.marks), [], 'a fuse ball is no gold ball');
});

test('a failed try says why: the target for a score, the balls left or the shots over for a count, a pocket used twice', () => {
  const runs = STAGES.flat().filter(s => s.play.kind === 'run');
  for (const { name, play } of runs) if (!fewer(play)) assert.equal(missed(play, { score: play.targets[0] - 1 }, 2), `You needed ${play.targets[0]}${play.rule === 'high' ? ' in a row' : ''}.`, name);
  const say = (rule, score, left) => missed(runs.find(s => s.play.rule === rule).play, { score }, left);
  assert.deepEqual([say('count', 7, 2), say('count', 8, 1), say('count', 8, 0)], ['2 balls left.', '1 ball left.', 'The limit is 7 shots.']);
  assert.deepEqual([say('six', 12, 3), say('six', 13, 0), say('six', 4, 2), say('six', 12, 0)], ['3 balls left.', 'The limit is 12 shots.', 'One pocket took two balls.', 'One pocket took two balls.']);
});
