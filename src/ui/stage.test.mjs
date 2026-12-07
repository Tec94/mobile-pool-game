// Run: npm test   (the stage the menus lay out for, and the panel's width on it)
import assert from 'node:assert';
import { panelWidth, stage } from './stage.ts';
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
  eq(stage(1536, 864, true).height, 430, '1536 x 864: a 430 pt stage, not 429.99999999999994');
  ok('the height decides');
}
{ // the width decides, and the edges
  for (let w = 761; w <= 3000; w += 7) {
    const s = stage(w, Math.round(w * 0.6), true);
    assert.ok(s.width >= 760 && Math.abs(s.width * s.scale - w) <= 0.01 * s.scale, `${w}: landscape stage ${s.width} wide`);
  }
  eq(stage(1280, 800, true), { scale: 1280 / 760, width: 760, height: 475 }, 'a 16:10 window: the width decides');
  eq(stage(1280, 720, true), { scale: 720 / 430, width: 764.44, height: 430 }, 'a 16:9 window: the height decides');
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
  eq(panelWidth(true, 16, 1000, 600), 360, 'grows to 360 pt at most');
  eq(panelWidth(true, 16, 760, 600), 760 - 32 - 16 - 400, 'and leaves the choices 400 pt');
  eq(panelWidth(true, 16, 600, 600), 0.36 * 568, 'but never under its own width');
  ok('the panel');
}
