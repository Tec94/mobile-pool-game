// Random search for batch 4 quiz layouts on the app's engine. node search.mjs <kind> [seed] [want]
// kinds: scratch (the easy pot sends the white in), first (the easy line hits their ball first), jaw (the easy pocket has their ball hanging: theirs drops, yours stays)
import { run, noisy, table, shotOf } from '../../tools/sweep.mjs';
import { L, W, R, D, HOLES, HOUSE } from '../../tools/lib.mjs';
const SA = await import('../../../src/ai/shot-ai.ts');
const [kind, seed = '1', want = '6', secs = '100'] = process.argv.slice(2), rnd = SA.rng(+seed), U = (a, b) => a + rnd() * (b - a);
const PRO = SA.TIERS.find((t) => t.name === 'Pro'), REG = SA.TIERS.find((t) => t.name === 'Regular');
const T = process.env.BALL ? +process.env.BALL : 3, PW = [0.35, 0.45, 0.55, 0.65];
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const ghost = (c, o, k) => { const h = HOLES[k], d = dist(h, o), g = [o[0] - 2 * R * (h[0] - o[0]) / d, o[1] - 2 * R * (h[1] - o[1]) / d];
  const s = Math.atan2(g[1] - c[1], g[0] - c[0]), l = Math.atan2(h[1] - o[1], h[0] - o[0]); let cut = Math.abs(s - l) / D % 360; if (cut > 180) cut = 360 - cut; return { a: s / D, cut, d }; };
