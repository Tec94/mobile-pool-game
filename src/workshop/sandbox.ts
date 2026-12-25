// The free table: one value (Sandbox), and a function from the old value to the new one for everything a player does. No
// rules, no opponent, no pay. The screen shows the value and sets no ball itself: while a shot runs, the frame loop steps a
// working copy (struck), and hands it back with shotAtRest. A call that means nothing now gives back the value it got.
// In exact.test.mjs's list of files that may use only the engine's exact maths.
import { type Ball, breakSpot, type Cue, type Ev, type Game, rack, type Shot, strike } from '../physics/engine.ts';
import { cueBack, GRID, nearSpot, type Rec, slideBall, type Spot } from '../rules/rules.ts';
import { advance, type Look, newLook } from '../render/balls.ts';
import { roundShot } from './format.ts';

export type Card = 'ball' | '8' | '9' | 'clear';
// One shot of this play: its number, the balls before it and the rounded stroke; once at rest, what it did and how many ms it ran.
// m = the turn of the balls' faces at the strike (balls.ts Look), so its replay and Take back show the numbers as they lay.
export interface Played { n: number; B: Ball[]; shot: Shot; m?: number[][]; said?: string; ms: number }
export interface Sandbox {
  T: Spot[];            // the layout as set: what is saved. T[i] is the ball B[i], the cue ball first
  state: 'set' | 'play' | 'watch';
  B: Ball[];            // the balls to show at rest: the layout in set up, the leave in play. Never changed in place
  shots: Played[];      // the shots that can be taken back; the last one has no `said` while its balls move
  n: number;            // shots struck in this play; taking one back does not lower it, so the note tells tries apart
  back: Shot | null;    // the stroke just taken back, until the next one: the screen sets its aim and spin and marks its power
  pick: Card | number;  // the card in hand, or the number of the picked ball
  failed: boolean;      // the last save failed
}

const laid = (T: Spot[]): Ball[] => T.map(([, x, y]) => ({ x: x * GRID, y: y * GRID, vx: 0, vy: 0, wx: 0, wy: 0, wz: 0, on: true }));
const grid = (id: number, x: number, y: number): Spot => [id, Math.round(x / GRID), Math.round(y / GRID)];
export const STARTER: Spot[] = [grid(0, ...breakSpot()), [1, 2500, 2500]]; // a short straight shot: the 1 is 35 cm from the corner pocket behind it, on the line
const racked = (game: Game): Spot[] => [grid(0, ...breakSpot()), ...rack(game).map(b => grid(...b))]; // the engine's fixed rack: no seed
// The numbered balls of a layout as text, in any order: two layouts with the same ones are the same rack.
const numbered = (T: Spot[]) => T.slice(1).map(String).sort().join(' ');
const RACKS = [numbered(racked(8)), numbered(racked(9))], GIVEN = ['', numbered(STARTER), ...RACKS]; // GIVEN = not placed by hand

