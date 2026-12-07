// Ranked shot stats for cheat flags (#260): from a match's step log, each seat's shots and, for every clean pot, how far
// the potted ball's line passed from the centre of the pocket it dropped in. An aim aid sends every ball dead centre;
// a person spreads them across the pocket's mouth. The match server (site/worker.js Match) adds a ranked match's stats
// to the player's row when it ends; suspect() says when a row looks too perfect, for a person to review.
import { type Ball, type Ev, type Shot, step, strike } from '../physics/engine.ts';
import { POCKETS } from '../ai/shot-ai.ts';
import { begin, play } from './replay.ts';
import type { Setup, Step } from './protocol.ts';

const WIDE = 100; // mm: a line passing further from the pocket than this was no direct pot (a bank, a kiss in): not counted

// A shot's watcher, fed the balls and events after every engine step: a pot is clean when the ball's first contact on the
// shot was the cue ball and nothing touched it after (no combination, no kiss). Its miss = how far the line it left on
// passes from the centre of the pocket's window (the AI's POCKETS: the middle of the mouth a ball must pass, not the
// hole behind it), in mm.
function watch() {
  const from = new Map<number, { x: number; y: number; vx: number; vy: number } | null>(), misses: number[] = [];
  const see = (B: Ball[], ev: Ev[]) => {
    for (const e of ev) {
      if (e.t === 'bb') for (const [j, k] of [[e.a, e.b], [e.b, e.a]]) if (j) { const b = B[j!]; from.set(j!, from.has(j!) || k !== 0 ? null : { x: b.x, y: b.y, vx: b.vx, vy: b.vy }); }
      const d = e.t === 'pocket' && e.a ? from.get(e.a) : null;
      if (!d) continue;
      const near = (p: { x: number; y: number }) => Math.hypot(p.x - e.x * 1000, p.y - e.y * 1000), pk = POCKETS.reduce((a, b) => (near(b) < near(a) ? b : a));
      const miss = Math.abs(d.vx * (pk.y - d.y * 1000) - d.vy * (pk.x - d.x * 1000)) / Math.hypot(d.vx, d.vy);
      if (miss <= WIDE) misses.push(miss);
    }
  };
  return { see, misses };
}

// The misses of one shot from balls B (B[0] the cue ball), played on a copy.
export function missesOf(B: Ball[], shot: Shot): number[] {
  const S = B.map(b => ({ ...b })), w = watch(), ev: Ev[] = [];
  strike(S[0], shot);
  for (let k = 0; k < 30000 && (ev.length = 0, step(S, ev)); k++) w.see(S, ev);
  return w.misses;
}

// A seat's stats: shots after the break and clean pots, their misses' sum and sum of squares (mm), and its decision times
// (from its turn to its shot: n of them, their sum and sum of squares in s). Sums, so a player's matches add up.
export interface Aim { shots: number; pots: number; off: number; off2: number; n: number; t: number; t2: number }
export const NONE: Aim = { shots: 0, pots: 0, off: 0, off2: 0, n: 0, t: 0, t2: 0 };
// A match's stats by seat, from its setup and step log replayed (a match's worth of shots on the engine) and the decision
// times the match server kept: [seat, ms] a shot; one that is not a number is left out.
export function aimOf(m: Setup, log: Step[], times: [number, number][] = []): [Aim, Aim] {
  const out: [Aim, Aim] = [{ ...NONE }, { ...NONE }];
  let t = begin(m);
  for (const p of log) {
    const s = t.s, w = watch(), seat = out[s.turn], counted = p.t === 'shot' && s.phase === 'play'; // over: the next rack's break
    t = play(m, t, p, counted ? w.see : undefined);
    if (counted) { seat.shots++; seat.pots += w.misses.length; for (const x of w.misses) { seat.off += x; seat.off2 += x * x; } }
  }
  for (const [k, ms] of times) if (Number.isFinite(ms)) { const a = out[k], x = ms / 1000; a.n++; a.t += x; a.t2 += x * x; } // NaN: a start the server did not keep
  return out;
}

// The flag rule's thresholds. The repo is public, so these are safe defaults only: the match server reads the real ones
// from the FLAG_RULE secret (JSON, any of these keys), and a person reviews every flag (npm run flags in site/).
// pots, miss: at least pots clean pots, their mean miss under miss mm. On 400 seeded tables (accuracy.calib.mjs) Legend,
// the best AI tier a player meets, missed by 5.7 mm on average (355 pots, median 3.7) and the Chinese Masters, aim all but
// perfect, by 3.1 (298 pots, median 1.5): the default is under both. times, quick, even: at least times decisions, their
// mean under quick s or their spread (standard deviation) under even s.
export const RULE = { pots: 50, miss: 3, times: 50, quick: 1, even: 0.25 };
export type Rule = typeof RULE;
// RULE with what json sets over it; a key that is not RULE's or not a number is left out, and JSON that does not parse
// to an object is no override at all.
export function ruleOf(json?: string): Rule {
  let o: unknown = null; try { o = JSON.parse(json ?? ''); } catch {}
  const set = o && typeof o === 'object' && !Array.isArray(o) ? Object.entries(o).filter(([k, v]) => Object.hasOwn(RULE, k) && Number.isFinite(v)) : [];
  return { ...RULE, ...Object.fromEntries(set) };
}
// The stats look too perfect for a person: a person reviews them before any wipe or ban.
export function suspect(a: Aim, r: Rule = RULE) {
  const mean = a.t / a.n, sd = Math.sqrt(Math.max(0, a.t2 / a.n - mean * mean));
  return (a.pots >= r.pots && a.off / a.pots < r.miss) || (a.n >= r.times && (mean < r.quick || sd < r.even));
}
