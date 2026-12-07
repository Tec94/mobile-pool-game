// Run: npm test   (the scene times of src/ui/loot/timeline.ts: the v8 spec's order and end times)
import assert from 'node:assert';
import { claim, CURVE, relight, results, reveal } from './timeline.ts';
let n = 0; const ok = name => console.log(`ok ${++n} ${name}`);
const rising = (xs, name) => xs.forEach((x, i) => i && assert.ok(x > xs[i - 1], `${name}: ${xs.join(', ')} in order`));

{ const w = results({ win: true, rows: 2, level: true, up: false, tiles: 0, levelTile: false, reduced: false });
  assert.deepStrictEqual([w.slab.at + w.slab.d, w.land], [180, 180], 'the slab lands at 180');
  assert.deepStrictEqual(w.deal, [200, 260, 320, 380], 'rows 200 and 260, total 320, level 380');
  assert.deepStrictEqual(w.coins, [320, 360, 400], 'coins leave at 320, 360, 400'); assert.deepStrictEqual(w.bumps, [500, 540, 580], 'and land at 500, 540, 580');
  assert.deepStrictEqual(w.count, { at: 500, d: 360 }, 'one count from 500, 360 ms: the first coin starts it');
  assert.deepStrictEqual(w.beats, [{ at: 180, kind: 'medium' }], 'one impact on the landing, no Success');
  assert.strictEqual(w.end, 860); assert.strictEqual(w.dead, 350);
  ok('win: slab, deal, coins, count, one impact, end at 860'); }
{ const w = results({ win: true, rows: 2, level: true, up: true, tiles: 3, levelTile: true, reduced: false });
  assert.strictEqual(w.swap, 660, 'the ball and the level swap at 660');
  assert.strictEqual(w.dropsAt, 820, 'drops from 820'); assert.deepStrictEqual(w.starts, [820, 880, 1000], 'tiles 60 ms apart, the level tile 60 ms later');
  assert.deepStrictEqual(w.lv, { at: 1000, fall: 130, show: 26, hit: 1130 }, 'the level tile lands at 1,130');
  assert.deepStrictEqual(w.beats.map(b => b.kind), ['medium', 'success']); assert.strictEqual(w.beats[1].at, 1130, 'the one Success on its landing');
  assert.strictEqual(w.end, 1130 + 320, 'over when its dust is');
  const bare = results({ win: true, rows: 2, level: true, up: true, tiles: 0, levelTile: false, reduced: false });
  assert.strictEqual(bare.beats[1].at, 660, 'no drops row: the Success on the swap');
  const three = results({ win: true, rows: 3, level: true, up: false, tiles: 0, levelTile: false, reduced: false });
  assert.strictEqual(three.count.at, three.deal[3] + 180, 'a third row: the count waits for the total');
  ok('win + level up: swap at 660, level tile last at 1,130 with the Success'); }
{ const r = results({ win: true, rows: 2, level: true, up: true, tiles: 3, levelTile: true, reduced: true });
  assert.deepStrictEqual([r.sheet, r.end, r.dead], [{ at: 0, d: 180 }, 180, 350]); assert.deepStrictEqual(r.beats, [{ at: 180, kind: 'success' }], 'a level-up keeps only its Success, at 180');
  assert.deepStrictEqual(results({ win: true, rows: 1, level: false, up: false, tiles: 0, levelTile: false, reduced: true }).beats, [{ at: 100, kind: 'medium' }], 'else the impact at 100');
  const q = results({ win: false, rows: 2, level: true, up: false, tiles: 0, levelTile: false, reduced: false });
  assert.deepStrictEqual([q.slab, q.dead, q.beats.length], [{ at: 0, d: 200 }, 250, 0], 'quiet: the slab 200 ms, live at 250, no haptic');
  assert.strictEqual(results({ win: false, rows: 0, level: false, up: false, tiles: 0, levelTile: false, reduced: true }).slab, null, 'reduced quiet: the slab does not move');
  ok('reduced and quiet results'); }
{ assert.ok(!('drop' in CURVE), 'a drop is a fall: one gravity curve for falls');
  assert.deepStrictEqual([relight(0, false), relight(0, true), relight(30, true), relight(50, false), relight(120, false)], [90, 90, 110, 90, 120],
    'after a skip Claim lights 90 ms after the tap, and 80 ms clear of the last haptic (the skip\'s Success, held if it must be)');
  ok('curves; Claim after a skip'); }
