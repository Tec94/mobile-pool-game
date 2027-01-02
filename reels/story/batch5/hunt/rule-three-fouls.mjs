// 9-ball, nine balls up: you are hooked on the 1 and kick past it three times; between them Sam, ball in hand, only hides you again. Nothing drops. node rule-three-fouls.mjs [seed] [secs]
import { go, rng, r4, D, R, L, W } from './kit_b.mjs';
const [seed = '1', secs = '50'] = process.argv.slice(2), U = rng(seed), t0 = Date.now(), dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), C = [0, 0, 0, 0, 0, 0], late = () => Date.now() - t0 > secs * 1000;
const seg = (p, a, b) => { const u = [b[0] - a[0], b[1] - a[1]], l = u[0] ** 2 + u[1] ** 2, t = Math.max(0, Math.min(1, ((p[0] - a[0]) * u[0] + (p[1] - a[1]) * u[1]) / l)); return dist(p, [a[0] + u[0] * t, a[1] + u[1] * t]); };
// no straight way to any part of the 1
const hooked = (b) => { const c = b[0], o = b[1], d = dist(c, o); if (d < 0.25) return false; const a = Math.atan2(o[1] - c[1], o[0] - c[0]), w = Math.asin(1.9 * R / d); for (let i = -6; i <= 6; i++) { const x = a + w * i / 6, e = [c[0] + Math.cos(x) * (d - R), c[1] + Math.sin(x) * (d - R)]; if (!Object.entries(b).some(([id, p]) => +id > 1 && seg(p, c, e) < 2 * R)) return false; } return true; };
// a one-rail kick at the 1 that goes by with daylight: nearest it gets to the 1 (centres)
const kicks = (b, lo, hi) => { const out = []; for (const [ax, v] of [[0, R], [0, L - R], [1, R], [1, W - R]]) { const m = [...b[1]]; m[ax] = 2 * v - m[ax]; const a = Math.atan2(m[1] - b[0][1], m[0] - b[0][0]) / D; for (const da of [-4, -3, -2, 2, 3, 4]) for (const p of [0.35, 0.5]) { const r = go(b, a + da, p, [0, 0], 10); if (r.first === 1 || r.pots.length || r.scratch || r.off || r.rails[0]?.[0] !== 0) continue; const hit = r.bbs[0]?.[2] ?? 99, rt = r.rails[0][3], P = r.paths[0].filter((q) => q[0] > rt); let g = 9, gt = 0; for (const q of P) { const d = dist([q[1], q[2]], b[1]); if (d < g) { g = d; gt = q[0]; } } if (gt > hit || g < lo * 2 * R || g > hi * 2 * R) continue; out.push({ aim: r4(a + da), power: p, gap: +(g / 2 / R - 1).toFixed(2), gt, next: r.end, t: r.t, first: r.first, rail: rt, rails: r.rails.filter((q) => q[0] === 0).length }); } } return out; };
// ball in hand, a soft tap on the 1 that leaves the cue ball hidden again, a ball to a rail after the hit
const safes = (b, n) => { for (let i = 0; i < n && !late(); i++) { const a = U(0, 360), e = U(0.14, 0.35), c = [r4(b[1][0] + e * Math.cos(a * D)), r4(b[1][1] + e * Math.sin(a * D))]; if (c[0] < 0.04 || c[0] > L - 0.04 || c[1] < 0.04 || c[1] > W - 0.04 || Object.entries(b).some(([id, p]) => +id && dist(p, c) < 2.2 * R)) continue; const B = { ...b, 0: c }, aim = r4(a + 180 + U(-9, 9)), power = r4(U(0.14, 0.4)), r = go(B, aim, power); if (r.first !== 1 || r.pots.length || r.scratch || !r.rails.some((q) => q[3] > r.hitT)) continue; if (!hooked(r.end)) continue; const r2 = [go(B, aim + 0.4, power), go(B, aim - 0.4, power)]; if (!r2.every((x) => x.first === 1 && !x.pots.length)) continue; return { balls: B, aim, power, next: r.end, t: r.t }; } return null; };
let n = 0;
while (!late()) {
  const b = {}; for (let id = 0; id <= 9; id++) { let v; do v = [r4(U(0.12, 2.1)), r4(U(0.1, 1.02))]; while (Object.values(b).some((w) => dist(v, w) < 0.12)); b[id] = v; } if (!hooked(b)) continue; C[0]++;
  const k1 = kicks(b, 1.3, 2.6)[0]; if (!k1) continue; C[1]++; const s1 = safes(k1.next, 260); if (!s1) continue; C[2]++;
  const k2 = kicks(s1.next, 1.3, 2.6)[0]; if (!k2) continue; C[3]++; const s2 = safes(k2.next, 260); if (!s2) continue; C[4]++;
  const k3 = kicks(s2.next, 1.25, 1.9)[0]; if (!k3) continue; C[5]++; n++;
  console.log(JSON.stringify({ k1: { balls: b, ...k1 }, s1, k2: { balls: s1.next, ...k2 }, s2, k3: { balls: s2.next, ...k3 } }));
}
console.error(n, C);