// --- Setting up
const relay = (s: Sandbox, T: Spot[], pick: Sandbox['pick']): Sandbox => ({ ...s, T, B: laid(T), pick });
const last = (s: Sandbox): Played | undefined => s.shots[s.shots.length - 1];
export const moving = (s: Sandbox) => !!last(s) && last(s)!.said === undefined;
// The layout as set, with no shots: also Reset the table.
export const startPlay = (s: Sandbox): Sandbox => ({ ...relay(s, s.T, 'ball'), state: 'play', shots: [], n: 0, back: null });
export const setUp = (s: Sandbox): Sandbox => ({ ...startPlay(s), state: 'set' });
export const open = (T: Spot[]) => startPlay({ T, failed: false } as Sandbox);
// The ball a touch is on, from its distance to each ball's centre in screen points: the nearest within 22, or -1.
export const pickAt = (far: number[]) => { const d = Math.min(...far); return d <= 22 ? far.indexOf(d) : -1; };
export const pickBall = (s: Sandbox, i: number): Sandbox => (s.state === 'set' ? { ...s, pick: s.T[i][0] } : s);
// A tap on free cloth at (x, y) metres: a new ball there, with the lowest free number. With a rack or Clear waiting for its second tap, it only calls that off.
export function place(s: Sandbox, x: number, y: number): Sandbox {
  if (s.state !== 'set' || !Number.isFinite(x) || !Number.isFinite(y)) return s;
  if (s.pick === '8' || s.pick === '9' || s.pick === 'clear' || s.T.length > 15) return { ...s, pick: 'ball' };
  let id = 1; while (s.T.some(b => b[0] === id)) id++;
  const at = nearSpot(s.T, x, y);
  return at ? relay(s, [...s.T, [id, ...at]], id) : s;
}
export const move = (s: Sandbox, i: number, x: number, y: number): Sandbox => (s.state === 'set' && Number.isFinite(x) && Number.isFinite(y) ? relay(s, slideBall(s.T, i, x, y), s.T[i][0]) : s);
export const remove = (s: Sandbox): Sandbox => (s.state === 'set' && typeof s.pick === 'number' && s.pick ? relay(s, s.T.filter(b => b[0] !== s.pick), 'ball') : s);
// A rack or Clear that would replace balls placed by hand waits for a second tap.
export function tapCard(s: Sandbox, c: Card): Sandbox {
  if (s.state !== 'set') return s;
  if (c === 'ball' || (s.pick !== c && !GIVEN.includes(numbered(s.T)))) return { ...s, pick: c };
  return relay(s, c === 'clear' ? s.T.slice(0, 1) : racked(c === '8' ? 8 : 9), 'ball');
}
export const saved = (s: Sandbox, ok: boolean): Sandbox => ({ ...s, failed: !ok });

// --- Playing
// The next stroke may use the cue's break speed: no shot stands in this play, and the numbered balls are a rack card's.
export const breaking = (s: Sandbox) => !s.shots.length && RACKS.includes(numbered(s.T));
export const takeShot = (s: Sandbox, shot: Shot, m?: number[][]): Sandbox =>
  (s.state !== 'play' || moving(s) ? s : { ...s, shots: [...s.shots, { n: s.n + 1, B: s.B, shot: roundShot(shot), m: m?.map(r => [...r]), ms: 0 }], n: s.n + 1, back: null });
// The working copy of a shot, struck. The live shot and its replay both start here, so they cannot differ.
export function struck(p: Played, cue: Cue) { const B = p.B.map(b => ({ ...b })); strike(B[0], p.shot, cue); return B; }
// The balls have come to rest after ms engine steps: B = the working copy, r = the shot's record. A ball that is down stays down, but the cue ball comes back.
export function shotAtRest(s: Sandbox, B: Ball[], r: Pick<Rec, 'pots' | 'off'>, ms: number): Sandbox {
  if (!moving(s)) return s; // the table was reset, or set up, while the balls moved
  const p = last(s)!, now = B.map(b => ({ ...b })), pots = r.pots.map(q => q.id), scratch = !now[0].on;
  if (scratch) cueBack(now, p.B[0].x, p.B[0].y);
  const said = scratch ? 'scratch' : pots.length > 2 ? `potted ${pots.length} balls` : pots.length ? `potted ${pots.join(', ')}` : r.off.length ? `the ${r.off[0]} left the table` : 'nothing potted';
  return { ...s, B: now, shots: [...s.shots.slice(0, -1), { ...p, said, ms }] };
}
export const takeBack = (s: Sandbox): Sandbox => { const p = last(s); return s.state !== 'play' || !p || moving(s) ? s : { ...s, B: p.B, shots: s.shots.slice(0, -1), back: p.shot }; };

