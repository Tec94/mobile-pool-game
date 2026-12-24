// The cue as the shot controls show it: the stick behind the cue ball on the table, the power rail and the fine aim
// dial. The app and scripts/ball-frames.mjs both draw them with the functions below.
import type { Skia, SkCanvas, SkFont } from '@shopify/react-native-skia';
import { P } from '../physics/engine.ts';
import { C, CREAM, DARK, type Paint } from '../theme.ts';
import { type ArtId, type CuePics, tablePic, tablePics } from './cues/index.ts';
import { BAR, fit, RAIL, toScreen } from './table.ts';
import type { Inset, View } from './table.ts';

const fill = (api: typeof Skia, hex: string, a = 1) => { const p = api.Paint(); p.setAntiAlias(true); p.setColor(api.Color(hex)); p.setAlphaf(a); return p; };
// A cue from its tip (ax, ay) to the end of its butt (bx, by), w0 wide at the tip and w1 at the butt: the chalked tip,
// the ferrule, the maple shaft and the dark wrap, the same parts as the approved rail picture.
type Part = [from: number, to: number, hex: string]; // a band of the cue, as fractions of its length from the tip
const RAIL_PARTS: Part[] = [[0.6, 1, C.ink], [0.035, 0.6, C.frame], [0.015, 0.035, C.white], [0, 0.015, C.accent]];
function stick(api: typeof Skia, canvas: SkCanvas, ax: number, ay: number, bx: number, by: number, w0: number, w1: number, parts = RAIL_PARTS) {
  const len = Math.hypot(bx - ax, by - ay), ux = (bx - ax) / len, uy = (by - ay) / len;
  const at = (t: number, side: number) => { const h = side * (w0 + (w1 - w0) * t) / 2; return { x: ax + ux * len * t - uy * h, y: ay + uy * len * t + ux * h }; };
  for (const [from, to, hex] of parts)
    canvas.drawPath(api.Path.Polygon([at(from, 1), at(to, 1), at(to, -1), at(from, -1)], true), fill(api, hex));
}

// A real cue's look (Jack 2026-11-16: 0.48 m too short, 1.47 m way too long; ~75% of real): 1.10 m, 13 mm tip to 30 mm butt;
// tip, ferrule, maple shaft and forearm, the wrap in the lower butt and a maple butt cap, so the end still shows off the table.
const LEN = 1.1, CUE_PARTS: Part[] = [[0, 0.008, C.accent], [0.008, 0.025, C.white], [0.025, 0.66, C.frame], [0.66, 0.88, C.ink], [0.88, 1, C.frame]];
// The cue on the table, behind the cue ball at (x, y) along the aim and pulled back by the power (0..1).
// art = the player's own cue (render/cues), drawn with its shadow in place of the plain stick; its parts move with the pull.
// shortcut: seen from above at full length whatever the elevation; the side picture in the tip sheet shows the tilt.
const own: (CuePics | undefined)[] = []; // the art cue's pictures, a set for each way it faces
export function drawCue(api: typeof Skia, canvas: SkCanvas, v: View, x: number, y: number, ang: number, power: number, art?: ArtId) {
  const ux = Math.cos(ang), uy = Math.sin(ang), gap = P.R + 0.0015 + power * 0.22, a = toScreen(v, x - ux * gap, y - uy * gap), b = toScreen(v, x - ux * (gap + LEN), y - uy * (gap + LEN));
  if (!art) return stick(api, canvas, a.x, a.y, b.x, b.y, Math.max(2, 0.013 * v.s), Math.max(3, 0.03 * v.s), CUE_PARTS);
  // A cue that points left is mirrored across its length, so its top stays up and its digits read (the pictures are made for each way).
  const turn = Math.atan2(b.y - a.y, b.x - a.x), flip = Math.cos(turn) < 0, p = own[+flip] = tablePics(api, art, v.s, flip, own[+flip]);
  for (const [pic, off] of [[p.shade, 2], [tablePic(api, p, power), 0]] as const) { // the shadow falls down and right on the screen, whichever way the cue points
    canvas.save(); canvas.translate(a.x + off, a.y + off); canvas.rotate(turn * 180 / Math.PI, 0, 0); if (flip) canvas.scale(1, -1);
    canvas.drawPicture(pic); canvas.restore();
  }
}

