// Run: npm run test:calib   (calibration: slow, so not in npm test; CI runs it with npm run test:all. Run it before
// pushing an AI change.) A boss's bent rule keeps her win rate near her listed rating: Juno, the boss of chapter 3, plays
// last pocket (career/sheet.ts lastPocket: the 8 goes where the side's last ball went) and curves round a ball that hooks
// her (#332: her dial, Tier.curve, struck with her Coil's curl, boss.ts stickFor), against a fixed player at her rating,
// on the real engine and rules. A bound seat obeys and plans the pocket through think's pocket (ai/turn.ts think, sheet.ts
// lastOf). Measured on the same seeded racks: the plain tier at her rating with no rule; the rule binding both seats
// (both plan alike); the rule binding her alone, against a player it does not bind, the honest test of what the rule
// costs her; and the stage as she plays it, the rule on both and her curve (JUNOCAL).
import assert from 'node:assert';
import { breakSpot, CUE, rack, step, strike } from '../physics/engine.ts';
import { choose, handCue, judge, moveCue, newGame, newRec, record, setCall, spotBall } from '../rules/rules.ts';
import { stickFor } from '../career/boss.ts';
import { sheetOf } from '../career/progress.ts';
import { bankOf, fresh, lastOf, plain, ruled } from '../career/sheet.ts';
import { stage } from '../career/stages.ts';
import { choiceFor, nextSafeties, safetiesArg, think } from './turn.ts';
let n = 0; const ok = name => console.log(`ok ${++n} ${name}`);
const mk = (x, y) => ({ x, y, vx: 0, vy: 0, wx: 0, wy: 0, wz: 0, on: true });

// One 8-ball rack as the stage plays it (call the 8 only), seat 0 the fixed player at the rating, seat 1 the opponent at
// it with its style, every shot ruled through the sheet, each seat's 8 kept to its last pocket. The breaker alternates
// by seed. No clock (think's deadline Infinity). wrong = the rack ended on an 8 in another pocket than its last ball's.
// With a boss, seat 1 thinks with its dial and strikes with its cue (stickFor), as useAiTurn.ts; curves = its curves
// (Move.kind 'curve'), hit = those whose first hit was legal.
function rack1(level, style, sheet, seed, boss) {
  const [bx, by] = breakSpot(), R = rack(8), safe = [{ row: 0, rack: 0 }, { row: 0, rack: 0 }], ids = [0, ...R.map(([id]) => id)];
  let s = newGame(8, seed % 2, false, bankOf(sheet), seed), B = [mk(bx - 1e-3, by), ...R.map(([, x, y]) => mk(x, y))], memo = fresh(), shots = 0, curves = 0, hit = 0;
  while (s.phase !== 'over' && shots < 200 && !(s.phase === 'break' && shots)) {
    if (s.choice) { s = choose(s, choiceFor(s)); continue; }
    const seat = s.turn, brk = s.phase === 'break'; shots++;
    const mv = think(B.map(x => ({ ...x })), ids, s, level, seed * 1000 + shots + seat * 7919, safetiesArg(safe[seat]), seat ? style : undefined, Infinity, seat ? boss?.dial : undefined, lastOf(sheet, memo, seat));
    if (!brk) safe[seat] = nextSafeties(safe[seat], mv.safety);
    if (mv.at) moveCue(B, mv.at[0], mv.at[1], s.hand); if (mv.call >= 0) s = setCall(s, mv.call);
    const r = newRec(), ev = []; strike(B[0], mv.shot, seat ? stickFor(boss, s, CUE) : CUE);
    for (let k = 0; k < 60000 && (ev.length = 0, step(B, ev)); k++) record(r, ev, B, ids);
    if (mv.kind === 'curve') { curves++; hit += +(r.first >= 0 && !judge(s, r).foul); }
    ({ s, memo } = ruled(sheet, memo, s, r));
    for (const id of s.spot) spotBall(B, ids.indexOf(id)); if (s.hand) handCue(B, s.hand);
  }
  return { won: s.phase === 'over' && s.winner === 1, done: s.phase === 'over', wrong: s.note.endsWith('than the last ball\'s.'), curves, hit };
}

