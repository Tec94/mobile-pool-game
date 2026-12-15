// Run: npm test   (the room the tabs take of the stage, and the frame they leave the screen inside)
import assert from 'node:assert';
import test from 'node:test';
import { inside, tabRoom } from './tabs.ts';

const pad = (o = {}) => ({ top: 0, bottom: 0, left: 0, right: 0, ...o });
const NONE = { left: 0, right: 0, bottom: 0 };
// The frame of a screen inside the tabs of a stage w x h with the safe areas p.
const frame = (land, p, w, h) => inside(p, w, h, tabRoom(land, p, w));

test('852 x 393 with no safe area: a 68 pt rail on the left, the rest is the screen\'s', () => {
  assert.deepStrictEqual(tabRoom(true, pad(), 852), { left: 68, right: 0, bottom: 0 }, '8% of the width');
  assert.deepStrictEqual(frame(true, pad(), 852, 393), { pad: pad(), width: 784, height: 393 });
});

test('a narrow stage keeps a 56 pt rail', () => {
  assert.strictEqual(tabRoom(true, pad(), 667).left, 56, '8% is 53 pt: 56 at least');
  assert.strictEqual(tabRoom(true, pad(), 713).left, 57, '8% is 57.04 pt: whole points');
  assert.deepStrictEqual(frame(true, pad(), 667, 375), { pad: pad(), width: 611, height: 375 });
});

test('a notched phone in landscape (59 pt each side, a 21 pt foot): 666 pt for the screen, no side safe area inside', () => {
  const p = pad({ left: 59, right: 59, bottom: 21 });
  assert.deepStrictEqual(tabRoom(true, p, 852), { left: 127, right: 59, bottom: 0 }, 'the rail after the left safe area, the right one kept clear');
  assert.deepStrictEqual(frame(true, p, 852, 393), { pad: pad({ bottom: 21 }), width: 666, height: 393 }, 'each side counted once; the foot is still the screen\'s');
});

test('a cutout on one side only', () => {
  const right = pad({ right: 59, bottom: 21 }), left = pad({ left: 59, bottom: 21 });
  assert.deepStrictEqual(tabRoom(true, right, 852), { left: 68, right: 59, bottom: 0 });
  assert.deepStrictEqual(frame(true, right, 852, 393), { pad: pad({ bottom: 21 }), width: 725, height: 393 }, 'on the right: kept clear, not a gutter of the screen');
  assert.deepStrictEqual(tabRoom(true, left, 852), { left: 127, right: 0, bottom: 0 });
  assert.deepStrictEqual(frame(true, left, 852, 393), { pad: pad({ bottom: 21 }), width: 725, height: 393 }, 'on the left: under the rail');
});

test('390 x 844 with a 34 pt foot: a 56 pt bar over the safe area, and no foot safe area inside', () => {
  const p = pad({ top: 47, bottom: 34 });
  assert.deepStrictEqual(tabRoom(false, p, 390), { left: 0, right: 0, bottom: 90 });
  assert.deepStrictEqual(frame(false, p, 390, 844), { pad: pad({ top: 47 }), width: 390, height: 754 }, 'the top safe area is still the screen\'s');
  assert.deepStrictEqual(frame(false, pad(), 390, 844), { pad: pad(), width: 390, height: 788 }, 'no safe area (the web): the bar alone');
});

test('a side the room does not take keeps its safe area', () => {
  const p = pad({ top: 47, left: 20, right: 30, bottom: 34 });
  assert.deepStrictEqual(inside(p, 852, 393, { left: 68, right: 0, bottom: 0 }), { pad: pad({ top: 47, right: 30, bottom: 34 }), width: 784, height: 393 }, 'a rail alone: the right and the foot stay');
  assert.deepStrictEqual(inside(p, 390, 844, { left: 0, right: 0, bottom: 90 }), { pad: pad({ top: 47, left: 20, right: 30 }), width: 390, height: 754 }, 'a bar alone: both sides stay');
});

test('no tabs: the frame is the whole stage with its safe areas, as before the tabs', () => {
  const land = pad({ left: 59, right: 59, bottom: 21 }), port = pad({ top: 47, bottom: 34 });
  assert.deepStrictEqual(inside(land, 852, 393, NONE), { pad: land, width: 852, height: 393 });
  assert.deepStrictEqual(inside(port, 390, 844, NONE), { pad: port, width: 390, height: 844 });
});
