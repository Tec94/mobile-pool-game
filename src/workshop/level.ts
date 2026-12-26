// A Workshop table in play: what the engine does not know (ramps, tracks, the goal, the 30 seconds of a stroke) round its
// step(). The app and the server judge a table with this file, so it is in exact.test.mjs's list of files that may use only
// the engine's exact maths. It runs on the JS thread: quiet() knows no ramp or track, so there is no fast path.
import { type Ball, type Cue, type Ev, P, type Pieces, type Shot, step, strike } from '../physics/engine.ts';
import { GRID } from '../rules/rules.ts';
import { type Goal, HOUSE, RADIUS, roundShot, type Table } from './format.ts';

const MOUTH = 0.05; // m: how near its first point a track takes a ball
const PACE = 0.7, KICK = 1.2, UP = 0.42, ON = 0.9075; // m/s a track keeps at least; m/s a bumper adds; a ramp throws at 25 degrees
const LIMIT = 30000, AIR = 32000; // steps: a stroke ends at the first with no ball in the air, and at the second whatever flies

export type LevelEv = Omit<Ev, 't'> & { t: Ev['t'] | 'in' | 'out' | 'ramp' };
export interface Ramp { x: number; y: number; ex: number; ey: number; l: number } // its start, its direction, its length
export interface Track { pts: number[][]; len: number[]; total: number }
interface Ride { k: number; s: number; v: number } // on track k, s metres along, at v m/s
// The state of a table: ball i is ids[i]. ride[i] = ball i on a track (the engine sees it as gone: read where(), never `on`),
// gone[i] = how it left the table, n = the steps of the stroke that runs. pc, ramps and tracks never change.
export interface Level { B: Ball[]; ids: number[]; pc?: Pieces; ramps: Ramp[]; tracks: Track[]; ride: (Ride | null)[]; gone: ('' | 'pocket' | 'off')[]; n: number; was: number[] }

export function lay({ balls, pieces }: Pick<Table, 'balls' | 'pieces'>): Level {
  const m = pieces.map(p => ({ k: p.k, at: p.at.map(([x, y]) => [x * GRID, y * GRID]) })), len = (a: number[], b: number[]) => { const x = b[0] - a[0], y = b[1] - a[1]; return Math.sqrt(x * x + y * y); };
  const walls = m.filter(p => p.k === 'wall' || p.k === 'gate').flatMap(({ k, at: [a, b] }) => {
    const l = len(a, b), row = (a: number[], b: number[], side: number) => [...a, ...b, -(b[1] - a[1]) / l, (b[0] - a[0]) / l, 1 / (l * l), side], side = k === 'gate' ? -1 : 0; // a gate stops a ball on its right
    return [row(a, b, side), row(b, a, 0 - side)];
  });
  const posts = m.filter(p => p.k === 'post' || p.k === 'bumper').map(({ k, at: [a] }) => (k === 'post' ? [...a, RADIUS.post * GRID, 0] : [...a, RADIUS.bumper * GRID, KICK]));
  return {
    B: balls.map(([, x, y]) => ({ x: x * GRID, y: y * GRID, vx: 0, vy: 0, wx: 0, wy: 0, wz: 0, on: true })), ids: balls.map(b => b[0]),
    ...((walls.length || posts.length) && { pc: { walls, posts } }), // none: the engine's own path, for a table with no solid piece
    ramps: m.filter(p => p.k === 'ramp').map(({ at: [a, b] }) => { const l = len(a, b); return { x: a[0], y: a[1], ex: (b[0] - a[0]) / l, ey: (b[1] - a[1]) / l, l }; }),
    tracks: m.filter(p => p.k === 'track').map(({ at: pts }) => { const l = pts.slice(1).map((q, i) => len(pts[i], q)); return { pts, len: l, total: l.reduce((a, b) => a + b, 0) }; }),
    ride: balls.map(() => null), gone: balls.map(() => ''), n: 0, was: [],
  };
}
// A copy that plays on by itself.
export const copyLevel = (T: Level): Level => ({ ...T, B: T.B.map(b => ({ ...b })), ride: T.ride.map(r => r && { ...r }), gone: [...T.gone], was: [] });
export const where = (T: Level, i: number) => (T.ride[i] ? 'track' : T.gone[i] || (T.B[i].z || T.B[i].vz ? 'air' : 'cloth'));