// --- Watching the last shot again
export const startWatch = (s: Sandbox): Sandbox => (s.state !== 'play' || !last(s) || moving(s) ? s : { ...s, state: 'watch' });
export const leaveWatch = (s: Sandbox): Sandbox => (s.state === 'watch' ? { ...s, state: 'play' } : s);
// The replay's working copy, changed as it runs: the balls and their look now, the ms of table time played, whether balls
// still move, how fast it plays (1, 1/2, 1/4), whether the player lets it run, the part of a step owed to the next frame, and a copy of the balls and the turn of their faces each KEEP ms.
export interface Replay { B: Ball[]; look: Look; ms: number; run: boolean; speed: number; on: boolean; owed: number; kept: { B: Ball[]; m: number[][] }[] }
const KEEP = 250;
const copy = (B: Ball[], m: number[][]) => ({ B: B.map(b => ({ ...b })), m: m.map(r => [...r]) });
export function newReplay(p: Played, cue: Cue): Replay { const B = struck(p, cue), look = newLook(B); if (p.m) look.m = p.m.map(r => [...r]); return { B, look, ms: 0, run: true, speed: 1, on: true, owed: 0, kept: [copy(B, look.m)] }; }
// It moves: not paused, and balls travel or a pot effect still shows.
export const rolls = (r: Replay) => r.on && (r.run || r.look.fx.length > 0);
// One frame on the screen: ms of real time at the replay's speed, in whole engine steps.
export function play(r: Replay, ms: number, seen?: (ev: Ev[]) => void) {
  if (!r.on) return;
  r.owed += ms * r.speed; const n = Math.floor(r.owed); r.owed -= n;
  if (r.run) forward(r, n, seen); else advance(r.B, r.look, n, false); // the last pot effect outlives the last moving ball
}
// Run on for ms of table time, or to the end. seen gets each step's events, for the sounds.
export function forward(r: Replay, ms: number, seen?: (ev: Ev[]) => void) {
  const from = r.B.flatMap(b => [b.x, b.y]);
  while (ms > 0 && r.run) {
    const n = Math.min(ms, KEEP - r.ms % KEEP); ms -= n;
    r.run = advance(r.B, r.look, n, true, ev => { r.ms++; seen?.(ev); });
    if (r.run && r.ms === r.kept.length * KEEP) r.kept.push(copy(r.B, r.look.m));
  }
  r.look.last.set(from); // the speed streak runs from where this frame began, not from the last copy
}
// Go to a moment, forwards or back: the nearest copy before it, and on from there. No streaks and no pot effects.
export function jump(r: Replay, ms: number) {
  const k = Math.min(r.kept.length - 1, Math.max(0, Math.floor(ms / KEEP))), c = copy(r.kept[k].B, r.kept[k].m);
  r.B = c.B; r.look.m = c.m; r.ms = k * KEEP; r.run = true;
  forward(r, ms - r.ms);
  r.look.fx = []; r.look.last.set(r.B.flatMap(b => [b.x, b.y]));
}
// At its end the replay shows the leave: after a scratch the cue ball is back. A jump starts from a copy, so it shows the shot again.
export function rested(r: Replay, s: Sandbox) {
  if (r.run || r.look.fx.length) return;
  r.B.forEach((b, i) => Object.assign(b, s.B[i])); r.look.last.set(r.B.flatMap(b => [b.x, b.y]));
}

// --- The note's line in each state ('' = nothing to say yet)
export function note(s: Sandbox): string {
  if (s.state === 'watch') return `Replay of shot ${last(s)!.n}`;
  if (s.state === 'play') { const p = moving(s) ? s.shots[s.shots.length - 2] : last(s); return p ? `Shot ${p.n}: ${p.said}` : ''; }
  const balls = s.T.length - 1;
  if (s.pick === '8' || s.pick === '9' || s.pick === 'clear') return `Tap again to replace ${balls} ball${balls === 1 ? '' : 's'}`;
  return s.pick === 0 ? 'The cue ball stays' : s.pick !== 'ball' ? `The ${s.pick}` : balls > 14 ? '15 balls is the most' : s.failed ? 'Not saved' : 'Tap to add. Drag to move.';
}
