// Your last solid rolls in softly and leaves the 8 with two honest choices: a thin cut whose cue ball scratches at most speeds, or a one-rail bank that goes clean. Nothing easier. node cut_or_bank_8.mjs [seed] [secs]
import { start, go, only, sure, gap, pot, inside, banks, dist, r4, HOLES, D } from './chained.mjs';
const { U, rnd, late } = start(), out = [], N = [0, 0, 0, 0]; const clear = (p) => Math.min(...HOLES.map((h) => dist(h, p)));
const turn = (a, b, c) => { const x = Math.abs(Math.atan2(c[2] - b[2], c[1] - b[1]) - Math.atan2(b[2] - a[2], b[1] - a[1])) / D; return Math.min(x, 360 - x); };
// how often ball id turns more than 4 degrees on its way in, its last turn's distance from the hole: a clean drop has none near it
const turns = (r, id, k) => { const q = r.paths[r.ids.indexOf(id)].filter((s, i, a) => !i || dist(s.slice(1), a[i - 1].slice(1)) > 0.004), t = []; for (let i = 1; i < q.length - 1; i++) if (turn(q[i - 1], q[i], q[i + 1]) > 4) t.push(dist(q[i].slice(1), HOLES[k])); return t; };
const clean = (r, id, k, n) => { const t = turns(r, id, k).filter((d, i, a) => !i || Math.abs(d - a[i - 1]) > 0.03); return t.length <= n && t.every((d) => d > 0.35); };
const away = (r) => Math.min(...r.paths[r.ids.indexOf(0)].map((s) => clear(s.slice(1))));
while (!late()) {
  const k = [0, 1, 2, 3][rnd() * 4 | 0], o = [U(0.15, 2.1), U(0.15, 0.97)].map(r4), c = [U(0.2, 2.03), U(0.2, 0.92)].map(r4), p = pot(c, o, k), l = dist(c, o); if (p.cut > 35 || p.d < 0.5 || p.d > 0.8 || l < 0.3 || l > 0.7) continue;
  for (const power of [0.16, 0.19, 0.22]) { const s = { aim: p.aim, power }, b = { 0: c, 6: o }, r = go(b, s); if (!only(r, 6, k) || r.pots[0].t > 2.8 || clear(r.next[0]) < 0.2 || !clean(r, 6, k, 0)) continue; N[0]++; const w = r.next[0];
    for (let z = 0; z < 60 && !late(); z++) { const o8 = [U(0.25, 1.98), U(0.2, 0.92)].map(r4), l8 = dist(w, o8); if (l8 < 0.35 || l8 > 1 || gap(r, o8) < 0.08) continue;
      const P = [0, 1, 2, 3, 4, 5].map((j) => pot(w, o8, j)); if (P.some((x) => x.cut < 50)) continue; const cuts = [0, 1, 2, 3].filter((j) => P[j].cut < 64 && P[j].d < 1.2 && P[j].d > 0.3); if (!cuts.length) continue; N[1]++;
      const b2 = { ...r.next, 8: o8 }; let A; for (const j of cuts) { const q = [0.35, 0.45, 0.55, 0.65].map((pw) => [pw, go(b2, { aim: P[j].aim, power: pw })]), bad = q.filter(([, x]) => x.scratch && x.pots.some((y) => y.ball === 8 && y.pocket === j)); if (bad.length > 1 && (!A || bad.length > A.bad.length)) A = { k: j, bad: bad.map((x) => x[0]), s: { aim: P[j].aim, power: bad[0][0] }, n: 0, cut: r4(P[j].cut) }; } if (!A) continue; N[2]++;
      for (const B of banks(b2, 8, { most: 45, powers: [0.42, 0.55], not: [A.k] }).slice(0, 2)) { const q = go(b2, B.s); if (!clean(q, 8, B.k, 1) || away(q) < 0.08 || clear(q.next[0]) < 0.2) continue; N[3]++;
        out.push({ n: B.n, bad: A.bad, k: [k, A.k, B.k], cut: [A.cut, r4(B.cut)], tb: B.t, rail: q.objRailAt[8].map(r4), balls: { ...b, 8: o8 }, w, s: [s, A.s, B.s], next: q.next }); } } } }
out.sort((a, b) => b.n - a.n); for (const x of out.slice(0, 8)) console.log(JSON.stringify(x)); console.error(N, out.length);
