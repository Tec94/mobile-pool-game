// Run: npm test. What a ruling and a new rack do to a match's pay (pay.ts), from the rules' own rulings. The pay of a shot
// and of a match is in progress.test.mjs.
import assert from 'node:assert/strict';
import test from 'node:test';
import { matchEnd, plain } from '../career/sheet.ts';
import { judge, newGame, newRec } from '../rules/rules.ts';
import { fouled, matchPay, newLedger, newRack, noteShot, rackOver, settle } from './pay.ts';

const NONE = { pay: { xp: 0, coins: 0 }, run: 0, own: 0 };
const rec = (first, pots = []) => ({ ...newRec(), first, pots: pots.map(id => ({ id, pocket: 0 })), railAfter: true });
// An 8-ball rack in play: the player (seat 0) has the solids, and pocket 0 is called.
const at = (turn, balls, more) => ({ ...newGame(8), phase: 'play', hand: false, turn, solids: 0, balls, call: 0, ...more });
const early = judge(at(0, [1, 2, 8, 9]), rec(1, [8])), scratch = judge(at(0, [8, 9]), rec(8, [8, 0])), beaten = judge(at(1, [1, 2, 8]), rec(8, [8]));

test('a foul costs the clean-match bonus, but not one that ends the rack', () => {
  const nine = judge({ ...newGame(9), phase: 'play', hand: false, balls: [1, 9], fouls: [2, 0] }, rec(9)), mid = judge(at(0, [1, 2, 8, 9]), rec(9));
  assert.deepEqual([mid, scratch, nine].map(s => [s.foul, s.phase, s.winner]), [[true, 'play', -1], [true, 'over', 1], [true, 'over', 1]], 'the wrong ball first, the 8 on a scratch, a third foul in 9-ball');
  assert.deepEqual([mid, scratch, nine, early].map(fouled), [true, false, false, false]);
  const pays = s => { const l = newLedger(); noteShot(l, NONE, fouled(s)); return settle(l, { tier: 3, won: true, early: false }).match; }; // a race won after that shot
  assert.deepEqual([mid, scratch, nine].map(pays), [1, 0, 0].map(fouls => matchPay({ tier: 3, won: true, fouls })));
  assert.notDeepEqual(pays(mid), pays(scratch));
});

test('only an 8 down early pays a lost match nothing; any other lost rack pays the share of own balls', () => {
  assert.deepEqual([early, scratch, beaten].map(s => [s.winner, s.early]), [[1, true], [1, false], [1, false]], 'the 8 early, the 8 on a scratch, the opponent\'s legal 8');
  const pays = s => { const m = matchEnd(plain(1), [0, 1], s.early); return settle({ ...newLedger(), own: 5 }, { tier: 3, won: m.won, early: m.early }).match; };
  const share = { xp: Math.round(20 * 3 * 5 / 7), coins: Math.round(10 * 3 * 5 / 7) };
  assert.deepEqual([early, scratch, beaten].map(pays), [{ xp: 0, coins: 0 }, share, share]);
});

test('a new rack starts the run of pots at zero and forgets the opponent\'s pots, and nothing else of the match', () => {
  const l = { ...newLedger(), shots: { xp: 30, coins: 12 }, run: 3, fouls: 1, own: 4, theirs: 2, misses: 5, best: 3, hooks: [1, 2] }, was = structuredClone(l);
  const over = structuredClone(l); rackOver(over, true, false);
  assert.deepEqual([over.run, over.theirs], [0, 2], 'a rack over ends the run, and keeps the opponent\'s pots for a stage\'s margin');
  newRack(l); delete was.theirs;
  assert.deepStrictEqual(l, { ...was, run: 0 });
});
