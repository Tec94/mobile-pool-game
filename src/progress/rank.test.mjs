// Run: npm test   (the quick-match rank, economy.json pay.rank: what a tier pays and what a match counts)
import assert from 'node:assert';
import test from 'node:test';
import { CUT, quick, rankAfter, rankCut, rankNote } from './rank.ts';
import { judge, newGame, newRec } from '../rules/rules.ts';
import { readStash } from './stash.ts';
import { settle, newLedger, shotPay } from './pay.ts';
import { topTier } from '../account/unlock.ts';
const eq = (a, b, msg) => assert.deepStrictEqual(a, b, msg);
const at = (rank, rankNet = 0) => ({ ...readStash(null), rank, rankNet });
const FULL = topTier(true), APP = topTier(false); // the top tier with the unlock (the Masters), and in the app without it (Regular)
// A finished quick match against rating (a tier, or the Rival's tenth): won or lost, on the AI's own shot (theirs) or the
// player's. rankAfter reads both from the states around the last ruling: the player is seat 0, the AI 1.
const end = (s, rating, won, theirs = false, top = FULL, rival = false) => rankAfter(s, { rating, rival, top, before: { turn: theirs ? 1 : 0 }, after: { winner: won ? 0 : 1 } });

test('Rank (pay.rank): a net of three counted wins moves it up and of three counted losses down; a tier a full tier under it pays x0.7 and moves nothing; the top tier the player can pick is never cut; buying the unlock changes no multiplier', () => {
  eq(readStash(null).rank, 1, 'a new save starts at rank 1');
  let s = at(1);
  for (const n of [1, 2]) { s = end(s, 3, true); eq([s.rank, s.rankNet], [1, n], `win ${n}: counted`); }
  s = end(s, 3, true); eq([s.rank, s.rankNet], [2, 0], 'the third: up one, the net starts again');
  s = end(at(4, -2), 4, false, true); eq([s.rank, s.rankNet], [3, 0], 'a third counted loss: down one');
  eq([end(at(3, 1), 4, false, true).rankNet, end(at(3, -1), 4, true).rankNet], [0, 0], 'a win and a counted loss cancel');
  eq([end(at(1, -2), 1, false, true).rankNet, end(at(1, -3), 1, false, true)], [-3, at(1, -3)], 'rank 1: held, the net at -3');
  eq([end(at(6, 2), 7, true), end(at(6, 3), 7, true)], [at(6, 3), at(6, 3)], 'rank 6: held, the net at +3, and one more win leaves it there');

  eq([rankCut(3, 4, FULL, false), rankCut(4, 4, FULL, false), rankCut(5, 4, FULL, false), rankCut(1, 4, FULL, false)], [0.7, 1, 1, 0.7], 'rank 4: Hustler and under pay x0.7, Shark and over x1');
  eq(end(at(4, 2), 3, true), at(4, 2), 'a cut win counts nothing');
  eq(end(at(4, -2), 3, false, true), at(4, -2), 'nor a cut loss');
  for (const r of [1, 2, 3, 4, 5, 6, 7]) for (const k of [1, 2, 3, 4, 5, 6]) assert(rankCut(r, k, FULL, false) <= 1, 'no tier ever pays more than x1');
  const cutShots = shotPay({ pRef: 0.9, tier: 3, cut: rankCut(3, 4, FULL, false) }), cutMatch = settle(newLedger(), { tier: 3, won: true, early: false, cut: rankCut(3, 4, FULL, false) }).match;
  eq([cutShots, cutMatch], [{ xp: 7, coins: 3 }, { xp: 151, coins: 101 }], 'x0.7 on shots (10 and 4) and match pay (216 and 144) alike');
  eq([shotPay({ pRef: 0.9, tier: 3, tour: 1.25, cut: 1 }), settle(newLedger(), { tier: 1.3, won: true, early: false, tour: 1.25, cut: 1 }).match], [{ xp: 13, coins: 5 }, { xp: 117, coins: 78 }], 'a cup match has its tour and no cut: it pays as before the rule');
  eq(CUT, '-30%', 'the setup mark, from the data');

  eq([APP, rankCut(2, 5, APP, false), rankCut(1, 5, APP, false)], [2, 1, 0.7], 'a web save at rank 5 in the app without the unlock: Regular, its top tier, pays in full');
  eq(end(at(5, 0), 2, true, false, APP).rankNet, 1, 'and counts');
  eq(end(at(2, 2), 2, true, false, APP), at(2, 3), 'the rank never passes the top tier the player can pick');
  for (const r of [1, 2]) eq(rankCut(r, 2, APP, false), rankCut(r, 2, FULL, false), `buying the unlock at rank 2: tier ${r} pays the same`);
  eq(end(at(2, 3), 3, true), at(3, 0), 'and the rank climbs from there by wins');
  eq([end(at(2, 3), 1, true), end(at(2, 3), 3, false, false), end(at(3, -3), 1, true)], [at(2, 3), at(2, 3), at(3, -3)], 'a match that counts nothing (a cut win, a rack the player ended) moves no rank, also from a net held at 3 before the unlock');
  eq(end(at(2, 3), 3, false, true), at(2, 2), 'only a counted match moves it: a counted loss takes one from the held net');
});

