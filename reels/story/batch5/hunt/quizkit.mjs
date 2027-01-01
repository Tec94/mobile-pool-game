// Shared bits of the quiz hunts: one stroke, ghost-ball line, widest clean aim into a pocket, table flips.
import { run, table, shotOf } from '../../../tools/sweep.mjs';
import { L, W, R, D, HOLES } from '../../../tools/lib.mjs';
export { L, W, R, D, HOLES, run, table, shotOf };
export const rng = (s) => { let h = +s * 7919 + 13; return (a, b) => { h = h + 0x6D2B79F5 | 0; let t = Math.imul(h ^ h >>> 15, 1 | h); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return a + ((t ^ t >>> 14) >>> 0) / 4294967296 * (b - a); }; };   // mulberry32: shot-ai's rng is too regular for tight filters
export const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export const go = (balls, aim, power, tip = [0, 0], dt = 0) => { const { B, ids } = table({ balls }), r = run(B, ids, shotOf({ balls, aim, power, tip }), undefined, dt); r.ids = ids; r.final = Object.fromEntries(ids.map((id, k) => [id, r.balls[k].on ? [+r.balls[k].x.toFixed(4), +r.balls[k].y.toFixed(4)] : null])); return r; };
export const left = (r) => Object.fromEntries(Object.entries(r.final).filter(([, p]) => p));
// aim (deg), cut (deg) and run of ball o into hole k from c; `to` overrides the target point
export const ghost = (c, o, k, to = HOLES[k]) => { const d = dist(to, o), g = [o[0] - 2 * R * (to[0] - o[0]) / d, o[1] - 2 * R * (to[1] - o[1]) / d], s = Math.atan2(g[1] - c[1], g[0] - c[0]), l = Math.atan2(to[1] - o[1], to[0] - o[0]); let cut = Math.abs(s - l) / D % 360; if (cut > 180) cut = 360 - cut; return { k, a: s / D, cut, d, g }; };
// nothing of `balls` (but skip) within w of the segment p-q
export const open = (balls, p, q, skip, w = 2.1 * R) => Object.entries(balls).every(([id, b]) => { if (skip.includes(+id)) return true; const u = [q[0] - p[0], q[1] - p[1]], l2 = u[0] ** 2 + u[1] ** 2, t = Math.max(0, Math.min(1, ((b[0] - p[0]) * u[0] + (b[1] - p[1]) * u[1]) / l2)); return dist(b, [p[0] + t * u[0], p[1] + t * u[1]]) > w; });
export const clean = (r, b, k) => r.first === b && !r.scratch && r.pots.length === 1 && r.pots[0].ball === b && (k === undefined || r.pots[0].pocket === k);
// the longest run of aims (step deg) round a0 for which f(result) holds: {n, aim (its middle)} or null
export const window = (balls, a0, power, f, span = 1.5, step = 0.15) => { let best = null, n = 0; for (let i = 0, N = Math.round(2 * span / step); i <= N + 1; i++) { const a = a0 - span + i * step; if (i <= N && f(go(balls, a, power))) n++; else { if (n && (!best || n > best.n)) best = { n, aim: +(a - step * (n + 1) / 2).toFixed(3), power }; n = 0; } } return best; };
export const r4 = (b) => Object.fromEntries(Object.entries(b).map(([k, v]) => [k, v.map((x) => +x.toFixed(4))]));
export const flip = (b, ud, lr) => Object.fromEntries(Object.entries(b).map(([k, [x, y]]) => [k, [+(ud ? L - x : x).toFixed(4), +(lr ? W - y : y).toFixed(4)]]));
export const flipAim = (a, ud, lr) => { if (ud) a = 180 - a; if (lr) a = -a; return +(((a + 540) % 360) - 180).toFixed(3); };
// a stroke cut short: on(e, S, ms, ids) is called for each event, a value other than undefined ends it and is returned
import { play, HOUSE } from '../../../tools/lib.mjs';
export const quick = (balls, aim, power, on, maxMs = 6000) => { const { B, ids } = table({ balls }), S = B.map((b) => ({ ...b })); try { play(S, { ang: aim * D, speed: power * HOUSE.maxSpeed, a: 0, b: 0 }, (ev, S, ms) => { for (const e of ev) { const v = on(e, S, ms, ids); if (v !== undefined) throw { v }; } }, HOUSE, maxMs); } catch (e) { if (e && 'v' in e) return e.v; throw e; } return undefined; };
export const hole = (e) => HOLES.reduce((m, h, q) => (dist(h, [e.x, e.y]) < dist(HOLES[m], [e.x, e.y]) ? q : m), 0);
export const pots = (balls, aim, power, b, k) => quick(balls, aim, power, (e, S, ms, ids) => e.t === 'pocket' ? ids[e.a] === b && hole(e) === k : undefined) === true;
