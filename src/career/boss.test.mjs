// Run: npm test   (boss hooks, src/career/boss.ts: SPEC "Boss sheets")
import assert from 'node:assert';
import test from 'node:test';
import { aimSd, tipSd } from '../ai/aim.ts';
import { aiParams } from '../ai/shot-ai.ts';
import { styled } from '../ai/styles.ts';
import { CUE } from '../physics/engine.ts';
import { judge, newGame, newRec } from '../rules/rules.ts';
import { token, winNote } from './boss.ts';
import { fresh, plain, ruled } from './sheet.ts';
import { sheetOf } from './progress.ts';
import { stage } from './stages.ts';

// The cue ball's line error on a shot (rad): the aim's scatter and the side tip's squirt (aim.ts aimSd, aiShot's strike).
const line = (t, type) => Math.hypot(aimSd(t, type), tipSd(t, type) * CUE.squirt);
test('Rafe\'s bank sight: at his rating his bank aim error is lower than the banker style\'s, and his other shots are the style\'s', () => {
  const st = stage('garage-10'), style = styled(aiParams(st.rating, () => 0.5), 'banker'), rafe = { ...style, ...st.play.boss.dial }; // as ai/turn.ts think lays the dial over the style
  assert.ok(line(rafe, 'bank') < line(style, 'bank'), `bank ${line(rafe, 'bank')} vs the style's ${line(style, 'bank')}`);
  assert.ok(line(rafe, 'kick') < line(style, 'kick'), 'a kick too');
  assert.deepStrictEqual([aimSd(rafe, 'direct'), tipSd(rafe, 'direct')], [aimSd(style, 'direct'), tipSd(style, 'direct')], 'a straight shot as the style plays it');
});

test('the token reads his cue\'s trick, lit only while the shot the AI chose is a bank', () => {
  const b = stage('garage-10').play.boss;
  assert.deepStrictEqual([token(b, 'bank').text, token(b, 'bank').dim, token(b, 'bank2').dim], ['Bank sight', false, false], 'a bank, off one cushion or more: lit');
  assert.deepStrictEqual(['direct', 'kick', 'safety', 'combo', undefined].map(k => token(b, k).dim), [true, true, true, true, true], 'any other shot, or no shot chosen yet: dim');
  for (const k of ['bank', undefined]) assert.ok(token(b, k).text.length <= 40 && token(b, k).label.includes('Bank sight'), 'short, and its label says what it is');
});

test('Rafe potting the 8 straight: the player\'s winning card names him, not a loss of the player\'s', () => {
  const rafe = { ...plain(1), bent: { rule: 'bank8', binds: 1 } }, rec = (first, pots = [], more = {}) => ({ ...newRec(), first, pots: pots.map(([id, pocket]) => ({ id, pocket })), railAfter: true, crossed: true, ...more });
  const s0 = { ...newGame(8, 0, false, 1, 7), phase: 'play', solids: 1, hand: false, balls: [8] }, his = ruled(rafe, fresh(), s0, rec(8)).s; // the player misses: Rafe on the 8
  const lost = ruled(rafe, fresh(), { ...his, call: 2 }, rec(8, [[8, 2]])).s, note = winNote(lost, 'Rafe');
  assert.deepStrictEqual([lost.winner, note], [0, 'Rafe shot the 8 straight. The rack is yours.']);
  assert.ok(note.length <= 60, 'one short line');
  const mine = judge({ ...s0, call: 2 }, rec(8, [[8, 2]]));
  assert.strictEqual(winNote(mine, 'Rafe'), mine.note, 'the player\'s own 8: the rules\' note');
});

test('Juno, her rule alone: no token on the HUD, and her 8 in the wrong pocket names her on the player\'s winning card', () => {
  const st = stage('club-10'), b = st.play.boss, rec = (first, pots = []) => ({ ...newRec(), first, pots: pots.map(([id, pocket]) => ({ id, pocket })), railAfter: true, crossed: true });
  assert.deepStrictEqual([token(b, 'bank'), token(b)], [null, null], 'no power: no token, lit or dim');
  const s = { ...newGame(8, 0, false), phase: 'play', solids: 0, hand: false, balls: [8], turn: 1, call: 2 }; // Juno (stripes) on the 8, her last ball in pocket 5
  const lost = ruled(sheetOf(st), { fouls: [0, 0], last: [3, 5] }, s, rec(8, [[8, 2]])).s, note = winNote(lost, 'Juno');
  assert.deepStrictEqual([lost.winner, note], [0, 'Juno put the 8 in the wrong pocket. The rack is yours.']);
});