test('Rank, the Rival: rated by its tenth, and never protected as a tier', () => {
  eq([rankCut(3.1, 4, FULL, true), rankCut(3, 4, FULL, true)], [1, 0.7], 'rank 4: a Rival at 3.1 pays in full, at 3.0 x0.7');
  eq([end(at(4), 3.1, true, false, FULL, true).rankNet, end(at(4), 3, true, false, FULL, true).rankNet], [1, 0], 'and counts, or not');
  eq([rankCut(2, 5, APP, false), rankCut(2, 5, APP, true)], [1, 0.7], 'rated as the top tier, the Rival is still cut');
});

test('Rank, counted losses: a rack the AI ends by potting the 8 (or the 9) legally counts -1. A rack the player ends changes neither stash.rank nor stash.rankNet and pays as today: the 8 potted early, the 8 potted on a foul, the 8 off the table, the 8 in the wrong pocket once the group is cleared, three fouls in a row in 9-ball, a concede, a quit. Quick match has no way to skip the AI\'s turn.', () => {
  const s = at(3, 1);
  eq(end(s, 4, false, true).rankNet, 0, 'the AI potted the 8 or the 9 on its own shot: -1');
  // Who ended it: the shooter of the last shot, read from the state before the ruling (the AI is 1). over = a real shot, ruled by the rules.
  const over = (before, rec) => rankAfter(s, { rating: 4, rival: false, top: FULL, before, after: judge(before, rec) });
  const nine = { ...newGame(9), phase: 'play', hand: false, balls: [9] }, pot9 = { ...newRec(), first: 9, pots: [{ id: 9, pocket: 0 }] };
  eq([judge({ ...nine, turn: 1 }, pot9).winner, over({ ...nine, turn: 1 }, pot9).rankNet], [1, 0], 'the AI pots the 9 legally: its rack, -1');
  const fouled = { ...nine, turn: 0, fouls: [2, 0] }, third = judge(fouled, newRec());
  eq([third.phase, third.winner, third.turn], ['over', 1, 1], 'three fouls in a row in 9-ball: the rules pass the turn to the AI as they end the rack');
  assert.strictEqual(over(fouled, newRec()), s, 'so the shooter is read before the ruling: the player ended it, it counts nothing');
  const eight = { ...newGame(8), phase: 'play', hand: false }, pot8 = { ...newRec(), first: 1, pots: [{ id: 8, pocket: 0 }] };
  eq([judge(eight, pot8).winner, over(eight, pot8)], [1, s], 'the player pots the 8 early: their own shot lost it, the same stash');
  eq([end(s, 4, true).rankNet, end(s, 4, true, true).rankNet, over({ ...eight, turn: 1 }, pot8).rankNet, end(s, 2, true)], [2, 2, 2, s], 'a win counts however the rack ended (the player\'s shot, or the AI\'s own: its early 8 or its foul on the 8), unless cut');
  assert.strictEqual(end(s, 4, false, false), s, 'the player\'s own shot lost the rack (early 8, a foul on the 8, the 8 off or in the wrong pocket, three fouls): the same stash');
  // A concede and a quit never reach ranked: quick match has no concede, and Leave match pays nothing and saves no rank (GameScreen).
  const lost = { ...newLedger(), own: 4 }, pay = { tier: 4, won: false, early: false };
  eq([settle(lost, pay).match, settle(lost, { ...pay, cut: 1 }).match], [{ xp: 46, coins: 23 }, { xp: 46, coins: 23 }], 'a counted rack pays as today: a loss to Shark with 4 own balls potted, with the rule\'s x1 and with no rule');
  // No way to skip the AI's turn: the comment at useAiTurn's call site in GameScreen keeps #323's Skip out of quick match (the ticket takes a comment).
});

