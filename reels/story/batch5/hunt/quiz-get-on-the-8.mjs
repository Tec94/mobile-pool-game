// Your last solid goes in two pockets: one leaves the white hooked behind a stripe, the other leaves a near straight 8. No spin. node quiz-get-on-the-8.mjs [seed] [secs]
import { run, table, shotOf } from '../../../tools/sweep.mjs';
import { L, W, R, D, HOLES, ghostAng } from '../../../tools/lib.mjs';
const SA = await import('../../../../src/ai/shot-ai.ts');
const [seed = '1', secs = '45'] = process.argv.slice(2), rnd = SA.rng(+seed), U = (a, b) => a + rnd() * (b - a), r4 = (v) => +v.toFixed(4), t0 = Date.now(), H = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]); let f = 0; const C = [0, 0, 0, 0, 0];
const go = (sp, dt) => { const { B, ids } = table(sp); return run(B, ids, shotOf(sp), undefined, dt); };
const perp = (a, b, q) => { const d = H(a, b), c = (b[0] - a[0]) / d, s = (b[1] - a[1]) / d, al = (q[0] - a[0]) * c + (q[1] - a[1]) * s; return al > 0 && al < d ? Math.abs(-(q[0] - a[0]) * s + (q[1] - a[1]) * c) : 9; };
const cutOf = (c, o, k) => { const h = HOLES[k]; let x = Math.abs(ghostAng(c, o, k) / D - Math.atan2(h[1] - o[1], h[0] - o[0]) / D) % 360; return x > 180 ? 360 - x : x; };
const ok = (r, k) => r.first === 6 && !r.scratch && r.pots.length === 1 && r.pots[0].ball === 6 && r.pots[0].pocket === k;
while (Date.now() - t0 < secs * 1000) {
  C[0]++; const o = [U(0.8, 1.9), U(0.2, 0.92)], c = [U(0.4, 1.7), U(0.15, 0.97)]; if (H(o, c) < 0.2 || H(o, c) > 0.55) continue;
  const ks = [0, 1, 2, 3, 4, 5].filter((k) => cutOf(c, o, k) < 50 && H(HOLES[k], o) < 0.95); if (ks.length < 2) continue;
  // both pots on an empty table, then the 8 and the blocker go where the two ends ask for them
  const S = ks.map((k) => { const g = ghostAng(c, o, k) / D; for (const p of [0.45, 0.35, 0.55]) { const w = []; for (let x = -1.2; x <= 1.2; x += 0.15) if (ok(go({ balls: { 0: c, 6: o }, aim: g + x, power: p, tip: [0, 0] }), k)) w.push(g + x); if (w.length >= 4) { const aim = r4(w[w.length >> 1]), r = go({ balls: { 0: c, 6: o }, aim, power: p, tip: [0, 0] }, 0.02); return { k, aim, p, w: w.length, end: r.cueEnd, rails: r.cueRails, P: r.paths.flat(), t: r.t }; } } return null; }).filter(Boolean); if (S.length < 2) continue; C[1]++;
  for (const A of S) for (const Z of S) { if (A === Z || H(A.end, Z.end) < 0.35) continue;
    for (let i = 0; i < 400; i++) { const e = [rnd() < 0.5 ? U(0.05, 0.3) : U(L - 0.3, L - 0.05), U(0.15, 0.97)], free = (q) => [...A.P, ...Z.P].every((p) => Math.hypot(p[1] - q[0], p[2] - q[1]) > 2.3 * R); if (!free(e) || H(e, c) < 0.3 || H(e, o) < 0.3) continue;
      const k8 = [0, 1, 2, 3].find((k) => cutOf(Z.end, e, k) < 22); if (k8 === undefined || H(Z.end, e) > 1.0 || H(Z.end, e) < 0.2) continue; C[2]++;
      const d = H(A.end, e); if (d < 0.25) continue; const s = rnd() < 0.5 ? U(0.1, 0.25) : d - U(0.08, 0.2), b = [A.end[0] + (e[0] - A.end[0]) * s / d, A.end[1] + (e[1] - A.end[1]) * s / d]; if (!free(b) || H(b, e) < 2.3 * R || H(b, c) < 0.15 || H(b, o) < 0.15 || b.some((v) => v < 0.05) || b[1] > W - 0.05) continue;
      const h = HOLES[k8]; if (perp(Z.end, e, b) < 2.4 * R || perp(e, h, b) < 2.4 * R) continue; C[3]++;
      const balls = { 0: c, 6: o, 8: e, 13: b }, J = Object.fromEntries(Object.entries(balls).map(([i, v]) => [i, v.map(r4)]));
      const chk = (X, fn) => [-0.2, -0.1, 0, 0.1, 0.2].filter((x) => { const r = go({ balls: J, aim: X.aim + x, power: X.p, tip: [0, 0] }); return ok(r, X.k) && fn(r); }).length;
      const nA = chk(A, (r) => perp(r.cueEnd, J[8], J[13]) < 1.0 * R), nZ = chk(Z, (r) => cutOf(r.cueEnd, J[8], k8) < 30); if (nA < 4 || nZ < 4) continue;
      const rz = go({ balls: J, aim: Z.aim, power: Z.p, tip: [0, 0] }), z = rz.cueEnd.map(r4), ra = go({ balls: J, aim: A.aim, power: A.p, tip: [0, 0] }); let w8 = []; const g8 = ghostAng(z, J[8], k8) / D; for (let x = -1; x <= 1; x += 0.1) { const r = go({ balls: { 0: z, 8: J[8], 13: J[13] }, aim: g8 + x, power: 0.4, tip: [0, 0] }); if (r.pots.length === 1 && r.pots[0].ball === 8 && !r.scratch) w8.push(g8 + x); } if (w8.length < 5) continue;
      f++; C[4]++; console.log(JSON.stringify({ balls: J, hook: { k: A.k, aim: A.aim, p: A.p, w: A.w, end: ra.cueEnd.map(r4), t: ra.t, off: r4(perp(ra.cueEnd, J[8], J[13]) / R) }, good: { k: Z.k, aim: Z.aim, p: Z.p, w: Z.w, end: z, t: rz.t }, eight: { k: k8, cut: r4(cutOf(z, J[8], k8)), aim: r4(w8[w8.length >> 1]), w: w8.length } })); break; } }
}
console.error(f, C);
