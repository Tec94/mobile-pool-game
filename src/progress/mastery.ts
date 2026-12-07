// The old cue mastery (extra v1 features plan, cue levels and tuning), replaced by cue levels (levels.ts): read from the
// profile only for the move into cue levels (levels.ts migrate), and kept in it, as it was, for an older app on another
// device. A cue earned the XP of what was played with it and climbed mastery levels 1 to 5; each level from 2 gave a
// tuning point, and a point plus coins (a paid step) added +1 to Power, Spin or Aim.
// Also the Maxxed's pick, whose stats no level changes.
import { CUE_IDS, CUES, type CueId, type CueInfo, dial, type Stat, STATS } from './cues.ts';
import type { Profile } from './profile.ts';

// xp = cue XP earned; power, spin, aim = points on each stat; paid = coin steps paid, so moving points was free.
export interface Mastery { xp: number; power: number; spin: number; aim: number; paid: number }
export const NONE: Mastery = { xp: 0, power: 0, spin: 0, aim: 0, paid: 0 };
const MASTERY_XP = [0, 300, 1000, 2500, 5000]; // total cue XP for mastery levels 1 to 5
const STEP_COINS = [300, 600, 1200, 2400];    // the coins of the 1st to 4th point on a cue
const MAX_TUNE = 2;                           // at most +2 on a stat, and no stat above 10

// Mastery level from cue XP.
export function masteryLevel(xp: number) {
  let level = 1;
  while (level < MASTERY_XP.length && xp >= MASTERY_XP[level]) level++;
  return { level };
}
const used = (m: Mastery) => m.power + m.spin + m.aim;
// The tuning points a cue's mastery earned.
export const points = (m: Mastery) => masteryLevel(m.xp).level - 1;
// A cue that took no tuning (the Twig is the worst cue on purpose).
export const tunable = (id: CueId) => (CUES[id] as CueInfo).tune !== false;
const locked = (id: CueId, stat: Stat) => !!(CUES[id] as CueInfo).lock?.includes(stat);
// The coins paid for a cue's tuning steps, for a refund.
export const paidCoins = (m: Mastery) => STEP_COINS.slice(0, m.paid).reduce((a, b) => a + b, 0);
// The Maxxed's Statmaxxing: the stat the player picked is 10 and the other two are 5 (a dial: lv = its level against
// the AI, else 1). With no pick yet, Aim.
export const maxStats = (pick: Stat = 'aim', lv = 1) => { const o = dial('maxxed', 'maxStats(): the other 2 stats 5', lv); return { power: o, spin: o, aim: o, [pick]: 10 }; };
export const nextPick = (pick: Stat = 'aim'): Stat => STATS[(STATS.indexOf(pick) + 1) % STATS.length];

// Mastery from the saved text, like readProfile: numbers out of range are fixed (readOne), and points that do not fit
// the level or the paid steps, or break a cap or a lock, are taken off (fit; the cue XP and the paid steps stay).
export function readOne(r: any): Mastery | null {
  if (!r || typeof r !== 'object') return null;
  const num = (v: unknown, max: number) => (typeof v === 'number' && v >= 0 ? Math.min(max, Math.floor(v)) : 0), xp = num(r.xp, 1e9);
  return { xp, power: num(r.power, MAX_TUNE), spin: num(r.spin, MAX_TUNE), aim: num(r.aim, MAX_TUNE), paid: Math.min(num(r.paid, STEP_COINS.length), masteryLevel(xp).level - 1) }; // no paid step past the level's points
}
export function fit(id: CueId, m: Mastery): Mastery {
  const fits = tunable(id) && used(m) <= Math.min(points(m), m.paid) && STATS.every(s => CUES[id][s] + m[s] <= 10 && !(m[s] && locked(id, s)));
  return fits ? m : { ...NONE, xp: m.xp, paid: m.paid };
}
export function readMastery(o: any): Profile['mastery'] {
  const out: Profile['mastery'] = {};
  for (const id of CUE_IDS) { const m = readOne(o?.[id]); if (m) out[id] = fit(id, m); }
  return out;
}
