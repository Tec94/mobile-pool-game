// Run: npm test   (checks what the aim guide draws for a ball that leaves the cloth)
import assert from 'node:assert';
import { P } from '../physics/engine.ts';
import { drawAim } from './table.ts';

// A fake Skia that keeps each line drawn and whether its paint was dashed.
const paint = (fx = null) => new Proxy({ fx, copy: () => paint(fx), setPathEffect(e) { this.fx = e; } }, { get: (o, k) => k in o ? o[k] : () => {} });
const api = { Paint: () => paint(), Color: c => c, Path: { Polygon: pts => pts }, PathEffect: { MakeDash: () => 'dash' } };
const runs = path => { const out = []; drawAim(api, { drawPath: (pts, f) => out.push({ pts, dash: f.fx === 'dash' }) }, { land: true, ox: 0, oy: 0, s: 1000 }, path); return out; };
const z = h => h * P.R, at = (x, h = 0) => [x, 0.5, z(h)];

{ // Up in the middle: solid, dashed, solid, and each run starts where the one before it ends.
  const r = runs([at(0.1), at(0.2), at(0.3, 1), at(0.4, 1), at(0.5), at(0.6)]);
  assert.deepStrictEqual(r.map(q => q.dash), [false, true, false]);
  for (let i = 1; i < r.length; i++) assert.deepStrictEqual(r[i].pts[0], r[i - 1].pts.at(-1), `run ${i} joins the run before it`);
  console.log('ok 1 a hop is a dashed stretch joined to the line on both sides');
}
{ // In the air from the cue ball to the end (a jump shot): one dashed run, first point to last.
  const path = [at(0.1), at(0.2, 1), at(0.3, 2), at(0.4, 1)], r = runs(path);
  assert.deepStrictEqual(r.map(q => q.dash), [true]);
  assert.deepStrictEqual([r[0].pts[0].x, r[0].pts.at(-1).x], [100, 400]);
  console.log('ok 2 a jump shot is dashed from the cue ball');
}
{ // A shot that loses the cue ball: the ring at the end has a slash, which a safe landing has not. Colour is not the only sign.
  const slash = lost => { let n = 0; drawAim(api, { drawPath() {}, drawCircle() {}, drawLine: () => n++ }, { land: true, ox: 0, oy: 0, s: 1000 }, [at(0.1), at(0.4)], null, [[0.3, 0.5]], lost); return n; };
  assert.deepStrictEqual([slash(true), slash(false)], [1, 0]);
  console.log('ok 3 a lost cue ball is a slashed ring');
}
