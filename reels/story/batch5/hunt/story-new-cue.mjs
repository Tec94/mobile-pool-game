// Two breaks from one white: A = nothing down and the white rolls into a pocket late; B = exactly three down (no 8), the white stays up mid table. node story-new-cue.mjs <A|B> <first rack> [secs]
import { rack } from '../../../../src/physics/engine.ts'; import { run, table, shotOf } from '../../../tools/sweep.mjs';
const [kind, from = '1', secs = '50'] = process.argv.slice(2), cue = [0.4, 0.7], t0 = Date.now(), D = Math.PI / 180; let n = 0;
for (let seed = +from; Date.now() - t0 < secs * 1000; seed++) {
  const balls = { 0: cue }; for (const [id, x, y] of rack(8, undefined, undefined, seed)) balls[id] = [+x.toFixed(6), +y.toFixed(6)];
  const a0 = Math.atan2(balls[1][1] - cue[1], balls[1][0] - cue[0]) / D;
  for (const speed of [9.4, 9.9]) for (const d of [-0.9, -0.5, -0.2, 0, 0.2, 0.5, 0.9]) {
    const sp = { balls, aim: +(a0 + d).toFixed(4), speed, tip: [0, 0] }, r = run(table(sp).B, table(sp).ids, shotOf(sp)), p = r.pots.map((q) => q.ball); n++;
    const o = { seed, aim: sp.aim, d, speed, pots: r.pots.map((q) => `${q.ball}>${q.pocket}@${q.t.toFixed(2)}`).join(' '), rest: +r.t.toFixed(2), cue: r.cueEnd?.map((v) => +v.toFixed(2)) };
    if (kind === 'A' ? p.length === 1 && p[0] === 0 && r.pots[0].t > 1.5 : !r.scratch && p.length >= 3 && !p.includes(8) && r.cueEnd[0] > 0.5 && r.cueEnd[0] < 1.7) console.log(JSON.stringify(o));
  }
}
console.error(kind, 'breaks', n);
