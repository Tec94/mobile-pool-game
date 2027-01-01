// The 8 on the break: sweeps racks, speeds and aims from one spot (reels/story/b3/engine-proof.md found 0.4% there). node break8.mjs <first rack> <racks>
import { rack } from '../../../src/physics/engine.ts';
import { run, table, shotOf } from '../../tools/sweep.mjs';
const [from, count] = process.argv.slice(2).map(Number), cue = [0.44704, 0.44704]; let n = 0;
for (let seed = from; seed < from + count; seed++) {
  const balls = { 0: cue }; for (const [id, x, y] of rack(8, undefined, undefined, seed)) balls[id] = [+x.toFixed(6), +y.toFixed(6)];
  const a0 = Math.atan2(balls[1][1] - cue[1], balls[1][0] - cue[0]) * 180 / Math.PI;
  for (const speed of [9.3, 9.6, 9.9, 10.2]) for (let d = -1; d <= 1.001; d += 0.1) {
    const sp = { balls, aim: +(a0 + d).toFixed(4), speed, tip: [0, 0] }, r = run(table(sp).B, table(sp).ids, shotOf(sp)); n++;
    if (!r.scratch && r.pots.some((p) => p.ball === 8)) console.log(JSON.stringify({ seed, aim: sp.aim, speed, pots: r.pots.map((p) => `${p.ball}>${p.pocket}@${p.t}`).join(' '), rest: r.t }));
  }
}
console.error('breaks', n);
