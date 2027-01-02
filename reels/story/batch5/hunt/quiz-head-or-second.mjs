// 8-ball breaks from the side rail: how often does the head ball (A) or the second ball (B) make a ball? No scratch, 8 still up. node quiz-head-or-second.mjs <n> <speed> <y> <tipA> <tipB side,up> [offB deg]
import { rack } from '../../../../src/physics/engine.ts';
import { run, table, shotOf } from '../../../tools/sweep.mjs';
import { L, D, R } from '../../../tools/lib.mjs';
const SA = await import('../../../../src/ai/shot-ai.ts'); const { gauss } = await import('../../../../src/ai/aim.ts');
const [n = '200', speed = '9.8', y = '1.03', tA = '0,0', tB = '0,-0.15', off = '0', seed = '1', show = ''] = process.argv.slice(2), r4 = (v) => +v.toFixed(4);
for (const [name, tip] of [['A', tA], ['B', tB]]) {
  const rnd = SA.rng(+seed), C = { made: 0, scratch: 0, eight: 0, dry: 0, first: 0 }, by = {};
  for (let i = 0; i < +n; i++) {
    const b = { 0: [L / 4, +y] }; for (const [id, px, py] of rack(8, undefined, undefined, Math.floor(rnd() * 1e6))) b[id] = [+px.toFixed(6), +py.toFixed(6)];
    const o = Object.keys(b).map(Number).filter((k) => k).sort((p, q) => b[p][0] - b[q][0]), head = o[0], sec = o.slice(1, 3).sort((p, q) => b[q][1] - b[p][1])[0], g = name === 'A' ? head : sec;
    const sp = { game: 8, balls: b, aim: r4(Math.atan2(b[g][1] - +y, b[g][0] - L / 4) / D + (name === 'B' ? +off : 0) + gauss(rnd) * 0.3), speed: r4(+speed * (1 + gauss(rnd) * 0.02)), tip: tip.split(',').map(Number) };
    const { B, ids } = table(sp), r = run(B, ids, shotOf(sp)), e = r.pots.some((p) => p.ball === 8);
    C.first += r.first === g; if (r.scratch) C.scratch++; else if (e) C.eight++; else if (r.pots.length) { C.made++; } else C.dry++; r.pots.forEach((p) => { if (p.ball) by[p.pocket] = (by[p.pocket] || 0) + 1; });
    if (show) console.log(name, r.first === g, r.scratch ? 'S' : '', r.pots.map((p) => `${p.ball}>${p.pocket}@${p.t}`).join(' '), r.t, JSON.stringify(sp));
  }
  console.log(name, speed, y, tip, JSON.stringify(C), JSON.stringify(by));
}
