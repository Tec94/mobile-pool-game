// Your 3 and his 11 a finger apart: the cue ball takes the 3 first with the 11 still a quarter inch away; then the 8 in the side. node bad_hit.mjs [seed] [secs]
import { start, go, only, pot, inside, dist, r4, HOLES, R, D } from './chained.mjs';
const { U, rnd, late } = start(), out = [], N = [0, 0, 0];
const first = (r) => r.first === 3 && r.pots.length === 1 && r.pots[0].ball === 3 && !r.scratch;
while (!late()) {
  const k = [0, 1, 2, 3][rnd() * 4 | 0], o = [U(0.5, 1.75), U(0.25, 0.87)].map(r4), c = [U(0.2, 2), U(0.15, 0.97)].map(r4), l = dist(c, o); if (l < 0.55 || l > 0.95) continue; const p = pot(c, o, k); if (p.cut > 50 || p.d > 1.1 || p.d < 0.35) continue;
  const g = p.g, A = 2 * R + U(0.0058, 0.0068), B = 2 * R + U(0.006, 0.011), d = 2 * R, x = (A * A - B * B + d * d) / (2 * d), y2 = A * A - x * x; if (y2 <= 0) continue; const u = [(o[0] - g[0]) / d, (o[1] - g[1]) / d], sg = rnd() < 0.5 ? -1 : 1, e = [g[0] + u[0] * x - sg * u[1] * Math.sqrt(y2), g[1] + u[1] * x + sg * u[0] * Math.sqrt(y2)].map(r4);
  if (dist(c, e) < l - 0.03) continue; const b = { 0: c, 3: o, 11: e };
  for (const power of [0.32, 0.4, 0.48]) { const t = [-0.15, 0, 0.15].map((da) => go(b, { aim: r4(p.aim + da), power })); if (!t.every(first) || !t[1].moved.has(11)) continue; N[0]++; const r = t[1], w = r.next[0]; if (Math.min(...HOLES.map((h) => dist(h, w))) < 0.2) continue;
    for (let q = 0; q < 12; q++) { const m = 4 + (rnd() * 2 | 0), o8 = [U(0.6, 1.65), U(0.2, 0.92)].map(r4), p8 = pot(w, o8, m); if (p8.cut > 38 || p8.cut < 8 || p8.d < 0.35 || dist(w, o8) < 0.35 || dist(w, o8) > 1) continue; if (Math.abs(Math.atan2(HOLES[m][1] - o8[1], HOLES[m][0] - o8[0]) / D) % 180 < 50) continue;
      if (r.paths.some((z) => z.some((s) => dist(s.slice(1), o8) < 0.08)) || dist(o8, c) < 0.1) continue; N[1]++; const b2 = { ...r.next, 8: o8 }, s2 = { aim: p8.aim, power: 0.4 }; if (![-0.25, 0, 0.25].every((da) => only(go(b2, { ...s2, aim: r4(s2.aim + da) }), 8, m))) continue; const r2 = go(b2, s2), safe = Math.min(...HOLES.map((h) => dist(h, r2.next[0]))); if (safe < 0.18) continue;
      out.push({ gap: r4(1000 * (dist(g, e) - 2 * R)), apart: r4(1000 * (dist(o, e) - 2 * R)), safe: r4(safe), cut: [p.cut, p8.cut].map(r4), k: [k, m], t: [r.t, r2.t], balls: { ...b, 8: o8 }, s: [{ aim: p.aim, power }, s2] }); } } }
out.sort((a, b) => b.safe - a.safe); for (const x of out.slice(0, 10)) console.log(JSON.stringify(x)); console.error(N, out.length);