// The rail and the dial are slabs: a face on a solid lip of a darker colour under it, squared corners, no outline.
const LIP = 4, R = 4;
const slab = (api: typeof Skia, canvas: SkCanvas, w: number, h: number, [face, lip]: Paint) => {
  canvas.drawRRect(api.RRectXY(api.XYWHRect(0, LIP, w, h - LIP), R, R), fill(api, lip));
  const box = api.RRectXY(api.XYWHRect(0, 0, w, h - LIP), R, R);
  canvas.save(); canvas.clipRRect(box, 1, true); // 1 = ClipOp.Intersect; the caller restores
  canvas.drawRect(api.XYWHRect(0, 0, w, h), fill(api, face));
  return h - LIP; // the height of the face
};
export const RAIL_TIP = 14, RAIL_LABEL = 24; // px from the top of the rail to the cue tip at rest; height of the label strip at its foot
export const pullOf = (h: number) => 0.75 * Math.min(h, 300); // px of pull for full power: a tall rail keeps the thumb travel of a 300 px one
// The power rail, w x h, pulled down: the fill grows from the top with its bright lower edge on the cue tip, and the
// cue moves as far as the finger (full power = pullOf(h)). label = the text on the foot ("Pull", "37%"): drawn here, not
// as React text, so a pull renders no React; no font = no label.
// The rail is the cream slab (the thing you press to go), so its edge and label are ink.
// marks = pulls (0..1) shown as a notch at each edge of the rail: where a cue's trick puts a line on the pull.
export function drawRail(api: typeof Skia, canvas: SkCanvas, w: number, h: number, power: number, label = '', font: SkFont | null = null, marks: number[] = []) {
  const tip = RAIL_TIP + power * pullOf(h), fh = slab(api, canvas, w, h, CREAM);
  if (power > 0) {
    const glow = api.Paint(); glow.setAlphaf(Math.min(1, power * 20)); // fades in over the first 5%, where a release still cancels
    glow.setShader(api.Shader.MakeLinearGradient({ x: 0, y: 0 }, { x: 0, y: tip }, [api.Color('rgba(91,147,240,0.35)'), api.Color('rgba(91,147,240,0.85)')], null, 0)); // C.accent; 0 = TileMode.Clamp
    canvas.drawRect(api.XYWHRect(0, 0, w, tip), glow);
    canvas.drawRect(api.XYWHRect(0, tip - 2, w, 2), fill(api, C.ink, Math.min(1, power * 20)));
  }
  stick(api, canvas, w / 2, tip, w / 2, tip + 1.3 * h, 8, 12);
  for (const m of marks) { const y = RAIL_TIP + m * pullOf(h) - 1; canvas.drawRect(api.XYWHRect(0, y, 7, 2), fill(api, C.ink, 0.7)); canvas.drawRect(api.XYWHRect(w - 7, y, 7, 2), fill(api, C.ink, 0.7)); }
  canvas.drawRect(api.XYWHRect(0, fh - RAIL_LABEL, w, RAIL_LABEL), fill(api, CREAM[0]));
  if (font && label) { const m = font.getMetrics(); canvas.drawText(label, (w - font.getTextWidth(label)) / 2, fh - RAIL_LABEL / 2 - (m.ascent + m.descent) / 2, fill(api, C.ink, 0.85), font); }
  canvas.restore();
}

// The fine aim dial, w x h: ruled lines 9 px apart that move with the finger (they are the aim itself, 0.0012 rad per
// px), a centre mark, and a chevron at each end for the tap that nudges. It runs along its longer side.
export function drawDial(api: typeof Skia, canvas: SkCanvas, w: number, h: number, aim: number) {
  const fh = slab(api, canvas, w, h, DARK), up = fh > w, len = up ? fh : w;
  const line = (a: number, wd: number) => { const p = fill(api, C.chalk, a); p.setStyle(1); p.setStrokeWidth(wd); p.setStrokeCap(1); p.setStrokeJoin(1); return p; }; // stroke, round, round
  if (up) canvas.concat([0, 1, 0, 1, 0, 0, 0, 0, 1]); // draw along x below; a dial that stands up swaps the axes
  const across = up ? w : fh;
  const pos = -aim / 0.0012, rule = line(0.25, 1);
  for (let x = pos - 9 * Math.floor(pos / 9); x < len; x += 9) canvas.drawLine(x, 0, x, across, rule);
  canvas.drawLine(len / 2, 5, len / 2, across - 5, line(1, 2));
  for (const [x, d] of [[11, -1], [len - 11, 1]]) {
    canvas.drawRect(api.XYWHRect(x - 10, 0, 20, across), fill(api, DARK[0]));
    canvas.drawPath(api.Path.Polygon([{ x: x - d * 2.5, y: across / 2 - 5 }, { x: x + d * 2.5, y: across / 2 }, { x: x - d * 2.5, y: across / 2 + 5 }], false), line(0.7, 1.5));
  }
  canvas.restore();
}

