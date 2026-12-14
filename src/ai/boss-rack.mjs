// One rack (8-ball, or 9-ball for a stage's margin) for a boss's calibration (kit.calib.mjs, mara.calib.mjs), as rafe.calib.mjs plays it: seat 0 a fixed
// player at the rating, seat 1 the opponent at it with its style and dial, every shot ruled through the sheet (call the 8
// only, the bank option by sheet.ts bankOf, as useCareerMatch.ts sets it). With a boss, seat 1 plays his trick through
// career/boss.ts as the app does (useAiTurn.ts, GameScreen.tsx): a blind think at thinkAt, the Wits after each strike, and
// a turn-ending miss taken back to the table kept at the strike, and his strike with the Plumb's dead stop (stickFor: Dez). The breaker alternates by seed. No clock (Infinity).
import { breakSpot, CUE, rack, step, strike } from '../physics/engine.ts';
import { choose, handCue, moveCue, newGame, newRec, record, setCall, spotBall } from '../rules/rules.ts';
import { deadStop, kept, sharp, stickFor, struck, takesBack, thinkAt, tookBack } from '../career/boss.ts';
import { bankOf, fresh, onTwo, ruled } from '../career/sheet.ts';
import { choiceFor, nextSafeties, safetiesArg, think } from './turn.ts';

const mk = (x, y) => ({ x, y, vx: 0, vy: 0, wx: 0, wy: 0, wz: 0, on: true });
// won = seat 1 won the rack; overs, backs, stops = its overdrive strikes, take-backs and dead stops; theirs = the object balls seat 1 potted;
// out = the seat that lost the rack on a third foul in a row (-1: none). Under threeFouls seat 1 plans for its third foul
// (sheet.ts onTwo: foulOut on its dial) unless foe.unplanned.
export function bossRack(level, foe, sheet, seed, boss, game = 8) {
  const [bx, by] = breakSpot(), R = rack(game), safe = [{ row: 0, rack: 0 }, { row: 0, rack: 0 }], ids = [0, ...R.map(([id]) => id)];
  let s = newGame(game, seed % 2, false, bankOf(sheet), seed), B = [mk(bx - 1e-3, by), ...R.map(([, x, y]) => mk(x, y))], memo = fresh(), w = sharp(), shots = 0, overs = 0, backs = 0, stops = 0, theirs = 0;
  while (s.phase !== 'over' && shots < 200 && !(s.phase === 'break' && shots)) {
    if (s.choice) { s = choose(s, choiceFor(s)); continue; }
    const seat = s.turn, brk = s.phase === 'break'; shots++;
    const mv = think(B.map(x => ({ ...x })), ids, s, seat && boss ? thinkAt(boss, level, w) : level, seed * 1000 + shots + seat * 7919, safetiesArg(safe[seat]), seat ? foe.style : undefined, Infinity, seat ? (!foe.unplanned && onTwo(sheet, memo, s) ? { ...foe.dial, foulOut: true } : foe.dial) : undefined);
    if (!brk) safe[seat] = nextSafeties(safe[seat], mv.safety);
    if (mv.at) moveCue(B, mv.at[0], mv.at[1], s.hand);
    const before = s, keep = seat && boss?.back ? kept(B, s, mv.safety) : null;
    if (mv.call >= 0) s = setCall(s, mv.call);
    if (seat && boss) { w = struck(w, mv.over); overs += +!!mv.over; }
    const r = newRec(), ev = []; strike(B[0], mv.shot, seat ? stickFor(boss, s, CUE) : CUE);
    for (let k = 0; k < 60000 && (ev.length = 0, step(B, ev)); k++) { if (seat && !brk && r.first < 0 && ev.some(deadStop)) stops++; record(r, ev, B, ids); }
    ({ s, memo } = ruled(sheet, memo, s, r));
    if (keep && takesBack(boss, w, before, s, keep.safety)) { B = keep.B; s = { ...keep.rules }; w = tookBack(w, before); backs++; continue; }
    if (seat) theirs += r.pots.filter(p => p.id).length;
    for (const id of s.spot) spotBall(B, ids.indexOf(id)); if (s.hand) handCue(B, s.hand);
  }
  return { won: s.phase === 'over' && s.winner === 1, done: s.phase === 'over', overs, backs, stops, theirs, out: s.phase === 'over' && s.note.startsWith('Three fouls') ? 1 - s.winner : -1 };
}
// N racks from seed 9000: seat 1's wins over the racks that finished, with its overdrives, take-backs and dead stops, and
// the racks each seat lost on three fouls (outs).
export function tally(level, foe, sheet, N, boss) {
  let won = 0, done = 0, overs = 0, backs = 0, stops = 0; const outs = [0, 0];
  for (let i = 0; i < N; i++) { const x = bossRack(level, foe, sheet, 9000 + i, boss); won += +x.won; done += +x.done; overs += x.overs; backs += x.backs; stops += x.stops; if (x.out >= 0) outs[x.out]++; }
  return { won, done, rate: won / done, overs, backs, stops, outs };
}
export const line = (name, x) => `${name}: ${(100 * x.rate).toFixed(1)}% ±${(100 * 1.96 * Math.sqrt(x.rate * (1 - x.rate) / x.done)).toFixed(1)} (${x.won}/${x.done})`;
