// Run: npm test   (authored tables a Career match starts from, src/career/from.ts: SPEC E1 sheet.from)
import assert from 'node:assert';
import test from 'node:test';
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
  assert.strictEqual(fromOf(sheetOf(stage('garage-1'))), undefined, 'a stage with no set start racks as before');
});