const LOOT = { soft: [[-1, false], [0, false], [1, false]], hard: [[-1, false], [-1, false], [1, false], [2, false]], tour: [[-1, false], [-1, false], [2, false], [3, false], [3, true]] };
const tiers = id => LOOT[id].map(([rarity, cue]) => ({ rarity, cue }));
{ const s = reveal({ id: 'soft', tiers: tiers('soft'), reduced: false }), h = reveal({ id: 'hard', tiers: tiers('hard'), reduced: false }), t = reveal({ id: 'tour', tiers: tiers('tour'), reduced: false });
  assert.strictEqual(s.shake, null, 'Soft does not shake'); assert.deepStrictEqual(s.latches, [{ at: 230, d: 200, gone: 430, fade: 20 }], 'the zip pull runs from 230');
  assert.deepStrictEqual([s.lid.at, s.impact, s.deal], [450, 615, 640]); assert.deepStrictEqual([s.lid.at + 95 + 170], [715], 'Soft lid flat at 715');
  assert.deepStrictEqual(h.shake, { at: 210, d: 340 }); assert.deepStrictEqual(h.latches.map(l => l.at), [570, 630]);
  assert.deepStrictEqual([h.lid.at, h.inside.at + h.inside.d, h.impact, h.deal], [750, 1015, 915, 940], 'Hard lid flat at 1,015');
  rising(s.tiles.map(x => x.hit), 'soft hits'); rising(h.tiles.map(x => x.hit), 'hard hits'); rising(t.tiles.map(x => x.hit), 'tour hits');
  assert.deepStrictEqual(s.tiles.map(x => x.at), [640, 720, 800], 'Soft: 80 ms apart, no best'); assert.ok(!s.tiles.some(x => x.best));
  assert.deepStrictEqual(h.tiles.map(x => x.at), [940, 1020, 1100, 1480], 'Hard: the Epic waits 300 ms'); assert.strictEqual(h.tiles[3].hit, 1770);
  assert.ok(h.tiles[3].at >= h.tiles[2].hit + 90, 'the best leaves 90 ms after the tile before it lands');
  assert.deepStrictEqual(t.tiles[4], { at: 1560, hit: 2600, best: true, cue: true, show: 60, success: 2600, heavy: 1710 }, 'Tour: the new cue');
  assert.deepStrictEqual([s.lit, h.lit, t.lit], [800 + 290 + 120, 1770 + 120, 2600 + 120], 'Claim lights 120 ms after the last landing');
  assert.deepStrictEqual(h.beats, [{ at: 915, kind: 'medium' }, { at: 1770, kind: 'success' }]);
  assert.deepStrictEqual(t.beats.map(b => b.kind), ['medium', 'heavy', 'success']);
  for (const x of [s, h, t]) assert.ok(x.end >= x.lit - 120 + 200 && x.end <= x.lit + 320, `${x.id}: over after the last press`);
  assert.deepStrictEqual(t.dim, { at: 1560, d: 1040 });
  ok('reveal: Soft, Hard and Tour times, the best last, Claim after the last landing'); }
{ const t = reveal({ id: 'tour', tiers: tiers('tour'), reduced: true }), h = reveal({ id: 'hard', tiers: tiers('hard'), reduced: true });
  assert.deepStrictEqual(t.tiles.map(x => x.at), [270, 310, 350, 390, 510], 'reduced: tiles from 270, 40 ms apart, the best 80 later');
  assert.deepStrictEqual(t.beats, [{ at: 180, kind: 'medium' }, { at: 570, kind: 'heavy' }, { at: 960, kind: 'success' }]);
  assert.deepStrictEqual([t.lit, h.lit], [1040, 610], 'Claim 530 ms after a new cue starts to fade in, else 140 after the last tile');
  for (const x of [t, h]) assert.ok(x.lit >= Math.max(...x.beats.map(b => b.at)) + 80, `${x.id}: Claim lights 80 ms clear of the last haptic`);
  assert.deepStrictEqual(t.dim, { at: 510, d: 500 });
  ok('reduced reveal'); }
{ const one = (tiers, reduced = false) => reveal({ id: 'soft', tiers: tiers.map(([rarity, cue]) => ({ rarity, cue })), reduced });
  const rare = one([[-1, false], [0, false], [1, true]]);
  assert.ok(rare.tiles[2].best && rare.tiles[2].at === rare.tiles[1].at + 80 + 300, 'a Rare new cue last is the best: it waits 300 ms');
  assert.deepStrictEqual(rare.beats.filter(b => b.kind === 'success'), [{ at: rare.tiles[2].hit, kind: 'success' }], 'and lands with the Success');
  assert.ok(one([[2, false]]).tiles[0].best && one([[3, true]]).tiles[0].best, 'a single Epic or new cue is the best');
  assert.ok(!one([[1, false]]).tiles[0].best && !one([[1, false]]).beats.some(b => b.kind === 'success'), 'a single Rare piece is not');
  const none = one([]), noneR = one([], true);
  assert.ok(Number.isFinite(none.lit) && none.lit > none.lid.at && Number.isFinite(noneR.lit), 'no drops: Claim lights after the lid');
  ok('the best drop: a new cue of any tier, a single drop'); }
{ const c = claim({ fly: [true, true, false, false, false], reduced: false });
  assert.deepStrictEqual(c.tiles[1], { at: 40, d: 280, gone: 280, arrive: 300 }, 'a flight: 280 ms, gone in its last 40, the chip counts as it arrives');
  assert.deepStrictEqual(c.tiles[2], { at: 0, d: 150, gone: 0, arrive: -1 }); assert.strictEqual(c.end, 600);
  assert.strictEqual(claim({ fly: [true], reduced: true }).count, 0, 'reduced: the wallet at its end value at once');
  for (const fly of [[false, false, true], [false, false, false, true, true], [true, true, true, true, true]]) { const x = claim({ fly, reduced: false });
    assert.ok(x.tiles.every(t => t.arrive + x.count <= x.end), `every count ends by the claim's end (${fly})`); }
  assert.strictEqual(claim({ fly: [false, false, true], reduced: false }).end, 640, 'a coin tile at index 2 counts to 640');
  ok('claim'); }
