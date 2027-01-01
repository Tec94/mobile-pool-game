// Run: npm run test:calib   (calibration: slow, so not in npm test; CI runs it with npm run test:all. Run it before
// pushing an AI change.) A boss's power keeps her win rate near her listed rating: Mara, the boss of chapter 5, takes
// back her first turn-ending miss a rack and plays it again blind (career/boss.ts takesBack, thinkAt), and plays her
// other shots a little under her rating to pay for it (boss.ts off), against a fixed player at her rating, on the real
// engine and rules. Compared on the same seeded racks (boss-rack.mjs) with the plain tier at her rating. 600 racks a side,
// because the limit of 6 points is then two standard errors of the gap. At 100 racks one is 7 points, so a fix that moved a single
// rack failed it (2027-01-01: 54 to 48 at 100 racks, 50.5% to 48.2% at 600).
import assert from 'node:assert';
import { sheetOf } from '../career/progress.ts';
import { plain } from '../career/sheet.ts';
import { stage } from '../career/stages.ts';
import { line, tally } from './boss-rack.mjs';
let n = 0; const ok = name => console.log(`ok ${++n} ${name}`);

{ // MARACAL
  const st = stage('floor-10'), boss = st.play.boss, foe = { style: st.play.foe.style, dial: boss.dial }, N = 600, t0 = Date.now();
  const rated = tally(st.rating, {}, plain(1), N), on = tally(st.rating, foe, sheetOf(st), N, boss);
  console.log(`# Mara (rating ${st.rating}, ${foe.style}, off ${boss.off}, blind −${boss.blind}) vs a fixed player at ${st.rating}, ${N} racks each, ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  console.log(`# ${line('the plain tier', rated)}   ${line('Mara with her take-back', on)} (${on.backs} take-backs)`);
  assert(on.backs > N / 4, `she takes back a miss in many racks: ${on.backs}`);
  assert(Math.abs(on.rate - rated.rate) < 0.06, `with her take-back, her win rate stays near her rating's: ${on.rate.toFixed(3)} vs ${rated.rate.toFixed(3)}`);
  ok('Mara\'s win rate, with her take-back, stays near her listed rating');
}
