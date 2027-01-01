// One bank, two strokes at one speed: a hair off it hangs on the lip, true it drops. node five_says.mjs [seed] [secs]
import { run, table, shotOf } from '../../../tools/sweep.mjs';
import { L, W, R, D, HOLES } from '../../../tools/lib.mjs';
const SA = await import('../../../../src/ai/shot-ai.ts');
const [seed = '1', secs = '50'] = process.argv.slice(2), rnd = SA.rng(+seed), U = (a, b) => a + rnd() * (b - a), t0 = Date.now(), r4 = (v) => +v.toFixed(4);
const out = []; let N = 0, M = 0;
while (Date.now() - t0 < secs * 1000) {
  const k = 1, h = HOLES[k], o = [U(0.75, 1.25), U(0.45, 0.85)].map(r4), c = [U(0.3, o[0] - 0.3), U(0.2, 0.9)].map(r4), balls = { 0: c, 5: o }, power = r4(U(0.38, 0.62));
  const g = [h[0], 2 * W - h[1] - 2 * R], d = Math.hypot(g[0] - o[0], g[1] - o[1]), q = [o[0] - 2 * R * (g[0] - o[0]) / d, o[1] - 2 * R * (g[1] - o[1]) / d], a0 = Math.atan2(q[1] - c[1], q[0] - c[0]) / D;
  const go = (aim) => { const sp = { balls, aim, power }, t = table(sp), r = run(t.B, t.ids, shotOf(sp)), b = r.balls[1]; return { aim, pot: r.pots.length === 1 && r.pots[0].ball === 5 && r.pots[0].pocket === k && !r.scratch, t: r.pots[0]?.t, scr: r.scratch, lip: b.on ? Math.hypot(b.x - h[0], b.y - h[1]) : 9, end: [b.x, b.y], rest: r.t, white: r.cueEnd }; };
  N++; const c0 = []; for (let a = a0 - 2.4; a <= a0 + 2.4; a += 0.16) c0.push(go(r4(a)));
  const p0 = c0.filter((x) => x.pot); if (p0.length < 2) continue; M++;
  const s = []; for (let a = p0[0].aim - 0.5; a <= p0.at(-1).aim + 0.5; a += 0.03) s.push(go(r4(a)));
  let best = 0, at = 0, n = 0; s.forEach((x, i) => { n = x.pot ? n + 1 : 0; if (n > best) { best = n; at = i - (n >> 1); } });
  const l = s.filter((x) => x.lip < 0.125 && !x.scr); if (best < 8 || !l.length) continue;
  l.sort((a, b) => a.lip - b.lip); out.push({ balls, power, win: r4(best * 0.03), true: s[at], lip: l[0] });
}
out.sort((a, b) => a.lip.lip - b.lip.lip); for (const x of out.slice(0, 8)) console.log(JSON.stringify(x));
console.error(N, M, out.length);