// The place s metres along a track, and the way it points there.
function along(t: Track, s: number) {
  let i = 0; while (i < t.len.length - 1 && s > t.len[i]) s -= t.len[i++];
  const a = t.pts[i], b = t.pts[i + 1], l = t.len[i], u = Math.min(1, s / l), dx = b[0] - a[0], dy = b[1] - a[1];
  return [a[0] + dx * u, a[1] + dy * u, dx / l, dy / l];
}
// Ball i's millisecond on its track. True while it travels: not while it waits at the end for a ball to clear the way.
function carry(T: Level, i: number, ev: LevelEv[]) {
  const r = T.ride[i]!, t = T.tracks[r.k], b = T.B[i];
  if (r.s < t.total) { r.v = Math.max(PACE, r.v - P.mur * P.g * P.h); r.s = Math.min(t.total, r.s + r.v * P.h); [b.x, b.y] = along(t, r.s); return true; }
  const [x, y, dx, dy] = along(t, t.total);
  if (T.B.some(o => o.on && (o.x - x) * (o.x - x) + (o.y - y) * (o.y - y) < 4 * P.R * P.R)) return false;
  T.ride[i] = null; Object.assign(b, { x, y, vx: dx * r.v, vy: dy * r.v, wx: -dy * r.v / P.R, wy: dx * r.v / P.R, wz: 0, on: true });
  ev.push({ t: 'out', a: i, x, y }); return true;
}
// One step (1 ms) of the table. ev gains its events. False = the stroke is over: every ball rests, or its time is up.
export function stepX(T: Level, ev: LevelEv[]): boolean {
  const { B, ride, gone, was, ramps, tracks } = T, from = ev.length;
  if (ramps.length) for (let i = 0; i < B.length; i++) { was[2 * i] = B[i].x; was[2 * i + 1] = B[i].y; }
  let moving = step(B, ev as Ev[], T.pc);
  for (let e = from; e < ev.length; e++) { const { t, a } = ev[e]; if (t === 'pocket' || t === 'off') gone[a] = t; }
  for (let i = 0; i < B.length; i++) {
    const b = B[i];
    if (ride[i]) { if (carry(T, i, ev)) moving = true; continue; }
    if (!b.on || b.z || b.vz || !(b.vx || b.vy)) continue;
    const k = tracks.findIndex((t, k) => { // a mouth takes a ball that rolls into it along the track's first stretch, one ball at a time
      const [p, q] = t.pts, ox = b.x - p[0], oy = b.y - p[1];
      return ox * ox + oy * oy < MOUTH * MOUTH && b.vx * (q[0] - p[0]) + b.vy * (q[1] - p[1]) > 0 && !ride.some(r => r?.k === k);
    });
    if (k >= 0) {
      ride[i] = { k, s: 0, v: Math.sqrt(b.vx * b.vx + b.vy * b.vy) }; ev.push({ t: 'in', a: i, x: b.x, y: b.y });
      b.on = false; b.vx = b.vy = b.wx = b.wy = b.wz = 0; continue;
    }
    for (const r of ramps) { // a lip throws a ball that crosses it from its left side, between its ends
      const side = (x: number, y: number) => (y - r.y) * r.ex - (x - r.x) * r.ey, u = (b.x - r.x) * r.ex + (b.y - r.y) * r.ey;
      if (!(side(was[2 * i], was[2 * i + 1]) > 0 && side(b.x, b.y) <= 0 && u >= 0 && u <= r.l)) continue;
      b.vz = UP * Math.sqrt(b.vx * b.vx + b.vy * b.vy); b.vx *= ON; b.vy *= ON; ev.push({ t: 'ramp', a: i, x: b.x, y: b.y }); break;
    }
  }
  T.n++;
  if (moving && T.n >= LIMIT) {
    if (T.n >= AIR) B.forEach((b, i) => { if (b.on && (b.z || b.vz)) { b.on = false; b.z = b.vz = 0; gone[i] = 'off'; ev.push({ t: 'off', a: i, x: b.x, y: b.y }); } });
    if (!B.some(b => b.on && (b.z || b.vz))) { moving = false; for (const b of B) b.vx = b.vy = b.wx = b.wy = b.wz = 0; } // a ball on a track keeps its place and its speed for the next stroke
  }
  if (!moving) T.n = 0;
  return moving;
}

// The verdict with the balls at rest, after `used` strokes at a table with a goal. 'on' = the try goes on.
export type Verdict = 'clear' | 'scratch' | 'fail' | 'on';
export function judge(goal: Goal, T: Level, used: number): Verdict {
  if (where(T, 0) !== 'cloth') return 'scratch';
  const need = T.ids.flatMap((id, i) => (goal.kind ? id > 0 : id === goal.ball) ? [T.gone[i]] : []);
  return need.every(g => g === 'pocket') ? 'clear' : need.includes('off') || used >= goal.shots ? 'fail' : 'on';
}
// The strokes of a table played by themselves, in as many goes as the caller likes (the app checks an opened code's proof in
// slices of a frame). ok = the last stroke cleared the table and no stroke before it ended the try. log = each stroke with the
// table before it and its ms, for the solution's replay.
export interface Run { T: Level; goal: Goal; strokes: Shot[]; used: number; rolls: boolean; over: boolean; ok: boolean; log: { L: Level; shot: Shot; ms: number }[] }
export const newRun = (t: Table, strokes = t.proof): Run => ({ T: lay(t), goal: t.goal, strokes, used: 0, rolls: false, over: !strokes.length, ok: false, log: [] });
export function runOn(r: Run, steps: number) {
  const ev: LevelEv[] = [];
  while (steps-- > 0 && !r.over) {
    if (!r.rolls) { const shot = r.strokes[r.used++]; r.log.push({ L: copyLevel(r.T), shot, ms: 0 }); strike(r.T.B[0], shot, HOUSE); }
    ev.length = 0; r.rolls = stepX(r.T, ev); r.log[r.used - 1].ms++; if (r.rolls) continue;
    const v = judge(r.goal, r.T, r.used); r.over = v !== 'on' || r.used === r.strokes.length; r.ok = v === 'clear' && r.used === r.strokes.length;
  }
  return r;
}
// As many steps as fit in ms of the caller's clock: what the app gives an opened code's proof in each frame.
export function runFor(r: Run, ms: number, clock: () => number) { const end = clock() + ms; while (!r.over && clock() < end) runOn(r, 1); return r; }
export function run(t: Table, strokes?: Shot[]) { const { ok, used } = runOn(newRun(t, strokes), Infinity); return { ok, used }; }

