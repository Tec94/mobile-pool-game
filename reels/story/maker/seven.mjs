// Maker reel 4, "Seven levels": the app's own AI test (src/ai/bench.ts visit(): one turn from 100 seeded random 8-ball tables), with every stroke kept so a turn can be filmed.
// node reels/story/maker/seven.mjs                      the table of numbers, and the turns that match each level's average
// node reels/story/maker/seven.mjs <tier> <seed> <key>  writes that turn's strokes as takes (specs/maker-m4/takes/<key>1.spec.json ...), each replayed on the engine first
import assert from 'node:assert/strict'; import { mkdirSync, writeFileSync } from 'node:fs';
import { simulate } from '../../../src/physics/engine.ts'; import { asPlayed, visit } from '../../../src/ai/bench.ts'; import { aiShot } from '../../../src/ai/aim.ts';
import { randomLayout, rng, SOLIDS, STRIPES, TIERS } from '../../../src/ai/shot-ai.ts'; import { run, table, shotOf } from '../../tools/sweep.mjs';
const r6 = (v) => +v.toFixed(6), [t, seed, key] = process.argv.slice(2);
export function turn(tier, seed) {   // visit(), stroke by stroke
  const rnd = rng(seed), { cue, balls } = randomLayout(rnd, 7), ids = [0, ...balls.map((b) => b.id)], out = []; let clear = false, potted = 0;
  let B = [cue, ...balls].map((b) => ({ x: b.x / 1000, y: b.y / 1000, vx: 0, vy: 0, wx: 0, wy: 0, wz: 0, on: true }));
  for (let n = 0; n < 20; n++) {
    const left = ids.filter((id, i) => i && B[i].on), own = SOLIDS.filter((id) => left.includes(id)), r = aiShot(B, ids, SOLIDS, STRIPES, tier, rnd); if (r.pick.type === 'safety' || r.pick.type === 'foul') { out.push({ end: r.pick.type }); break; }
    const s = asPlayed(r.shot), sim = simulate(B, s, undefined, 30000), down = sim.potted.map((i) => ids[i]), on = own.length ? own : [8], good = !sim.scratch && !sim.off.length && sim.first >= 0 && on.includes(ids[sim.first]) && down.some((id) => on.includes(id)) && !(down.includes(8) && own.length);
    out.push({ balls: Object.fromEntries(B.map((b, i) => [ids[i], [r6(b.x), r6(b.y)]]).filter((_, i) => B[i].on)), aim: r6(s.ang * 180 / Math.PI), speed: r6(s.speed), tip: [r6(s.a), r6(s.b)], ...(s.elev ? { elev: r6(s.elev * 180 / Math.PI) } : {}), ball: r.pick.ball, down, good, secs: sim.steps / 1000 });
    if (!good) break; potted += down.filter((id) => on.includes(id)).length; if (down.includes(8)) { clear = true; break; }
    B = sim.balls.map((b) => ({ ...b, vx: 0, vy: 0, wx: 0, wy: 0, wz: 0 }));
  }
  return { potted, clear, out };
}
if (!process.argv[1].endsWith('seven.mjs')); else if (t === undefined) for (const [i, tier] of TIERS.entries()) {
  const T = Array.from({ length: 100 }, (_, k) => ({ seed: 1000 + k, ...turn(tier, 1000 + k) })); for (const x of [T[0], T[50]]) { const v = visit(tier, x.seed); assert(v.potted === x.potted && v.clear === x.clear); }
  const avg = T.reduce((a, x) => a + x.potted, 0) / 100, one = (x) => x.out.every((s) => s.end || !s.good || s.down.length === 1), secs = (x) => x.out.reduce((a, s) => a + (s.secs || 0), 0).toFixed(0);
  console.log(i + 1, tier.name, 'balls', avg.toFixed(2), 'ran out', T.filter((x) => x.clear).length, '| average turns', T.filter((x) => x.potted === Math.round(avg) && !x.clear && one(x) && !x.out.at(-1).end).map((x) => x.seed).slice(0, 14).join(' '), '| run-outs', T.filter((x) => x.clear && one(x)).sort((a, b) => secs(a) - secs(b)).map((x) => `${x.seed}:${secs(x)}s`).slice(0, 8).join(' '));
} else {
  const { out } = turn(TIERS[+t - 1], +seed), dir = new URL('../../specs/maker-m4/takes/', import.meta.url); mkdirSync(dir, { recursive: true });
  out.filter((s) => s.balls).forEach((s, i) => { const sp = { balls: s.balls, aim: s.aim, speed: s.speed, tip: s.tip, ...(s.elev ? { elev: s.elev } : {}) }, T = table(sp), r = run(T.B, T.ids, shotOf(sp)); assert.equal(r.pots.map((p) => p.ball).join(), s.down.join(), `${key}${i + 1}`);
    const own = Object.keys(s.balls).some((b) => +b > 0 && +b < 8); console.log(`${key}${i + 1}`, 'ball', s.ball, 'down', s.down.join(), 'at', r.pots.map((p) => p.t).join(), 'rest', r.t, 'speed', s.speed.toFixed(2));
    writeFileSync(new URL(`${key}${i + 1}.spec.json`, dir), JSON.stringify({ game: 8, shooter: 'you', tier: 'Pro', hires: true, url: 'http://127.0.0.1:8766/', guide: false, rules: { solids: 0, ...(own ? {} : { call: r.pots[0].pocket }) }, ...(own ? {} : { hideCall: true }), ...sp, pre: 0.3, pull: Math.min(1, s.speed / 3.8778), pull_s: 0.25, post: 0.1, max: 12 }, null, 1) + '\n'); });
}
