// Run: npm run test:calib   (calibration: slow, so not in npm test.) Dez, the boss of chapter 4, strikes with the Plumb's
// dead stop on every shot but the break (career/boss.ts stickFor: dial.dead) and plans with it (ai/aim.ts stickOf), under the
// three-fouls rule (both sides); his win rate stays near his listed rating's with no offset (boss.ts off), against a fixed
// player at it, on the real engine and rules (2026-12-14, 200 racks: 44.5% to the plain tier's 46.0%, 86 dead stops, no rack
// lost on three fouls by either side). Compared on the same seeded racks (boss-rack.mjs) with the plain tier at his
// rating, with his wall style and no trick, and with the dead stop struck but not planned. The win rates do not tell the
// planned stop from the unplanned one (within noise: the stop comes about once in two racks); that the rollouts plan from
// where the engine stops the cue ball is held by the fast test (aim.test.mjs "dead stop").
// The rule itself: in these racks a side is rarely on two fouls in a row, so DEZFOULS drills it: hooked tables with Dez on
// two fouls, where a foul loses him the rack, struck with and without planning for it (sheet.ts onTwo: foulOut on his dial).
import assert from 'node:assert';
import { CUE, step, strike } from '../physics/engine.ts';
import { hooked, newGame, newRec, record } from '../rules/rules.ts';
import { stickFor } from '../career/boss.ts';
import { sheetOf } from '../career/progress.ts';
import { onTwo, plain, ruled } from '../career/sheet.ts';
import { stage } from '../career/stages.ts';
import { randomLayout, rng } from './shot-ai.ts';
import { think } from './turn.ts';
import { line, tally } from './boss-rack.mjs';
let n = 0; const ok = name => console.log(`ok ${++n} ${name}`);
const mk = (x, y) => ({ x, y, vx: 0, vy: 0, wx: 0, wy: 0, wz: 0, on: true });

{ // DEZCAL (600 racks for the two sides compared: the limit of 6 points is then two standard errors of the gap; at 200 one is 5 points)
  const st = stage('hall-10'), boss = st.play.boss, foe = { style: st.play.foe.style, dial: boss.dial }, N = Number(process.env.DEZ_N ?? 600), M = Math.min(N, 200), t0 = Date.now();
  const rated = tally(st.rating, {}, plain(1), N), on = tally(st.rating, foe, sheetOf(st), N, boss), blind = tally(st.rating, { style: foe.style }, sheetOf(st), M, boss), off = tally(st.rating, { style: foe.style }, sheetOf(st), M);
  console.log(`# Dez (rating ${st.rating}, ${foe.style}, dead stop, off ${boss.off}) vs a fixed player at ${st.rating}, ${N} racks each (${M} for the last two), ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  console.log(`# ${line('the plain tier', rated)}   ${line('Dez with his trick', on)} (${on.stops} dead stops; lost on three fouls: player ${on.outs[0]}, Dez ${on.outs[1]})   ${line('struck dead, not planned', blind)} (${blind.stops})   ${line('his style, no trick', off)}`);
  assert(on.stops >= N / 4, `his cue ball stops dead on straight shots (at 60 racks: 26): ${on.stops}`);
  assert(Math.abs(on.rate - rated.rate) < 0.06, `with his trick, his win rate stays near his rating's: ${on.rate.toFixed(3)} vs ${rated.rate.toFixed(3)}`);
  assert(on.outs[1] <= N / 50, `he rarely loses a rack on three fouls: ${on.outs[1]} of ${N}`);
  ok('Dez\'s win rate, with the dead stop he plans for, stays near his listed rating');
}

{ // DEZFOULS: M hooked tables (random layouts of four balls a side, seed 42), Dez on two fouls in a row, stripes his, two
  // strikes each with his rating, style and dial as the app gives them (think, his strike with the Plumb). Planned, he
  // weighs each shot's foul risk on the engine (aim.ts legalOut) and kicks rather than tap through a blocker (shot-ai.ts
  // decide): he loses far fewer of these racks on the third foul. 2026-12-14, 150 tables: unplanned 43 of 300, planned 19.
  const st = stage('hall-10'), boss = st.play.boss, sheet = sheetOf(st), memo = { fouls: [0, 2], last: [-1, -1] }, M = Number(process.env.DEZ_SPOTS ?? 150), t0 = Date.now();
  const rnd = rng(42), spots = [];
  for (let t = 0; spots.length < M && t < 50000; t++) {
    const L = randomLayout(rnd, 4), ids = [0, ...L.balls.map(b => b.id)], B = [mk(L.cue.x / 1000, L.cue.y / 1000), ...L.balls.map(b => mk(b.x / 1000, b.y / 1000))];
    const s = { ...newGame(8, 0, false, false, 1), phase: 'play', turn: 1, solids: 0, balls: ids.slice(1), hand: false };
    if (hooked(B, ids, s)) spots.push({ B, ids, s });
  }
  const drill = planned => {
    let outs = 0;
    spots.forEach(({ B, ids, s }, i) => { for (const k of [0, 1]) {
      const dial = planned && onTwo(sheet, memo, s) ? { ...boss.dial, foulOut: true } : boss.dial;
      const mv = think(B.map(b => ({ ...b })), ids, s, st.rating, 7000 + 13 * i + k, 0, st.play.foe.style, Infinity, dial), b = B.map(x => ({ ...x })), r = newRec(), ev = [];
      strike(b[0], mv.shot, stickFor(boss, s, CUE));
      for (let j = 0; j < 60000 && (ev.length = 0, step(b, ev)); j++) record(r, ev, b, ids);
      outs += +ruled(sheet, memo, s, r).s.note.startsWith('Three fouls');
    } });
    return outs;
  };
  const unplanned = drill(false), planned = drill(true), of = 2 * spots.length;
  console.log(`# Dez on two fouls, hooked, ${spots.length} tables x 2, ${((Date.now() - t0) / 1000).toFixed(0)} s: racks lost on the third foul, unplanned ${unplanned} of ${of} (${(100 * unplanned / of).toFixed(1)}%), planned ${planned} (${(100 * planned / of).toFixed(1)}%)`);
  assert.strictEqual(spots.length, M, 'the drill finds its hooked tables');
  assert(unplanned >= of / 10, `hooked on two fouls is a real danger unplanned: ${unplanned} of ${of}`);
  assert(planned < 0.7 * unplanned, `planning for the third foul loses fewer racks: ${planned} vs ${unplanned}`);
  ok('Dez plans for the three-fouls rule: on two, hooked, he loses fewer racks on the third foul than without planning');
}
