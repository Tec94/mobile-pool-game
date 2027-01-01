// Run: npm test   (what the ring at the pocket says as a ball drops: tone.ts)
import assert from 'node:assert';
import { test } from 'node:test';
import { ruled } from '../career/sheet.ts';
import { whatever } from '../progress/tricks.ts';
import { judge, newGame, newRec } from '../rules/rules.ts';
import { goalTone, newlyOwn, potStep, potTone, visitOn } from './tone.ts';

const ALL = Array.from({ length: 15 }, (_, i) => i + 1), NINE = ALL.slice(0, 9);
const at = o => ({ ...newGame(o.game ?? 8), phase: 'play', hand: false, callAll: false, ...o });
const open = at({}), solids = at({ solids: 0 }), eight = at({ solids: 0, balls: [8, 9, 10], call: 2 }), nine = at({ game: 9, balls: NINE });
// pots = [ball, pocket] in the order they fell, two of them in one frame too; the tone of each
const tones = (s, first, balls, { mine = true, push = false, by = judge } = {}) => {
  const pots = balls.map(([id, pocket = 0]) => ({ id, pocket })), r = { ...newRec(), first, railAfter: true, crossed: true, pots };
  return pots.map(p => potTone(s, r, p, mine, (a, b) => by(a, b, push)) ?? 'plain');
};

for (const [name, want, ...x] of [
  ['open table: any ball but the 8', ['good'], open, 3, [[3]]],
  ['open table: the first ball makes the group, a ball of the other group after it is not the shooter\'s', ['good', 'plain', 'good'], open, 3, [[3], [11], [5]]],
  ['groups set: the shooter\'s ball', ['good'], solids, 3, [[3]]],
  ['groups set: the opponent\'s ball', ['plain'], solids, 3, [[11]]],
  ['the opponent\'s ball first, then the shooter\'s', ['plain', 'good'], solids, 3, [[11], [3]]],
  ['the wrong ball was hit first: every drop is bad', ['bad', 'bad'], solids, 11, [[3], [11]]],
  ['on an open table the 8 was hit first', ['bad'], open, 8, [[3]]],
  ['the 8 early', ['bad'], solids, 3, [[8]]],
  ['the 8 early, on an open table', ['bad'], open, 3, [[8]]],
  ['the last ball of the group and the 8 on one shot', ['good', 'bad'], at({ solids: 0, balls: [3, 8, 9], call: 0 }), 3, [[3], [8]]],
  ['on the 8, in the called pocket: the cue ball can still lose it', ['plain'], eight, 8, [[8, 2]]],
  ['on the 8, in another pocket', ['bad'], eight, 8, [[8, 3]]],
  ['on the 8, a ball of the opponent\'s', ['plain'], eight, 8, [[9]]],
  ['the cue ball', ['bad'], solids, 3, [[0]]],
  ['a good pot, then the cue ball: the pot was good when it fell', ['good', 'bad'], solids, 3, [[3], [0]]],
  ['the cue ball, then a ball', ['bad', 'bad'], solids, 3, [[0], [3]]],
  ['the 8, then the cue ball', ['plain', 'bad'], eight, 8, [[8, 2], [0]]],
  ['every pot called: in the called pocket, in another', ['good', 'plain'], at({ solids: 0, callAll: true, call: 2 }), 3, [[3, 2], [4, 1]]],
  ['every pot called, open table: a ball in another pocket makes no group', ['plain', 'good'], at({ callAll: true, call: 2 }), 11, [[11, 1], [3, 2]]],
  ['a bank asked for and not played', ['plain'], at({ solids: 0, bank: 2, lit: [0, 1] }), 3, [[3]]],
  ['the break: any ball, and the 8 comes back', ['good', 'good', 'plain'], newGame(8), 1, [[3], [11], [8]]],
  ['the break: the cue ball', ['bad'], newGame(8), 1, [[0]]],
  ['9-ball: any ball after the lowest, and the 9 that wins', ['good', 'plain'], nine, 1, [[4], [9]]],
  ['9-ball: another ball was hit first', ['bad'], nine, 2, [[2]]],
  ['9-ball: a push out keeps nothing', ['plain'], nine, 2, [[2]], { push: true }],
  ['the computer\'s or a friend\'s good pot', ['plain'], solids, 3, [[3]], { mine: false }],
  ['the computer\'s foul', ['bad'], solids, 3, [[0]], { mine: false }],
  ['every pot called, but the Nonchalant calls none', ['good'], at({ solids: 0, callAll: true }), 3, [[3, 3]], { by: whatever }],
  ['a last pocket sheet: the 8 in the pocket of the last ball', ['plain'], eight, 8, [[8, 2]], { by: (s, r) => ruled({ bent: { rule: 'lastPocket', binds: 'both' } }, { fouls: [0, 0], last: [2, 1] }, s, r).s }],
  ['a last pocket sheet: the 8 in another pocket', ['bad'], eight, 8, [[8, 2]], { by: (s, r) => ruled({ bent: { rule: 'lastPocket', binds: 'both' } }, { fouls: [0, 0], last: [1, 1] }, s, r).s }],
]) test(name, () => assert.deepStrictEqual(tones(...x), want));

