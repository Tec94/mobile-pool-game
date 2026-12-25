// Run: npm test. Walls, gates, posts and bumpers in the engine (step, quiet, predict with pc). The rest of a Workshop table
// is the level layer's (src/workshop/level.test.mjs).
import assert from 'node:assert';
import test from 'node:test';
import { forAll } from '../forall.mjs';
import { coast, CUE, P, predict, quiet, step, strike } from './engine.ts';

const ball = (x, y, o = {}) => ({ x, y, vx: 0, vy: 0, wx: 0, wy: 0, wz: 0, on: true, ...o });
// A wall as the engine reads it: a row for each direction, [x0, y0, x1, y1, normal, 1 / length², the face that stops a ball (0 = both)].
const wall = (x0, y0, x1, y1, side = 0) => [[x0, y0, x1, y1, side], [x1, y1, x0, y0, side && -side]].map(([a, b, c, d, f]) => { const l2 = (c - a) * (c - a) + (d - b) * (d - b), l = Math.sqrt(l2); return [a, b, c, d, -(d - b) / l, (c - a) / l, 1 / l2, f]; });
const pieces = (walls = [], posts = []) => ({ walls: walls.flatMap(w => wall(...w)), posts });
const roll = (B, pc, see = () => {}, cap = 30000) => { const ev = []; for (let n = 0, mv = true; mv && n < cap; n++) { ev.length = 0; mv = step(B, ev, pc); see(ev, n); } return B; };
const shoot = (B, ang, speed, pc, see, tip = {}) => { strike(B[0], { ang, speed, a: 0, b: 0, ...tip }); return roll(B, pc, see); };
const SOLID = { wall: pieces([[1.2, 0.3, 1.2, 0.8]]), gate: pieces([[1.2, 0.3, 1.2, 0.8, 1]]), post: pieces([], [[1.2, 0.56, 0.022, 0]]), bumper: pieces([], [[1.2, 0.56, 0.03, 1.2]]) };

test('a wall stops a ball from both sides, a gate only from one', () => {
  const from = (x, ang, pc) => shoot([ball(x, 0.56)], ang, 1, pc)[0].x > 1.2;
  assert.deepStrictEqual([from(0.8, 0, SOLID.wall), from(1.6, Math.PI, SOLID.wall)], [false, true]);
  assert.deepStrictEqual([from(0.8, 0, SOLID.gate), from(1.6, Math.PI, SOLID.gate)], [false, false], 'this one passes toward the head');
});

test('a ball comes off a wall as it comes off a cushion', () => {
  const off = (y0, pc) => { const b = ball(1.1, y0 + 0.2); let v; shoot([b], -1.1, 1.5, pc, ev => { if (ev.length) v ??= [b.vx, b.vy, b.wx, b.wy, b.wz].map(q => q.toFixed(9)); }, { a: 0.2 }); return v; };
  assert.deepStrictEqual(off(0.5, pieces([[0.8, 0.5, 1.9, 0.5]])), off(0, undefined));
});

test('a bumper adds 1.2 m/s to what a post gives back', () => {
  const back = pc => { const b = ball(0.7, 0.56); let v; shoot([b], 0, 1.5, pc, ev => { if (ev.length) v ??= -b.vx; }); return v; };
  const post = { walls: [], posts: [[1.2, 0.56, 0.03, 0]] };
  assert(back(post) > 0.3 && Math.abs(back(SOLID.bumper) - back(post) - 1.2) < 1e-9, `${back(post)} ${back(SOLID.bumper)}`);
});

test('a post and a bumper are as wide as their radius', () => {
  const at = pc => { let x; shoot([ball(0.7, 0.56)], 0, 1.5, pc, ev => { if (ev.length) x ??= ev[0].x; }); return x; };
  for (const [pc, r] of [[SOLID.post, 0.022], [SOLID.bumper, 0.03]]) assert(Math.abs(1.2 - at(pc) - r - P.R * Math.sqrt(1 - P.nose * P.nose)) < 1e-9, `${at(pc)}`);
});

test('a ball above 40 mm passes over all four, and at 30 mm hits each', () => {
  for (const [k, pc] of Object.entries(SOLID)) {
    const hit = z => { const b = ball(1.1, 0.56, { z, vz: 0.2, vx: 2 }); let n = 0; for (let i = 0; i < 80; i++) { const ev = []; step([b], ev, pc); n += ev.filter(e => e.t === 'rail').length; } return n > 0; };
    assert.deepStrictEqual([hit(0.05), hit(0.03)], [false, true], k);
  }
});

const layout = d => { // up to 8 walls and posts, and 5 balls clear of them
  const walls = [], posts = [], B = [];
  for (let n = d.int(1, 8); n--;) { const x = d.real(0.1, 2.1), y = d.real(0.1, 1), an = d.real(0, 6.3), l = d.real(0.03, 0.5); if (d.bool(0.6)) walls.push([x, y, x + l * Math.cos(an), y + l * Math.sin(an), d.int(-1, 1)]); else posts.push([x, y, 0.022, 0]); }
  const gap = (x, y) => Math.min(...walls.map(([a, b, c, e]) => { const ex = c - a, ey = e - b, u = Math.max(0, Math.min(1, ((x - a) * ex + (y - b) * ey) / (ex * ex + ey * ey))); return Math.hypot(x - a - ex * u, y - b - ey * u); }), ...posts.map(p => Math.hypot(x - p[0], y - p[1]) - p[2]));
  while (B.length < 5) { const x = d.real(0.05, P.L - 0.05), y = d.real(0.05, P.W - 0.05); if (gap(x, y) > P.R && B.every(b => Math.hypot(b.x - x, b.y - y) > 2 * P.R)) B.push(ball(x, y)); }
  return [B, pieces(walls, posts)];
};
test('quiet steps never run past a piece: looked ahead or stepped, the same bits', () => forAll(150, d => {
  const [B, pc] = layout(d), A = B.map(b => ({ ...b })), shot = { ang: d.real(0, 6.3), speed: d.real(0.5, 4.5), a: d.real(-0.3, 0.3), b: d.real(-0.3, 0.3) }, w = { on: false, x: 0, y: 0, d2: 0, miss: 0, went: 0 };
  strike(A[0], shot); strike(B[0], shot); roll(B, pc);
  for (let n = 0, mv = true; mv && n < 30000;) { const k = quiet(A, pc); if (k) { const m = coast(A, k, 0, 0, w); n += Math.abs(m); mv = m > 0; } else { mv = step(A, undefined, pc); n++; } }
  assert.deepStrictEqual(A, B);
}));

test('the aim guide’s path is the ball’s: it comes off a wall, a post and a bumper', () => {
  for (const [k, pc] of Object.entries(SOLID)) {
    const B = [ball(0.7, 0.56)], shot = { ang: 0.02, speed: 1.5, a: 0, b: 0 }, p = predict(B, shot, Infinity, CUE, undefined, undefined, undefined, undefined, undefined, pc), [end] = roll(shotOn(B, shot), pc), last = p.cue.at(-1);
    assert(p.cue[p.split]?.[0] < 1.2, `${k}: turns before the piece`);
    assert(Math.hypot(last[0] - end.x, last[1] - end.y) < 1e-3, `${k}: ends where the ball ends`);
  }
});
function shotOn(B, shot) { const C = B.map(b => ({ ...b })); strike(C[0], shot, CUE); return C; }
