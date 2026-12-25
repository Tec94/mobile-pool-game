// Maker reel 2, "Three tries": one ball in the way, one cue angle, three powers the app can play. Replays the takes' own strokes (specs/maker-m2/takes) and fails if soft
// does not stop at the blocker, middle does not pot the 1, or hard does not fly over both. Writes work/maker-m2/arcs.json, the white's height along the line, and the blocker's place on it. node reels/story/maker/three.mjs
import assert from 'node:assert/strict'; import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { run, table, shotOf } from '../../tools/sweep.mjs'; import { play } from '../../tools/lib.mjs';
const spec = (k) => JSON.parse(readFileSync(new URL(`../../specs/maker-m2/takes/${k}.spec.json`, import.meta.url))), out = {};
for (const [k, first, pots] of [['soft', 14, ''], ['mid', 1, '1'], ['hard', -1, '0']]) {
  const sp = spec(k); for (const da of [-0.05, 0, 0.05]) { const t = table(sp), r = run(t.B, t.ids, shotOf({ ...sp, aim: sp.aim + da })); assert(r.first === first && r.pots.map((p) => p.ball).join() === pots, `${k} ${da}: first ${r.first}, pots ${JSON.stringify(r.pots)}`); }
  const { B, ids } = table(sp), w = B[ids.indexOf(0)], o = B[ids.indexOf(14)], c = sp.balls[0], a = sp.aim * Math.PI / 180, arc = []; play(B, shotOf(sp), (ev, _, ms) => { if (ms % 8 === 0 && ms < 1200) arc.push([ms, ...[(w.x - c[0]) * Math.cos(a) + (w.y - c[1]) * Math.sin(a), w.z, (o.x - c[0]) * Math.cos(a) + (o.y - c[1]) * Math.sin(a)].map((v) => +v.toFixed(4))]); }); out[k] = arc; console.log(k, 'ok', JSON.stringify(arc.filter((_, i) => i % 8 === 0).slice(0, 12)));
}
mkdirSync(new URL('../../work/maker-m2/', import.meta.url), { recursive: true }); writeFileSync(new URL('../../work/maker-m2/arcs.json', import.meta.url), JSON.stringify(out));
