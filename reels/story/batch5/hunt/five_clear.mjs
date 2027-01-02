// Aims near the true one where the banked ball rattles and stops clear of the hole. node five_clear.mjs [5 | 2]
import { run, table, shotOf } from '../../../tools/sweep.mjs';
import { R, HOLES } from '../../../tools/lib.mjs';
const B5 = { 0: [0.7602, 0.7045], 2: [1.97, 0.64], 5: [1.1635, 0.3697], 8: [1.55, 0.85], 10: [1.12, 0.93], 12: [1.8, 0.2], 13: [0.95, 0.17] }, f = (v) => +v.toFixed(3);
const { 0: _, 5: __, ...left } = B5, two = process.argv[2] === '2';
const n = two ? 2 : 5, h = HOLES[two ? 2 : 3], S = two ? { balls: { 0: [1.7148, 0.5234], ...left }, power: 0.6, tip: [0, 0.3] } : { balls: B5, power: 0.5769 }, [a0, a1] = two ? [27.9, 29.4] : [-37.6, -36.9];
console.log('hole', h, 'ball r', R);
for (let a = a0; a <= a1; a += 0.02) {
  const sp = { ...S, aim: +a.toFixed(4) }, t = table(sp), r = run(t.B, t.ids, shotOf(sp)), b = r.balls[t.ids.indexOf(n)];
  console.log(sp.aim, r.pots.map((p) => `${p.ball} in ${p.pocket}`).join() || 'none', b.on ? f(Math.hypot(b.x - h[0], b.y - h[1])) : '-', f(b.x), f(b.y), 'cue', r.cueEnd?.map?.(f) ?? r.scratch, f(r.t));
}
