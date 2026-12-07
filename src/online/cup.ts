// Friend cups (#262): a host and 3 to 7 friends in a single-elimination bracket of 4 or 8 that the server makes, seeds and
// moves on (site/worker.js cups). Pure, so the Worker and the app read a bracket the same way: the seeding, the results by
// slot with the byes, a walkover for a match nobody finished, how far a player got and what that pays.
// A slot is a match of the bracket, numbered as an AI cup's (src/tournament/bracket.ts sides): the first round in bracket
// order, then the next round, then the final. A seat is a player's seed, 0 the top one.
import { rng } from '../ai/shot-ai.ts';
import { online, type Pay } from '../progress/pay.ts';
import { prize, roundOf, sides, STAKES } from '../tournament/bracket.ts';

// The first round by seed, in bracket order: the top seed meets the lowest, and seeds 1 and 2 meet only in the final.
export const ORDER: Record<4 | 8, number[]> = { 4: [0, 3, 1, 2], 8: [0, 7, 3, 4, 1, 6, 2, 5] };
// 4 players play a bracket of 4; 5 to 8 one of 8, the seeds past the players are byes (so the top seeds have them).
export const sizeOf = (n: number): 4 | 8 => (n <= 4 ? 4 : 8);

// The seeding: the highest level first, players on the same level in an order drawn from the cup's seed (the server's).
export function seeded<T extends { level: number }>(players: T[], seed: number): T[] {
  const rnd = rng(seed), b = [...players];
  for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
  return b.sort((x, y) => y.level - x.level); // a stable sort: the drawn order holds within a level
}

// A slot's result: the side that went through (0 = its first), with no match played for a bye; wo = a walkover whose
// winner never came to the match (nobody came, or the other side left or blocked): like a bye, no match won.
export interface Res { w: 0 | 1; bye?: true; wo?: true }
// The two seats of slot m (null = not known yet, a seat past n a bye).
export const sideOf = (size: 4 | 8, res: (Res | null)[], m: number) => sides({ slots: ORDER[size], res }, m);
// Every slot's result for n players: ended[m] = the result of the match in slot m once it ended, else a bye where the
// first round has a seat past n, else null.
export function results(size: 4 | 8, n: number, ended: (Res | null | undefined)[]): (Res | null)[] {
  const res: (Res | null)[] = [];
  for (let m = 0; m < size - 1; m++) {
    const [a, b] = sideOf(size, res, m), r = ended[m];
    res.push(r ? r : m < size / 2 && (a! >= n || b! >= n) ? { w: b! >= n ? 0 : 1, bye: true } : null);
  }
  return res;
}

// How far seat got: matches won, rounds come through (a bye or a walkover counts here, never as a match won), and whether the cup is
// over for it (out, or champion).
export function finish(size: 4 | 8, res: (Res | null)[], seat: number) {
  let won = 0, reached = 0, done = false;
  for (let m = 0; m < size - 1 && !done; m++) {
    const s = sideOf(size, res, m).indexOf(seat), r = res[m];
    if (s < 0 || !r) continue;
    if (r.w === s) { reached++; if (!r.bye && !r.wo) won++; } else done = true;
  }
  return { won, reached, done: done || reached === Math.log2(size) };
}

// A cup match nobody finished: live, a seat that has not come 15 min after the match was made loses to the one who
// came (neither came: the higher seed wins, top = its side), and one both came to but left a day goes to the higher seed;
// turn by turn, past its turn's day the player to play loses (LATE_MS more: the match server's own alarm ends it first),
// the higher seed when nobody opened it. null = it may still be played. came = the seats that came (1 host, 2 guest,
// bits), turn and due as the matches row has them (schema.sql).
export const SHOW_MS = 15 * 60_000, STALL_MS = 24 * 3600_000, LATE_MS = 5 * 60_000;
export interface Played { created: number; came: number; async: number | boolean; turn: number | null; due: number | null }
export function walkover(r: Played, now: number, top: 0 | 1): 0 | 1 | null {
  if (r.async) return r.due === null || now < r.due + LATE_MS ? null : !r.came ? top : r.turn === 1 ? 0 : 1;
  if (now < r.created + SHOW_MS || (r.came === 3 && now < r.created + STALL_MS)) return null;
  return r.came === 1 ? 0 : r.came === 2 ? 1 : top;
}

// A cup match pays as a friend game (pay.ts online) times its round's stakes, as an AI cup's match does.
export const cupStakes = (size: 4 | 8, m: number) => STAKES[roundAt(size, m)];
// The round slot m is in, 0 the first.
export const roundAt = (size: 4 | 8, m: number) => roundOf({ slots: ORDER[size] }, m);
// The prize of a finish place: an AI cup's (bracket.ts prize) at the City cup's base (the mid tier), times a friend
// game's online pay (0.75: the 1.5 online base, half for friends). Champion all, runner-up half, out in a semifinal of 8
// a fifth, out in the first match played nothing: a bye wins no match.
export function cupPrize(size: 4 | 8, best: 1 | 3 | 5, won: number, reached: number): Pay {
  const xp = Math.round(prize({ cup: 1, size, best }, won ? reached : 0).xp * online(true).tour);
  return { xp, coins: Math.round(xp / 2) };
}
