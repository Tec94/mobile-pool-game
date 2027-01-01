// The Workshop's builder: the table on the bench, the card in hand and what is picked, and a function from the old value to
// the new one for everything a player does to it. Places come in as metres and are held to the format's grid, inside the
// cloth, so the table can be saved after every step. A call that means nothing now gives back the value it got.
import { P } from '../physics/engine.ts';
import { GRID, nearSpot, slideBall } from '../rules/rules.ts';
import { faults, FREE, type Goal, type Kind, long, MOST, type Piece, type Table } from './format.ts';

export type Tool = 'ball' | Kind;
export const TOOLS: Tool[] = ['ball', 'wall', 'gate', 'post', 'bumper', 'ramp', 'track'];
export type Pick = { ball: number } | { piece: number }; // places in balls and in pieces
export type Grab = { ball: number } | { piece: number; point?: number }; // point = one point of the piece, none = the whole piece
export interface Build {
  t: Table;
  tool: Tool;         // the card in hand: a tap on free cloth puts one down
  pick: Pick | null;
  say: string;        // what the last tap was refused for, or took with it, until the next one
}
type Pt = Piece['at'][number];

const LONG = Math.round(P.L / GRID), WIDE = Math.round(P.W / GRID), SNAP = 250; // steps: an end within 25 mm of another piece's end takes its place
const held = (v: number, hi: number) => Math.max(0, Math.min(hi, Math.round(v)));
const lined = (p: Piece) => p.at.length > 1;

// The table changed: its proof was for the old one, and a goal whose ball is gone is a free table again.
function put<B extends Build>(b: B, part: Partial<Table>, pick = b.pick): B {
  const t = { ...b.t, ...part, proof: [] }, { kind, ball } = t.goal, gone = kind === 0 ? !t.balls.some(([id]) => id === ball) : kind === 1 && t.balls.length < 2;
  if (gone) t.goal = FREE;
  return { ...b, t, pick, say: gone ? 'The goal went with its ball.' : '' };
}
const swap = (t: Table, k: number, at: Pt[]) => ({ pieces: t.pieces.map((p, i) => (i === k ? { ...p, at } : p)) });
const pieceOf = ({ t, pick }: Build) => (pick && 'piece' in pick ? t.pieces[pick.piece] : undefined);
export const ballOf = ({ t, pick }: Build) => (pick && 'ball' in pick ? t.balls[pick.ball][0] : undefined); // the picked ball's number

export const tapTool = <B extends Build>(b: B, tool: Tool): B => ({ ...b, tool, pick: null, say: '' });
export const pickUp = <B extends Build>(b: B, g: Grab): B => ({ ...b, pick: 'ball' in g ? { ball: g.ball } : { piece: g.piece }, say: '' });

// A tap on free cloth at (x, y) metres: a new one of the card in hand there, picked. A line lies across the table, a track up it.
const HALF = { wall: 1500, gate: 1500, ramp: 1000 };
export function place<B extends Build>(b: B, x: number, y: number): B {
  const { t, tool } = b; if (!Number.isFinite(x) || !Number.isFinite(y)) return b;
  if (tool === 'ball') {
    if (t.balls.length > 15) return { ...b, pick: null, say: '15 balls is the most.' };
    let id = 1; while (t.balls.some(o => o[0] === id)) id++;
    const at = nearSpot(t.balls, x, y);
    return at ? put(b, { balls: [...t.balls, [id, ...at]] }, { ball: t.balls.length }) : b;
  }
  if (t.pieces.length >= MOST.pieces) return { ...b, pick: null, say: '24 pieces is the most.' };
  const h = tool === 'post' || tool === 'bumper' ? 0 : tool === 'track' ? 1500 : HALF[tool], [hx, hy] = tool === 'track' ? [h, 0] : [0, h];
  const cx = Math.max(hx, held(x / GRID, LONG - hx)), cy = Math.max(hy, held(y / GRID, WIDE - hy));
  return put(b, { pieces: [...t.pieces, { k: tool, at: h ? [[cx - hx, cy - hy], [cx + hx, cy + hy]] : [[cx, cy]] }] }, { piece: t.pieces.length });
}

// What a touch at (x, y) metres is on, within reach metres: a ball that lies under it, else the nearest ball or piece. The
// outer quarters of a stretch are its ends.
export function hitAt({ t }: { t: Table }, x: number, y: number, reach: number): Grab | null {
  const px = x / GRID, py = y / GRID; let far = reach / GRID, got: Grab | null = null;
  t.balls.forEach(([, bx, by], ball) => { const d = Math.hypot(bx - px, by - py); if (d <= far) { far = d; got = { ball }; } });
  if (got && far <= P.R / GRID) return got;
  t.pieces.forEach(({ at }, piece) => at.forEach((a, i) => {
    const b = at[i + 1]; if (!b) { if (at.length === 1) { const d = Math.hypot(a[0] - px, a[1] - py); if (d <= far) { far = d; got = { piece }; } } return; }
    const ex = b[0] - a[0], ey = b[1] - a[1], u = Math.max(0, Math.min(1, ((px - a[0]) * ex + (py - a[1]) * ey) / (ex * ex + ey * ey))), d = Math.hypot(px - a[0] - ex * u, py - a[1] - ey * u);
    if (d <= far) { far = d; got = u < 0.25 ? { piece, point: i } : u > 0.75 ? { piece, point: i + 1 } : { piece }; }
  }));
  return got;
}

