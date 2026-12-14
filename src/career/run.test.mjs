// Run: npm test   (the solo run, SPEC "E2": one pure step per shot, from the engine's shot record)
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { end, lay, runStars, start, step } from './run.ts';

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
