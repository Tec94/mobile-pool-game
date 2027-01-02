// Run: npm test. The Play tab's sizes (src/ui/screens/hero.ts): the Career hero keeps its room, and no small tile's
// label breaks inside a word.
import assert from 'node:assert';
import test from 'node:test';
import { FRAME, NAME_W, passTag, playRows, playSizes, TILE_GAP, TILE_PAD as PAD } from './hero.ts';

// Measured in the web build (canvas measureText, 324 scratch measure.cjs): "Tournament", the widest word of the five
// small tiles' labels, is 5.887 pt wide per pt of InstrumentSans-Bold.
const TOURNAMENT = 5.887;
const SIDE = 16, RAIL = 56; // a web window's gutter; the tab rail at 667 pt wide (tabs.ts tabRoom: 56 pt at least)
// The bodies Play lays out in: landscape the row beside the rail, portrait the column.
const LAND = { '667x375': 667 - RAIL - 2 * SIDE, '852x393': 852 - 68 - 2 * SIDE, '568x320': 568 - RAIL - 2 * SIDE };
const PORT = { '390x844': 390 - 2 * SIDE, '375x667': 375 - 2 * SIDE, '320x568': 320 - 2 * SIDE };

test('no small tile label breaks inside a word, in landscape beside the tab rail and in portrait', () => {
  for (const [at, w] of [...Object.entries(LAND).map(([k, v]) => [k, v, true]), ...Object.entries(PORT).map(([k, v]) => [k, v, false])].flatMap(([k, v, l]) => [0, FRAME].map(f => [k, playSizes(v, l, f)]))) {
    assert.ok(TOURNAMENT * w.font <= w.small - 2 * PAD, `${at}: "Tournament" is ${(TOURNAMENT * w.font).toFixed(1)} pt in ${w.small - 2 * PAD} pt`);
    if (!at.endsWith('568') && !at.endsWith('320')) assert.ok(w.font >= 9, `${at}: the label is ${w.font} pt`); // an SE (1st gen) only fits
  }
});

test('the Career hero takes most of a landscape row, and keeps 300 pt on a narrow one', () => {
  assert.deepStrictEqual([LAND['852x393'], LAND['667x375'], LAND['568x320']].map(w => Math.round(playSizes(w, true).hero)), [421, 324, 300]);
  assert.strictEqual(playSizes(1000, true).hero, 470, 'a wide row: the hero stops at 470 pt, the tiles take the rest');
  assert.strictEqual(playSizes(PORT['390x844'], false).hero, PORT['390x844'], 'portrait: across the column');
});

test('the keys fit their rows: the hero and the left column beside it, three tiles at most to a landscape row, five to a portrait one', () => {
  for (const w of Object.values(LAND)) { const s = playSizes(w, true); assert.ok(s.hero + 8 + s.left <= w + 0.01 && 3 * s.small + 2 * TILE_GAP <= s.left + 0.01, `${w} pt`); }
  for (const w of Object.values(PORT)) { const s = playSizes(w, false); assert.ok(5 * s.small + 4 * TILE_GAP <= w + 0.01, `${w} pt`); }
});

test('the label size is positive for any measured row, however narrow (Android throws on a size under 1)', () => {
  for (let w = 0; w <= 1000; w += 0.5) for (const land of [true, false]) assert.ok(playSizes(w, land).font >= 1, `${w} pt ${land ? 'landscape' : 'portrait'}`);
});

test('names alone fit three tiles as wide as their words, and are 8.5 pt or more on the smallest phone', () => {
  const at = playSizes(LAND['568x320'], true, FRAME);
  assert.ok(NAME_W.reduce((n, w) => n + w * at.names + 2 * PAD, 0) + 2 * TILE_GAP <= at.left - FRAME + 0.01); assert.ok(at.names >= 8.5, `${at.names} pt`);
});

test('the rows fill the body with and without the Full game frame, and none is too short for what it holds', () => {
  for (let h = 258; h <= 460; h++) for (const full of [true, false]) for (const flat of h < 280 ? [true] : [true, false]) { // landscape: Home's least body is 258 pt flat, 280 else
    const r = playRows(h, true, full, flat), at = `${h} pt ${full ? 'bought' : 'locked'}`;
    assert.ok(Math.abs(r.quickH + r.learnH + r.groupH + 2 * r.gap - h) < 0.01, `${at}: the column is the body`);
    assert.ok(r.quickH >= 78, `${at}: Quick match is ${r.quickH} pt`); assert.ok(r.tileH >= (r.bare ? 36 : r.tight ? 47 : 50), `${at}: a tile is ${r.tileH} pt`);
  }
  for (let h = 470; h <= 760; h++) for (const full of [true, false]) { // portrait: the hero keeps what it had at 360x640
    const r = playRows(h, false, full, false); assert.ok(h - r.quickH - r.groupH - 2 * r.gap >= 276, `${h} pt: the hero is ${h - r.quickH - r.groupH - 2 * r.gap} pt`);
  }
});

// Measured in the web build at 12 pt with the tag's padding: "Week pass · 14 days left ›", "Pass · 14 days ›" and "Pass 14d ›" (14 days = two passes).
const TAG_W = [[/^Week/, 151], [/^Pass ·/, 94], [/^Pass \d/, 72]];
test('the week pass tag never takes a touch of the Change key, on any card it is drawn on', () => {
  const clear = (w, h) => { const t = passTag(w, h, 14), right = 12 + TAG_W.find(([r]) => r.test(t.text))[1]; // Change: 85 x 44 pt, 2 pt from the right and 5 from the bottom; under 174 pt wide its touch is 79 pt wide, inside that
    assert.ok(right <= w - 87 || t.y + 23 + t.below <= h - 49, `${w} x ${h} pt: "${t.text}"`); assert.ok(right <= w - 6, `${w} x ${h} pt: the tag fits the card`); };
  for (let w = 172; w <= 420; w++) { for (let h = 96; h <= 111; h++) clear(w, h); for (const h of [112, 132, 188, 273]) clear(w, h); }
  assert.match(passTag(271, 96, 1).text, /1 day left/);
});
