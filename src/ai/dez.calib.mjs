// Run: npm run test:calib   (calibration: slow, so not in npm test.) Dez, the boss of chapter 4, strikes with the Plumb's
// dead stop on every shot but the break (career/boss.ts stickFor: dial.dead) and plans with it (ai/aim.ts stickOf), under the
// three-fouls rule (both sides); his win rate stays near his listed rating's with no offset (boss.ts off), against a fixed
// player at it, on the real engine and rules (200 racks: 44.0% to the plain tier's 46.0%, 86 dead stops, about one rack in two). Compared on the same seeded racks (boss-rack.mjs) with the plain tier
// at his rating, with his wall style and no trick, and with the dead stop struck but not planned (the planning is what the
// AI's rollouts must carry: without it his position play misjudges every straight shot).
import assert from 'node:assert';
import { sheetOf } from '../career/progress.ts';
import { plain } from '../career/sheet.ts';
import { stage } from '../career/stages.ts';
import { line, tally } from './boss-rack.mjs';
let n = 0; const ok = name => console.log(`ok ${++n} ${name}`);

{ // DEZCAL
  const st = stage('hall-10'), boss = st.play.boss, foe = { style: st.play.foe.style, dial: boss.dial }, N = Number(process.env.DEZ_N ?? 200), t0 = Date.now();
  const rated = tally(st.rating, {}, plain(1), N), on = tally(st.rating, foe, sheetOf(st), N, boss), blind = tally(st.rating, { style: foe.style }, sheetOf(st), N, boss), off = tally(st.rating, { style: foe.style }, sheetOf(st), N);
  console.log(`# Dez (rating ${st.rating}, ${foe.style}, dead stop, off ${boss.off}) vs a fixed player at ${st.rating}, ${N} racks each, ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  console.log(`# ${line('the plain tier', rated)}   ${line('Dez with his trick', on)} (${on.stops} dead stops)   ${line('struck dead, not planned', blind)} (${blind.stops})   ${line('his style, no trick', off)}`);
  assert(on.stops >= N / 4, `his cue ball stops dead on straight shots (at 60 racks: 26): ${on.stops}`);
  assert(Math.abs(on.rate - rated.rate) < 0.06, `with his trick, his win rate stays near his rating's: ${on.rate.toFixed(3)} vs ${rated.rate.toFixed(3)}`);
  ok('Dez\'s win rate, with the dead stop he plans for, stays near his listed rating');
}