// A stroke on a table with a goal: rounded to the format's units and still one the House Cue can play, which plain rounding
// is not at full power or with the tip on the edge of the ring.
// JS thread only: a default that names a module binding throws on a worklet runtime.
export function houseStroke(shot: Shot, cue: Cue = HOUSE): Shot {
  const s = roundShot(shot), lim = cue.tipLimit * cue.tipLimit, k = Math.min(1, cue.tipLimit / Math.sqrt(shot.a * shot.a + shot.b * shot.b)), inside = (v: number) => (Math.trunc(v * k * 1000) + 0) / 1000;
  return { ...s, speed: Math.min(s.speed, Math.floor(cue.maxSpeed * 1000) / 1000), ...(s.a * s.a + s.b * s.b > lim && { a: inside(shot.a), b: inside(shot.b) }) };
}

// The cue ball's path of the aim guide as far as the guide can tell: to the first ramp's lip it crosses (from either side), or
// to where a track's mouth takes it. predict() knows neither. The path itself = nothing is in its way.
export function cut(path: number[][], ramps: Ramp[], tracks: Track[]): number[][] {
  for (let i = 1; i < path.length; i++) {
    const [ax, ay, az = 0] = path[i - 1], [bx, by, bz = 0] = path[i], dx = bx - ax, dy = by - ay; let t = 2;
    for (const r of ramps) {
      const s0 = (ay - r.y) * r.ex - (ax - r.x) * r.ey, s1 = (by - r.y) * r.ex - (bx - r.x) * r.ey; if (s0 * s1 > 0 || !s0) continue; // !s0: a ball that lies on the lip has crossed it
      const q = s0 / (s0 - s1), u = (ax + dx * q - r.x) * r.ex + (ay + dy * q - r.y) * r.ey; if (u >= 0 && u <= r.l && q < t) t = q;
    }
    for (const { pts: [p, n] } of tracks) {
      const ox = ax - p[0], oy = ay - p[1], c = ox * ox + oy * oy - MOUTH * MOUTH, d2 = dx * dx + dy * dy, h = ox * dx + oy * dy, q = h * h - d2 * c;
      const at = c < 0 ? (dx * (n[0] - p[0]) + dy * (n[1] - p[1]) > 0 ? 0 : 2) : h < 0 && q >= 0 ? (-h - Math.sqrt(q)) / d2 : 2; // in the mouth already: only if it goes the track's way
      if (at <= 1 && at < t) t = at;
    }
    if (t <= 1) return [...path.slice(0, i), [ax + dx * t, ay + dy * t, az + (bz - az) * t]];
  }
  return path;
}
// An aim guide (shot/aim.ts aimGuide) as far as it can tell on this table: the object ball's line and the stub are cut as the
// cue ball's is, and a cue ball stopped before it meets the ball shows no ghost ball and nothing of that ball. on = the cue ball gets to this place.
export function stopGuide<G extends { path: number[][]; ob: number[][]; ghost?: number[] | null; lands: number[][]; lost: boolean; first: number; stub: number[][] }>(g: G, { ramps, tracks }: Pick<Level, 'ramps' | 'tracks'>): G {
  const path = cut(g.path, ramps, tracks), d = (p: number[], q: number[]) => (p[0] - q[0]) * (p[0] - q[0]) + (p[1] - q[1]) * (p[1] - q[1]), on = (q: number[]) => path.includes(g.path.reduce((a, b) => (d(b, q) < d(a, q) ? b : a)));
  return path === g.path || g.ghost && on(g.ghost) ? { ...g, path, ob: cut(g.ob, ramps, tracks), stub: cut(g.stub, ramps, tracks) } : { ...g, path, ob: [], ghost: null, lands: g.lands.filter(on), lost: false, first: -1, stub: [] };
}