// Where the shot controls sit in a w x h window, inside the safe area, and the table that fits between them.
// Portrait: the rail right of the table, as tall as the frame. Low (LOW, and room under the table: ROOM pt, or more for the
// band's height at a large text size, fs): the banner's band (note) right under the table; at the foot of the window the dial,
// as wide as the table, and the spin button under the rail, with the tools button over it. Else a row of the tools button, the
// dial and the spin button under the table. Landscape: spin, dial and tools in a column on the left, the rail on the right,
// each column 40% of the spare width away from the table (Jack: less ground between table and controls).
// shortcut: the rail is always on the right, the Power side setting of the settings screen mirrors this.
export interface Box { left: number; top: number; width: number; height: number }
export const RAIL_W = 56, DIAL = 36; // DIAL = the thickness of the fine aim dial (it has a hit slop of 4 on each long side)
// shortcut: the low portrait controls are on trial on a real phone, remove this and the row under the table once Jack keeps them (false = that row again).
export const LOW = true;
const ROOM = 2 + 44 + 2 + 48 + 4; // what the low layout needs under the table at the least: the tools button and the spin button, one over the other, and the ground round them. A lesson's or a stage's 92 pt strip leaves 104 on a 393x852 phone, and the dial keeps its place within 3 pt in every mode
export function shotLayout(w: number, h: number, pad: Inset, fs = 1, low = LOW): { view: View; rail: Box; dial: Box; spin: Box; tools: Box; note?: Box } {
  const [t, r, b, l] = [pad.top, pad.right, pad.bottom, pad.left].map(p => Math.max(p, 8));
  if (w > h) { // fit() keeps BAR on the right, for the rail; the larger inset keeps the same on the left
    const view = fit(w, h, { ...pad, left: l + BAR }), top = t + 60, foot = h - b - 44, k = 0.6 * (view.ox - RAIL * view.s - l - BAR); // k = 60% of the ground beside the table
    return { view, rail: { left: w - r - BAR + 4 - k, top: t, width: RAIL_W, height: h - t - b },
      spin: { left: l + 8 + k, top: t, width: 48, height: 48 }, dial: { left: l + 32 - DIAL / 2 + k, top, width: DIAL, height: foot - 12 - top }, tools: { left: l + 4 + k, top: foot, width: 56, height: 44 } };
  }
  // Portrait: the table sits right under the HUD (Jack: no ground between them) and the control row 14 pt under the table,
  // or at the foot of the window when the table is as tall as it can be.
  const fitted = fit(w, h, { ...pad, right: r + RAIL_W + 8 }), view = { ...fitted, oy: t + RAIL * fitted.s };
  const top = t, foot = view.oy + (P.L + RAIL) * view.s, row = Math.min(h - b - BAR, foot + 6); // + 6: the spin button sits 8 down the row
  const rail = { left: w - r - RAIL_W, top, width: RAIL_W, height: foot - top };
  const band = Math.max(44, Math.ceil(32 * Math.min(1.3, fs) + 11)); // the banner's two lines (they grow to 1.3) and its padding and lip
  const room = h - b - foot, k = Math.min(1, (room - ROOM) / 12), gap = 2 + 4 * k, end = 4 + 4 * k; // the ground over the tools button and under the spin button: 6 and 8 with 112 pt or more, 2 and 4 at ROOM (between the two buttons: the rest, 6 to 2)
  if (low && room >= ROOM && room >= gap + band + 46 + end) { // 46 = the dial's touch (44) and what the spin button is taller by under it
    const left = view.ox - RAIL * view.s, width = (P.W + 2 * RAIL) * view.s, spin = h - b - end - 48;
    return { view, rail, note: { left, top: foot + gap, width, height: band }, tools: { left: rail.left, top: foot + gap, width: RAIL_W, height: 44 },
      dial: { left, top: spin + 24 - DIAL / 2, width, height: DIAL }, spin: { left: rail.left + 4, top: spin, width: 48, height: 48 } };
  }
  return { view, rail,
    tools: { left: l, top: row + 10, width: 56, height: 44 }, dial: { left: l + 68, top: row + 32 - DIAL / 2, width: w - r - l - 128, height: DIAL }, spin: { left: w - r - 48, top: row + 8, width: 48, height: 48 } };
}