// Drag what was grabbed to (x, y) metres: a ball, one point of a piece, or the piece by its first point. What cannot go there stays.
export function drag<B extends Build>(b: B, g: Grab, x: number, y: number): B {
  const { t } = b; if (!Number.isFinite(x) || !Number.isFinite(y)) return b;
  if ('ball' in g) { const balls = slideBall(t.balls, g.ball, x, y); return balls === t.balls ? b : put(b, { balls }); }
  const { at } = t.pieces[g.piece], gx = x / GRID, gy = y / GRID;
  if (g.point === undefined) {
    const move = (v: number, axis: 0 | 1, hi: number) => { const all = at.map(p => p[axis]); return Math.max(-Math.min(...all), Math.min(hi - Math.max(...all), Math.round(v) - at[0][axis])); };
    const dx = move(gx, 0, LONG), dy = move(gy, 1, WIDE); return dx || dy ? put(b, swap(t, g.piece, at.map(([a, c]) => [a + dx, c + dy]))) : b;
  }
  let to: Pt = [held(gx, LONG), held(gy, WIDE)];
  if (g.point === 0 || g.point === at.length - 1) { // the ends join; a track's bend does not
    const ends = t.pieces.flatMap((p, i) => (i !== g.piece && lined(p) ? [p.at[0], p.at[p.at.length - 1]] : [])), far = ends.map(e => Math.hypot(e[0] - gx, e[1] - gy)), d = Math.min(...far);
    if (d <= SNAP) to = ends[far.indexOf(d)];
  }
  const next = at.map((p, i) => (i === g.point ? to : p));
  return long(next) && String(next) !== String(at) ? put(b, swap(t, g.piece, next)) : b;
}

// --- The keys of what is picked. null = the key means nothing now: it is off.
export function renumber<B extends Build>(b: B, by: 1 | -1): B | null { // to the next free number
  const id = ballOf(b); if (!id) return null;
  let to = id + by; while (b.t.balls.some(o => o[0] === to)) to += by;
  if (to < 1 || to > 15) return null;
  const goal = b.t.goal.kind === 0 && b.t.goal.ball === id ? { ...b.t.goal, ball: to } : b.t.goal; // the goal follows its ball
  return put(b, { balls: b.t.balls.map(o => (o[0] === id ? [to, o[1], o[2]] : o)), goal });
}
export function flip<B extends Build>(b: B): B | null {
  const p = pieceOf(b); return p && (p.k === 'gate' || p.k === 'ramp') ? put(b, swap(b.t, (b.pick as { piece: number }).piece, [p.at[1], p.at[0]])) : null;
}
export function bend<B extends Build>(b: B): B | null { // in the middle of the longest stretch
  const p = pieceOf(b); if (p?.k !== 'track' || p.at.length >= MOST.points) return null;
  const len = p.at.slice(1).map((q, i) => Math.hypot(q[0] - p.at[i][0], q[1] - p.at[i][1])), i = len.indexOf(Math.max(...len)), [a, c] = [p.at[i], p.at[i + 1]];
  const at: Pt[] = [...p.at.slice(0, i + 1), [Math.round((a[0] + c[0]) / 2), Math.round((a[1] + c[1]) / 2)], ...p.at.slice(i + 1)];
  return long(at) ? put(b, swap(b.t, (b.pick as { piece: number }).piece, at)) : null;
}
export function remove<B extends Build>(b: B): B | null {
  const { t, pick } = b; if (!pick || ('ball' in pick && !pick.ball)) return null; // the cue ball stays
  return put(b, 'ball' in pick ? { balls: t.balls.filter((_, i) => i !== pick.ball) } : { pieces: t.pieces.filter((_, i) => i !== pick.piece) }, null);
}
export const setGoal = <B extends Build>(b: B, goal: Goal): B => (String(Object.values(goal)) === String(Object.values(b.t.goal)) ? b : put(b, { goal }));

// The cards that fit in a rail h pt tall, none under 44 pt and 8 pt apart: all seven, else pages of some, each with a last card "More" for the next.
export function pageOf(h: number, page: number): { tools: Tool[]; slots: number; tall: number } {
  const slots = Math.min(TOOLS.length, Math.floor((h + 8) / 52)), n = slots === TOOLS.length ? slots : slots - 1;
  return { tools: TOOLS.slice((page * n) % (Math.ceil(TOOLS.length / n) * n)).slice(0, n), slots, tall: (h + 8) / slots - 8 };
}

// --- Words
// Why a table cannot be played or shared ('' = it can).
export function whyNot(t: Table) { const f = faults(t); return f.balls.length ? 'A ball sits in a wall or a post.' : f.tracks.length ? 'A track ends where a ball cannot lie.' : ''; }
export const aim = ({ kind, ball }: Goal) => (kind === 0 ? `Pot the ${ball}` : kind === 1 ? 'Pot every ball' : 'Free table');
export const goalLine = (g: Goal) => (g.kind === 255 ? aim(g) : `${aim(g)} in at most ${g.shots} ${g.shots === 1 ? 'shot' : 'shots'}`);
export const cardLine = (t: Table) => (t.goal.kind === 255 ? 'Free table' : t.proof.length ? `Proven · Par ${t.proof.length}` : 'Draft');
const DOES: Record<Kind, string> = {
  wall: 'Balls bounce off both sides', gate: 'Balls pass only with the arrows', post: 'Balls bounce off it', bumper: 'It throws balls back faster',
  ramp: 'Balls that go with the arrows jump', track: 'In at the ring, out at the far end',
};
export function buildNote(b: Build, failed: boolean) {
  const id = ballOf(b), p = pieceOf(b);
  return b.say || (failed ? 'Not saved' : p ? DOES[p.k] : id === undefined ? `${b.tool[0].toUpperCase()}${b.tool.slice(1)}. Tap to add. Drag to move.` : id ? `The ${id}` : 'The cue ball stays');
}
