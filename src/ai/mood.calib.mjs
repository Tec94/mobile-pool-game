// Run: npm run test:calib   (calibration: slow, so not in npm test; CI runs it with npm run test:all. Run it before
// pushing an AI change.) A reactive opponent's mood sizes (career/stages.ts Foe.mood) keep its win rate near its listed
// rating: Sal, the coaster of stage 5, against a fixed player, with the mood on and off, on the real engine and rules.
import assert from 'node:assert';
import { breakSpot, rack, step, strike } from '../physics/engine.ts';
import { choose, handCue, judge, moveCue, newGame, newRec, record, setCall, spotBall } from '../rules/rules.ts';
import { calm, mood, rated, seenOf } from '../career/mood.ts';
import { stage } from '../career/stages.ts';
import { choiceFor, nextSafeties, safetiesArg, think } from './turn.ts';
let n = 0; const ok = name => console.log(`ok ${++n} ${name}`);
const mk = (x, y) => ({ x, y, vx: 0, vy: 0, wx: 0, wy: 0, wz: 0, on: true });

// One 8-ball rack as the stage plays it (call the 8 only): seat 0 the fixed player at the stage's rating, seat 1 the
// opponent at it, plus its mood's offset at each think when def is given, stepped at each ruling as GameScreen.tsx does.
// The breaker alternates by seed. No clock (think's deadline Infinity): the same search whatever the machine's load.
function rack1(level, def, seed) {
  const [bx, by] = breakSpot(), R = rack(8), safe = [{ row: 0, rack: 0 }, { row: 0, rack: 0 }], ids = [0, ...R.map(([id]) => id)];
  let s = newGame(8, seed % 2, false, 0, seed), B = [mk(bx - 1e-3, by), ...R.map(([, x, y]) => mk(x, y))], m = def && calm(def), shots = 0, woke = false;
  while (s.phase !== 'over' && shots < 200 && !(s.phase === 'break' && shots)) {
    if (s.choice) { s = choose(s, choiceFor(s)); continue; }
    const seat = s.turn, brk = s.phase === 'break'; shots++;
    const mv = think(B.map(x => ({ ...x })), ids, s, seat ? rated(level, m) : level, seed * 1000 + shots + seat * 7919, safetiesArg(safe[seat]), undefined, Infinity);
    if (!brk) safe[seat] = nextSafeties(safe[seat], mv.safety);
    if (mv.at) moveCue(B, mv.at[0], mv.at[1], s.hand); if (mv.call >= 0) s = setCall(s, mv.call);
    const r = newRec(), ev = []; strike(B[0], mv.shot);
    for (let k = 0; k < 60000 && (ev.length = 0, step(B, ev)); k++) record(r, ev, B, ids);
    const was = s; s = judge(s, r);
    for (const id of s.spot) spotBall(B, ids.indexOf(id)); if (s.hand) handCue(B, s.hand);
    if (m) { m = mood(def, m, seenOf(was, s, B, ids)); woke ||= m.awake; }
  }
  return { won: s.phase === 'over' && s.winner === 1, done: s.phase === 'over', woke };
}

{ // Sal coasts, then wakes: on the same seeded racks, his win rate with the mood stays within 6 points of his win rate
  // without it, the plain tier at his listed rating (about 50% against a player of the same rating). The sizes were fit on
  // 1500 racks each: off 50.1%; -0.3/+0.5 50.1%, -0.3/+0.3 47.9%, -0.4/+0.4 48.3%. About 80 s.
  const st = stage('garage-5'), def = st.play.foe.mood, N = 400, t0 = Date.now();
  const tally = on => { let won = 0, done = 0, woke = 0; for (let i = 0; i < N; i++) { const x = rack1(st.rating, on ? def : undefined, 9000 + i); won += +x.won; done += +x.done; woke += +x.woke; } return { won, done, woke, rate: won / done }; };
  const off = tally(false), on = tally(true), ci = x => 1.96 * Math.sqrt(x.rate * (1 - x.rate) / x.done);
  console.log(`# Sal (rating ${st.rating}, coaster lead ${def.lead}, under ${def.under}, over ${def.over}) vs a fixed player at ${st.rating}, ${N} racks each, ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  console.log(`# mood off: ${(100 * off.rate).toFixed(1)}% ±${(100 * ci(off)).toFixed(1)} (${off.won}/${off.done})   mood on: ${(100 * on.rate).toFixed(1)}% ±${(100 * ci(on)).toFixed(1)} (${on.won}/${on.done}), awake in ${(100 * on.woke / N).toFixed(0)}% of racks`);
  assert(on.woke > 0.1 * N && on.woke < 0.9 * N, `the lead wakes him in some racks and not in others (${on.woke} of ${N})`);
  assert(Math.abs(on.rate - off.rate) < 0.06, `with the mood his win rate stays near his rating's: on ${on.rate.toFixed(3)}, off ${off.rate.toFixed(3)}`);
  ok('Sal\'s win rate with his mood stays near his listed rating');
}
