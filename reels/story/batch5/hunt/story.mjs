// Checks a chained story and prints each stroke's own start table for r/<stem>.py. node story.mjs <file.json>: {balls, s: [strokes], extra: {id: [x, y]}, flip: 'x' | 'y' | 'xy'}
// extra balls stand on the table from the start: each must be off every path (over 2 cm clear of a touch)
import { readFileSync } from 'node:fs'; import { go, gap, r4, L, W, R } from './chained.mjs';
const q = JSON.parse(readFileSync(process.argv[2])), fx = q.flip?.includes('x'), fy = q.flip?.includes('y'), P = ([x, y]) => [fx ? r4(L - x) : x, fy ? r4(W - y) : y], A = (a) => { if (fx) a = 180 - a; if (fy) a = -a; return r4(((a + 540) % 360) - 180); };
let b = Object.fromEntries(Object.entries(q.balls).map(([i, p]) => [i, P(p)])); const rs = [], starts = [], x = q.extra || {};
q.s.forEach((s, i) => { const t = { ...s, aim: A(s.aim) }, all = { ...b, ...x }, r = go(all, t); starts.push({ balls: all, ...t }); rs.push(r); b = Object.fromEntries(Object.entries(r.next).filter(([i]) => !(i in x)));
  console.log(i, JSON.stringify({ pots: r.pots.map((p) => [p.ball, p.pocket, p.t]), first: r.first, hit: r.bbs[0]?.[2], t: r.t, scratch: r.scratch, near: Object.entries(x).map(([id, p]) => [id, r4(gap(r, p, [+id]) - 2 * R)]).filter(([, g]) => g < 0.03), touched: [...r.moved].filter((m) => m in x) })); if (q.respot) b = Object.fromEntries(Object.entries(q.balls).map(([i, p]) => [i, P(p)])); });
starts.forEach((s, i) => console.log(`T${i} = dict(balls={${Object.entries(s.balls).map(([k, p]) => `${k}: [${p.map(r4)}]`).join(', ')}}, aim=${s.aim}, power=${s.power}, tip=[${s.tip ?? [0, 0]}])`)); console.log('end', JSON.stringify(b));
// paths every 0.15 m, for choosing where extra balls and words go
if (process.argv[3]) rs.forEach((r, i) => r.ids.forEach((id, j) => { if (!r.moved.has(id)) return; const o = []; for (const p of r.paths[j]) if (!o.length || Math.hypot(p[1] - o.at(-1)[0], p[2] - o.at(-1)[1]) > 0.15) o.push([+p[1].toFixed(2), +p[2].toFixed(2)]); console.log(i, id, JSON.stringify(o)); }));