test('the balls that became the player\'s: the group when it is set, the 8 when the group is down', () => {
  const from = (was, now, side = 0) => newlyOwn(at(was), at(now), side), left = [3, 5, 8, 9, 12];
  assert.deepStrictEqual([from({ balls: left }, { balls: left, solids: 0 }), from({ balls: left }, { balls: left, solids: 0, turn: 0 }, 1)], [[3, 5], [9, 12]]);
  assert.deepStrictEqual(from({ balls: left, solids: 0 }, { balls: [5, 8, 9, 12], solids: 0 }), [], 'a ball fewer is nothing new');
  assert.deepStrictEqual([from({ balls: [3, 8, 9], solids: 0 }, { balls: [8, 9], solids: 0, turn: 1 }), from({ balls: [3, 8, 9], solids: 0 }, { balls: [8, 9], solids: 0 }, 1)], [[8], []]);
  assert.deepStrictEqual([from({ game: 9, balls: NINE }, { game: 9, balls: [2, 3] }), from({ balls: [3, 8], solids: 0 }, { balls: [8], solids: 0, phase: 'over' })], [[], []]);
});
test('a lesson: its ball in its pocket, whatever the cue ball does after; no other ball', () => {
  const l = { cue: [0.5, 0.5], balls: [], how: '', ref: { ang: 0, power: 0.5, tip: { x: 0, y: 0, elev: 0 } }, goal: { pot: 3, pocket: 1, zone: [1, 0.5, 0.1] } }, rec = (first, ...pots) => ({ ...newRec(), first, pots, kick: false });
  const tone = (first, ...pots) => goalTone(l, rec(first, ...pots), pots.at(-1), { x: 0, y: 0 });
  assert.deepStrictEqual([tone(3, { id: 3, pocket: 1 }), tone(3, { id: 3, pocket: 2 }), tone(4, { id: 3, pocket: 1 }), tone(3, { id: 4, pocket: 1 }), tone(3, { id: 0, pocket: 1 })], ['good', undefined, undefined, undefined, 'bad']);
});
test('the pot sound climbs a step with each ball of the player in one visit, and starts again on a miss, a foul or a new rack', () => {
  const table = {}, s = at({ solids: 0 }), foul = { ...s, foul: true }, theirs = { ...s, turn: 1 };
  const steps = (...shots) => { let v = { of: null, turn: 0, from: 0, pots: 0 }; return shots.map(([on, of, ...pots]) => { v = visitOn(v, of, on); return pots.map(p => potStep(v, p === 'bad', p === 'own')); }); };
  assert.deepStrictEqual(steps([s, table, 'own'], [s, table, 'own', 'own'], [s, table, 'own']), [[0], [1, 2], [3]], 'shot after shot, and two on one shot');
  assert.deepStrictEqual(steps([s, table, 'own'], [s, table], [s, table, 'own']), [[0], [], [0]], 'a miss that keeps the turn (the weekly table)');
  assert.deepStrictEqual(steps([s, table, 'own'], [s, table], [theirs, table, 'other'], [s, table, 'own']), [[0], [], [0], [0]], 'the opponent climbs nothing');
  assert.deepStrictEqual(steps([s, table, 'own'], [theirs, table, 'own']), [[0], [0]], 'pass and play: each player has their own');
  assert.deepStrictEqual(steps([s, table, 'own', 'bad'], [s, table, 'own']), [[0, 0], [0]], 'the cue ball fell');
  assert.deepStrictEqual(steps([s, table, 'own'], [foul, table, 'own']), [[0], [0]], 'a foul that only the ruling tells');
  assert.deepStrictEqual(steps([s, table, 'own'], [s, {}, 'own']), [[0], [0]], 'a new rack');
  assert.deepStrictEqual(steps([s, table, 'own'], [s, table, 'other', 'own']), [[0], [0, 1]], 'a ball of the other group is not a step');
});
