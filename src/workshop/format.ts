// A Workshop table and its text code: version 1 of the table format, docs/workshop-format.md, what makes a table playable,
// and the rounding of a stroke to the format's units. In exact.test.mjs's list of files that may use only the
// engine's exact maths.
import { fits } from '../online/replay.ts';
import { P, type Shot } from '../physics/engine.ts';
import { stick } from '../progress/cues.ts';
import { GRID, maySit, type Spot } from '../rules/rules.ts';

// A Workshop table: whole steps of GRID (0.1 mm) for every place. A wall, a gate and a ramp have two points, a post and a
// bumper one, a track 2 to 6 (in at the first). goal.kind: 0 pot the ball `ball`, 1 pot every ball, 255 a free table.
// proof = strokes that clear it, rounded (level.ts houseStroke); as many as the par.
export type Kind = 'wall' | 'gate' | 'post' | 'bumper' | 'ramp' | 'track';
export interface Piece { k: Kind; at: [x: number, y: number][] }
export interface Goal { kind: 0 | 1 | 255; ball: number; shots: number }
export interface Table { balls: Spot[]; pieces: Piece[]; goal: Goal; proof: Shot[] }
export const RADIUS = { post: 220, bumper: 300 }; // in steps
export const HOUSE = stick('house', true); // a table with a goal is played with the House Cue

// base64url by hand: the phone's JS engine may have no atob or btoa.
const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
function toText(bytes: number[]) {
  let out = '', v = 0, n = 0;
  for (const b of bytes) { v = v << 8 | b; n += 8; while (n >= 6) { n -= 6; out += ABC[v >> n & 63]; } v &= 63; }
  return n ? out + ABC[v << 6 - n & 63] : out;
}
function toBytes(text: string) { // a letter that is not base64url gives some wrong byte: readCode compares the whole text
  const out: number[] = []; let v = 0, n = 0;
  for (const c of text) { v = (v & 255) << 6 | ABC.indexOf(c) & 63; n += 6; if (n >= 8) { n -= 8; out.push(v >> n & 255); } }
  return out;
}

const KINDS: Kind[] = ['wall', 'gate', 'post', 'bumper', 'ramp', 'track'], TURN = 2 * Math.PI, N = 16777216;
export const MOST = { text: 1100, pieces: 24, points: 6, shots: 9 };
export const SHORT = 300; // steps: a wall, a gate, a ramp and each stretch of a track are 30 mm or longer
const LONG = Math.round(P.L / GRID), WIDE = Math.round(P.W / GRID); // the cloth, in steps
export const FREE: Goal = { kind: 255, ball: 0, shots: 1 };
export const freeTable = (balls: Spot[]): Table => ({ balls, pieces: [], goal: FREE, proof: [] });

