// Table sounds from the engine's events: what to play, how loud, which take and when. Pure, so it runs in node tests;
// src/sound/play.ts plays the result. Loudness and take come from how hard the contact was, never from chance, so a
// shot always sounds the same (reels made from the engine match the app).
import type { Ball, Ev } from '../physics/engine.ts';

export type Kind = 'cue' | 'clack' | 'cluster' | 'pocket';
export const TAKES: Record<Kind, number> = { cue: 3, clack: 5, cluster: 5, pocket: 5 }; // files per kind in assets/sfx, softest first
export interface Hit { k: Kind; take: number; gain: number; at: number; key: number; rate?: number } // at = ms into the frame; key = who made it (one ball pair, one ball); rate = the recording's speed, and its pitch with it

// Impact speed in m/s: silent below the first, full loudness at the second (CUE.maxSpeed; the break goes past it). A cue strike is the cue ball's speed, a
// clack the closing speed of the two balls along the line of centres, a pot the ball's speed into the pocket. A cluster
// takes the strength of its loudest clack.
const RANGE: Record<Kind, [number, number]> = { cue: [0.15, 4.5], clack: [0.04, 4.5], cluster: [0.04, 4.5], pocket: [0.08, 3] };
const SPAN = 30; // dB from the softest heard contact to the hardest
export const VOICES = 6, CROWD = 4; // most table sounds a frame plays; this many clacks in one frame are a cluster (the break)

// 0 (just heard) to 1 (full) on a log scale of speed, or -1 when too soft to hear.
export function strength(k: Kind, v: number) { const [lo, hi] = RANGE[k]; return v < lo ? -1 : Math.min(1, Math.log(v / lo) / Math.log(hi / lo)); }
// A hit of strength s: harder hits take louder takes, and odd salts step to a neighbouring take so two equal hits in a row differ.
export function hit(k: Kind, s: number, at: number, key: number, salt: number): Hit {
  const n = TAKES[k], band = Math.min(n - 1, Math.floor(s * n)), take = salt & 1 ? (band < n - 1 ? band + 1 : band - 1) : band;
  return { k, take: Math.max(0, take), gain: 10 ** (-SPAN * (1 - s) / 20), at, key };
}

// The rate of a pot n balls into a visit: 1.5 semitones a ball, and no higher after the sixth, so it still sounds like a ball in a pocket.
export const climb = (n: number) => 2 ** (1.5 * Math.min(n, 5) / 12);

// The strike: the cue ball's speed (m/s) as it leaves the tip.
export function strikeHit(speed: number): Hit | null { const s = strength('cue', speed); return s < 0 ? null : hit('cue', s, 0, -1, 0); }

// One engine step's sounds, added to out. pre = each ball's velocity before the step (Look.pre: vx, vy, z, vz per ball),
// B = the balls after it, at = the step's ms in the frame.
export function hear(ev: Ev[], pre: Float64Array, B: Ball[], at: number, out: Hit[]) {
  for (const e of ev) {
    const a = e.a;
    if (e.t === 'bb' && e.b !== undefined) {
      const b = e.b, dx = B[b].x - B[a].x, dy = B[b].y - B[a].y, d = Math.hypot(dx, dy) || 1;
      const v = Math.abs(((pre[4 * a] - pre[4 * b]) * dx + (pre[4 * a + 1] - pre[4 * b + 1]) * dy) / d), s = strength('clack', v);
      if (s >= 0) out.push(hit('clack', s, at, 100 * Math.min(a, b) + Math.max(a, b), a + b + at));
    } else if (e.t === 'pocket') {
      const s = strength('pocket', Math.hypot(pre[4 * a], pre[4 * a + 1]));
      if (s >= 0) out.push(hit('pocket', s, at, a, a));
    }
    // shortcut: cushions, jaws, landings and the floor are silent until those recordings exist.
  }
}

// A frame's sounds as played: one per pair or ball (the loudest: balls frozen together touch every step), a crowd of
// clacks as one cluster at the first of them (the break), then the loudest VOICES. Sorted by time.
export function mixFrame(hits: Hit[]): Hit[] {
  const one = new Map<string, Hit>();
  for (const h of hits) { const id = h.k + h.key, o = one.get(id); if (!o || h.gain > o.gain) one.set(id, o ? { ...h, at: o.at } : h); }
  let out = [...one.values()];
  const clacks = out.filter(h => h.k === 'clack');
  if (clacks.length >= CROWD) {
    const loud = Math.max(...clacks.map(h => h.gain)), s = 1 + 20 * Math.log10(loud) / SPAN; // the loudest clack's strength
    out = [...out.filter(h => h.k !== 'clack'), hit('cluster', s, Math.min(...clacks.map(h => h.at)), -1, clacks.length)];
  }
  return out.sort((a, b) => b.gain - a.gain).slice(0, VOICES).sort((a, b) => a.at - b.at);
}
