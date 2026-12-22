// The per-side rule sheet (SPEC "E1: the per-side rule sheet"): the rules of a Career match that differ by side, round
// the rules module's judge(). It adds no field to State and changes no ruling of the rules module, so the replay hash
// and PROTOCOL stay as they are. What it needs beyond State is its memo, saved with the match (tournament/snap.ts).
// Built so far: each side's race and who breaks (Getting Weight, #318); bent bank8 (Rafe, #322); bent lastPocket and from
// (Closing Time and Juno, #327); the clock (Kit and Mara, #328); bent threeFouls (Dez, #329); limit.power (Soft Touch,
// #330: capped); limit.guide (Lights Low, #331: guideCap, cutGuide).
import { judge, type Player, type Rec, type State } from '../rules/rules.ts';
import type { CueId } from '../progress/cues.ts';
import type { Mark } from './run.ts';
import { shorten } from '../shot/aim.ts';

// race = the racks the side needs to win the match; cue = side 0's cue on loan, side 1's cue for its card and token;
// trick = the side plays its cue's trick.
export interface Side { race: number; cue?: CueId; trick?: boolean }
// sides: 0 the player, 1 the opponent. breaks = who breaks every rack, or the break alternates (WPA 1.3).
export interface Sheet {
  sides: [Side, Side];
  breaks: 'alternate' | 0 | 1;
  bent?: { rule: 'bank8' | 'lastPocket' | 'threeFouls'; binds: 0 | 1 | 'both' };
  clock?: { shot: number; extensions?: number } | { bank: number }; // seconds of aiming; the player only
  limit?: { power?: number; guide?: number }; // the player only
  from?: string; // an authored layout: the match starts mid-rack
  racks?: number; // every rack is played while the player can still win them all (Winner Stays: 3, the sweep is its third star)
}
// The sheet's memo: each side's fouls in a row, and the pocket of each side's last ball down (-1 = none yet).
export interface Memo { fouls: [number, number]; last: [number, number] }
export const fresh = (): Memo => ({ fouls: [0, 0], last: [-1, -1] });
// A saved memo (tournament/snap.ts) if it is well formed, else a fresh one.
export const memoOf = (x: any): Memo => ([x?.fouls, x?.last].every(p => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite)) ? x : fresh());
// A match as every match was before the sheet: both sides race to race, and the break alternates.
export const plain = (race: number): Sheet => ({ sides: [{ race }, { race }], breaks: 'alternate' });
// The side that won the match with this score (racks won, the player's first): the one at its own race; the player's
// once the sheet's racks are played too. -1 = none yet.
export const won = (sh: Sheet, score: readonly number[]): -1 | Player => (score[0] >= sh.sides[0].race && score[0] + score[1] >= (sh.racks ?? 0) ? 0 : score[1] >= sh.sides[1].race ? 1 : -1);
// The match once a rack is over, by the score with that rack counted (a match with no sheet: plain(race)). over = it ends;
// won = the player won it, by the sheet and not by the last rack (Winner Stays plays the third rack at 2-0: 2-1 with it
// lost is a win); early = lost on an early 8 (pay.ts settle pays nothing), only when the match is lost.
export const matchEnd = (sh: Sheet, score: readonly number[], early: boolean) => { const w = won(sh, score); return { over: w >= 0, won: w === 0, early: w === 1 && early }; };
// Who breaks a new rack: the sheet's side, or alt, the breaker the alternating break gives (no sheet: alt).
export const breakOf = (sh: Sheet | undefined, alt: Player): Player => (sh && sh.breaks !== 'alternate' ? sh.breaks : alt);
// The power a pull of the player's stands for under the sheet's limit (Soft Touch): held at limit.power of full power
// after the break; the break, the opponent's shots and a sheet with no limit as pulled. power = the pull's, the cue's trick applied.
export const capped = (sh: Sheet | undefined, s: Pick<State, 'turn' | 'phase'>, power: number) => (sh?.limit?.power && s.turn === 0 && s.phase !== 'break' ? Math.min(sh.limit.power, power) : power);
// The least pull that strikes at the limit: the rail's mark, where its fill stops (Soft Touch). power = the pull's, the
// cue's trick applied: pull times a factor below the limit (the Ram's Overdrive). undefined = no limit now.
export const capPull = (sh: Sheet | undefined, s: Pick<State, 'turn' | 'phase'>, power: (pull: number) => number) => { const c = capped(sh, s, 1); return c < 1 ? (c * c) / power(c) : undefined; };
// The player's guide limit now (Lights Low), metres past the first thing the cue ball meets: the player's every shot,
// the break too. undefined = no limit (the opponent's turn, or none on the sheet).
export const guideCap = (sh: Sheet | undefined, s: Pick<State, 'turn'>) => (sh?.limit?.guide !== undefined && s.turn === 0 ? sh.limit.guide : undefined);
// A guide (shot/aim.ts aimGuide) cut to len metres past its base (the first ball, or the first cushion of a kick), whatever
// the Aim, the cue or its trick drew: the cue ball's line on, the object ball's line and the stub. A kick's line cut short
// of its ball (the Vernier's) loses the ghost ball, the ball and its line, so nothing shows where the kick lands.
export function cutGuide<G extends { path: number[][]; ob: number[][]; ghost?: number[] | null; first: number; stub: number[][]; base: number }>(g: G, len: number): G {
  const at = g.path[g.base - 1], tail = g.path.slice(g.base - 1), cut = shorten(tail, len), more = (p: number[][]) => p.slice(1).reduce((a, q, i) => a + Math.hypot(q[0] - p[i][0], q[1] - p[i][1]), 0);
  const kick = !!g.ghost && Math.hypot(g.ghost[0] - at[0], g.ghost[1] - at[1]) > 1e-6, run = more(tail);
  if (kick && run > len) return { ...g, path: [...g.path.slice(0, g.base), ...cut.slice(1)], ghost: undefined, first: -1, ob: [], stub: [] };
  const left = kick ? len - run : len; // a near kick: what its line to the ball leaves
  return { ...g, path: [...g.path.slice(0, g.base), ...cut.slice(1)], ob: shorten(g.ob, left), stub: g.stub.length ? shorten(g.stub, left) : g.stub };
}
// The match's bank option (rules.ts newGame): on under a bent bank8, so the bound side must bank the 8.
export const bankOf = (sh?: Sheet): 0 | 1 => (sh?.bent?.rule === 'bank8' ? 1 : 0);
// The pocket side's 8 must go in under a bent lastPocket that binds it: its last ball's (memo.last). -1 = any pocket (no
// such rule, or no ball of the side's is down yet).
export const lastOf = (sh: Sheet | undefined, m: Memo, side: Player) => (sh?.bent?.rule === 'lastPocket' && (sh.bent.binds === 'both' || sh.bent.binds === side) ? m.last[side] : -1);
// The side's next foul loses it the rack: a bent threeFouls binds it and it has two in a row (8-ball, as ruled). The AI
// plans for it: its dial gains foulOut (ai/shot-ai.ts Tier; useAiTurn.ts, boss-rack.mjs).
export const onTwo = (sh: Sheet | undefined, m: Memo, s: Pick<State, 'game' | 'turn'>) => sh?.bent?.rule === 'threeFouls' && s.game === 8 && (sh.bent.binds === 'both' || sh.bent.binds === s.turn) && m.fouls[s.turn] >= 2;
// The table's marks under a bent lastPocket (render/marks.ts): each bound side's 8 pocket, in that side's colour, once
// its last ball is down (it is on the 8). mine = the player's too, bound or not (a stage whose theme it is: Closing Time).
export const lastMarks = (sh: Sheet | undefined, m: Memo, s: State, mine = false): Mark[] => (s.phase !== 'play' || s.solids < 0 ? [] : ([0, 1] as const)
  .filter(p => (lastOf(sh, m, p) >= 0 || (mine && !p && m.last[0] >= 0)) && !s.balls.some(id => id !== 8 && (id < 8) === (s.solids === p))).map(p => ({ t: 'pocket', pocket: m.last[p], side: p })));
