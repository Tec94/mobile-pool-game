// Run: npm test   (the loot marks of src/ui/loot/marks.ts: every path parses in Skia and stays inside its box)
import assert from 'node:assert';
import { createRequire } from 'node:module';
import { RARITY } from '../../theme.ts';
import { CASES, caseParts, MARKS, piece, TABS, VENUES, wild } from './marks.ts';
const require = createRequire(import.meta.url);
const CK = await require('canvaskit-wasm/bin/full/canvaskit.js')({ locateFile: f => require.resolve('canvaskit-wasm/bin/full/' + f) });
let n = 0; const ok = name => console.log(`ok ${++n} ${name}`);

// [l, t, r, b] of a part as drawn: the path's own bounds, moved by its shift, grown by half its stroke
const bounds = ([d, , sw = 0, sh = [0, 0]], name) => {
  const p = CK.Path.MakeFromSVGString(d);
  assert.ok(p, `${name}: ${d} parses`);
  const [l, t, r, b] = p.computeTightBounds(); p.delete();
  return [l + sh[0] - sw / 2, t + sh[1] - sw / 2, r + sh[0] + sw / 2, b + sh[1] + sw / 2];
};
const inside = (parts, w, h, name) => parts.forEach((q, i) => {
  const [l, t, r, b] = bounds(q, `${name} ${i}`);
  assert.ok(l >= 0 && t >= 0 && r <= w && b <= h, `${name} part ${i} [${[l, t, r, b].map(v => v.toFixed(1))}] stays in ${w} x ${h}`);
});

{ for (const [id, parts] of Object.entries(MARKS)) inside(parts, 48, 48, id);
  inside(piece(), 48, 48, 'piece');
  RARITY.forEach((_, r) => inside(wild(r), 48, 48, 'wild ' + r));
  ok('marks, the cue piece and the wild pieces fit 48 x 48'); }
{ assert.deepStrictEqual(RARITY.map(r => r.name), ['Common', 'Rare', 'Epic', 'Legendary'], 'four tiers');
  ok('rarity has four tiers'); }
{ for (const id of Object.keys(CASES)) {
    const c = caseParts(id);
    for (const k of ['inside', 'base', 'lid']) inside(c[k], 96, 76, `${id} ${k}`);
    assert.strictEqual(c.latch.length, 2, `${id}: two latches`); c.latch.forEach((l, i) => inside(l, 96, 76, `${id} latch ${i}`));
    const pips = c.base.filter(q => { const [l, t, r, b] = bounds(q, id); return Math.abs(r - l - 11) < 0.01 && Math.abs(b - t - 7.6) < 0.01; });
    assert.strictEqual(pips.length, CASES[id].pips, `${id}: ${CASES[id].pips} pips`);
  }
  ok('cases fit 96 x 76 and carry their pips'); }
{ for (const [id, parts] of Object.entries(TABS)) inside(parts, 24, 24, 'tab ' + id);
  VENUES.forEach(v => inside(v.parts, 48, 48, v.name));
  assert.strictEqual(VENUES.length, 6);
  ok('tab marks fit 24 x 24, venue marks 48 x 48'); }
