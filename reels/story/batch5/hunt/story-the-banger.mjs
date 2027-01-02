// Stan (solids) shoots three easy balls at 100%, one visit: every one drops and the cue ball runs rails and makes your stripe, then your last stripe, then the 8 (early: he loses). Each stroke starts where the last one stopped.
// node story-the-banger.mjs [seed] [secs]
import { D, HOLES, L, W, go, rng, r4, near, dress, ghostAng } from './kit_b.mjs';
const [seed = '1', secs = '50'] = process.argv.slice(2), U = rng(seed), t0 = Date.now(), C = [0, 0, 0, 0], d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const inn = (p, m = 0.045) => p[0] > m && p[0] < L - m && p[1] > m && p[1] < W - m, BIG = 2 * 0.028575, late = () => Date.now() - t0 > secs * 1000;
// one stroke from cue: his ball id near a pocket, then the target where the cue ball comes by after 2 rails or more; old = balls up, P = paths so far
function stroke(cue, id, tg, old, P, ban) {
  for (let i = 0; i < 600 && !late(); i++) {
    const k = Math.floor(U(0, 6)), h = HOLES[k], a = U(0, 2 * Math.PI), m = U(0.08, 0.26), b = [r4(h[0] + m * Math.cos(a)), r4(h[1] + m * Math.sin(a))]; if (!inn(b) || d(b, cue) < 0.3 || d(b, cue) > 1.3 || near(P, b) < 0.075 || Object.values(old).some((o) => d(o, b) < 0.12)) continue;
    const g = ghostAng(cue, b, k) / D + U(-0.8, 0.8), cut = Math.abs(((g - Math.atan2(h[1] - b[1], h[0] - b[0]) / D + 540) % 360) - 180); if (cut > 55 || cut < 8) continue;
    const B = { ...old, 0: cue, [id]: b }, r = go(B, g, 1, [0, 0], 8); if (r.pots.length < 1 || r.pots[0].ball !== id || r.bbs.some((e) => e[0] && e[0] !== id && e[1] !== id)) continue;
    const road = r.paths[0], rs = r.rails.filter((e) => e[0] === 0); if (rs.length < 2 || r.bbs.some((e) => !(e.includes(0) && e.includes(id)))) continue;
    for (let j = 1; j < road.length - 1; j++) { const [t, x, y] = road[j], n = rs.filter((e) => e[3] < t).length; if (n < 2 || t > (tg === 8 ? 3.8 : 3)) continue; const q = road[j + 1], v = Math.atan2(q[2] - y, q[1] - x), sp = Math.hypot(q[1] - x, q[2] - y) / 0.008; if (sp < 0.22) break;
      for (let kk = 0; kk < 6; kk++) { const H = HOLES[kk], m2 = d(H, [x, y]); if (ban.includes(kk) || kk === k || m2 > 0.5 || m2 < 0.11) continue; const w = Math.atan2(H[1] - y, H[0] - x); if (Math.cos(w - v) < 0.6) continue;
        const X = [r4(x + BIG * Math.cos(w)), r4(y + BIG * Math.sin(w))]; if (!inn(X, 0.032) || near(P, X) < 0.075 || Object.values({ ...B }).some((o) => d(o, X) < 0.1)) continue;
        const F = { ...B, [tg]: X }, s = go(F, g, 1, [0, 0], 8); if (s.scratch || s.off || s.pots.length !== 2 || s.pots[1].t > (tg === 8 ? 4.6 : 3.8) || s.pots[0].ball !== id || s.pots[1].ball !== tg || s.bbs.some((e) => !e.includes(0)) || !HOLES.every((z) => d(z, s.end[0]) > 0.15)) continue;
        if (![-0.02, 0.02].every((y) => go(F, g + y, 1).pots.map((p) => p.ball).join() === `${id},${tg}`)) continue;
        return { k, kk, id, tg, b, X, aim: r4(g), cut: r4(cut), rails: n, t: s.pots[0].t, th: s.bbs.find((e) => e.includes(tg))[2], t2: s.pots[1].t, T: s.t, end: s.end[0], P: [...P, ...Object.values(s.paths).flat()] }; } }
  } return null;
}
while (!late()) {
  const cue = [r4(U(0.3, 1.9)), r4(U(0.2, 0.9))]; C[0]++;
  const a = stroke(cue, 3, 11, {}, [], []); if (!a || a.T > 11) continue; C[1]++;
  for (let u = 0; u < 250 && !late(); u++) { const b = stroke(a.end, 5, 14, {}, a.P, [a.kk]); if (!b) continue; C[2]++;
    for (let v = 0; v < 250 && !late(); v++) { const c = stroke(b.end, 1, 8, {}, b.P, []); if (!c) continue; C[3]++;
      const full = dress(U, { 0: cue, 3: a.b, 11: a.X, 5: b.b, 14: b.X, 1: c.b, 8: c.X }, c.P, [6], [], 0.065); if (!full) continue;
      let B = { ...full }, ok = 1; C[4] = (C[4] || 0) + 1; const out = []; for (const s of [a, b, c]) { const r = go(B, s.aim, 1); if (r.scratch || r.pots.map((p) => p.ball).join() !== `${s.id},${s.tg}`) { ok = 0; break; } B = { ...r.end }; out.push(B); } if (!ok) continue; C[5] = (C[5] || 0) + 1;
      console.log(JSON.stringify({ full, s: [a, b, c].map(({ P, ...s }) => s), out })); break; } }
}
console.error(C);