{ // Juno under last pocket: bound both ways, her win rate stays within 8 points of the plain tier's at her rating (about
  // 50%), and neither seat ever drops the 8 in a wrong pocket on a pot it chose. Bound alone, against an unbound player of
  // her rating, she is still well under it: planning the pocket lifts her from 79 of these 300 racks (26.3%, before it
  // planned) to 94 (31.3%), and the gap is open (2026-12-14, 300 racks each: plain 49.3% ±5.7, both bound 53.7% ±5.6,
  // alone 31.3% ±5.2). A dial does not close it at 100 racks: sigma 0.14 39%, budget 30 and tries 3 32%, wPos 1 35%.
  const st = stage('club-10'), style = st.play.foe.style, N = +(process.env.JUNO_RACKS ?? 300), t0 = Date.now(), both = sheetOf(st), alone = { ...both, bent: { ...both.bent, binds: 1 } };
  const tally = (f, sheet, boss) => { let won = 0, done = 0, wrong = 0, curves = 0, hit = 0; for (let i = 0; i < N; i++) { const x = rack1(st.rating, f, sheet, 9000 + i, boss); won += +x.won; done += +x.done; wrong += +x.wrong; curves += x.curves; hit += x.hit; } return { won, done, wrong, curves, hit, rate: won / done }; };
  const rated = tally(undefined, plain(1)), on = tally(style, both), her = tally(style, alone), ci = x => 1.96 * Math.sqrt(x.rate * (1 - x.rate) / x.done);
  const line = (name, x) => `${name}: ${(100 * x.rate).toFixed(1)}% ±${(100 * ci(x)).toFixed(1)} (${x.won}/${x.done}${x.wrong ? `, ${x.wrong} lost to a wrong pocket` : ''})`;
  console.log(`# Juno (rating ${st.rating}, ${style}, rule ${JSON.stringify(st.play.boss.bent)}) vs a fixed player at ${st.rating}, ${N} racks each, ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  console.log(`# ${line('the plain tier, no rule', rated)}   ${line('last pocket, both bound', on)}   ${line('last pocket, Juno alone bound', her)}`);
  for (const x of [rated, on, her]) assert.strictEqual(x.done, N, 'every rack finishes: none is left out of the rate');
  assert.strictEqual(on.wrong + her.wrong, 0, 'no seat ever drops the 8 in a wrong pocket on a pot it chose: the filter holds');
  assert(Math.abs(on.rate - rated.rate) < 0.08, `both bound, her win rate stays near her rating's: ${on.rate.toFixed(3)} vs ${rated.rate.toFixed(3)}`);
  if (N === 300) assert(her.won > 79, `bound alone, planning the pocket wins her more of these racks than the 79 she won before it planned: ${her.won}`);
  ok('Juno\'s win rate under last pocket, both bound, stays near her listed rating; bound alone, planning lifts it');

  // JUNOCAL (#332): the stage as she plays it, the rule on both and her curve, against the plain tier's rate above. Her
  // curve plays only where she had no pot or safety, in place of the tap; it is no safety (turn.ts think), so it does not
  // count to her safeties in a row. Held within 8 points of the plain tier's rate with no offset (Boss.off) on her rating;
  // under 300 racks (JUNO_RACKS) the band widens by the curve's interval, and from 100 racks she must curve. 2026-12-15,
  // 300 racks: 52.7% ±5.6 (158/300) to the plain tier's 49.3% and the rule alone's 53.7%, inside the noise of both; 27
  // curves, 20 of them a legal hit (in a rack her hooks are tighter than aim.test.mjs's one-ball hooks).
  const t1 = Date.now(), cur = tally(style, both, st.play.boss), band = 0.08 + (N < 300 ? ci(cur) : 0);
  console.log(`# ${line('last pocket, both bound, her curve', cur)}, ${cur.curves} curves, ${cur.hit} a legal hit, ${((Date.now() - t1) / 1000).toFixed(0)} s`);
  assert.strictEqual(cur.done, N, 'every rack finishes');
  if (N >= 100) assert(cur.curves > 0, 'she curves');
  assert(Math.abs(cur.rate - rated.rate) < band, `with her curve, her win rate stays near her rating's: ${cur.rate.toFixed(3)} vs ${rated.rate.toFixed(3)} (band ${band.toFixed(3)})`);
  ok('Juno with her curve and the rule: her win rate stays near her listed rating');
}