// The ruling on a shot played from s, and the memo after it. by = the ruling without the sheet (judge, or judge as the
// cue tricks change it: progress/tricks.ts rule). bent bank8: the match plays with the bank option on (rules.ts light
// lights the cushions for a side on the 8), and the cushions go dark when the side to shoot is not bound. bent
// lastPocket: a rack the shooter won with the 8 in another pocket than its last ball's (lastOf) is lost. bent threeFouls:
// the third foul in a row by a bound side loses it the rack (memo.fouls).
export function ruled(sh: Sheet, m: Memo, s: State, r: Rec, push = false, by: (s: State, r: Rec, push: boolean) => State = judge) {
  const b = by(s, r, push), bent = sh.bent, me = s.turn, memo: Memo = { fouls: [...m.fouls], last: [...m.last] };
  const lit = bent?.rule === 'bank8' && bent.binds !== 'both' && bent.binds !== b.turn ? { ...b, lit: [] } : b, at = lastOf(sh, m, me), eight = r.pots.find(p => p.id === 8);
  const n: State = at >= 0 && lit.winner === me && eight && eight.pocket !== at ? { ...lit, winner: (1 - me) as Player, note: 'Lost the rack: the 8 went in another pocket than the last ball\'s.' } : lit;
  memo.fouls[me] = n.foul ? m.fouls[me] + 1 : 0;
  // bent threeFouls (8-ball; 9-ball has its own, rules.ts 5.8): the bound shooter's third foul in a row loses the rack.
  // The second warns on the ruling, as the banner shows it (the plate's marks count them).
  const bound = bent?.rule === 'threeFouls' && s.game === 8 && (bent.binds === 'both' || bent.binds === me) && n.phase !== 'over';
  if (bound && memo.fouls[me] >= 3)
    return { s: { ...n, phase: 'over', winner: (1 - me) as Player, hand: false, choice: null, lit: [], note: 'Three fouls in a row: the rack is lost.' } as State, memo };
  // Each ball potted is its side's last ball, whoever potted it (open table: the shooter's); of two on one shot the later
  // counts, in the order the engine saw them fall. The 8 is no side's last ball: a side's last ball and the 8 on one shot is
  // already the 8 down early (rules.ts), so the 8 goes in the pocket of the last ball down before it.
  for (const p of r.pots) if (p.id && !(s.game === 8 && p.id === 8)) memo.last[n.solids < 0 ? me : (p.id < 8) === (n.solids === 0) ? 0 : 1] = p.pocket;
  return { s: bound && memo.fouls[me] === 2 ? { ...n, note: `${n.note} Next foul loses the rack.` } : n, memo };
}
