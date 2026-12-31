// Run: npm test. What must hold of any shot (bounded: seeded shots, not a proof): the table is the same from each side, the
// numbers of the balls mean nothing to the physics, no energy comes from nowhere, and every ball ends somewhere it can be.
import assert from 'node:assert';
import test from 'node:test';
import { forAll } from '../forall.mjs';
import { breakSpot, CUE, HOLES, P, rack, step, strike } from './engine.ts';

const R = P.R, ball = (x, y) => ({ x, y, vx: 0, vy: 0, wx: 0, wy: 0, wz: 0, on: true }), gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const WIDE = +(process.env.WIDE ?? 1);
function lay(d, n) { const B = []; for (let k = 0; B.length <= n && k < 5000; k++) { const b = ball(d.real(R, P.L - R), d.real(R, P.W - R)); if (B.every(o => gap(o, b) > 2 * R + 1e-4)) B.push(b); } return B; }
const aim = (d, B) => { const o = B[d.int(1, B.length - 1)]; return d.bool(0.3) ? d.real(-Math.PI, Math.PI) : Math.atan2(o.y - B[0].y, o.x - B[0].x) + d.real(-1.9, 1.9) * R / gap(o, B[0]); };
const shotOf = (d, B) => ({ ang: aim(d, B), speed: d.real(0.3, 4.5), a: d.real(-0.45, 0.45), b: d.real(-0.45, 0.45), elev: d.bool(0.25) ? d.real(0.1, 1.4) : 0 });
// Play a shot to rest, or until the n-th touch: the events, and the balls then.
function play(B, shot, n = Infinity, cue = CUE, each) { const out = [], ev = []; strike(B[0], shot, cue); for (let i = 0, go = true; go && out.length < n; i++) { assert(i < 60000, 'never comes to rest'); ev.length = 0; go = step(B, ev); each?.(ev); for (const e of ev) out.push({ ...e, i }); } return { out, B }; }
// Two plays of one shot agree: rounding differs and each touch makes it bigger, so only the first touches count, to 0.1 mm.
function agree(x, y, map, why, to = []) { // to[i] = the ball of x that ball i of y is
  assert.equal(x.out.length, y.out.length, `${why}: touches`);
  x.out.forEach((e, k) => { const f = y.out[k], ids = e => [e.a, e.b].map(i => to[i] ?? i).sort().join(); assert(e.t === f.t && Math.abs(e.i - f.i) <= 1 && [e.a, e.b].sort().join() === ids(f), `${why}: touch ${k}: ${JSON.stringify([e, f])}`); });
  y.B.forEach((b, i) => { const m = map(b), o = x.B[to[i] ?? i]; assert(o.on === m.on && gap(o, m) < 1e-4, `${why}: ball ${i} is ${gap(o, m)} m from its place`); });
}
test('the table is the same from each side: a mirrored shot is the mirror of the shot', () => forAll(100 * WIDE, d => {
  const B = lay(d, d.int(1, 6)), s = shotOf(d, B), x = play(structuredClone(B), s, 4);
  const up = b => ({ ...b, y: P.W - b.y }), side = b => ({ ...b, x: P.L - b.x });
  agree(x, play(B.map(up), { ...s, ang: -s.ang, a: -s.a }, 4), up, 'over the long axis');
  agree(x, play(B.map(side), { ...s, ang: Math.PI - s.ang, a: -s.a }, 4), side, 'over the short axis');
}));
test('the balls have no numbers: the same shot with the object balls in another order', () => forAll(100 * WIDE, d => {
  const B = lay(d, d.int(2, 9)), s = shotOf(d, B), to = [0, ...B.slice(1).map((_, i) => i + 1).sort(() => d.next() - 0.5)];
  agree(play(structuredClone(B), s, 5), play(to.map(i => ({ ...B[i] })), s, 5), b => b, 'in another order', to);
}));
test('any shot and any trick of a cue: energy only falls, and each ball ends at rest on the cloth, down or off', () => forAll(60 * WIDE, d => {
  const brk = d.bool(0.12), B = brk ? [ball(...breakSpot()), ...rack(d.of([8, 9]), undefined, undefined, d.int(1, 1e9)).map(([, x, y]) => ball(x, y))] : lay(d, d.int(1, 15));
  const cue = { ...CUE, ...(d.bool(0.3) && { dead: true }), ...(d.bool(0.3) && { glide: d.real(0.2, 1) }), ...(d.bool(0.3) && { curl: 1.6 }), ...(d.bool(0.3) && { lift: 1.4 }) }, s = brk ? { ang: d.real(-0.03, 0.03), speed: d.real(6, 12), a: 0, b: 0 } : shotOf(d, B);
  const E = () => B.reduce((n, b) => n + (b.on ? (b.vx ** 2 + b.vy ** 2 + (b.vz ?? 0) ** 2) / 2 + 0.2 * R * R * (b.wx ** 2 + b.wy ** 2 + b.wz ** 2) + P.g * (b.z ?? 0) : 0), 0);
  let was = Infinity; const gone = new Set();
  const { out } = play(B, s, Infinity, cue, () => { const e = E(); assert(e <= was + 1e-9 + 1e-6 * e, `energy rose from ${was} to ${e}`); was = e;
    for (const b of B) if (b.on && !((b.z ?? 0) > P.railH)) assert(HOLES.every(h => gap(b, { x: h[0], y: h[1] }) >= h[2] - 1e-9), `a ball stays up over a hole at ${b.x}, ${b.y}`); });
  for (const e of out) { assert(!gone.has(e.a) && !gone.has(e.b), 'a ball that is gone touched'); if (e.t === 'pocket' || e.t === 'off') gone.add(e.a); }
  B.forEach((b, i) => { assert([b.x, b.y, b.vx, b.vy, b.wx, b.wy, b.wz].every(Number.isFinite), 'not a number'); assert.equal(b.on, !gone.has(i), 'gone with no event, or an event and still there');
    if (b.on) { assert(!b.vx && !b.vy && !b.wx && !b.wy && !b.wz && !b.vz && !((b.z ?? 0) > 0), 'not at rest'); assert(b.x > -0.012 && b.x < P.L + 0.012 && b.y > -0.012 && b.y < P.W + 0.012, `outside the table: ${b.x}, ${b.y}`); } });
  for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) if (B[i].on && B[j].on) assert(gap(B[i], B[j]) > 2 * R - 1e-4, `${i} and ${j} overlap by ${2 * R - gap(B[i], B[j])}`);
}));
test('two balls that meet at the lip of a pocket: neither stays up over the hole', () => forAll(6000 * WIDE, d => {
  const h = d.of(HOLES), o = Math.atan2(P.W / 2 - h[1], P.L / 2 - h[0]) + d.real(-0.8, 0.8);
  const at = o => { const r = h[2] + d.real(0, 3e-3), v = d.real(0.5, 8), w = o + Math.PI + d.real(-1.2, 1.2); return { ...ball(h[0] + r * Math.cos(o), h[1] + r * Math.sin(o)), vx: v * Math.cos(w), vy: v * Math.sin(w) }; };
  const B = [at(o), at(o + 2 * Math.asin((2 * R + d.real(0, 3e-3)) / (2 * h[2] + 3e-3)))]; if (gap(...B) < 2 * R + 1e-6) return;
  for (let i = 0, go = true; go && i < 20; i++) { go = step(B); for (const b of B) assert(!b.on || HOLES.every(q => gap(b, { x: q[0], y: q[1] }) >= q[2] - 1e-9), `over the hole after step ${i}`); }
}));
