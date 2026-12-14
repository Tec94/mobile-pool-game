// The clock against the AI (SPEC E1 `clock`, #328): it binds the player only and runs only while the player aims, so
// the caller ticks it with aiming false while balls roll, on the AI's turn, while paused or in the background. Pure: the
// table screen ticks it (useAimClock.ts) and saves it with the match (tournament/snap.ts). Running out is the rules'
// timeUp, called once (out).
import type { Sheet } from './sheet.ts';

// shot = seconds a shot, extensions = presses a rack that each add a shot's seconds; bank = seconds of aiming a rack.
export type ClockDef = NonNullable<Sheet['clock']>;
// left = ms of aiming left; ext = extensions left this rack; out = time was called this turn.
export interface Clock { left: number; ext: number; out: boolean }
const shotOf = (d: ClockDef) => ('shot' in d ? d.shot : 0);
// A new rack's clock: a whole shot and every extension, or the whole bank.
export const full = (d: ClockDef): Clock => ('bank' in d ? { left: d.bank * 1000, ext: 0, out: false } : { left: d.shot * 1000, ext: d.extensions ?? 0, out: false });
// ms passed; the clock falls only while aiming. out = this tick ran it out: the one time out of the turn (an empty bank runs out at once).
export function tick(c: Clock, ms: number, aiming: boolean) {
  if (!aiming || c.out) return { clock: c, out: false };
  const left = Math.max(0, c.left - ms);
  return { clock: { ...c, left, out: !left }, out: !left };
}
// An extension pressed: a shot's seconds more, once per extension left, and not after time is out.
export const extend = (d: ClockDef, c: Clock): Clock => (c.ext > 0 && !c.out && shotOf(d) ? { left: c.left + shotOf(d) * 1000, ext: c.ext - 1, out: false } : c);
// After any ruling, for the next shot: a shot clock is whole again (its extensions stay as spent); a bank carries on.
export const ruledClock = (d: ClockDef, c: Clock): Clock => ('bank' in d ? { ...c, out: false } : { ...c, left: d.shot * 1000, out: false });
// A saved clock (tournament/snap.ts) if it is well formed for this stage, else a full one.
export function clockOf(d: ClockDef, x: any): Clock {
  const most = full(d), ok = !!x && Number.isFinite(x.left) && x.left >= 0 && Number.isInteger(x.ext) && x.ext >= 0 && x.ext <= most.ext && typeof x.out === 'boolean';
  return ok ? { left: x.left, ext: x.ext, out: x.out } : most;
}
