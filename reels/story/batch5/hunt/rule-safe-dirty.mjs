// A soft legal safety: the white clips your 2, the 2 reaches a rail, the white rolls in behind the 8 and every stripe is hidden; his one-rail kick slides past; ball in hand, a plain pot. node rule-safe-dirty.mjs [seed] [want] [secs]
import { D, HOLES, L, W, R, go, pot, rng, r4, dress, near } from './kit_b.mjs'; import { easy } from './easy.mjs';
const [seed = '1', want = '3', secs = '50'] = process.argv.slice(2), U = rng(seed), t0 = Date.now(); let n = 0; const C = [0, 0, 0, 0, 0, 0]; const BOX = [[170, 1040, 720, 1260], [220, 1330, 760, 1470]];
const d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), px = (v) => [779.9 - 601 * v[1], 1595.6 - 601 * v[0]], inBox = (v) => { const [x, y] = px(v); return BOX.some((q) => x > q[0] - 20 && x < q[2] + 20 && y > q[1] - 20 && y < q[3] + 20); };
// no aim from c reaches ball s before ball e
const hid = (c, e, s) => { let da = Math.atan2(s[1] - c[1], s[0] - c[0]) - Math.atan2(e[1] - c[1], e[0] - c[0]); da = Math.abs(Math.atan2(Math.sin(da), Math.cos(da))); return d(c, s) > d(c, e) + 0.05 && da + Math.asin(2 * R / d(c, s)) < Math.asin(Math.min(1, 2 * R / d(c, e))) - 0.03; };
while (n < +want && Date.now() - t0 < secs * 1000) {
  const two = [r4(U(0.9, 2.0)), r4(U(0.12, 1.0))], c = [r4(U(0.7, 2.0)), r4(U(0.12, 1.0))]; if (d(two, c) < 0.25 || d(two, c) > 0.8 || inBox(two) || inBox(c)) continue;
  const a = Math.atan2(two[1] - c[1], two[0] - c[0]) / D, off = Math.asin(2 * R / d(two, c)) / D;
  for (const p of [0.2, 0.27, 0.35]) for (const f of [-0.85, -0.7, -0.5, 0.5, 0.7, 0.85]) {
    C[0]++; const A = r4(a + f * off), r = go({ 0: c, 2: two }, A, p, [0, 0], 10); if (r.first !== 2 || r.pots.length || !r.rails.some((v) => v[0] === 2) || r.t > 6) continue; const w = r.end[0], P = r.paths[0], last = P[P.length - 1], back = P.find((v) => d([v[1], v[2]], w) < 0.16); if (d(w, two) < 0.25 || w[0] < 0.25) continue; C[1]++;
    for (let i = 0; i < 12; i++) {
      const g = U(0.061, 0.085), th = U(0, 2 * Math.PI), e = [r4(w[0] + g * Math.cos(th)), r4(w[1] + g * Math.sin(th))]; if (e[0] < 0.06 || e[0] > L - 0.06 || e[1] < 0.06 || e[1] > W - 0.06 || near([...P, ...r.paths[2]], e) < 0.06) continue;
      const ok = (q) => q.first === 2 && !q.pots.length && q.rails.some((v) => v[0] === 2); const b = { 0: c, 2: two, 8: e }; if (![-0.3, 0.3].every((x) => { const q = go(b, A + x, p); return ok(q) && d(q.end[0], q.end[8]) < 0.16; })) continue; C[2]++;
      // his stripes, all in the 8's shadow
      const S = {}; for (const id of [9, 12, 15]) for (let j = 0; j < 200; j++) { const ph = th + U(-0.9, 0.9), q = [r4(w[0] + 0), r4(0)], rr = U(0.3, 1.3); q[0] = r4(w[0] + rr * Math.cos(ph)); q[1] = r4(w[1] + rr * Math.sin(ph)); if (q[0] < 0.06 || q[0] > L - 0.06 || q[1] < 0.06 || q[1] > W - 0.06 || inBox(q) || !hid(w, e, q) || near([...P, ...r.paths[2]], q) < 0.08 || d(q, c) < 0.22 || d(q, two) < 0.15 || Object.values(S).some((v) => d(v, q) < 0.22) || HOLES.some((h) => d(h, q) < 0.15)) continue; S[id] = q; break; }
      if (Object.keys(S).length < 3) continue; C[3]++;
      // the kick: one rail at each stripe, a ball wide
      let K = null; for (const id of [9, 12, 15]) for (const m of [[S[id][0], 2 * R - S[id][1]], [S[id][0], 2 * (W - R) - S[id][1]], [2 * R - S[id][0], S[id][1]], [2 * (L - R) - S[id][0], S[id][1]]]) for (const da of [-3, -2, -1, 0, 1, 2, 3]) { if (K) continue; const ka = Math.atan2(m[1] - w[1], m[0] - w[0]) / D + da, k = go({ ...b, ...S, 0: w, 2: r.end[2] }, ka, 0.5, [0, 0], 10); if (k.first > 0 || k.scratch) continue; const q = near(k.paths[0], S[id]); if (q < 0.095 && q > 0.063 && k.t < 6.5) K = { aim: r4(ka), p: 0.5, id, q: r4(q), t: k.t, paths: k.paths[0], end: k.end[0] }; }
      if (!K || easy({ ...b, ...S }, [2]).length) continue; C[4]++;
      let F = null; for (let j = 0; j < 12 && !F; j++) { F = dress(U, { ...b, ...S }, [...P, ...r.paths[2], ...K.paths], [4, 7], BOX, 0.1); if (F && easy(F, [2, 4, 7]).length) F = null; } if (!F) continue; const r1 = go(F, A, p); if (!ok(r1)) continue; const M = { ...F, ...r1.end }; if (![9, 12, 15].every((id) => hid(M[0], M[8], M[id]))) continue; const r2 = go(M, K.aim, K.p, [0, 0], 10); if (r2.first > 0 || r2.scratch) continue;
      let y = null, c2; for (let j = 0; j < 60 && !y; j++) { c2 = [r4(U(0.2, 2.0)), r4(U(0.15, 0.95))]; if (Object.values(M).some((v) => d(v, c2) < 0.12) || inBox(c2)) continue; for (const id of [2, 4, 7]) if (!y && d(M[id], c2) > 0.25 && d(M[id], c2) < 0.6) { const v = pot({ ...M, 0: c2 }, id, { powers: [0.35], off: 0.6 }); if (v && v.cut < 20) y = { id, ...v }; } } if (!y) continue; C[5]++;
      n++; console.log(JSON.stringify({ balls: F, aim: A, p, t: r1.t, hitT: r1.hitT, gap: r4(d(M[0], M[8])), kick: { balls: M, aim: K.aim, p: K.p, at: K.id, miss: r4(near(r2.paths[0], M[K.id])), t: r2.t, end: r2.end[0] }, win: { white: c2, id: y.id, aim: y.aim, p: y.power, k: y.k, t: y.t, end: y.end[0] } })); i = 99; break;
    }
  }
}
console.error(C);
