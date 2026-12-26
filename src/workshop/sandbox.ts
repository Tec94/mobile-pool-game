// A Workshop table on the screen: one value (Sandbox), and a function from the old value to the new one for everything a
// player does. No opponent, no pay. The screen shows the value and sets no ball itself: while a shot runs, the frame loop
// steps a working copy (struck), and hands it back with shotAtRest. A call that means nothing now gives back the value it got.
// Building the table is build.ts; what its pieces and its goal do is level.ts.
// In exact.test.mjs's list of files that may use only the engine's exact maths.
import { type Ball, breakSpot, type Cue, type Ev, type Game, rack, type Shot, strike } from '../physics/engine.ts';
import { cueBack, GRID, type Rec, type Spot } from '../rules/rules.ts';
import { advance, type Look, newLook } from '../render/balls.ts';
import { aim, type Build, buildNote } from './build.ts';
import { roundShot, type Table } from './format.ts';
import { copyLevel, houseStroke, judge, lay, type Level, type LevelEv, type Run, runFor, stepX, type Verdict } from './level.ts';

// One shot: the table before it and the rounded stroke; once at rest, how many ms it ran. x = level.ts steps the table, not
// the engine alone. m = the turn of the balls' faces at the strike (balls.ts Look), so its replay and Take back show the numbers as they lay.
export interface Stroke { L: Level; shot: Shot; ms: number; x: boolean; m?: number[][] }
export interface Played extends Stroke { n: number; said?: string } // its number, and what it did, once at rest
export interface Sandbox extends Build { // t = the table as set: what is saved
  own: boolean;         // the player's own table, not an opened code
  kept: boolean;        // a table of the Shelf: the server has seen its proof clear, so its par shows at once and its solution as this phone plays it
  state: 'set' | 'play' | 'watch' | 'solve';
  L: Level;             // the table to show at rest: as set in set up, the leave in play. Never changed in place
  shots: Played[];      // the shots of this play or try; the last one has no `said` while its balls move
  n: number;            // shots struck in this play; taking one back does not lower it, so the note tells tries apart
  back: Shot | null;    // the stroke just taken back, until the next one: the screen sets its aim and spin and marks its power
  end: Verdict;         // of the try on a table with a goal: 'on' = it goes on
  solution: Stroke[];   // an opened code's proof, once the app has played it and it cleared; of a kept table the strokes played so far
  stale: boolean;       // a kept table's proof did not clear on this phone
  k: number;            // the stroke of the solution on show
  failed: boolean;      // the last save failed
}

const grid = (id: number, x: number, y: number): Spot => [id, Math.round(x / GRID), Math.round(y / GRID)];
export const CUE_ONLY: Spot[] = [grid(0, ...breakSpot())]; // a new table
export const STARTER: Spot[] = [...CUE_ONLY, [1, 2500, 2500]]; // a short straight shot: the 1 is 35 cm from the corner pocket behind it, on the line
// The numbered balls of a layout as text, in any order: two layouts with the same ones are the same rack.
const numbered = (T: Spot[]) => T.slice(1).map(String).sort().join(' ');
const RACKS = ([8, 9] as Game[]).map(g => numbered([...CUE_ONLY, ...rack(g).map(b => grid(...b))])); // the engine's fixed racks: no seed

export const hasGoal = (t: Table) => t.goal.kind !== 255; // House Cue, no Take back, a verdict
const last = (s: Sandbox): Played | undefined => s.shots[s.shots.length - 1];
export const moving = (s: Sandbox) => !!last(s) && last(s)!.said === undefined;
export const open = (t: Table, own = true, kept = false): Sandbox => ({ t, own, kept, stale: false, state: 'play', tool: 'ball', pick: null, say: '', L: lay(t), shots: [], n: 0, back: null, end: 'on', solution: [], k: 0, failed: false });
// The table as set, with no shots: also Reset the table, and Again.
export const startPlay = (s: Sandbox): Sandbox => ({ ...open(s.t, s.own, s.kept), solution: s.solution, stale: s.stale, failed: s.failed });
export const setUp = (s: Sandbox): Sandbox => (s.own ? { ...startPlay(s), state: 'set' } : s);
// A step of the builder (build.ts), in set up only.
export function build(s: Sandbox, f: (s: Sandbox) => Sandbox | null): Sandbox { const to = s.state === 'set' && f(s); return !to ? s : to.t === s.t ? to : { ...to, L: lay(to.t) }; }
export const saved = (s: Sandbox, ok: boolean): Sandbox => ({ ...s, failed: !ok });
// An opened table as the player's own, on the bench. It keeps the proof only when the app has seen it clear, or the server has.
export const copyOf = (s: Sandbox): Sandbox => setUp({ ...s, own: true, kept: false, solution: [], t: { ...s.t, proof: s.kept || s.solution.length ? s.t.proof : [] } });
// The proof of an opened code, played by itself (level.ts runOn): once it has cleared, its par and its solution show.
export const proven = (s: Sandbox, r: Run): Sandbox => (!s.own && (r.ok || s.kept) ? { ...s, solution: r.log.slice(0, played(r)).map(q => ({ ...q, x: true })), stale: r.over && !r.ok } : s);
const played = (r: Run) => r.log.length - (r.rolls ? 1 : 0); // the strokes that have come to rest
const SLICE = 4; // ms of a frame an opened table's proof may take
// A frame's part of the proof, never more than SLICE ms of the caller's clock: a kept table shows each stroke as it comes to rest.
export function proofFrame(s: Sandbox, r: Run, clock: () => number): Sandbox { runFor(r, SLICE, clock); return r.over || (s.kept && played(r) > s.solution.length) ? proven(s, r) : s; }
const par = (s: Sandbox) => (s.own || s.kept ? s.t.proof.length : s.solution.length);

