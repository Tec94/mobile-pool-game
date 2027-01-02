// Hill-hill, only the 8 up: he misses it and leaves no pocket; your bank touches the jaw and drops. node story-captain-timeout.mjs [seed] [secs]
import { start, go, only, sure, pot, banks, inside, dist, r4, HOLES, R, D, L, W } from './chained.mjs';
const { U, rnd, late } = start(), N = [0, 0, 0, 0, 0], out = [];
const ev = (b, s) => { const r = go(b, s); return r; };
while (!late() && out.length < 12) {
  const c = [U(0.25, 2), U(0.15, 0.97)].map(r4), o = [U(0.3, 1.95), U(0.15, 0.97)].map(r4), k = rnd() * 6 | 0, p = pot(c, o, k); if (p.cut > 40 || p.d > 1.1 || dist(c, o) < 0.35 || dist(c, o) > 0.95) continue; N[0]++;
  const s1 = { aim: r4(p.aim + [-1, 1][rnd() * 2 | 0] * U(0.9, 2)), power: r4(U(0.35, 0.6)), tip: [0, 0] }, r1 = go({ 0: c, 8: o }, s1), e = r1.next[8], w = r1.next[0]; if (r1.pots.length || r1.first !== 8 || !e || !w || r1.t > 7) continue;
  const miss = Math.min(...r1.paths[1].map((q) => dist(q.slice(1), HOLES[k]))); if (miss > 0.16) continue; N[1]++;
  const hard = [0, 1, 2, 3, 4, 5].every((h) => { const q = pot(w, e, h), a = h > 3 ? Math.abs(Math.atan2(HOLES[h][0] - e[0], Math.abs(HOLES[h][1] - e[1])) / D) : 0; return q.cut > 66 || a > 62; }); if (!hard) continue; N[2]++;
  for (const q of banks({ 0: w, 8: e }, 8, { powers: [0.38, 0.45, 0.52, 0.6], most: 50, step: 0.08 }).filter((q) => q.n >= 3).slice(0, 3)) { N[3]++;
    for (let da = -0.4; da <= 0.4; da += 0.04) { const s = { ...q.s, aim: r4(q.s.aim + da) }, r = go({ 0: w, 8: e }, s); if (!only(r, 8, q.k)) continue; const j = r.pots[0].railsBefore; out.push({ balls: { 0: c, 8: o }, s: [s1, s], k: [k, q.k], n: q.n, jaws: j - 1, miss: r4(miss), t: [r1.t, r.pots[0].t, r.t], e, w, sure: sure({ 0: w, 8: e }, s, (x) => only(x, 8, q.k), 0.1), cut: +q.cut.toFixed(0) }); } }
}
out.sort((a, b) => (b.jaws > 0) - (a.jaws > 0) || b.sure - a.sure); for (const o of out.slice(0, 8)) console.log(JSON.stringify(o)); console.error(N, out.length, out.filter((o) => o.jaws > 0).length);
