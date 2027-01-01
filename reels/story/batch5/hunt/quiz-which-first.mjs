// Ball 1 lies near the 8, ball 4 at the far end. 1 then 4 leaves the white far from the 8 with a thin cut (or none); 4 then 1 leaves it beside the 8. node quiz-which-first.mjs [seed] [want] [secs]
import { go, left, ghost, window, clean, rng, dist, r4, open, HOLES, R, L, W, D } from './quizkit.mjs';
const [seed = '1', want = '5', secs = '50'] = process.argv.slice(2), U = rng(seed), t0 = Date.now(); let n = 0; const C = [0, 0, 0, 0, 0, 0], ALL = [0, 1, 2, 3, 4, 5];
const steep = (o, k) => k > 3 && Math.abs(HOLES[k][0] - o[0]) > 1.1 * Math.abs(HOLES[k][1] - o[1]);
const view = (b, id) => ALL.map((k) => ghost(b[0], b[id], k)).filter((x) => !steep(b[id], x.k) && open(b, b[0], x.g, [0, id]) && open(b, b[id], HOLES[x.k], [0, id])).sort((a, b) => a.cut + 12 * a.d - b.cut - 12 * b.d);
const P = [0.3, 0.38, 0.46], still = (r, b, ids) => ids.every((i) => r.final[i] && dist(r.final[i], b[i]) < 0.001);
// every sound way to pot `id` from b: [{k, aim, power, n, r}]
const ways = (b, id, keep, max = 2) => { const o = []; for (const x of view(b, id).filter((x) => x.cut < 48 && x.d < 1.3).slice(0, max)) for (const p of P) { const q = go(b, x.a, p); if (q.scratch || !still(q, b, keep)) continue; const w = window(b, x.a, p, (r) => clean(r, id, x.k) && still(r, b, keep), 1, 0.125); if (w && w.n >= 4) o.push({ k: x.k, cut: +x.cut.toFixed(), ...w, r: go(b, w.aim, p) }); } return o; };
while (n < +want && Date.now() - t0 < secs * 1000) {
  const e = [U(0.15, 0.65), U(0.1, W - 0.1)], th = U(0, 6.283), q = U(0.2, 0.42), o = [e[0] + q * Math.cos(th), e[1] + q * Math.sin(th)], f = [U(1.5, L - 0.12), U(0.1, W - 0.1)], c = [U(0.7, 1.4), U(0.15, W - 0.15)], b = { 0: c, 1: o, 4: f, 8: e };
  if (o[0] < 0.1 || o[1] < 0.08 || o[1] > W - 0.08 || dist(c, o) < 0.3 || dist(c, f) < 0.3) continue;
  const v1 = view(b, 1)[0], v4 = view(b, 4)[0]; if (!v1 || !v4 || v1.cut > 40 || v4.cut > 40) continue; C[0]++;
  // cheap first: one stroke each at the plain line, windows only for what survives
  const one = (b, id, keep) => view(b, id).filter((x) => x.cut < 48 && x.d < 1.3).slice(0, 2).flatMap((x) => P.map((p) => go(b, x.a, p)).filter((r) => r.pots.length === 1 && r.pots[0].ball === id && !r.scratch && still(r, b, keep)));
  const near = one(b, 4, [1, 8]).some((r) => one(left(r), 1, [8]).some((t) => { const F = left(t), x = view(F, 8)[0]; return x && x.cut < 32 && dist(F[0], F[8]) < 0.65; })); if (!near) continue; C[4]++;
  const A1 = one(b, 1, [4, 8]).flatMap((r) => one(left(r), 4, [8])); if (!A1.length || A1.filter((t) => { const F = left(t), x = view(F, 8).sort((a, b) => a.cut - b.cut)[0]; return dist(F[0], F[8]) > 1.2 && (!x || x.cut > 52); }).length < 0.4 * A1.length) continue; C[5]++;
  let BB = null; for (const s of ways(b, 4, [1, 8])) { for (const t of ways(left(s.r), 1, [8])) { const F = left(t.r), x = view(F, 8)[0]; if (!x || x.cut > 32 || x.d > 0.9 || dist(F[0], F[8]) > 0.65 || dist(F[0], F[8]) < 0.15) continue; const K = window(F, x.a, 0.33, (r) => clean(r, 8, x.k), 1.5, 0.15); if (K && K.n >= 5 && (!BB || K.n > BB.K.n)) BB = { s, t, K: { k: x.k, cut: +x.cut.toFixed(), ...K }, F }; } if (BB) break; }
  if (!BB) continue; C[1]++;
  let all = 0, bad = 0, AA = null; for (const s of ways(b, 1, [4, 8])) for (const t of ways(left(s.r), 4, [8])) { const F = left(t.r), x = view(F, 8).sort((a, b) => a.cut - b.cut)[0], far = dist(F[0], F[8]); all++; if (far > 1.2 && (!x || x.cut > 52)) { bad++; if (!AA || far > AA.far) AA = { s, t, far: +far.toFixed(2), x: x && [x.k, +x.cut.toFixed(), +x.a.toFixed(2)], F }; } }
  if (!AA || bad < 0.4 * all) continue; C[2]++; n++;
  const z = (w) => ({ k: w.k, cut: w.cut, aim: w.aim, power: w.power, n: w.n, end: w.r.final[0], t: w.r.t });
  console.log(JSON.stringify({ balls: r4(b), bad: `${bad}/${all}`, A: [z(AA.s), z(AA.t), AA.far, AA.x], B: [z(BB.s), z(BB.t), BB.K] }));
}
console.error(C);
