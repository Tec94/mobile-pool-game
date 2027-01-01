// shared by skill-scratch-map, skill-draw-dies, rule-made-his-ball, rule-slop-counts, rule-kitchen-kick: one stroke with what a beat needs to be true
import { D, HOLES, HOUSE, L, W, R, play, ghostAng } from '../../../tools/lib.mjs';
export { D, HOLES, L, W, R, ghostAng };
const SA = await import('../../../../src/ai/shot-ai.ts');
export const rng = (s) => { const r = SA.rng(+s); return (a, b) => a + r() * (b - a); };
export const r4 = (v) => +v.toFixed(4);
// balls {id: [x, y]}, aim deg -> pots, first ball, rails per ball (with s), slip of the white at its first hit, ends
export function go(balls, aim, power, tip = [0, 0], dt = 0) {
  const ids = [0, ...Object.keys(balls).map(Number).filter((n) => n)], S = ids.map((id) => ({ x: balls[id][0], y: balls[id][1], vx: 0, vy: 0, wx: 0, wy: 0, wz: 0, on: true }));
  const o = { pots: [], first: -1, bbs: [], rails: [], at: null, slip: null, scratch: false, paths: {} }; let pv = null;
  const ms = play(S, { ang: aim * D, speed: power * HOUSE.maxSpeed, a: tip[0], b: tip[1] }, (ev, S, ms) => {
    const t = (ms + 1) / 1000;
    for (const e of ev) {
      if (e.t === 'bb') { o.bbs.push([ids[e.a], ids[e.b], t]); if (o.first < 0 && (!e.a || !e.b)) { o.first = ids[e.a || e.b]; o.at = [S[0].x, S[0].y]; o.slip = pv; o.hitT = t; } }
      if (e.t === 'rail') o.rails.push([ids[e.a], e.x, e.y, t]);
      if (e.t === 'pocket') { o.pots.push({ ball: ids[e.a], t, k: HOLES.reduce((m, h, q) => (Math.hypot(h[0] - e.x, h[1] - e.y) < Math.hypot(HOLES[m][0] - e.x, HOLES[m][1] - e.y) ? q : m), 0) }); if (!e.a) o.scratch = true; }
      if (e.t === 'off') { o.off = true; if (!e.a) o.scratch = true; }
    }
    const c = S[0], v = Math.hypot(c.vx, c.vy); if (v > 0.01) pv = [v, (c.vx * c.wy - c.vy * c.wx) * R / v / v]; // speed; roll = spin speed along the path over speed: 1 rolling, 0 sliding, <0 drawing (sign checked in test)
    if (dt && (ms + 1) % dt === 0) S.forEach((b, k) => b.on && (o.paths[ids[k]] ??= []).push([t, b.x, b.y]));
  });
  o.t = ms / 1000; o.end = Object.fromEntries(ids.map((id, k) => [id, S[k]]).filter(([, b]) => b.on).map(([id, b]) => [id, [r4(b.x), r4(b.y)]])); return o;
}
export const near = (P, q) => P.reduce((m, p) => Math.min(m, Math.hypot(p[1] - q[0], p[2] - q[1])), 9);
// puts more balls where no path and no words (out px boxes at full screen) go: a table that looks like a real rack, half played
export function dress(U, balls, P, ids, boxes = [], gap = 0.085) {
  const b = { ...balls }; for (const id of ids) { let i = 0, v; for (; i < 300; i++) { v = [r4(U(0.06, 2.17)), r4(U(0.05, 1.07))]; const x = 779.9 - 601 * v[1], y = 1595.6 - 601 * v[0]; if (near(P, v) > gap && Object.values(b).every((w) => Math.hypot(w[0] - v[0], w[1] - v[1]) > 0.13) && HOLES.every((h) => Math.hypot(h[0] - v[0], h[1] - v[1]) > 0.16) && boxes.every((q) => x < q[0] - 22 || x > q[2] + 22 || y < q[1] - 22 || y > q[3] + 22)) break; } if (i === 300) return null; b[id] = v; }
  return b;
}
// a plain pot of one ball from here that still drops a little off line: {aim, power, k, end}
export function pot(balls, id, { powers = [0.35, 0.45, 0.55], off = 0.25, ks = [0, 1, 2, 3, 4, 5], ok = () => true } = {}) {
  let best = null; const c = balls[0], b = balls[id];
  for (const k of ks) {
    const g = ghostAng(c, b, k) / D, h = HOLES[k], cut = Math.abs(((g - Math.atan2(h[1] - b[1], h[0] - b[0]) / D + 540) % 360) - 180); if (cut > 55) continue;
    for (const p of powers) for (let da = -1; da <= 1; da += 0.2) {
      const f = (x) => { const r = go(balls, g + x, p); return r.first === id && !r.scratch && r.pots.length === 1 && r.pots[0].ball === id && r.pots[0].k === k && r; };
      const r = f(da); if (!r || !f(da - off) || !f(da + off) || !ok(r)) continue;
      const q = cut + Math.hypot(h[0] - b[0], h[1] - b[1]) * 12; if (!best || q < best.q) best = { aim: +(g + da).toFixed(3), power: p, k, q, cut, end: r.end, t: r.t, potT: r.pots[0].t };
    }
  }
  return best;
}
if (process.argv[1] === new URL(import.meta.url).pathname) for (const t of [-0.28, 0, 0.28]) console.log(t, go({ 0: [0.5, 0.5], 1: [0.8, 0.5] }, 0, 0.6, [0, t]).slip, go({ 0: [0.3, 0.5], 1: [2.0, 0.5] }, 0, 0.3, [0, t]).slip);
