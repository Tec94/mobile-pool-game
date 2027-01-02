// The wrong branch of quiz-solids-or-stripes: the 14 is in front of the 2, so kick the hanging 2 in off the right rail, leave every other ball where it lay, and say which ball stops the 4 on each road. node quiz-solids-first.mjs
import { readFileSync } from 'node:fs';
import { run, table, shotOf } from '../../../tools/sweep.mjs';
import { R, D, HOLES } from '../../../tools/lib.mjs';
const B0 = JSON.parse(readFileSync(new URL('quiz-solids-or-stripes.json', import.meta.url))).run.p1.balls, r4 = (v) => +v.toFixed(4), got = [];
const play = (aim, power, tip) => { const sp = { balls: B0, aim, power, tip }, t = table(sp), r = run(t.B, t.ids, shotOf(sp)); return { r, pos: Object.fromEntries(t.ids.map((id, k) => [id, [r4(r.balls[k].x), r4(r.balls[k].y)]])) }; };
const good = (q) => !q.r.scratch && q.r.pots.length === 1 && q.r.pots[0].ball === 2, moved = (q) => Object.keys(B0).filter((i) => +i && +i !== 2 && Math.hypot(q.pos[i][0] - B0[i][0], q.pos[i][1] - B0[i][1]) > 0.0005);
for (const power of [0.32, 0.38, 0.45, 0.55]) for (const up of [-0.2, 0, 0.25]) for (const side of [-0.15, 0, 0.15]) { const ok = []; for (let d = 0; d <= 12; d += 0.05) { const a = r4(-138 + d), q = play(a, power, [side, up]); if (good(q) && !moved(q).length) ok.push([a, q]); }
  if (ok.length) { const [a, q] = ok[ok.length >> 1]; got.push({ n: ok.length, rails: q.r.cueRails, aim: a, power, tip: [side, up], cue: q.pos[0], t: r4(q.r.t) }); } }
got.sort((a, b) => b.n - a.n).slice(0, 12).forEach((g) => console.log(JSON.stringify(g)));
// the first ball in the way of the 4 (nearer than 2R to its line), per pocket
HOLES.forEach((h, k) => { const o = B0[4], dx = h[0] - o[0], dy = h[1] - o[1], d = Math.hypot(dx, dy), c = dx / d, s = dy / d, on = Object.keys(B0).filter((j) => +j && +j !== 4).map((j) => { const x = B0[j][0] - o[0], y = B0[j][1] - o[1]; return [+j, r4(x * c + y * s), r4(Math.abs(y * c - x * s) / R)]; }).filter((q) => q[1] > 0 && q[1] < d && q[2] < 2).sort((a, b) => a[1] - b[1]); console.log('4 to', k, JSON.stringify(on)); });
