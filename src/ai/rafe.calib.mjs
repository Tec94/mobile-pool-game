// Run: npm run test:calib   (calibration: slow, so not in npm test; CI runs it with npm run test:all. Run it before
// pushing an AI change.) A boss's power keeps his win rate near his listed rating under his bent rule: Rafe, the boss of
// stage 10, must bank the 8 (career/sheet.ts bank8) and banks with his dial (career/boss.ts, ai/turn.ts think), against
// a fixed player at his rating, on the real engine and rules. Compared on the same seeded racks with the plain tier at
// his rating, and with the bind and no dial.
import assert from 'node:assert';
import { breakSpot, rack, step, strike } from '../physics/engine.ts';
import { choose, handCue, moveCue, newGame, newRec, record, setCall, spotBall } from '../rules/rules.ts';
import { sheetOf } from '../career/progress.ts';
import { bankOf, fresh, plain, ruled } from '../career/sheet.ts';
import { stage } from '../career/stages.ts';
import { choiceFor, nextSafeties, safetiesArg, think } from './turn.ts';
let n = 0; const ok = name => console.log(`ok ${++n} ${name}`);
const mk = (x, y) => ({ x, y, vx: 0, vy: 0, wx: 0, wy: 0, wz: 0, on: true });

// One 8-ball rack as the stage plays it (call the 8 only, the bank option by sheet.ts bankOf, as useCareerMatch.ts
// sets it): seat 0 the fixed player at the rating, seat 1 the opponent at it with its style and dial, every shot ruled
// through the sheet. The breaker alternates by seed. No clock (think's deadline Infinity).
function rack1(level, foe, sheet, seed) {
  const [bx, by] = breakSpot(), R = rack(8), safe = [{ row: 0, rack: 0 }, { row: 0, rack: 0 }], ids = [0, ...R.map(([id]) => id)];
  let s = newGame(8, seed % 2, false, bankOf(sheet), seed), B = [mk(bx - 1e-3, by), ...R.map(([, x, y]) => mk(x, y))], memo = fresh(), shots = 0;
  while (s.phase !== 'over' && shots < 200 && !(s.phase === 'break' && shots)) {
    if (s.choice) { s = choose(s, choiceFor(s)); continue; }
    const seat = s.turn, brk = s.phase === 'break'; shots++;
    const mv = think(B.map(x => ({ ...x })), ids, s, level, seed * 1000 + shots + seat * 7919, safetiesArg(safe[seat]), seat ? foe.style : undefined, Infinity, seat ? foe.dial : undefined);
    if (!brk) safe[seat] = nextSafeties(safe[seat], mv.safety);
    if (mv.at) moveCue(B, mv.at[0], mv.at[1], s.hand); if (mv.call >= 0) s = setCall(s, mv.call);
    const r = newRec(), ev = []; strike(B[0], mv.shot);
    for (let k = 0; k < 60000 && (ev.length = 0, step(B, ev)); k++) record(r, ev, B, ids);
    ({ s, memo } = ruled(sheet, memo, s, r));
    for (const id of s.spot) spotBall(B, ids.indexOf(id)); if (s.hand) handCue(B, s.hand);
  }
  return { won: s.phase === 'over' && s.winner === 1, done: s.phase === 'over' };
}

{ // Rafe banks the 8 and plays it near his rating: bound, with his dial, his win rate stays within 6 points of the plain
  // tier's at his rating (about 50% against a player of the same rating); bound with no dial it falls well under it. Fit on
  // 400 racks each: the plain tier 51.2%; the banker style unbound 51.7%; bound, no dial 27.0%; bound with aim 0 and tip 0
  // 51.0%, aim 0 and tip 0.1 47.8%, aim 0.05 and tip 0.1 47.8%, aim 0.2 and tip 0.2 about 43% (150 racks). About 4 min.
  const st = stage('garage-10'), boss = st.play.boss, foe = { style: st.play.foe.style, dial: boss.dial }, N = 300, t0 = Date.now();
  const tally = (f, sheet) => { let won = 0, done = 0; for (let i = 0; i < N; i++) { const x = rack1(st.rating, f, sheet, 9000 + i); won += +x.won; done += +x.done; } return { won, done, rate: won / done }; };
  const rated = tally({}, plain(1)), on = tally(foe, sheetOf(st)), off = tally({ style: foe.style }, sheetOf(st)), ci = x => 1.96 * Math.sqrt(x.rate * (1 - x.rate) / x.done);
  const line = (name, x) => `${name}: ${(100 * x.rate).toFixed(1)}% ±${(100 * ci(x)).toFixed(1)} (${x.won}/${x.done})`;
  console.log(`# Rafe (rating ${st.rating}, ${foe.style}, dial ${JSON.stringify(boss.dial)}) vs a fixed player at ${st.rating}, ${N} racks each, ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  console.log(`# ${line('the plain tier', rated)}   ${line('Rafe bound, with his dial', on)}   ${line('bound, no dial', off)}`);
  assert(Math.abs(on.rate - rated.rate) < 0.06, `bound and with his dial, his win rate stays near his rating's: ${on.rate.toFixed(3)} vs ${rated.rate.toFixed(3)}`);
  assert(off.rate < on.rate - 0.1, `the bind costs him racks his dial wins back: ${off.rate.toFixed(3)} with no dial`);
  ok('Rafe\'s win rate, bound to bank the 8 and with his bank sight, stays near his listed rating');
}
