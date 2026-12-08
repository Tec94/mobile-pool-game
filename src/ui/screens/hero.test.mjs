// Run: npm test. The Home hero's row of keys (src/ui/screens/hero.ts): Play is never too narrow for its label.
import assert from 'node:assert';
import test from 'node:test';
import { heroKeys } from './hero.ts';

// Measured in the web build at 852x393 (_qa 317 review-r1 probe.log): "Play" is 64 to 66 pt wide at its 30 pt, "Career"
// 67 pt and "Online" 63.3 pt at 20 pt.
const PLAY = 66, CAREER = 67, ROOM = 84;
const SIDE = 16, RAIL = 68; // a web window's gutter; the tab rail of #313, which takes its width from the body
// What the row leaves Play, the key that stretches: the hero less its padding (2 x 12), the row's two gaps (2 x 8) and the side keys.
const playWidth = h => h.w - 24 - 16 - h.career - h.online;

test('Play keeps 84 pt at every landscape width, with a tab rail beside the body too', () => {
  for (const width of [852, 742, 667, 568]) for (const rail of [0, RAIL]) {
    const h = heroKeys(width - 2 * SIDE - rail, true), at = `${width} pt wide, rail ${rail}`;
    assert.ok(playWidth(h) >= ROOM, `${at}: Play is ${playWidth(h)} pt`);
    assert.ok(playWidth(h) > PLAY, `${at}: the label fits`);
    assert.ok(Math.min(h.career, h.online) >= 44, `${at}: a side key is a 44 pt touch`);
    assert.ok(CAREER * h.font / 20 <= Math.min(h.career, h.online), `${at}: "Career" fits its key at ${h.font} pt`);
  }
  // 852 pt with 59 pt safe areas (side = 59 + 12) is the 742 pt web window's body
  assert.deepStrictEqual(heroKeys(852 - 2 * 71, true), heroKeys(742 - 2 * SIDE, true));
});

test('a roomy hero keeps its keys as they were', () => {
  assert.deepStrictEqual(heroKeys(852 - 2 * SIDE, true), { w: 300, career: 86, online: 86, font: 20 }, '852 x 393');
  assert.deepStrictEqual(heroKeys(390 - 2 * SIDE, false), { w: 358, career: 100, online: 110, font: 20 }, '390 x 844');
  assert.strictEqual(playWidth(heroKeys(852 - 2 * SIDE, true)), 88);
});

test('a narrow portrait phone gives Play its room too', () => {
  for (const width of [375, 360, 320]) assert.ok(playWidth(heroKeys(width - 2 * SIDE, false)) >= ROOM, `${width} pt wide: Play is ${playWidth(heroKeys(width - 2 * SIDE, false))} pt`);
});
