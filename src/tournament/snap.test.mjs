// Run: npm test. The saved tournament match (src/tournament/snap.ts): what fits, and that a saved shot plays out the
// same after the save is written and read back, which is what resuming a match after a relaunch relies on.
import assert from 'node:assert';
import test from 'node:test';
import { step, strike } from '../physics/engine.ts';
import { judge, newRec, record } from '../rules/rules.ts';
import { think } from '../ai/turn.ts';
import { fits } from './snap.ts';
import { calm, mood, moodOf } from '../career/mood.ts';
import { fresh, memoOf } from '../career/sheet.ts';
import { snapshot } from './fixtures.mjs';

const play = (s) => { const B = s.B.map((b) => ({ ...b })); strike(B[0], s.shot); for (let k = 0; k < 60000 && step(B); k++); return B; };

test('a saved shot plays out the same after the save is written and read back', () => {
  for (const game of [8, 9]) { const s = snapshot(game); assert.deepStrictEqual(play(JSON.parse(JSON.stringify(s))), play(s)); }
});
test('a snapshot fits only its own game, version and shape', () => {
  const s = JSON.parse(JSON.stringify(snapshot(8)));
  assert(fits(s, 8)); assert(!fits(s, 9)); assert(!fits(null, 8));
  for (const bad of [{ ...s, v: 2 }, { ...s, B: s.B.slice(1) }, { ...s, B: [{ ...s.B[0], x: null }, ...s.B.slice(1)] }, { ...s, cue: 'gone' }, { ...s, stats: undefined }, { ...s, rules: { ...s.rules, balls: 3 } },
    { ...s, shot: { ...s.shot, speed: null } }, { ...s, B: [{ ...s.B[0], vx: 'fast' }, ...s.B.slice(1)] }, { ...s, push: 1 }, { ...s, safe: {} },
    { ...s, ledger: { ...s.ledger, shots: { xp: null, coins: 0 } } }, { ...s, B: [...s.B, s.B[1]], ids: [...s.ids, 1] }])
    assert(!fits(bad, 8));
});
test('a snapshot keeps a rule sheet\'s memo beside the table (career/sheet.ts); a bad memo costs only the memo', () => {
  const s = JSON.parse(JSON.stringify(snapshot(8))), memo = { fouls: [1, 0], last: [3, -1] };
  assert(fits({ ...s, memo }, 8)); assert.deepStrictEqual(memoOf(JSON.parse(JSON.stringify({ ...s, memo })).memo), memo);
  for (const bad of [{ fouls: [1], last: [3, -1] }, { fouls: [1, 'x'], last: [3, -1] }, { fouls: [1, 0] }, 7, null, undefined]) {
    assert(fits({ ...s, memo: bad }, 8), JSON.stringify(bad)); assert.deepStrictEqual(memoOf(bad), fresh(), JSON.stringify(bad));
  }
});

test('a match saved after a ruling goes on the same: the next AI move and its shot', () => {
  // Break, rule on it, save as Game does, read back; then the AI thinks and strikes from both copies.
  const s = snapshot(8), r = newRec(), B = s.B.map((b) => ({ ...b })), ev = [];
  strike(B[0], s.shot); for (let k = 0; k < 60000 && (ev.length = 0, step(B, ev)); k++) record(r, ev, B, s.ids);
  const after = { ...s, B, rules: judge(s.rules, r), shot: undefined }, back = JSON.parse(JSON.stringify(after));
  assert(fits(back, 8));
  const next = (x) => { const m = think(x.B.map((b) => ({ ...b })), x.ids, x.rules, 3, x.seed, 0, 'banker', Infinity); return play({ ...x, shot: m.shot }); };
  assert.equal(JSON.stringify(next(back)), JSON.stringify(next(after)), "the same table (JSON writes -0 as 0, which changes nothing)");
});

test('a snapshot keeps a reactive opponent\'s mood beside the table (career/mood.ts); a save from before moods still fits, with a calm mood', () => {
  const s = JSON.parse(JSON.stringify(snapshot(8))), def = { id: 'coaster', lead: 3, under: -0.3, over: 0.5 };
  const m = mood(def, calm(def), { balls: [4, 7], shot: false, again: false, hooked: false });
  const back = JSON.parse(JSON.stringify({ ...s, mood: m }));
  assert(fits(back, 8)); assert.deepStrictEqual(moodOf(def, back.mood), m, 'a relaunch restores it: awake');
  assert(fits(s, 8)); assert.deepStrictEqual(moodOf(def, s.mood), calm(def), 'an old save: calm');
  assert(fits({ ...s, mood: 'x' }, 8), 'a bad mood costs only the mood');
});
