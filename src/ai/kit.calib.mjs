// Run: npm run test:calib   (calibration: slow, so not in npm test; CI runs it with npm run test:all. Run it before
// pushing an AI change.) A boss's power keeps her win rate near her listed rating: Kit, the boss of chapter 2, strikes
// past full power on the break and on a shot she plans at full power (career/boss.ts dial.over, ai/turn.ts think), and
// her next think is blind (boss.ts blind, thinkAt); she plays a little under her rating to pay for it (boss.ts off),
// against a fixed player at her rating, on the real engine and rules. Compared on the same seeded racks (boss-rack.mjs) with the plain tier at her rating, and with her gun style and no trick.
import assert from 'node:assert';
import { sheetOf } from '../career/progress.ts';
import { plain } from '../career/sheet.ts';
import { stage } from '../career/stages.ts';
import { line, tally } from './boss-rack.mjs';
let n = 0; const ok = name => console.log(`ok ${++n} ${name}`);

{ // KITCAL
  const st = stage('bar-10'), boss = st.play.boss, foe = { style: st.play.foe.style, dial: boss.dial }, N = 200, t0 = Date.now();
  const rated = tally(st.rating, {}, plain(1), N), on = tally(st.rating, foe, sheetOf(st), N, boss), off = tally(st.rating, { style: foe.style }, sheetOf(st), N);
  console.log(`# Kit (rating ${st.rating}, ${foe.style}, overdrive ×${boss.dial.over}, off ${boss.off}, blind −${boss.blind}) vs a fixed player at ${st.rating}, ${N} racks each, ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  console.log(`# ${line('the plain tier', rated)}   ${line('Kit with her trick', on)} (${on.overs} overdrives)   ${line('her style, no trick', off)}`);
  assert(on.overs >= N, `she overdrives every break and some shots: ${on.overs}`);
  assert(Math.abs(on.rate - rated.rate) < 0.06, `with her trick, her win rate stays near her rating's: ${on.rate.toFixed(3)} vs ${rated.rate.toFixed(3)}`);
  ok('Kit\'s win rate, with her overdrive and its blind shot, stays near her listed rating');
}
