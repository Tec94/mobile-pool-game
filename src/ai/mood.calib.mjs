// Run: npm run test:calib   (calibration: slow, so not in npm test; CI runs it with npm run test:all. Run it before
// pushing an AI change.) A reactive opponent's mood sizes (career/stages.ts Foe.mood) keep its win rate near its listed
// rating: Sal, the coaster of stage 5, against a fixed player, with the mood on and off, on the real engine and rules.
import assert from 'node:assert';
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads';
import { breakSpot, rack, step, strike } from '../physics/engine.ts';
import { choose, handCue, judge, moveCue, newGame, newRec, record, setCall, spotBall } from '../rules/rules.ts';
import { calm, mood, rated, seenOf } from '../career/mood.ts';
import { stage } from '../career/stages.ts';
import { choiceFor, nextSafeties, safetiesArg, think } from './turn.ts';
let n = 0; const ok = name => console.log(`ok ${++n} ${name}`);
const mk = (x, y) => ({ x, y, vx: 0, vy: 0, wx: 0, wy: 0, wz: 0, on: true });

// One rack as the stage plays it (8-ball: call the 8 only; 9-ball: today's rules, Ned's): seat 0 the fixed player at the stage's rating, seat 1 the
// opponent at it, plus its mood's offset at each think when def is given, stepped at each ruling as GameScreen.tsx does.
// me: the player's style (src/ai/styles.ts), none for the plain tier.
// The breaker alternates by seed. No clock (think's deadline Infinity): the same search whatever the machine's load.
function rack1(level, def, seed, me, game = 8) {
  const [bx, by] = breakSpot(), R = rack(game), safe = [{ row: 0, rack: 0 }, { row: 0, rack: 0 }], ids = [0, ...R.map(([id]) => id)];
  let s = newGame(game, seed % 2, false, 0, seed), B = [mk(bx - 1e-3, by), ...R.map(([, x, y]) => mk(x, y))], m = def && calm(def), shots = 0, woke = false, moved = false;
  while (s.phase !== 'over' && shots < 200 && !(s.phase === 'break' && shots)) {
    if (s.choice) { s = choose(s, choiceFor(s)); continue; }
    const seat = s.turn, brk = s.phase === 'break'; shots++;
    const mv = think(B.map(x => ({ ...x })), ids, s, seat ? rated(level, m) : level, seed * 1000 + shots + seat * 7919, safetiesArg(safe[seat]), seat ? undefined : me, Infinity);
    if (!brk) safe[seat] = nextSafeties(safe[seat], mv.safety);
    if (mv.at) moveCue(B, mv.at[0], mv.at[1], s.hand); if (mv.call >= 0) s = setCall(s, mv.call);
    const r = newRec(), ev = []; strike(B[0], mv.shot);
    for (let k = 0; k < 60000 && (ev.length = 0, step(B, ev)); k++) record(r, ev, B, ids);
    const was = s; s = judge(s, r);
    for (const id of s.spot) spotBall(B, ids.indexOf(id)); if (s.hand) handCue(B, s.hand);
    if (m) { m = mood(def, m, seenOf(was, s, B, ids)); woke ||= m.awake; moved ||= m.off !== calm(def).off; }
  }
  return { won: s.phase === 'over' && s.winner === 1, done: s.phase === 'over', woke, moved };
}
// The stage's opponent on N seeded racks with its mood on or off, against a player of style me: its wins, and the racks the
// mood moved and woke in.
function tally({ id, N, me, on }) {
  const st = stage(id), def = on ? st.play.foe.mood : undefined; let won = 0, done = 0, woke = 0, moved = 0;
  for (let i = 0; i < N; i++) { const x = rack1(st.rating, def, 9000 + i, me, st.play.game); won += +x.won; done += +x.done; woke += +x.woke; moved += +x.moved; }
  return { won, done, woke, moved, rate: won / done };
}
// Both tallies, each on a thread of its own: this file is over an hour of one core. The racks are seeded and take no clock,
// so the threads change no number.
const thread = workerData => new Promise((res, rej) => new Worker(new URL(import.meta.url), { workerData }).once('message', res).once('error', rej));
async function moodRates(id, N, me) {
  const st = stage(id), def = st.play.foe.mood, t0 = Date.now();
  const [off, on] = await Promise.all([false, true].map(on => thread({ id, N, me, on }))), ci = x => 1.96 * Math.sqrt(x.rate * (1 - x.rate) / x.done);
  console.log(`# ${st.play.foe.name} (${st.play.game}-ball, rating ${st.rating}, ${JSON.stringify(def)}) vs a fixed ${me ?? 'plain'} player at ${st.rating}, ${N} racks each, ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  console.log(`# mood off: ${(100 * off.rate).toFixed(1)}% ±${(100 * ci(off)).toFixed(1)} (${off.won}/${off.done})   mood on: ${(100 * on.rate).toFixed(1)}% ±${(100 * ci(on)).toFixed(1)} (${on.won}/${on.done}), moved in ${(100 * on.moved / N).toFixed(0)}% of racks`);
  return { off, on };
}

async function sal() { // Sal coasts, then wakes: on the same seeded racks, his win rate with the mood stays within 6 points of his win rate
  // without it, the plain tier at his listed rating (about 50% against a player of the same rating). The sizes were fit on
  // 1500 racks each: off 50.1%; -0.3/+0.5 50.1%, -0.3/+0.3 47.9%, -0.4/+0.4 48.3%.
  const N = 400, { off, on } = await moodRates('garage-5', N);
  assert(on.woke > 0.1 * N && on.woke < 0.9 * N, `the lead wakes him in some racks and not in others (${on.woke} of ${N})`);
  assert(Math.abs(on.rate - off.rate) < 0.06, `with the mood his win rate stays near his rating's: on ${on.rate.toFixed(3)}, off ${off.rate.toFixed(3)}`);
  ok('Sal\'s win rate with his mood stays near his listed rating');
}

// The same check for the other moods (#330). Rhea's nerves needs a hook (rules.ts hooked: no legal ball in a straight
// line), which the plain tier leaves in 5% of racks; she plays a player who plays safe (the wall style), as her stage
// asks, and her mood must move in 5% of racks. Fit on these 400 racks (#330 DESIGN-CALLS.md): Rhea against the wall,
// off 60.3%, nerves 2 shots -0.5 60.3%, -1 60.3% (moved in 38); against the plain tier off 50.8%, -1 50.8% (moved in 19).
// Viv against the plain tier: off 44.0%, hot +0.15 a pot up to +0.45 51.8%, +0.1 up to +0.3 47.3% (moved in 393).
// Since the aim errors of 2027-01-02 Viv, Isla and Dov play 1600 racks: the gap of two runs of 400 moves by 7 points on luck
// alone, past the limit of 6. Viv: 8.8 on the first 400, 2.6 on 1600; Isla: -6.5 and 0.1; Dov: 5.6 and 4.1. On 1600 racks
// Viv at +0.15 up to +0.45 is 2.9, so the 51.8% above was mostly luck; at +0.3 up to +0.9 she is 7.0 and fails.
const rheaViv = () => Promise.all([['bar-5', 'Rhea, rattled when hooked', 'wall', 0.05], ['club-5', 'Viv, sharper with each pot', undefined, 0.1, 1600]].map(async ([id, name, me, some, N = 400]) => {
  const { off, on } = await moodRates(id, N, me);
  assert(on.moved > some * N, `${name}: the mood moves in some racks (${on.moved} of ${N})`);
  assert(Math.abs(on.rate - off.rate) < 0.06, `${name}: with the mood her win rate stays near her rating's: on ${on.rate.toFixed(3)}, off ${off.rate.toFixed(3)}`);
  ok(`${name}: her win rate with her mood stays near her listed rating`);
}));

// Chapters 4 to 6 (#331), the same checks on the same 400 seeded racks (a fit of each, DESIGN-CALLS-data.md, BENCH.md):
// Ned plays 9-ball (a hook = no straight line to the lowest ball, so it comes more often than in 8-ball) against the wall
// style: off 50.2%, nerves 2 shots -1 49.5%, moved in 67 racks (against the plain tier: 50.2%, 51.7%, 61). Dov wakes at two
// up, so in two racks of three: off 47.5%, -0.3/+0.5 52.3% (woke in 267), -0.4/+0.4 51.0% (woke in 272). Isla against the plain tier: off 49.5%, hot +0.1 a
// pot up to +0.3 51.5%, moved in 335. About 4 to 25 minutes of one core each: the ratings are 3.8 to 5.1.
const nedDovIsla = () => Promise.all([['hall-5', 'Ned, rattled when hooked (9-ball)', 'wall', 0.05], ['floor-5', 'Dov, the coaster who wakes at two up', undefined, 0, true, 1600], ['penthouse-5', 'Isla, sharper with each pot', undefined, 0.1, false, 1600]].map(async ([id, name, me, some, wake, N = 400]) => {
  const { off, on } = await moodRates(id, N, me);
  if (wake) assert(on.woke > 0.1 * N && on.woke < 0.9 * N, `${name}: the lead wakes him in some racks and not in others (${on.woke} of ${N})`);
  else assert(on.moved > some * N, `${name}: the mood moves in some racks (${on.moved} of ${N})`);
  assert(Math.abs(on.rate - off.rate) < 0.06, `${name}: with the mood the win rate stays near the rating's: on ${on.rate.toFixed(3)}, off ${off.rate.toFixed(3)}`);
  ok(`${name}: the win rate with the mood stays near the listed rating`);
}));

if (isMainThread) await Promise.all([sal(), rheaViv(), nedDovIsla()]);
else parentPort.postMessage(tally(workerData));