// --- Playing
// The next stroke may use the cue's break speed: a free table, no shot stands in this play, and the numbered balls are a full rack.
export const breaking = (s: Sandbox) => !hasGoal(s.t) && !s.shots.length && RACKS.includes(numbered(s.t.balls));
export const takeShot = (s: Sandbox, shot: Shot, m?: number[][]): Sandbox =>
  (s.state !== 'play' || moving(s) || s.end !== 'on' ? s : { ...s, shots: [...s.shots, { n: s.n + 1, L: s.L, shot: hasGoal(s.t) ? houseStroke(shot) : roundShot(shot), x: hasGoal(s.t) || !!s.t.pieces.length, m: m?.map(r => [...r]), ms: 0 }], n: s.n + 1, back: null });
// The working copy of a shot, struck. The live shot and its replay both start here, so they cannot differ.
export function struck(p: Stroke, cue: Cue) { const L = copyLevel(p.L); strike(L.B[0], p.shot, cue); return L; }
// What the frame loop steps once a table is asked for: a copy of the table at rest; while a shot runs, the level and the step the loop has, or the balls would stop.
export interface Stepped { level?: Level; go?: (B: Ball[], ev: Ev[]) => boolean }
export const handOver = (s: Sandbox, { level, go }: Stepped) => (moving(s) && level ? { level, go } : { level: copyLevel(s.L), go: undefined });
// The balls have come to rest after ms engine steps: L = the working copy, r = the shot's record. A ball that is down stays
// down, but on a free table the cue ball comes back, from a track too. A goal is judged; an own table's first clear, or one
// in fewer shots, is its proof.
// shortcut: a cue ball whose place is taken goes to the nearest place free of balls, which can lie in a wall; look at the pieces too if a player meets it.
export function shotAtRest(s: Sandbox, L: Level, r: Pick<Rec, 'pots' | 'off'>, ms: number): Sandbox {
  if (!moving(s)) return s; // the table was reset, or set up, while the balls moved
  const p = last(s)!, now = copyLevel(L), pots = r.pots.map(q => q.id), goal = hasGoal(s.t), scratch = !now.B[0].on;
  if (scratch && !goal) { cueBack(now.B, p.L.B[0].x, p.L.B[0].y); now.ride[0] = null; now.gone[0] = ''; }
  const said = scratch ? 'scratch' : pots.length > 2 ? `potted ${pots.length} balls` : pots.length ? `potted ${pots.join(', ')}` : r.off.length ? `the ${r.off[0]} left the table` : 'nothing potted';
  const shots = [...s.shots.slice(0, -1), { ...p, said, ms }], end = goal ? judge(s.t.goal, now, shots.length) : 'on', best = end === 'clear' && s.own && !(par(s) && par(s) <= shots.length);
  return { ...s, L: now, shots, end, t: best ? { ...s.t, proof: shots.map(q => q.shot) } : s.t };
}
export const takeBack = (s: Sandbox): Sandbox => { const p = last(s); return s.state !== 'play' || !p || moving(s) || hasGoal(s.t) ? s : { ...s, L: p.L, shots: s.shots.slice(0, -1), back: p.shot }; };

// The balls as drawn: one on a track is on the table for the eye, though the engine has it as gone.
export const shownBalls = (L: Level): Ball[] => L.B.map((b, i) => (L.ride[i] ? { ...b, on: true } : b));