const one = (sp) => { const { B, ids } = table(sp); return run(B, ids, shotOf(sp)); };
const ok = (r, k) => r.first === T && !r.scratch && r.pots.length === 1 && r.pots[0].ball === T && r.pots[0].pocket === k;
const rate = (sp, tier, n, f) => { const { B, ids } = table(sp), q = SA.rng(7); let c = 0; for (let i = 0; i < n; i++) c += f(run(B, ids, noisy(shotOf(sp), tier, q))); return c / n; };
// best clean center-ball stroke into pocket k: throw correction by a fine scan
const best = (balls, k, a0, pws = PW, span = 1.5) => { let b = null; for (const p of pws) { let hit = []; for (let d = -span; d <= span; d += 0.1) { const sp = { balls, aim: a0 + d, power: p, tip: [0, 0] }; if (ok(one(sp), k)) hit.push(a0 + d); } if (hit.length && (!b || hit.length > b.n)) b = { n: hit.length, aim: hit[hit.length >> 1], power: p }; } return b; };
const none = (balls, k, a0) => { for (const p of [0.4, 0.6]) for (let d = -2; d <= 2; d += 0.2) if (ok(one({ balls, aim: a0 + d, power: p, tip: [0, 0] }), k)) return false; return true; };
const r3 = (v) => +v.toFixed(4), t0 = Date.now(); let found = 0; const C = { a: 0, b: 0, c: 0, d: 0 };
const good = (b) => { const v = Object.values(b); return v.every((p) => p[0] > 0.12 && p[0] < L - 0.12 && p[1] > 0.08 && p[1] < W - 0.08) && v.every((p, i) => v.every((q, j) => i >= j || dist(p, q) > 2.6 * R)); };
while (found < +want && Date.now() - t0 < +secs * 1000) {
  const balls = { 0: [U(0.4, 1.8), U(0.13, 0.99)], [T]: [U(0.35, 1.9), U(0.13, 0.99)] }, c = balls[0], o = balls[T];
  if (dist(c, o) < 0.2 || dist(c, o) > 0.75) continue;
  const g = HOLES.map((_, k) => ({ k, ...ghost(c, o, k) })).filter((x) => x.cut < 74).sort((a, b) => a.cut - b.cut); if (g.length < 3) continue;
  const easy = g.filter((x) => x.cut < 42 && x.d < 1.2), trap = easy[Math.floor(rnd() * easy.length)]; if (!trap || (process.env.TRAP && !process.env.TRAP.includes(trap.k))) continue; const rest = g.filter((x) => x !== trap);
  if (kind === 'first') { // their 11 sits so that the easy line clips it, the balls look clear of the lane
    const h = HOLES[trap.k], u = [Math.cos(trap.a * D), Math.sin(trap.a * D)], gl = dist(c, o) - 2 * R, s = U(0.35, 0.95) * gl, side = rnd() < 0.5 ? 1 : -1, off = U(1.55, 1.9) * R;
    balls[11] = [c[0] + u[0] * s - side * u[1] * off, c[1] + u[1] * s + side * u[0] * off];
  }
  if (kind === 'jaw') { const h = HOLES[trap.k], d = trap.d, j = h[2] + U(0.3, 1.6) * R; balls[11] = [h[0] + (o[0] - h[0]) * j / d, h[1] + (o[1] - h[1]) * j / d]; }
  balls[8] = [U(0.2, L - 0.2), U(0.12, W - 0.12)]; balls[12] = [U(0.2, L - 0.2), U(0.12, W - 0.12)];
  if (!good(kind !== 'scratch' ? { 0: c, [T]: o, 8: balls[8], 12: balls[12] } : balls) || (balls[11] && (dist(balls[11], c) < 2.1 * R || dist(balls[11], o) < 2.1 * R))) continue;
  const solo = { 0: c, [T]: o }, ts = { balls, aim: trap.a, power: 0.5, tip: [0, 0] };
  let trapOf; if (kind === 'scratch' && ![0.45, 0.65].some((p) => { const r = one({ balls: solo, aim: trap.a, power: p, tip: [0, 0] }); return r.scratch && r.pots.some((q) => q.pocket === trap.k && q.ball === T); })) continue; C.a++;
  if (kind === 'scratch') { let a = null; for (const p of [0.35, 0.45, 0.55, 0.65, 0.75]) { let n = 0; for (const d of [-0.2, 0, 0.2]) { const r = one({ ...ts, aim: trap.a + d, power: p }); n += r.first === T && r.scratch && r.pots.some((q) => q.ball === T && q.pocket === trap.k); } if (n >= 2) a = (a ?? []).concat(p); } if (!a || a.length < 2) continue; trapOf = { powers: a }; ts.power = a[a.length >> 1]; C.b++; }
  else if (kind === 'jaw') { const n = PW.filter((p) => { const r = one({ ...ts, power: p }); return r.first === T && r.pots.some((q) => q.ball === 11) && !r.pots.some((q) => q.ball === T); }); if (n.length < 3) continue; trapOf = { powers: n }; ts.power = n[n.length >> 1]; C.b++; }
  else { const n = PW.filter((p) => one({ ...ts, power: p }).first === 11).length; if (n < 4) continue; if (!best(solo, trap.k, trap.a, [0.45])) continue; trapOf = { powers: PW }; }
  const ans = rest.map((x) => ({ x, b: best(balls, x.k, x.a) })).filter((x) => x.b).sort((a, b) => b.b.n - a.b.n)[0]; if (!ans || ans.b.n < 4) continue; C.c++;
  if (process.env.ANS && !process.env.ANS.includes(ans.x.k)) continue;
  const dec = rest.find((x) => x.k !== ans.x.k && none(balls, x.k, x.a)); if (!dec) continue; C.d++;
  const as = { balls, aim: ans.b.aim, power: ans.b.power, tip: [0, 0] };
  const aPro = rate(as, PRO, 200, (r) => ok(r, ans.x.k)), aReg = rate(as, REG, 200, (r) => ok(r, ans.x.k)); if (aPro < 0.96 || aReg < 0.5) continue;
  const bad = kind === 'scratch' ? (r) => r.scratch : kind === 'jaw' ? (r) => r.pots.some((q) => q.ball === 11) && !r.pots.some((q) => q.ball === T) : (r) => r.first === 11, tPro = rate(ts, PRO, 200, bad), tReg = rate(ts, REG, 200, bad); if (tPro < 0.96) continue;
  found++;
  const tr = one(ts), ar = one(as);
  console.log(JSON.stringify({ kind, balls: Object.fromEntries(Object.entries(balls).map(([k, v]) => [k, v.map(r3)])), trap: { pocket: trap.k, cut: +trap.cut.toFixed(1), aim: r3(trap.a), power: ts.power, atPowers: trapOf.powers, pro: tPro, reg: tReg, pots: tr.pots }, answer: { pocket: ans.x.k, cut: +ans.x.cut.toFixed(1), aim: r3(ans.b.aim), power: ans.b.power, windowDeg: +(ans.b.n / 10).toFixed(1), pro: aPro, reg: aReg, pots: ar.pots }, decoy: { pocket: dec.k, cut: +dec.cut.toFixed(1) } }));
}
console.error(kind, seed, 'found', found, JSON.stringify(C), ((Date.now() - t0) / 1000).toFixed(0) + 's');
