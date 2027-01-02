// Run: npm test   (the loot marks of src/ui/loot/marks.ts: every path parses in Skia and stays inside its box)
import assert from 'node:assert';
import { createRequire } from 'node:module';
import { RARITY } from '../../theme.ts';
import { VENUES as LADDER } from '../../progress/profile.ts';
import { CASE, CASES, caseParts, GIFT, MARKS, open, piece, points, ringed, shown, shut, TABS, UP, VENUES } from './marks.ts';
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
const inside = (parts, w, h, name, y = 0) => parts.forEach((q, i) => {
  const [l, t, r, b] = bounds(q, `${name} ${i}`);
  assert.ok(l >= 0 && t >= y && r <= w && b <= y + h, `${name} part ${i} [${[l, t, r, b].map(v => v.toFixed(1))}] stays in ${w} x ${h} from y ${y}`);
});

const wild = r => piece([RARITY[r].face, RARITY[r].lip], true);
{ for (const [id, parts] of Object.entries(MARKS)) { inside(parts, 48, 48, id); inside(ringed(id, parts), 48, 48, 'ringed ' + id); }
  inside(GIFT, 48, 48, 'gift'); inside(piece(), 48, 48, 'piece'); inside(ringed('piece', piece()), 48, 48, 'ringed piece');
  RARITY.forEach((R, r) => { inside(wild(r), 48, 48, 'wild ' + r); inside(ringed('piece', wild(r), R.lip, 6.4), 48, 48, 'ringed wild ' + r); });
  ok('marks, ringed marks, the cue piece and the wild pieces, plain and ringed, fit 48 x 48'); }
{ assert.deepStrictEqual(RARITY.map(r => r.name), ['Common', 'Rare', 'Epic', 'Legendary'], 'four tiers');
  for (const r of RARITY) for (const k of ['face', 'lip', 'ink']) assert.match(r[k], /^#[0-9A-F]{6}$/i, `${r.name} ${k}`);
  ok('rarity has four tiers with name, face, lip and ink'); }
{ const parts = [...Object.values(MARKS), piece(), ...Object.keys(CASES).flatMap(id => { const c = caseParts(id); return [c.inside, c.base, c.lid, ...c.latch]; }),
    ...Object.values(TABS), ...VENUES.map(v => v.parts)].flat();
  for (const q of parts) if (q[4] !== undefined && q[5] !== undefined) assert.ok(q[4] < q[5], `${q[0]}: min < max`);
  const at = (q, s) => shown([q], s).length === 1;
  for (const id of ['coin', 'diamond']) {
    assert.ok(MARKS[id].some(q => q[5] && at(q, 13)), `${id}: a part only for small sizes draws at 13 pt`);
    assert.ok(MARKS[id].some(q => q[4] >= 20 && !at(q, 13)), `${id}: a part only draws at 20 pt and up`);
  }
  const big = MARKS.coin.filter(q => q[4] === 20), small = MARKS.coin.filter(q => q[5] === 20);
  assert.ok(big.length && small.length, 'the coin has parts from 20 pt and under 20 pt');
  assert.deepStrictEqual(shown(big, 20), big, 'min is drawn at min'); assert.deepStrictEqual(shown(big, 19.99), [], 'min: not under it');
  assert.deepStrictEqual(shown(small, 19.99), small, 'max: drawn under it'); assert.deepStrictEqual(shown(small, 20), [], 'max is not drawn at max');
  ok('min < max, shown keeps min <= size < max, and the coin and the diamond change at 20 pt'); }
{ for (const id of Object.keys(CASES)) {
    const c = caseParts(id);
    for (const k of ['inside', 'base', 'lid']) inside(c[k], CASE.w, CASE.h, `${id} ${k}`);
    assert.strictEqual(c.latch.length, id === 'soft' ? 1 : 2, `${id}: latch count`); c.latch.forEach((l, i) => inside(l, CASE.w, CASE.h, `${id} latch ${i}`));
    inside(shut(id), CASE.w, CASE.shut[1], `${id} shut`, CASE.shut[0]); inside(open(id), CASE.w, CASE.open[1], `${id} open`, CASE.open[0]);
    assert.strictEqual(shut(id).length, c.base.length + c.lid.length + c.latch.flat().length, `${id}: shut = base + lid + every latch`);
  }
  ok('cases fit CASE; the shut and open pictures fit their crops; soft has 1 latch, hard and tour 2'); }
{ for (const [id, parts] of Object.entries(TABS)) inside(parts, 24, 24, 'tab ' + id);
  VENUES.forEach(v => inside(v.parts, 48, 48, v.name));
  assert.deepStrictEqual(VENUES.map(v => v.name), LADDER.map(v => v[0]), 'VenueMark takes an index of the venue ladder');
  inside(UP, 12, 8, 'up');
  ok('tab marks fit 24 x 24, venue marks 48 x 48, the up chevron 12 x 8'); }
{ for (const t of [0, 1, 2, 3]) {
    const p = points(t, '#EEF2EA'); p.forEach((q, i) => bounds(q, `points ${t} ${i}`));
    assert.strictEqual(p.filter(q => !q[2]).length, t + 1, `tier ${t}: tier + 1 points filled`);
    assert.strictEqual(new Set(p.map(q => q[0])).size, 4, `tier ${t}: four points`);
    assert.strictEqual(p.filter(q => q[1] === '#EEF2EAB3').length, 3 - t, `tier ${t}: the rest are outlines at 70%`);
  }
  ok('cue points: four, tier + 1 filled, the rest outlines at 70%'); }
