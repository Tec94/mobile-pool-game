// A break and run: the app's own AI plays every stroke after the break, on the engine; only racks where the breaker never misses and the other seven stay up. node story-kid-asks.mjs [first rack] [secs] [tier]
import { rack } from '../../../../src/physics/engine.ts'; import { run, table } from '../../../tools/sweep.mjs'; import { D } from '../../../tools/lib.mjs';
const SA = await import('../../../../src/ai/shot-ai.ts'), { aiShot } = await import('../../../../src/ai/aim.ts'), { asPlayed } = await import('../../../../src/ai/bench.ts');
const [from = '1', secs = '55', tn = 'Legend'] = process.argv.slice(2), tier = SA.TIERS.find((t) => t.name === tn), t0 = Date.now(), r4 = (v) => +v.toFixed(4), N = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0], late = () => Date.now() - t0 > secs * 1000;
const ends = (r, ids) => Object.fromEntries(ids.map((i, k) => [i, r.balls[k].on ? [r4(r.balls[k].x), r4(r.balls[k].y)] : null]).filter(([, p]) => p));
for (let seed = +from; !late(); seed++) { const rnd = SA.rng(seed), cue = [0.5, r4(0.2 + 0.2 * rnd())], b0 = { 0: cue }; for (const [id, x, y] of rack(8, undefined, undefined, seed)) b0[id] = [+x.toFixed(6), +y.toFixed(6)];
  const a0 = Math.atan2(b0[1][1] - cue[1], b0[1][0] - cue[0]) / D;
  for (const d of [-0.6, -0.3, 0, 0.3, 0.6]) { if (late()) break; const brk = { aim: r4(a0 + d), speed: 9.8 }, T = table({ balls: b0 }), r = run(T.B, T.ids, { ang: brk.aim * D, speed: 9.8, a: 0, b: 0 }), p = r.pots.map((x) => x.ball); N[0]++;
    if (r.scratch || p.length < 2 || p.includes(8)) continue; const so = p.every((x) => x < 8), st = p.every((x) => x > 8); if (!so && !st) continue; N[1]++; const own = so ? SA.SOLIDS : SA.STRIPES, opp = so ? SA.STRIPES : SA.SOLIDS;
    let b = ends(r, T.ids), S = [], ok = true;
    while (ok) { const q = table({ balls: b }), left = own.filter((i) => b[i]), legal = left.length ? left : [8]; const a = aiShot(q.B, q.ids, own, opp, tier, rnd); if (a.pick.type === 'safety' || a.pick.type === 'foul' || a.shot.elev) { ok = false; break; }
      const s = asPlayed(a.shot), sp = { aim: r4(s.ang / D), speed: r4(s.speed), tip: [r4(s.a), r4(s.b)] }, y = run(q.B, q.ids, { ang: sp.aim * D, speed: sp.speed, a: sp.tip[0], b: sp.tip[1] }), dn = y.pots.map((x) => x.ball);
      if (y.scratch || !legal.includes(y.first) || !dn.length || dn.some((x) => !legal.includes(x))) { ok = false; break; }
      S.push({ balls: b, ...sp, type: a.pick.type, cut: a.pick.cut, pots: y.pots.map((x) => `${x.ball}>${x.pocket}@${x.t.toFixed(2)}`).join(' '), rest: y.t }); b = ends(y, q.ids); if (dn.includes(8)) break; }
    N[2 + Math.min(7, S.length)]++; if (ok) console.log(JSON.stringify({ seed, n: S.length, kid: so ? 'solids' : 'stripes', brk: { balls: b0, ...brk, pots: r.pots.map((x) => `${x.ball}>${x.pocket}@${x.t.toFixed(2)}`).join(' '), rest: r.t }, S, end: b })); } }
console.error(N);
