// Run: npm test   (the stage the menus lay out for, and the panel's width on it)
import assert from 'node:assert';
import { fitGrid, levelAt, panelWidth, room, snap, spread, stage, stretch, tableFit } from './stage.ts';
let n = 0; const ok = name => console.log(`ok ${++n} ${name}`);
const eq = (a, b, msg) => assert.deepStrictEqual(a, b, msg);

{ // the height decides the scale: never a hair under the base, so a >= 430 check holds
  for (let h = 431; h <= 2200; h++) {
    const s = stage(10000, h, true);
    assert.ok(s.height >= 430, `${h}: landscape stage ${s.height} tall`);
    assert.ok(Math.abs(s.height * s.scale - h) <= 0.01 * s.scale && Math.abs(s.width * s.scale - 10000) <= 0.01 * s.scale, `${h}: the stage covers the window`);
  }
  for (let h = 845; h <= 2200; h++) {
    const s = stage(Math.round(h * 0.6), h, true);
    assert.ok(s.height >= 844, `${h}: portrait stage ${s.height} tall`);
    assert.ok(Math.abs(s.height * s.scale - h) <= 0.01 * s.scale, `${h}: the portrait stage covers the window`);
  }
  eq(stage(2000, 864, true).height, 430, '2000 x 864: a 430 pt stage, not 429.99999999999994');
  ok('the height decides');
}
{ // a slider's handle under the finger: its centre on each step gives that step, on a short and a long track
  for (const bar of [154, 244]) for (let v = 0; v <= 10; v++) eq(levelAt(8 + v / 10 * (bar - 16), bar, 16), v, `${bar}: step ${v}`);
  eq([levelAt(-40, 154, 16), levelAt(0, 154, 16), levelAt(154, 154, 16), levelAt(206, 154, 16)], [0, 0, 10, 10], 'past an end is that end');
  ok('a slider');
}
{ // the width decides, and the edges
  for (let w = 853; w <= 3000; w += 7) {
    const s = stage(w, Math.round(w * 0.6), true);
    assert.ok(s.width >= 852 && Math.abs(s.width * s.scale - w) <= 0.01 * s.scale, `${w}: landscape stage ${s.width} wide`);
  }
  eq(stage(1280, 720, true), { scale: 1280 / 852, width: 852, height: 479.25 }, 'a 16:9 window: the width decides, 852 x 479');
  eq(stage(942, 558, true), { scale: 942 / 852, width: 852, height: 504.69 }, '942 x 558: 852 x 505');
  eq(stage(2000, 860, true), { scale: 2, width: 1000, height: 430 }, 'a very wide window: the height decides');
  eq(stage(852, 393, true), { scale: 1, width: 852, height: 393 }, 'a window below the base keeps scale 1');
  eq(stage(390, 844, true), { scale: 1, width: 390, height: 844 }, 'a portrait phone keeps scale 1');
  eq(stage(2000, 1200, false), { scale: 1, width: 2000, height: 1200 }, 'native is always the window');
  eq(stage(800, 800, true).scale, 1, 'a square window is portrait, shorter than 844: scale 1');
  ok('the width decides, native and small windows');
}
{ // the panel
  eq(panelWidth(false, 16, 390, 844), 358, 'portrait: the body\'s width');
  eq(panelWidth(true, 16, 667, 375), Math.min(268, 0.36 * 635), 'a short landscape phone: 36% of the body');
  eq(panelWidth(true, 16, 1000, 390), 268, 'capped at 268 pt');
  eq(panelWidth(true, 16, 1000, 390, true), 360, 'wide: capped at 360 pt');
  eq(panelWidth(true, 16, 667, 375, true), 0.46 * 635, 'wide: 46% of the body');
  eq(panelWidth(true, 16, 1000, 430, true), 360, 'wide never grows');
  eq(panelWidth(true, 16, 1000, 450), 268 + 50 * 1.2, 'taller than 400 pt: grows 1.2 pt a point');
  eq(panelWidth(true, 16, 1200, 600), 360, 'grows to 360 pt at most');
  eq(panelWidth(true, 16, 852, 600), 852 - 32 - 16 - 520, 'and leaves the choices 520 pt');
  eq(panelWidth(true, 16, 700, 600), 0.36 * 668, 'but never under its own width');
  ok('the panel');
}
{ // the grid
  const mini = w => w / 2 + Math.max(4, w * 0.06), lesson = t => 16 + mini(t - 16) + 7 + (t < 130 ? 33 : 37) + 5, table = t => 14 + mini(t - 14) + 6 + 20 + 5;
  const shape = g => g && `${g.cols}x${g.rows}`;
  eq(shape(fitGrid(13, 820, 323, 8, 13, lesson, 84)), '7x2', 'Learn on an 852 x 393 stage: 7 x 2');
  eq(shape(fitGrid(13, 820, 435, 8, 13, lesson, 84)), '5x3', 'Learn on an 852 x 505 stage: 5 x 3');
  eq(fitGrid(13, 635, 305, 8, 13, lesson, 84), null, 'Learn on a 667 x 375 phone: nothing fits, it scrolls sideways');
  eq(shape(fitGrid(12, 820, 268, 8, 13, table, 90)), '6x2', 'Scenarios on an 852 x 393 stage: 6 x 2');
  eq(shape(fitGrid(12, 820, 360, 8, 13, table, 90)), '4x3', 'a taller room: larger tiles in fewer columns');
  eq(fitGrid(12, 820, 360, 8, 13, table, 90, 6), { cols: 6, rows: 2, w: 130 }, 'unless six across fit at the full width');
  eq(fitGrid(12, 820, 200, 8, 13, table, 90, 6), fitGrid(12, 820, 200, 8, 13, table, 90), 'where they do not fit, the largest tiles as before');
  for (const [w, h] of [[820, 323], [820, 435], [358, 620], [1000, 300]]) {
    const g = fitGrid(13, w, h, 8, 13, lesson, 1);
    assert.ok(g.cols * g.w + (g.cols - 1) * 8 <= w && g.rows * lesson(g.w) + (g.rows - 1) * 13 <= h && g.cols * g.rows >= 13, `${w} x ${h}: the grid fits its room`);
  }
  ok('the grid');
}
{ // whole device pixels
  for (const k of [1, 2, 3, 942 / 852, 1280 / 852 * 2, 1.5 * 3]) for (const len of [2, 14.2, 16.3, 0.1]) {
    const v = snap(len, k), px = v * k;
    assert.ok(Math.abs(px - Math.round(px)) < 1e-9 && px >= 1 && (len * k < 1 || Math.abs(v - len) <= 0.5 / k), `${len} pt at ${k} px/pt: ${v}`);
  }
  eq([snap(14.2, 1), snap(14.2, 2), snap(14.2, 3)], [14, 14, 14 + 1 / 3], 'a 14.2 pt block: 14 px on a 1x screen, 28 on 2x, 43 on 3x');
  ok('whole device pixels');
}
{ // the rows take the spare height
  eq(stretch(323, 2, 118, 13, 160), { th: 147.5, gap: 20 }, 'Learn on an 852 x 393 stage: tiles a quarter taller, gaps 20 pt, 8 pt left below');
  eq(stretch(323, 2, 140, 13, 160), { th: 155, gap: 13 }, 'the room stops the tiles first');
  eq(stretch(400, 2, 150, 13, 160), { th: 160, gap: 20 }, 'never past max');
  eq(stretch(400, 2, 170, 13, 160).th, 170, 'never under the natural height');
  eq(stretch(300, 1, 100, 13), { th: 125, gap: 13 }, 'one row: no gap to grow');
  for (const [h, rows, t0] of [[323, 2, 118], [435, 3, 136], [354, 2, 110], [620, 4, 98]]) {
    const r = stretch(h, rows, t0, 13);
    assert.ok(rows * r.th + (rows - 1) * r.gap <= h + 1e-9 && r.gap <= 20 && r.th <= 1.25 * t0, `${h} pt, ${rows} rows: inside the room`);
  }
  ok('the rows take the spare height');
}
{ // the room under the safe area
  eq([room(844, 0, 0), room(844, 47, 34), room(812, 44, 34), room(800, 24, 0)], [844, 779, 750, 776], 'a bare window, an iPhone 14, an iPhone X, an Android with a status bar');
  ok('the room under the safe area');
}
{ // the spare height spreads above, between and under the rows
  eq(spread(323, 2, 118, 13, 160), { th: 155, gap: 13, top: 0 }, 'Learn on an 852 x 393 stage: the tiles take it all');
  eq(spread(400, 2, 118, 13, 160), { th: 160, gap: 13 + 67 / 3, top: 67 / 3 }, 'tiles to max, then three even spaces');
  eq(spread(600, 2, 110, 13, 137.5), { th: 137.5, gap: 40, top: 27 }, 'each space 40 pt at most with the gap; the rest goes below');
  eq(spread(200, 2, 110, 13, 160).th, 110, 'never under the natural height');
  for (const [h, rows, t0, max] of [[323, 2, 118, 160], [435, 3, 110, 137.5], [504, 2, 110, 137.5], [620, 1, 98, 160]]) {
    const r = spread(h, rows, t0, 13, max);
    assert.ok(r.top + rows * r.th + (rows - 1) * r.gap <= h + 1e-9 && r.gap <= 40 && r.th <= max && r.top >= 0, `${h} pt, ${rows} rows: inside the room`);
  }
  ok('the spare height spreads');
}
{ // a portrait setup's spare height: the spaces between the groups to twice a row gap, then the table, then the spaces again
  const near = (r, sp, table, msg) => assert.ok(Math.abs(r.sp - sp) < 1e-9 && Math.abs(r.table - table) < 1e-9, `${msg}: ${JSON.stringify(r)}`); // 18 + 184 * 0.56 - 18 is a hair off 184 * 0.56
  eq(tableFit(9, 3, 14, 18, 334, 280), { sp: 17, table: 280 }, 'the spaces take the spare first, shared evenly');
  eq(tableFit(12, 3, 14, 18, 334, 280), { sp: 18, table: 280 }, 'up to mid, where the groups read as groups');
  near(tableFit(18 + 70, 3, 6, 12, 319, 150), 12, 150 + 70 / 0.56, 'a 375 x 667 window: 70 pt past the spaces makes the table 275 pt wide');
  near(tableFit(18 + 184 * 0.56, 3, 6, 12, 334, 150), 12, 334, 'the table stops at the panel\'s width');
  near(tableFit(18 + 184 * 0.56 + 12, 3, 6, 12, 334, 150), 16, 334, 'past a full table the spaces grow again');
  eq(tableFit(900, 3, 6, 12, 334, 150), { sp: 40, table: 334 }, 'to 40 pt at most: the rest stays above and under the rows');
  eq(tableFit(-40, 3, 6, 12, 334, 150), { sp: 6, table: 150 }, 'no spare: the least spaces and the least table (the rows scroll)');
  eq(tableFit(20, 0, 14, 18, 334, 280), { sp: 14, table: 280 + 20 / 0.56 }, 'no space to grow: the table takes it all');
  for (const free of [0, 10, 18, 19, 60, 121, 122, 150, 190, 400]) {
    const r = tableFit(free, 3, 6, 12, 334, 150), used = 3 * (r.sp - 6) + (r.table - 150) * 0.56;
    assert.ok(used <= free + 1e-9 && r.sp <= 40 && r.table <= 334 && (used >= free - 1e-9 || (r.sp === 40 && r.table === 334)), `${free} pt spare: all of it used, or the spaces and the table are full`);
  }
  ok('the spare height of a portrait setup');
}
