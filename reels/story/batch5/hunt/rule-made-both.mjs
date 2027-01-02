// rule-made-both: the 4 drops in the lower left corner, the cue ball runs on and knocks Marco's hanging 10 in the left side; then the 6, then the 8, one chain.
// node hunt/rule-made-both.mjs [seconds]   prints chains with how often the first stroke still makes both with the aim and power off
const { sim, D, L, W, R, HOLES, ghostAng, rnd } = await import('../../../tools/lib.mjs');
const V = 3.9, T1 = Date.now() + 1000 * (+process.argv[2] || 50), dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const shot = (ang, p, b = 0) => ({ ang, speed: V * p, a: 0, b, elev: 0 });
const clear = (p, k) => HOLES.every(h => dist(p, h) > k);
const both = r => r.pots.length === 2 && r.pots[0].ball === 4 && r.pots[0].pocket === 2 && r.pots[1].ball === 10 && r.pots[1].pocket === 5 && !r.scratch && r.first === 4;
// one plain pot of `id` into `k` from `from`, everything else still
function plain(balls, id, k, ok) {
  const a = ghostAng(balls[0], balls[id], k), h = HOLES[k], cut = Math.abs(((Math.atan2(h[1] - balls[id][1], h[0] - balls[id][0]) - a + 3 * Math.PI) % (2 * Math.PI)) - Math.PI) / D;
  if (!(cut > 4 && cut < 38)) return null;
  for (const p of [0.35, 0.45, 0.55]) for (const b of [-0.15, 0, 0.12]) {
    const r = sim(balls, shot(a, p, b)); if (r.pots.length !== 1 || r.pots[0].ball !== id || r.pots[0].pocket !== k || r.scratch || r.moved.size > 2 + (r.moved.has(0) ? 0 : -1) || !ok(r)) continue;
    if ([-0.25, 0.25].every(e => { const q = sim(balls, shot(a + e * D, p, b)); return q.pots.length === 1 && q.pots[0].ball === id && !q.scratch; })) return { aim: +(a / D).toFixed(3), power: p, tip: b, k, cut: Math.round(cut), t: r.pots[0].t, r };
  }
  return null;
}
let n = 0, got = 0; const st = { try: 0, four: 0, near: 0, both: 0, clear: 0, robust: 0 };
while (Date.now() < T1) {
  n++; const four = [rnd(0.3, 0.9), rnd(0.2, 0.7)], g = Math.atan2(HOLES[2][1] - four[1], HOLES[2][0] - four[0]), a = g - rnd(15, 55) * D, d = rnd(0.25, 0.7);
  const gh = [four[0] - 2 * R * Math.cos(g), four[1] - 2 * R * Math.sin(g)], cue = [gh[0] - d * Math.cos(a), gh[1] - d * Math.sin(a)];
  if (cue[0] < 0.1 || cue[0] > L - 0.1 || cue[1] < 0.1 || cue[1] > W - 0.1) continue;
  const p = rnd(0.35, 0.7), b = rnd(-0.15, 0.25), q0 = sim({ 0: cue, 4: four }, shot(a, p, b)); st.try++;      // first without the 10: does the cue ball run to the side pocket after the 4 is down?
  if (q0.pots.length !== 1 || q0.pots[0].ball !== 4 || q0.pots[0].pocket !== 2 || q0.scratch) continue; st.four++;
  const near = q0.paths[0].find(x => x[0] > q0.pots[0].t + 0.3 && dist([x[1], x[2]], HOLES[5]) < 0.16); if (!near) continue; st.near++;
  let ten, r, B; for (let i = 0; i < 25; i++) { ten = [HOLES[5][0] + rnd(-0.055, 0.055), W - R - rnd(0.003, 0.03)]; B = { 0: cue, 4: four, 10: ten }; r = sim(B, shot(a, p, b)); if (both(r)) break; r = null; }
  if (!r) continue; st.both++; if (r.pots[1].t - r.pots[0].t < 0.35) continue;
  const c = r.final[0]; if (!clear(c, 0.15)) continue; st.clear++;
  let ok = 0; for (const e of [-0.15, -0.08, 0, 0.08, 0.15]) for (const q of [0.98, 1, 1.02]) ok += both(sim(B, shot(a + e * D, p * q, b))); if (ok < 9) continue; st.robust++;
  for (let i = 0; i < 60 && Date.now() < T1; i++) {
    const six = [rnd(0.2, L - 0.2), rnd(0.12, W - 0.12)], eight = [rnd(0.2, L - 0.2), rnd(0.12, W - 0.12)]; if (dist(six, eight) < 0.25 || dist(six, c) < 0.3 || dist(eight, c) < 0.2 || dist(six, ten) < 0.25 || dist(eight, ten) < 0.25) continue;
    const F = { ...B, 6: six, 8: eight }, f = sim(F, shot(a, p, b)); if (!both(f) || f.moved.has(6) || f.moved.has(8)) continue;
    const C = { 0: f.final[0], 6: six, 8: eight }; let s2 = null, s3 = null;
    for (const k of [0, 1, 2, 3, 4, 5]) { s2 = plain(C, 6, k, r => !r.moved.has(8) && clear(r.final[0], 0.2)); if (!s2) continue; const E = { 0: s2.r.final[0], 8: eight }; for (const m of [0, 1, 2, 3]) if ((s3 = plain(E, 8, m, r => clear(r.final[0], 0.25)))) break; if (s3) break; }
    if (!s3) continue;
    got++; const o = x => x.map(v => +v.toFixed(4)), z = s => ({ ...s, r: undefined, end: o(s.r.final[0]) });
    console.log(JSON.stringify({ ok: ok + '/15', B: Object.fromEntries(Object.entries(F).map(([i, v]) => [i, o(v)])), aim: +(a / D).toFixed(4), power: +p.toFixed(4), tip: +b.toFixed(4), t4: f.pots[0].t, t10: f.pots[1].t, rest: +f.t.toFixed(2), cue: o(f.final[0]), s2: z(s2), s3: z(s3) })); break;
  }
}
console.error(n, 'tries', got, 'chains', JSON.stringify(st));