export function codeOf({ balls, pieces, goal, proof }: Table) {
  const u16 = (v: number) => [v & 255, v >> 8 & 255], round = (v: number) => u16(Math.round(v));
  return toText([1, 8, balls.length, ...balls.flatMap(([id, x, y]) => [id, ...u16(x), ...u16(y)]), // format 1, the 8 ft table
    pieces.length, ...pieces.flatMap(({ k, at }) => [KINDS.indexOf(k), ...(k === 'track' ? [at.length] : []), ...at.flat().flatMap(u16), ...(k === 'post' || k === 'bumper' ? u16(RADIUS[k]) : [])]),
    goal.kind, goal.ball, 255, goal.shots, 0, 0, 0, 0, 0, 0, // any pocket, no zone
    proof.length, ...proof.flatMap(s => { const a = Math.round(s.ang / TURN * N); return [a & 255, a >> 8 & 255, a >> 16, ...round(s.speed * 1000), ...round(s.a * 1000), ...round(s.b * 1000), ...round((s.elev ?? 0) * 10000)]; })]);
}
// null = not a table of this format. A good code is the very text codeOf writes for its table, so the last test refuses every
// other format, table size, radius, unused goal byte, cut and leftover at once. A table it accepts may still not be playable.
export function readCode(text: string): Table | null {
  if (text.length > MOST.text) return null;
  const d = toBytes(text); let i = 2;
  const u8 = () => d[i++] ?? 0, u16 = () => u8() | u8() << 8, i16 = () => u16() << 16 >> 16, list = <T>(n: number, f: () => T) => Array.from({ length: n }, f), point = (): [number, number] => [u16(), u16()];
  const balls = list(u8(), (): Spot => [u8(), u16(), u16()]);
  const pieces = list(u8(), (): Piece => { const k = KINDS[u8()], pin = k === 'post' || k === 'bumper', at = list(k === 'track' ? u8() : pin ? 1 : 2, point); if (pin) u16(); return { k, at }; });
  const kind = u8() as Goal['kind'], ball = u8(); u8(); const goal = { kind, ball, shots: u8() }; i += 6;
  const proof = list(u8(), (): Shot => ({ ang: (u16() | u8() << 16) / N * TURN, speed: u16() / 1000, a: i16() / 1000, b: i16() / 1000, elev: u16() / 10000 }));
  const t = { balls, pieces, goal, proof };
  return legal(t) && codeOf(t) === text ? t : null;
}
export const long = (at: number[][]) => at.every(([x, y], i) => !i || (x - at[i - 1][0]) * (x - at[i - 1][0]) + (y - at[i - 1][1]) * (y - at[i - 1][1]) >= SHORT * SHORT);
function legal({ balls, pieces, goal: { kind, ball, shots }, proof }: Table) {
  return balls.length > 0 && balls.every(([id, x, y], i) => (i ? id >= 1 && id <= 15 : id === 0) && balls.findIndex(b => b[0] === id) === i && maySit(balls, i, x, y)) // 16 at the most, then
    && pieces.length <= MOST.pieces && pieces.every(({ k, at }) => KINDS.includes(k) && at.every(([x, y]) => x <= LONG && y <= WIDE) && long(at) && (k !== 'track' || at.length >= 2 && at.length <= MOST.points))
    && (kind === 0 ? ball > 0 && balls.some(b => b[0] === ball) : ball === 0 && (kind === 1 ? balls.length > 1 : kind === 255 && shots === 1 && !proof.length)) && shots >= 1 && shots <= MOST.shots
    && proof.length <= MOST.shots && proof.every(s => s.speed > 0 && fits(s, false, HOUSE));
}

// What makes a table unplayable: the balls (places in balls) that lie in a wall, a gate, a post or a bumper, and the tracks
// (places in pieces) that end where a ball cannot lie. Such a table still saves.
export function faults({ balls, pieces }: Pick<Table, 'balls' | 'pieces'>) {
  const far = ([x, y]: number[], p: number[], q = p) => { const ex = q[0] - p[0], ey = q[1] - p[1], l = ex * ex + ey * ey, t = l ? Math.max(0, Math.min(1, ((x - p[0]) * ex + (y - p[1]) * ey) / l)) : 0, dx = x - p[0] - ex * t, dy = y - p[1] - ey * t; return Math.sqrt(dx * dx + dy * dy); };
  const R = P.R / GRID, inside = (at: number[]) => pieces.some(({ k, at: [p, q] }) => (k === 'wall' || k === 'gate' ? far(at, p, q) < R : (k === 'post' || k === 'bumper') && far(at, p) < R + RADIUS[k]));
  const ends = pieces.map(p => (p.k === 'track' ? p.at[p.at.length - 1] : null));
  return { balls: balls.flatMap(([, x, y], i) => (inside([x, y]) ? [i] : [])), tracks: ends.flatMap((e, i) => (e && (!maySit([], 0, ...e) || inside(e) || ends.some((o, k) => k !== i && o && far(e, o) < 2 * R)) ? [i] : [])) };
}
export const playable = (t: Pick<Table, 'balls' | 'pieces'>) => { const f = faults(t); return !f.balls.length && !f.tracks.length; };

// A stroke in the format's whole units: aim 1/2^24 turn, speed mm/s, tip 1/1000, lift 1/10000 rad. The Workshop strikes
// with this, so a replay is the stroke that was played. + 0: no minus zero, which a code cannot hold.
export function roundShot(s: Shot): Shot {
  const whole = (v: number, k: number) => (Math.round(v * k) + 0) / k;
  return { ang: ((Math.round(s.ang / TURN * N) % N + N) % N) / N * TURN, speed: whole(s.speed, 1000), a: whole(s.a, 1000), b: whole(s.b, 1000), elev: whole(s.elev ?? 0, 10000) };
}