test('Rank, the results card: it names the cut of a match that paid, or the rank a match moved and the tier that changed with it', () => {
  const note = m => rankNote({ cut: 0.7, foe: 'Hustler', from: 4, to: 4, pay: { xp: 7, coins: 3 }, ...m });
  for (const part of [CUT, 'Hustler', 'rank 4']) assert(note({}).includes(part), `a cut match that paid: the line has "${part}": ${note({})}`);
  eq([note({ cut: 1 }), note({ pay: { xp: 0, coins: 0 } })], ['', ''], 'no line for a match that is not cut, nor for a cut match that paid nothing');
  assert(note({ pay: { xp: 0, coins: 2 } }) && note({ pay: { xp: 3, coins: 0 } }), 'coins alone or XP alone are a pay');
  // A counted match against Shark moved the rank: the line is about the tier whose pay changed, not the opponent.
  const moved = (from, to, top = 6) => rankNote({ cut: 1, foe: 'Shark', from, to, top, pay: { xp: 0, coins: 0 } }), has = (t, parts) => parts.every(p => t.includes(p));
  assert(has(moved(3, 4), ['Rank 4', 'Hustler', CUT]) && !moved(3, 4).includes('Shark'), `up to rank 4: Hustler, a full tier under it, is now cut: ${moved(3, 4)}`);
  assert(has(moved(1, 2), ['Rank 2', 'Rookie', CUT]), `up to rank 2: Rookie is now cut: ${moved(1, 2)}`);
  assert(has(moved(4, 3), ['Rank 3', 'Hustler']) && !moved(4, 3).includes(CUT), `down to rank 3: Hustler pays in full, no cut named: ${moved(4, 3)}`);
  assert(has(moved(2, 1), ['Rank 1', 'Rookie']) && !moved(2, 1).includes(CUT), `down to rank 1: Rookie pays in full: ${moved(2, 1)}`);
  eq(moved(5, 4, 2), '', 'down to rank 4 with Regular the top tier on this device: Shark is locked, so no line');
  assert(has(moved(3, 2, 2), ['Rank 2', 'Regular']), `down to rank 2, the top tier on this device: the line is back: ${moved(3, 2, 2)}`);
  eq(moved(4, 4), '', 'no move and no cut: no line, also when the match paid nothing');
});

test('Rank, the modes: quick match against the AI only; 8-ball and 9-ball share one rank', () => {
  eq([quick({ ai: 0 }), quick({ ai: 7 })], [true, true], 'quick match, Rookie to the Rival');
  eq([quick({ ai: -1 }), quick({ ai: 2, tour: {} }), quick({ ai: 2, unrated: true }), quick({ ai: 2, net: {} })], [false, false, false, false], 'pass and play, a cup or Career match (its own match), an online queue\'s AI match, a live match: untouched');
  eq(end(end(at(1, 1), 1, true), 1, true), at(2, 0), 'one rank, whatever the game: the match carries only the rating');
});
