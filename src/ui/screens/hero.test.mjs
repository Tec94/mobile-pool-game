// Run: npm test. The Play tab's sizes (src/ui/screens/hero.ts): the Career hero keeps its room, and no small tile's
// label breaks inside a word.
import assert from 'node:assert';
import test from 'node:test';
import { playSizes } from './hero.ts';

// Measured in the web build (canvas measureText, 324 scratch measure.cjs): "Tournament", the widest word of the five
// small tiles' labels, is 5.887 pt wide per pt of InstrumentSans-Bold.
const TOURNAMENT = 5.887, PAD = 4; // a small tile's side padding (Home.tsx styles.small)
const SIDE = 16, RAIL = 56; // a web window's gutter; the tab rail at 667 pt wide (tabs.ts tabRoom: 56 pt at least)
// The bodies Play lays out in: landscape the row beside the rail, portrait the column.
const LAND = { '667x375': 667 - RAIL - 2 * SIDE, '852x393': 852 - 68 - 2 * SIDE, '568x320': 568 - RAIL - 2 * SIDE };
const PORT = { '390x844': 390 - 2 * SIDE, '375x667': 375 - 2 * SIDE, '320x568': 320 - 2 * SIDE };

test('no small tile label breaks inside a word, in landscape beside the tab rail and in portrait', () => {
  for (const [at, w] of [...Object.entries(LAND).map(([k, v]) => [k, v, true]), ...Object.entries(PORT).map(([k, v]) => [k, v, false])].map(([k, v, l]) => [k, playSizes(v, l)])) {
    assert.ok(TOURNAMENT * w.font <= w.small - 2 * PAD, `${at}: "Tournament" is ${(TOURNAMENT * w.font).toFixed(1)} pt in ${w.small - 2 * PAD} pt`);
    if (!at.endsWith('568') && !at.endsWith('320')) assert.ok(w.font >= 9, `${at}: the label is ${w.font} pt`); // an SE (1st gen) only fits
  }
});

test('the Career hero takes most of a landscape row, and keeps 300 pt on a narrow one', () => {
  assert.deepStrictEqual([LAND['852x393'], LAND['667x375'], LAND['568x320']].map(w => Math.round(playSizes(w, true).hero)), [421, 324, 300]);
  assert.strictEqual(playSizes(1000, true).hero, 470, 'a wide row: the hero stops at 470 pt, the tiles take the rest');
  assert.strictEqual(playSizes(PORT['390x844'], false).hero, PORT['390x844'], 'portrait: across the column');
});

test('the keys fit their rows: the hero and the left column beside it, three tiles to a landscape row, five to a portrait one', () => {
  for (const w of Object.values(LAND)) { const s = playSizes(w, true); assert.ok(s.hero + 8 + s.left <= w + 0.01 && 3 * s.small + 2 * 8 <= s.left + 0.01, `${w} pt`); }
  for (const w of Object.values(PORT)) { const s = playSizes(w, false); assert.ok(5 * s.small + 4 * 8 <= w + 0.01, `${w} pt`); }
});

test('the label size is positive for any measured row, however narrow (Android throws on a size under 1)', () => {
  for (let w = 0; w <= 1000; w += 0.5) for (const land of [true, false]) assert.ok(playSizes(w, land).font >= 1, `${w} pt ${land ? 'landscape' : 'portrait'}`);
});
