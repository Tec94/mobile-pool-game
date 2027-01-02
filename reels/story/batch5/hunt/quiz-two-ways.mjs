// One pot, several ways to hit it (tip or speed), one aim: where does the cue ball stop, and can it see the next ball? For quiz-draw-or-follow, quiz-white-roads, quiz-three-speeds, quiz-left-or-right.
// node quiz-two-ways.mjs draw|roads|speeds|spin [seed] [secs]; prints layouts (JSON a line), his other balls dressed in.
import { D, HOLES, L, W, R, go, pot, rng, r4, ghostAng, near, dress } from './kit_b.mjs';
const [mode = 'draw', seed = '1', secs = '50'] = process.argv.slice(2), U = rng(+seed * 31 + mode.length), t0 = Date.now(), C = Array(8).fill(0), pick = (a) => a[Math.floor(U(0, a.length - 1e-9))];
const H = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), ang = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]), wrap = (x) => Math.abs(((x + 3 * Math.PI) % (2 * Math.PI)) - Math.PI);
const BOX = [[140, 1200, 740, 1440]], px = (p) => [779.9 - 601 * p[1], 1595.6 - 601 * p[0]], inBox = (p) => BOX.some((q) => { const [x, y] = px(p); return x > q[0] - 24 && x < q[2] + 24 && y > q[1] - 24 && y < q[3] + 24; });
const cutOf = (c, o, k) => wrap(ghostAng(c, o, k) - ang(o, HOLES[k])) / D;
// not a sliver of n to be seen from a: b covers the whole of it
export const hooked = (a, n, b) => H(a, b) < H(a, n) && wrap(ang(a, n) - ang(a, b)) + Math.asin(Math.min(1, 2 * R / H(a, n))) < Math.asin(Math.min(1, 2 * R / H(a, b)));
// where the cue ball is 0.35 m after the ball it hit: two roads must part at once to be read on a phone
const away = (r) => { let l = 0, q = r.at; for (const p of r.paths[0]) if (p[0] > r.hitT) { l += H(q, [p[1], p[2]]); q = [p[1], p[2]]; if (l > 0.35) break; } return q; };
const M = {
  draw: { id: 1, n: 4, b: 14, more: [9, 11, 13], ks: [4, 5, 0, 2, 3], o: () => [U(0.3, 1.9), U(0.1, 1.02)], cut: [2, 9], d: [0.25, 0.6], reach: [0.2, 0.9], ways: () => { const p = pick([0.45, 0.5, 0.55, 0.6, 0.7]); return [[p, [0, 0.3]], [p, [0, -0.3]]]; } },
  roads: { id: 3, n: 6, b: 10, more: [13, 15, 12], ks: [4, 5, 0, 1, 2], o: () => [U(0.5, 1.9), U(0.12, 1.0)], cut: [15, 50], d: [0.25, 0.7], reach: [0.15, 0.7], ways: () => [[pick([0.35, 0.4, 0.45]), [0, pick([0, 0.2, 0.3])]], [pick([0.55, 0.65, 0.75, 0.85]), [0, pick([0, -0.2, 0.2, -0.3])]]] },
  speeds: { id: 3, n: 8, b: 11, more: [9, 13, 14], ks: [4, 5, 0, 1, 3], o: () => [U(0.5, 1.9), U(0.12, 1.0)], cut: [5, 45], d: [0.25, 0.7], reach: [0.1, 0.5], ways: () => [[0.28, [0, 0]], [0.5, [0, 0]], [0.8, [0, 0]]] },
  spin: { id: 2, n: 8, b: 9, more: [12, 13, 15], ks: [1, 3, 0, 2, 4], o: () => [U(0.1, 2.1), U(0.07, 1.05)], cut: [10, 55], d: [0.2, 0.5], reach: [0.08, 0.45], ways: () => { const p = pick([0.4, 0.5, 0.6]); return [[p, [-0.28, 0]], [p, [0.28, 0]]]; } },
}[mode];
while (Date.now() - t0 < secs * 1000) {
  C[0]++; const k = pick(M.ks), o = M.o().map(r4), dd = H(o, HOLES[k]); if (dd < M.reach[0] || dd > M.reach[1] || inBox(o)) continue;
  if (k > 3 && Math.abs(HOLES[k][1] - o[1]) < 0.7 * dd) continue;
  const cut = U(...M.cut) * (U(0, 1) < 0.5 ? 1 : -1) * D, a = ang(o, HOLES[k]), g = [o[0] - 2 * R * Math.cos(a), o[1] - 2 * R * Math.sin(a)], d = U(...M.d), c = [g[0] - d * Math.cos(a + cut), g[1] - d * Math.sin(a + cut)].map(r4);
  if (c[0] < 0.08 || c[0] > L - 0.08 || c[1] < 0.08 || c[1] > W - 0.08 || inBox(c)) continue;
  const b0 = { 0: c, [M.id]: o }, aim0 = ang(c, g) / D, ways = M.ways(), good = (r) => r.first === M.id && r.pots[0]?.ball === M.id && r.pots[0].k === k && !r.off && r.pots.every((p) => p.ball === M.id || p.ball === 0);
  let aim = null, rs; C[1]++;
  for (const da of [0, 0.4, -0.4]) { rs = []; for (const [p, t] of ways) { const r = go(b0, aim0 + da, p, t, 10); if (!good(r)) break; rs.push(r); } if (rs.length === ways.length) { aim = r4(aim0 + da); break; } } if (aim === null) continue; C[2]++;
  const at = (r) => r.scratch ? null : r.end[0], P = rs.flatMap((r) => [...r.paths[0], ...r.paths[M.id]]), wr = (r) => r.rails.filter((x) => x[0] === 0).length;
  const order = mode === 'speeds' ? [2] : mode === 'spin' ? [0, 1] : [1]; let out = null;
  for (const z of order) { if (rs[z].scratch) continue; const Z = at(rs[z]), bad = rs.map((r, i) => i).filter((i) => i !== z);
    if (bad.some((i) => at(rs[i]) && H(at(rs[i]), Z) < 0.35)) continue; if (mode === 'roads' && (wr(rs[0]) !== 1 || wr(rs[1]) < 2 || rs[0].scratch || H(away(rs[0]), away(rs[1])) < 0.16)) continue; if (mode === 'draw' && (Z[0] - rs[1].at[0]) * Math.cos(aim * D) + (Z[1] - rs[1].at[1]) * Math.sin(aim * D) > -0.25) continue; if (mode === 'spin' && wr(rs[0]) + wr(rs[1]) < 2) continue; C[3]++;
    for (let i = 0; i < 250 && !out; i++) {
      const n = [U(0.07, L - 0.07), U(0.07, W - 0.07)].map(r4), dz = H(n, Z); if (dz < 0.2 || dz > 0.85 || inBox(n) || near(P, n) < 0.09) continue; const kn = [0, 1, 2, 3, 4, 5].find((q) => cutOf(Z, n, q) < 22 && H(HOLES[q], n) < 0.9 && (q < 4 || Math.abs(HOLES[q][1] - n[1]) > 0.75 * H(HOLES[q], n))); if (kn === undefined) continue;
      if (mode === 'roads') { // the blocker clips the short road: its line looks clear, the ball is not
        const Q = rs[0].paths[0], tr = rs[0].rails.find((x) => x[0] === 0)[3], S = Q.filter((p) => p[0] > tr + 0.1), s = pick(S), e = at(rs[0]); if (!s || H([s[1], s[2]], e) < 0.15 || Math.min(...[0, 1, 2, 3, 4, 5].map((q) => cutOf(e, n, q))) > 35) continue;
        const u = ang([s[1], s[2]], e), w = U(1.1, 1.5) * R * (U(0, 1) < 0.5 ? 1 : -1), b = [s[1] - Math.sin(u) * w, s[2] + Math.cos(u) * w].map(r4); if (b[0] < 0.06 || b[0] > L - 0.06 || b[1] < 0.06 || b[1] > W - 0.06 || inBox(b) || H(b, n) < 0.12 || H(b, o) < 0.12 || H(b, c) < 0.12 || near([...rs[1].paths[0], ...rs[0].paths[M.id]], b) < 2.4 * R) continue; C[4]++;
        const B = { ...b0, [M.n]: n, [M.b]: b }, r = go(B, aim, ...ways[0], 10); if (!good(r) || r.scratch || !r.bbs.some((x) => x[0] + x[1] === M.b && !(x[0] * x[1])) || r.end[M.n] === undefined || H(r.end[M.n], n) > 0.001) continue; if (!r.end[M.b] || !hooked(r.end[0], n, r.end[M.b])) continue; out = { B, kn, z }; break; }
      const hk = bad.filter((i) => !rs[i].scratch); let b = null, fate = bad.map((i) => rs[i].scratch ? 'scratch' : null);
      if (mode === 'speeds' && hk.length === 2) { const thin = hk.find((i) => Math.min(...[0, 1, 2, 3, 4, 5].map((q) => cutOf(at(rs[i]), n, q))) > 50); if (thin === undefined) continue; fate[bad.indexOf(thin)] = 'thin'; hk.splice(hk.indexOf(thin), 1); }
      if (hk.length) { const e = at(rs[hk[0]]), de = H(e, n); if (de < 0.3) continue; const s = pick([U(0.1, 0.22), U(0.08, 0.3)]), v = ang(e, n) + U(-0.05, 0.05); b = [e[0] + s * Math.cos(v), e[1] + s * Math.sin(v)].map(r4); if (!hooked(e, n, b) || b[0] < 0.05 || b[0] > L - 0.05 || b[1] < 0.05 || b[1] > W - 0.05 || inBox(b) || H(b, n) < 0.12 || H(b, c) < 0.12 || H(b, o) < 0.12 || near(P, b) < 2.3 * R) continue; fate[bad.indexOf(hk[0])] = 'hooked'; }
      out = { B: { ...b0, [M.n]: n, ...(b ? { [M.b]: b } : {}) }, kn, z, fate };
    } if (out) break; }
  if (!out) continue; C[5]++;
  const { B, kn, z, fate } = out, after = (B, r) => ({ ...B, 0: r.end[0], [M.id]: undefined }), clean = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v)), Z = go(B, aim, ...ways[z], 10); if (!good(Z) || Z.scratch) continue;
  const nx = pot(clean(after(B, Z)), M.n, { powers: [0.3, 0.4, 0.5], off: 0.3, ks: [kn], ok: (r) => Object.keys(r.end).every((i) => i === '0' || H(r.end[i], B[i]) < 0.01) }); if (!nx) continue; C[6]++;
  const np = go(clean(after(B, Z)), nx.aim, nx.power, [0, 0], 10), as = ways.map((w) => go(B, aim, ...w, 10)), PP = [...as.flatMap((r) => Object.values(r.paths).flat()), ...np.paths[0], ...np.paths[M.n]];
  const more = M.more.filter((i) => i !== M.b).concat(M.b in B ? [] : [M.b], M.n === 8 ? [] : [8]), F = dress(U, B, PP.filter((p) => 1), more, BOX, 0.08); if (!F) continue;
  const same = (r, i) => { if (!good(r)) return false; if (i === z) return !r.scratch && H(r.end[0], Z.end[0]) < 0.12 && cutOf(r.end[0], F[M.n], kn) < 32; const f = mode === 'roads' ? 'hooked' : fate[i > z ? i - 1 : i]; return f === 'scratch' ? r.scratch : !r.scratch && (f === 'thin' || hooked(r.end[0], F[M.n], r.end[M.b])); };
  const ro = ways.map(([p, t], i) => [[-0.12, 1], [0.12, 1], [0, 0.97], [0, 1.03], [0, 1]].map(([x, q]) => same(go(F, aim + x, p * q, t), i) ? 1 : 0).join('')); if (!ro.every((x) => x[4] === '1') || ro.some((x) => [...x].filter((v) => v === '1').length < 4)) continue; C[7]++;
  const fr = ways.map((w) => go(F, aim, ...w, 10)), zn = { ...clean(after(F, fr[z])) }, e = go(zn, nx.aim, nx.power); if (e.scratch || e.pots.length !== 1 || e.pots[0].ball !== M.n) continue;
  console.log(JSON.stringify({ mode, balls: F, aim, k, d: r4(d), ways, good: z, fate, ro, ends: fr.map((r) => r.end[0] ?? 'scratch'), rails: fr.map(wr), t: fr.map((r) => [r4(r.hitT), r.pots[0].t, r.t]), rollT: fr.map((r) => r.pots.at(-1).t), next: { aim: nx.aim, p: nx.power, k: kn, cut: r4(nx.cut), end: e.end[0], t: e.t } }));
}
console.error(mode, seed, C);
