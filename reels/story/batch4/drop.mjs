// "Does it drop?" strokes: one real stroke each, the outcome is what the engine does. node drop.mjs <rattle|rails|count> [seed] [want]
import { run, table, shotOf } from '../../tools/sweep.mjs';
import { L, W, R, D, HOLES, HOUSE, play, E } from '../../tools/lib.mjs';
const SA = await import('../../../src/ai/shot-ai.ts');
const [kind, seed = '1', want = '3'] = process.argv.slice(2), rnd = SA.rng(+seed), U = (a, b) => a + rnd() * (b - a), r3 = (v) => +v.toFixed(4);
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), t0 = Date.now(); let f = 0;
const trace = (sp) => { const { B, ids } = table(sp), S = B, k8 = ids.indexOf(8), ev = []; const ms = play(S, shotOf(sp), (e, S, ms) => { for (const x of e) if (x.t !== 'bb' ? x.a === k8 || x.t === 'pocket' : true) ev.push([x.t, ids[x.a], x.b === undefined ? null : ids[x.b], r3(x.x ?? 0), r3(x.y ?? 0), (ms + 1) / 1000]); }); return { ev, ms, end: S[k8].on ? [S[k8].x, S[k8].y] : null }; };
while (f < +want && Date.now() - t0 < 40000) {
  const n = kind === 'count' ? 7 : 2, ids = [0, 8, 3, 11, 5, 14, 2, 10].slice(0, n + 1), b = {};
  for (const id of ids) { let p; do p = kind === 'count' && id ? [U(1.0, 2.1), U(0.08, W - 0.08)] : [U(0.2, L - 0.2), U(0.1, W - 0.1)]; while (Object.values(b).some((q) => dist(p, q) < 2.3 * R)); b[id] = p; }
  const aim = kind === 'count' ? U(-40, 40) : Math.atan2(b[8][1] - b[0][1], b[8][0] - b[0][0]) / D + U(-3.5, 3.5), sp = { balls: b, aim, power: kind === 'count' ? U(0.8, 1) : U(0.35, 0.7), tip: [0, 0] };
  const r = run(table(sp).B, table(sp).ids, shotOf(sp)); if (r.scratch) continue;
  if (kind === 'count') { if (r.pots.length < 2 || r.pots.length > 3 || r.t > 9) continue; const t = r.pots.map((p) => p.t); if (Math.max(...t) - Math.min(...t) < 1.2) continue; }
  else {
    if (r.first !== 8) continue; const q = trace(sp), rails = q.ev.filter((e) => e[0] === 'rail' && e[1] === 8), pot = r.pots.find((p) => p.ball === 8);
    if (r.pots.some((p) => p.ball !== 8)) continue;
    if (kind === 'rails') { if (!pot) continue; const far = rails.filter((e) => HOLES.every((h) => dist(h, [e[3], e[4]]) > 0.17)); if (far.length < 2 || pot.t < 2.2 || pot.t > 5) continue; }
    else { if (pot) continue; const jaw = rails.filter((e) => HOLES.some((h) => dist(h, [e[3], e[4]]) < 0.12)); if (jaw.length < 2 || !q.end || !HOLES.some((h) => dist(h, q.end) < 0.2) || jaw[0][5] < 0.9) continue; }
  }
  f++; console.log(JSON.stringify({ kind, balls: Object.fromEntries(Object.entries(b).map(([k, v]) => [k, v.map(r3)])), aim: r3(aim), power: r3(sp.power), pots: r.pots, rest: r3(r.t), end8: kind === 'count' ? undefined : trace(sp).end?.map(r3), rails8: kind === 'count' ? undefined : trace(sp).ev.filter((e) => e[0] === 'rail' && e[1] === 8).map((e) => e.slice(3)) }));
}
console.error(kind, f, Date.now() - t0);
