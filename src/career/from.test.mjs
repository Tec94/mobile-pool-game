// Run: npm test   (authored tables a Career match starts from, src/career/from.ts: SPEC E1 sheet.from)
import assert from 'node:assert';
import test from 'node:test';
import { HOLES, P, step, strike } from '../physics/engine.ts';
import { stick } from '../progress/cues.ts';
import { legalFirst, newRec, record } from '../rules/rules.ts';
import { nearest } from '../shot/aim.ts';
import { fits } from '../tournament/snap.ts';
import { fromOf } from './from.ts';
import { sheetOf } from './progress.ts';
import { stage } from './stages.ts';

test('Closing Time starts from its authored table: a saved cup-match table, the player on three balls and the 8, Arlo on the 8, the player to shoot', () => {
  const st = stage('club-3'), t = fromOf(sheetOf(st));
  assert.ok(fits(t, 8), 'it passes the check a saved table passes before the match picks it up (tournament/snap.ts fits)');
  const on = t.ids.filter((id, i) => id && t.B[i].on).sort((a, b) => a - b), mine = on.filter(id => id !== 8 && (id < 8) === (t.rules.solids === 0)), his = on.filter(id => id !== 8 && !mine.includes(id));
  assert.deepStrictEqual([t.rules.phase, t.rules.turn, t.rules.hand, t.rules.winner], ['play', 0, false, -1], 'in play, the player to shoot, no ball in hand');
  assert.deepStrictEqual([mine.length, his.length, on.includes(8)], [3, 0, true], 'the player needs three and the 8; Arlo the 8 only');
  assert.deepStrictEqual([...t.rules.balls].sort((a, b) => a - b), on, 'the rules hold the balls on the cloth');
  assert.ok(t.B[t.ids.indexOf(0)].on, 'the cue ball is on the table');
  assert.deepStrictEqual([t.rules.callAll, t.rules.bank, t.memo], [st.play.callAll, 0, undefined], 'the stage\'s calls, no bank, no memo (it plays no bent rule)');
  assert.strictEqual(fromOf(sheetOf(stage('garage-3'))), undefined, 'a stage with no set start racks as before');
});

test('First Rack starts from its authored table: two solids and the 8 for the player, five stripes for Benji, the player to shoot', () => {
  const st = stage('garage-1'), t = fromOf(sheetOf(st));
  assert.ok(fits(t, 8), 'it passes the check a saved table passes before the match picks it up');
  const on = t.ids.filter((id, i) => id && t.B[i].on);
  assert.deepStrictEqual([t.rules.phase, t.rules.turn, t.rules.hand, t.rules.winner, t.rules.solids], ['play', 0, false, -1, 0], 'in play, the player on solids to shoot, no ball in hand');
  assert.deepStrictEqual([on, [...t.rules.balls].sort((a, b) => a - b)], [[1, 3, 8, 9, 11, 12, 14, 15], [1, 3, 8, 9, 11, 12, 14, 15]], 'the balls on the cloth, and the rules hold them');
  assert.strictEqual(t.rules.note, 'Yours: the 3 and the 1. Then the 8.', 'the banner names the player\'s balls');
  assert.deepStrictEqual([t.rules.callAll, sheetOf(st).sides.map(s => s.race)], [false, [1, 1]], 'one rack, the 8 called only');
  assert.ok(t.ids.every((id, i) => !t.B[i].on || t.ids.every((_, j) => j <= i || !t.B[j].on || Math.hypot(t.B[i].x - t.B[j].x, t.B[i].y - t.B[j].y) >= 2 * P.R)), 'no two balls overlap');
});
test('First Rack\'s first shot: the cue as it points at the start, pulled half way, pots the 3 and keeps the cue ball', () => {
  const { B, ids, rules } = fromOf(sheetOf(stage('garage-1'))), ang = nearest(B, 0, i => legalFirst(rules, ids[i])), shot = { ang, speed: 0.5 * stick('house', true).maxSpeed, a: 0, b: 0 }, r = newRec(shot), ev = [];
  strike(B[0], shot, stick('house', true));
  for (let i = 0, on = true; on && i < 60000; i++) { ev.length = 0; on = step(B, ev); record(r, ev, B, ids); }
  assert.deepStrictEqual(ids.filter((_, i) => !B[i].on && rules.balls.includes(ids[i])), [3], 'the 3 is down, alone');
  assert.ok(B[0].on && Math.hypot(B[0].x - HOLES[0][0], B[0].y - HOLES[0][1]) > 2 * P.R, 'the cue ball stays up, clear of the pocket');
});
