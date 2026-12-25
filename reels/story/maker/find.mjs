// M1's three searched shots: node reels/story/maker/find.mjs swerve|masse|rattle|bank
// swerve, masse: the 2 sits on the straight line, the white bends round it and hits the 1. rattle: one aim, a soft stroke drops and a hard one rattles.
// bank: one aim, plain drops and full side (the House cue's limit, 0.33) misses on both sides, rail contacts 10 cm or more apart.
import { readFileSync } from 'node:fs'; import { run, table, shotOf } from '../../tools/sweep.mjs';
const play = (sp, dt = 0) => { const t = table(sp); return run(t.B, t.ids, shotOf(sp), undefined, dt); }, D = 180 / Math.PI, r4 = (v) => +v.toFixed(4), what = process.argv[2], t0 = Date.now(), T = 50e3;
const pots = (r, b) => !r.scratch && r.pots.length === 1 && r.pots[0].ball === b; let best = null; const keep = (k, o) => { if (!best || k > best.k) best = { k: r4(k), ...o }; };
if (what === 'swerve' || what === 'masse') { const big = what === 'masse', c0 = big ? [0.9, 0.4] : [0.5, 0.45], tgt = big ? [1.5, 0.56] : [1.65, 0.62], m = big ? 0.45 : 0.5, two = [r4(c0[0] + (tgt[0] - c0[0]) * m), r4(c0[1] + (tgt[1] - c0[1]) * m)];
  for (const elev of big ? [55, 62, 70] : [20, 28, 36, 44]) for (const a of [0.33, 0.25, 0.16, -0.16, -0.25, -0.33]) for (const power of [0.3, 0.4, 0.5, 0.65, 0.8]) for (let d = -45; d <= 45 && Date.now() - t0 < T; d += 0.5) {
    const sp = { balls: { 0: c0, 2: two, 1: tgt }, aim: r4(Math.atan2(tgt[1] - c0[1], tgt[0] - c0[0]) * D + d), power, tip: [a, 0], elev }, q = play(sp); if (q.first !== 1 || q.scratch) continue;
    const p = play(sp, 0.02).paths[0], c = p.findIndex((v) => Math.hypot(v[1] - tgt[0], v[2] - tgt[1]) < 0.066), h = p.slice(0, c < 0 ? p.length : c + 1), [, x0, y0] = h[0], [, x1, y1] = h.at(-1), L = Math.hypot(x1 - x0, y1 - y0);
    if (c < 0 || !h.every((v) => v[2] > 0.06 && v[2] < 1.05 && v[1] < 1.9)) continue; const bow = Math.max(...h.map((v) => Math.abs((x1 - x0) * (v[2] - y0) - (y1 - y0) * (v[1] - x0)) / L)); keep(bow + (!big && q.pots.some((v) => v.ball === 1) ? 0.05 : 0), { ...sp, bow: r4(bow), pot: q.pots });
  } }
if (what === 'rattle') { const s = JSON.parse(readFileSync(new URL('../batch4/shots.json', import.meta.url)))['drop-rattle'];
  for (let d = -1.5; d <= 1.5; d += 0.1) { let soft = 0, hard = 0; for (let p = 0.2; p <= 1 && Date.now() - t0 < T; p += 0.05) { const sp = { balls: s.balls, aim: r4(s.aim + d), power: r4(p), tip: [0, 0] }, q = play(sp); if (pots(q, 8)) soft = soft || p; else if (soft && p - soft > 0.2 && !q.scratch && !q.pots.length) hard = hard || p; } if (soft && hard) keep(1 / (hard - soft), { balls: s.balls, aim: r4(s.aim + d), soft: r4(soft), hard: r4(hard) }); } }
if (what === 'bank') for (const [bx, by] of [[0.868, 0.45], [0.868, 0.56], [0.76, 0.5], [1.367, 0.45]]) for (const gap of [0.25, 0.35]) for (const speed of [2.2, 2.8]) for (let g = 60; g <= 120 && Date.now() - t0 < T; g += 0.75) for (const cut of [-3, 0, 3]) {
  const balls = { 0: [r4(bx - gap * Math.cos(g / D)), r4(by - gap * Math.sin(g / D))], 1: [bx, by] }, sp = (a, off = 0) => ({ balls, aim: r4(g + cut + off), speed, tip: [a, 0] }), n = play(sp(0)); if (!pots(n, 1) || !pots(play(sp(0, 0.15)), 1) || !pots(play(sp(0, -0.15)), 1)) continue;
  const at = (a) => { const q = play(sp(a), 0.01), p = q.paths[1]; return { pot: q.pots.length > 0, x: p.reduce((m, v) => (v[2] > m[2] ? v : m))[1] }; }, c = at(0), l = at(-0.33), r = at(0.33); if (l.pot || r.pot || Math.abs(c.x - l.x) < 0.06 || Math.abs(c.x - r.x) < 0.06 || (l.x - c.x) * (r.x - c.x) > 0) continue;
  keep(Math.min(Math.abs(c.x - l.x), Math.abs(c.x - r.x)), { ...sp(0), pocket: n.pots[0].pocket, rail: [l.x, c.x, r.x].map(r4) });
}
console.log(what, JSON.stringify(best), Math.round((Date.now() - t0) / 1000) + 's');
