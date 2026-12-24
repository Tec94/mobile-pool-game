// Run: npm test   (the stage the menus lay out for, and the panel's width on it)
import assert from 'node:assert';
import { fitGrid, KEY, levelAt, miniH, panelWidth, room, setupSizes, snap, spread, stage, stretch } from './stage.ts';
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
{ // the match setup: the parts fill the room and no more, at every window, text size and state
  const bad = [];
  for (const [width, height, top = 0, sides = 0, bottom = 0] of [[852, 393], [844, 390, 0, 59, 21], [667, 375], [640, 360], [568, 320], [430, 932], [393, 852, 59, 0, 34], [390, 844], [375, 667], [360, 800], [360, 640, 24, 0, 20], [360, 640, 24, 0, 48], [320, 568], [320, 568, 20]])
    for (const fs of [1, 1.15, 1.3]) for (const quick of [true, false]) for (const chalk of quick ? [true, false] : [false]) {
      const land = width > height, side = Math.max(16, sides + 12), at = `${width}x${height} ${top}/${bottom} text ${fs} ${quick ? 'quick' : 'pass'}${chalk ? ' chalk' : ''}`;
      const s = setupSizes({ land, width, height, side, top, bottom, fs, panelW: panelWidth(land, side, width, height, !quick), quick, chalk });
      const col = (gap, parts) => parts.reduce((a, b) => a + b, 0) + gap * (parts.length - 1), is = (yes, msg) => yes || bad.push(`${at}: ${msg}`);
      const tableH = s.table ? miniH(s.table) : 0, small = s.row + 3; // a Rules or Chalk key with its lip
      const choices = col(s.gap, [KEY, small, ...(chalk && !land ? [small] : []), s.hand, ...(quick ? [s.detail] : [])]);
      const panel = 25 + col(s.pg, [s.headH, s.termsH, ...(land || s.table ? [tableH] : []), ...(quick ? [s.payH] : []), ...(land ? [s.cta] : [])]); // landscape keeps the table's box when it is empty
      is(Object.values(s).every(v => typeof v === 'boolean' || Number.isFinite(v)), 'a size is not a number');
      is(Math.abs((land ? choices : col(s.gap, [panel, choices, s.cta])) - s.room) < 0.01, `the choices take ${choices}, not the room`);
      if (land) is(panel <= s.room + 0.01, `the table runs ${(panel - s.room).toFixed(1)} pt past its box`);
      is(s.table >= 0 && s.table <= s.inner, `a table ${s.table} wide`);
      const nameOnly = width === 320 && top && fs === 1.3 && chalk; // the one window with no room for the pay on a card
      is(s.pays === !nameOnly && s.hand >= (nameOnly ? 9 + 18 * fs : 13 + 33 * fs) - 0.01, `a hand ${s.hand.toFixed(1)} tall, under a card's name, pay and edges`);
      if (quick) is(s.detail === s.text + Math.min(6, s.gap) + KEY && s.text >= 16 * s.aboutLines * fs, 'the detail does not hold its lines');
      is(s.ball >= 0 && s.rackBall >= 0, `a ball of ${s.ball.toFixed(1)}`);
    }
  eq(bad, []);
  ok('the match setup');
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