// --- Watching the last shot again
export const startWatch = (s: Sandbox): Sandbox => (s.state !== 'play' || !last(s) || moving(s) ? s : { ...s, state: 'watch' });
// The solution's stroke k, in the same replay.
export const showStroke = (s: Sandbox, k: number): Sandbox => (s.solution[k] && !moving(s) ? { ...s, state: 'solve', k } : s);
export const canSolve = (s: Sandbox) => (s.kept || s.solution.length > 0) && s.state !== 'solve'; // there is a solution to ask for
export const hasNext = (s: Sandbox) => !!s.solution[s.k + 1]; // and it has been played
export const filmed = (s: Sandbox): Stroke => (s.state === 'solve' ? s.solution[s.k] : last(s)!);
// Done: back to the leave; after the solution, to the start of a try.
export const leaveWatch = (s: Sandbox): Sandbox => (s.state === 'watch' ? { ...s, state: 'play' } : s.state === 'solve' ? startPlay(s) : s);
// The replay's working copy, changed as it runs: the table (riders on a track too) and the balls' look now, the ms of table time played, whether balls
// still move, how fast it plays (1, 1/2, 1/4), whether the player lets it run, the part of a step owed to the next frame, and a copy of the table and the turn of the faces each KEEP ms.
export interface Replay { L: Level; x: boolean; look: Look; ms: number; run: boolean; speed: number; on: boolean; owed: number; kept: { L: Level; m: number[][] }[] }
const KEEP = 250;
const copy = (L: Level, m: number[][]) => ({ L: copyLevel(L), m: m.map(r => [...r]) });
export function newReplay(p: Stroke, cue: Cue): Replay { const L = struck(p, cue), look = newLook(L.B); if (p.m) look.m = p.m.map(r => [...r]); return { L, x: p.x, look, ms: 0, run: true, speed: 1, on: true, owed: 0, kept: [copy(L, look.m)] }; }
// It moves: not paused, and balls travel or a pot effect still shows.
export const rolls = (r: Replay) => r.on && (r.run || r.look.fx.length > 0);
// One frame on the screen: ms of real time at the replay's speed, in whole engine steps.
// The step of a table level.ts plays, for the frame loop and the replay. None = the engine's own.
export const stepOf = (x: boolean, L: Level) => (x ? (_: Ball[], ev: Ev[]) => stepX(L, ev as LevelEv[]) : undefined);
export function play(r: Replay, ms: number, seen?: (ev: Ev[]) => void) {
  if (!r.on) return;
  r.owed += ms * r.speed; const n = Math.floor(r.owed); r.owed -= n;
  if (r.run) forward(r, n, seen); else advance(r.L.B, r.look, n, false); // the last pot effect outlives the last moving ball
}
// Run on for ms of table time, or to the end. seen gets each step's events, for the sounds.
export function forward(r: Replay, ms: number, seen?: (ev: Ev[]) => void) {
  const from = r.L.B.flatMap(b => [b.x, b.y]);
  while (ms > 0 && r.run) {
    const n = Math.min(ms, KEEP - r.ms % KEEP); ms -= n;
    r.run = advance(r.L.B, r.look, n, true, ev => { r.ms++; seen?.(ev); }, stepOf(r.x, r.L));
    if (r.run && r.ms === r.kept.length * KEEP) r.kept.push(copy(r.L, r.look.m));
  }
  r.look.last.set(from); // the speed streak runs from where this frame began, not from the last copy
}
// Go to a moment, forwards or back: the nearest copy before it, and on from there. No streaks and no pot effects.
export function jump(r: Replay, ms: number) {
  const k = Math.min(r.kept.length - 1, Math.max(0, Math.floor(ms / KEEP))), c = copy(r.kept[k].L, r.kept[k].m);
  r.L = c.L; r.look.m = c.m; r.ms = k * KEEP; r.run = true;
  forward(r, ms - r.ms);
  r.look.fx = []; r.look.last.set(r.L.B.flatMap(b => [b.x, b.y]));
}
// At its end the replay of a shot shows the leave: after a scratch the cue ball is back. A jump starts from a copy, so it shows the shot again.
export function rested(r: Replay, s: Sandbox) {
  if (r.run || r.look.fx.length || s.state === 'solve') return;
  r.L.B.forEach((b, i) => Object.assign(b, s.L.B[i])); r.L.ride = copyLevel(s.L).ride; r.look.last.set(r.L.B.flatMap(b => [b.x, b.y]));
}

// --- Words
export const verdict = (s: Sandbox) => (s.end === 'clear' ? `Cleared in ${s.shots.length}` : s.end === 'scratch' ? 'Scratch' : 'Not yet');
// The note's line in each state ('' = nothing to say yet)
export function note(s: Sandbox): string {
  if (s.state === 'solve') return s.stale && !hasNext(s) ? 'This solution needs the newest game.' : `Solution · Shot ${s.k + 1} of ${s.t.proof.length}`;
  if (s.state === 'watch') return `Replay of shot ${last(s)!.n}`;
  if (s.state === 'set') return buildNote(s, s.failed);
  if (hasGoal(s.t)) return s.end !== 'on' ? '' : `${aim(s.t.goal)} · Shot ${s.shots.length + (moving(s) ? 0 : 1)} of ${s.t.goal.shots}${par(s) ? ` · Par ${par(s)}` : ''}`;
  const p = moving(s) ? s.shots[s.shots.length - 2] : last(s); return p ? `Shot ${p.n}: ${p.said}` : '';
}
