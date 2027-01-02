// The table and where it sits on the screen. The app and scripts/ball-frames.mjs both draw it with drawTable.
import type { Skia, SkCanvas, SkFont } from '@shopify/react-native-skia';
import { HOLES, P, POCKET } from '../physics/engine.ts';
import { C, CLOTHS } from '../theme.ts';

export const RAIL = 0.14; // m from the cushion nose to the outside of the frame; the WPA pockets sit up to 0.125 m into it

// Table metres -> screen. s = screen units per metre, (ox, oy) = the screen point of the playing field's top-left corner.
export interface View { land: boolean; s: number; ox: number; oy: number; dpr?: number; calm?: boolean } // calm = reduced motion

export interface Inset { top: number; right: number; bottom: number; left: number }
export const BAR = 64; // screen units kept for the controls: under the table in portrait, beside it in landscape, where a phone has room to spare
const EDGE = 8; // screen units of ground kept around the table where the safe area gives less: the frame never meets the glass

// The largest table that fits the window inside the safe area (notch, home indicator) and beside the controls, centred
// in that room. Portrait stands the table up with the head string at the bottom.
export function fit(w: number, h: number, pad: Inset = { top: 0, right: 0, bottom: 0, left: 0 }): View {
  const land = w > h, tw = (land ? P.L : P.W) + 2 * RAIL, th = (land ? P.W : P.L) + 2 * RAIL;
  const [t, r, b, l] = [pad.top, pad.right, pad.bottom, pad.left].map(p => Math.max(p, EDGE));
  const aw = w - l - r - (land ? BAR : 0), ah = h - t - b - (land ? 0 : BAR), s = Math.min(aw / tw, ah / th);
  return { land, s, ox: l + (aw - tw * s) / 2 + RAIL * s, oy: t + (ah - th * s) / 2 + RAIL * s };
}
export const toScreen = (v: View, x: number, y: number) => (v.land ? { x: v.ox + x * v.s, y: v.oy + (P.W - y) * v.s } : { x: v.ox + (P.W - y) * v.s, y: v.oy + (P.L - x) * v.s });
export const toTable = (v: View, px: number, py: number) => (v.land ? { x: (px - v.ox) / v.s, y: P.W - (py - v.oy) / v.s } : { x: P.L - (py - v.oy) / v.s, y: P.W - (px - v.ox) / v.s });
// A screen point is on the table: the cloth, the cushions or the frame. Touches beside it belong to no control.
export const onTable = (v: View, px: number, py: number) => { const p = toTable(v, px, py); return p.x >= -RAIL && p.x <= P.L + RAIL && p.y >= -RAIL && p.y <= P.W + RAIL; };

// The six cushions as polygons in table metres, cut at the WPA facing angles (the same numbers as SEGS in the engine),
// numbered round the table as the bank cushions are (nose in src/rules/rules.ts): the y = 0 rail's head half (0) and
// foot half (1), the foot rail (2), the y = W rail's foot half (3) and head half (4), the head rail (5).
export function cushions() {
  const { L, W } = P, { cc, sc, deep, ca, sa } = POCKET, cj = deep / Math.tan(ca), sj = deep * Math.tan(sa), same = (q: number) => q;
  const end = (X: (x: number) => number) => [[X(-deep), cc - cj], [X(0), cc], [X(0), W - cc], [X(-deep), W - cc + cj]];
  const side = (X: (x: number) => number, Y: (y: number) => number) => [[X(cc - cj), Y(-deep)], [X(cc), Y(0)], [X(L / 2 - sc), Y(0)], [X(L / 2 - sc + sj), Y(-deep)]];
  return [side(same, same), side(x => L - x, same), end(x => L - x), side(x => L - x, y => W - y), side(same, y => W - y), end(same)];
}

// Quiet Slate table, drawn in table metres under one transform so landscape and portrait share every line below.
// Line weights and dot sizes are the approved prototype's, scaled to a real table.
export function drawTable(api: typeof Skia, canvas: SkCanvas, v: View, cloth = CLOTHS[0]) {
  const { L, W } = P, { deep } = POCKET;
  const paint = (hex: string, a = 1, w = 0) => { const p = api.Paint(); p.setAntiAlias(true); p.setColor(api.Color(hex)); p.setAlphaf(a); if (w) { p.setStyle(1); p.setStrokeWidth(w); } return p; }; // 1 = PaintStyle.Stroke
  const frame = api.RRectXY(api.XYWHRect(-RAIL, -RAIL, L + 2 * RAIL, W + 2 * RAIL), 0.12, 0.12);
  canvas.save();
  canvas.concat(v.land ? [v.s, 0, v.ox, 0, -v.s, v.oy + W * v.s, 0, 0, 1] : [0, -v.s, v.ox + W * v.s, -v.s, 0, v.oy + L * v.s, 0, 0, 1]);
  canvas.drawRRect(frame, paint(C.frame));
  canvas.drawRect(api.XYWHRect(-deep, -deep, L + 2 * deep, W + 2 * deep), paint(cloth.felt)); // the cloth runs under the cushions and onto the pocket shelves
  const mark = paint(C.chalk, 0.3, Math.max(1 / v.s, 0.0045)); // chalk hairline, never thinner than one screen unit
  canvas.drawLine(L / 4, 0, L / 4, W, mark); // head string
  canvas.drawCircle(0.75 * L, W / 2, 0.01, paint(C.chalk, 0.3)); // foot spot
  // The cushions. The hairline runs along the nose and the facings, where felt meets cushion at 1.37:1.
  const cushion = paint(cloth.cushion);
  for (const pts of cushions()) { const p = api.Path.Polygon(pts.map(([x, y]) => ({ x, y })), false); canvas.drawPath(p, cushion); canvas.drawPath(p, mark); }
  // Sights: three between pockets on every rail, in the middle of the maple.
  const sight = paint(C.sight), d = (RAIL + deep) / 2;
  for (let k = 1; k < 8; k++) if (k !== 4) for (const y of [-d, W + d]) canvas.drawCircle(k * L / 8, y, 0.0095, sight);
  for (let k = 1; k < 4; k++) for (const x of [-d, L + d]) canvas.drawCircle(x, k * W / 4, 0.0095, sight);
  // One faint pool of light over the whole table: a touch of chalk in the middle, falling to shade at the corners.
  const lamp = api.Paint(); lamp.setDither(true);
  lamp.setShader(api.Shader.MakeRadialGradient({ x: L / 2, y: W / 2 }, 1.68, [api.Color('rgba(238,242,234,0.07)'), api.Color('rgba(0,0,0,0.4)')], [0.13, 1], 0)); // 0 = TileMode.Clamp
  canvas.drawRRect(frame, lamp);
  for (const [x, y, r] of HOLES) canvas.drawCircle(x, y, r, paint(C.pocket)); // after the light: a hole stays the darkest thing on the table
  canvas.restore();
}

// The aim guide, in the chalk line of the approved design: the cue ball's path, and a ghost ball where it first
// meets a ball. Each run on the cloth is one path, so the joints of a see-through line do not double up.
// With a raised cue the ball can leave the cloth: a dashed stretch of the line is the ball in the air, a small ring is where it
// lands (`lands`), and a slashed ring in the warning colour is where it leaves the table or falls in a pocket (`lost`).
// `ob` is the path of the ball it meets first, from that ball. `bad` = the rules do not let the cue ball hit that ball
// first: the ghost is a prohibited sign in the warning colour and the ball's path is not drawn, as the shot is a foul.
// `stub` = [from, to]: where the cue ball leaves the ghost ball, only a hint, so it is fainter and fades out.
// x = what a cue's trick adds: fill = the ghost ball is filled in (the Plumb: the cue ball stops there); the
// Optic's mark = [x, y] where the cue ball's roll ends, ring =
// [x, y, radius] how far the first ball hit would run, and note = that distance as text by the ball (with font) when the ring is too wide to draw.
export function drawAim(api: typeof Skia, canvas: SkCanvas, v: View, path: number[][], ghost?: number[] | null, lands: number[][] = [], lost = false, ob: number[][] = [], bad = false, stub: number[][] = [], x: { fill?: boolean; mark?: number[] | null; ring?: number[] | null; note?: string; font?: SkFont | null; gold?: boolean } = {}) {
  const r = P.R * v.s, p = api.Paint(); p.setAntiAlias(true); p.setColor(api.Color(x.gold ? C.gold : C.chalk)); p.setStyle(1); p.setStrokeCap(1); p.setStrokeJoin(1); // gold = the Seer's eye says this shot pots; stroke, round, round
  p.setAlphaf(0.92); p.setStrokeWidth(0.19 * r);
  const dash = p.copy(); dash.setPathEffect(api.PathEffect.MakeDash([0.5 * r, 0.7 * r], 0)); // the ball in the air; round caps make the dashes about as long as the gaps
  let run: number[][] = [], up = false; // up = the run is in the air
  const end = (f = p) => { // a point under 1 px from the last one kept is left out (a slow pull's path has a point every mm), the last one never
    if (run.length > 1) { const pts = run.map(([x, y]) => toScreen(v, x, y)), kept = [pts[0]]; for (let i = 1; i < pts.length; i++) { const q = kept[kept.length - 1]; if (i === pts.length - 1 || Math.hypot(pts[i].x - q.x, pts[i].y - q.y) >= 1) kept.push(pts[i]); } canvas.drawPath(api.Path.Polygon(kept, false), f); }
    run = [];
  };
  for (const q of path) { const a = (q[2] || 0) > 0.05 * P.R; if (a !== up && run.length) { const last = run[run.length - 1]; end(up ? dash : p); run = [last]; } up = a; run.push(q); } // the next run starts where this one ends: one unbroken line
  end(up ? dash : p);
  if (!bad) { run = ob; end(); }
  if (!bad && stub.length > 1) {
    const a = toScreen(v, stub[0][0], stub[0][1]), b = toScreen(v, stub[1][0], stub[1][1]), f = api.Paint(); f.setAntiAlias(true); f.setStyle(1); f.setStrokeCap(1); f.setStrokeWidth(0.16 * r);
    f.setShader(api.Shader.MakeLinearGradient(a, b, [api.Color('rgba(238,242,234,0.6)'), api.Color('rgba(238,242,234,0)')], null, 0)); // chalk, 0 = TileMode.Clamp
    canvas.drawLine(a.x, a.y, b.x, b.y, f);
  }
  p.setAlphaf(0.9); p.setStrokeWidth(0.16 * r);
  for (const [x, y] of lands) { const g = toScreen(v, x, y); canvas.drawCircle(g.x, g.y, 0.7 * r, p); }
  if (ghost) {
    const g = toScreen(v, ghost[0], ghost[1]), d = 0.92 * r * Math.SQRT1_2;
    if (bad) { p.setColor(api.Color(C.warn)); p.setAlphaf(1); p.setStrokeWidth(0.22 * r); canvas.drawLine(g.x - d, g.y - d, g.x + d, g.y + d, p); } // the slash of the sign
    canvas.drawCircle(g.x, g.y, 0.92 * r, p);
    if (x.fill && !bad) { p.setStyle(0); p.setAlphaf(0.75); canvas.drawCircle(g.x, g.y, 0.92 * r, p); p.setStyle(1); p.setAlphaf(0.9); } // 0 = PaintStyle.Fill
  }
  if (x.mark) { const g = toScreen(v, x.mark[0], x.mark[1]); p.setStyle(0); canvas.drawCircle(g.x, g.y, 0.4 * r, p); p.setStyle(1); } // 0 = PaintStyle.Fill
  if (x.ring) { const g = toScreen(v, x.ring[0], x.ring[1]); p.setAlphaf(0.5); p.setStrokeWidth(0.12 * r); canvas.drawCircle(g.x, g.y, x.ring[2] * v.s, p); p.setAlphaf(0.9); p.setStrokeWidth(0.16 * r); }
  if (x.note && x.font && ghost) { const g = toScreen(v, ghost[0], ghost[1]), f = api.Paint(); f.setAntiAlias(true); f.setColor(api.Color(C.chalk)); canvas.drawText(x.note, g.x + 1.6 * r, g.y - 1.6 * r, f, x.font); }
  if (lost) { const q = path[path.length - 1], g = toScreen(v, q[0], q[1]), d = 0.92 * r * Math.SQRT1_2; p.setColor(api.Color(C.warn)); canvas.drawLine(g.x - d, g.y - d, g.x + d, g.y + d, p); canvas.drawCircle(g.x, g.y, 0.92 * r, p); } // the slash tells it from a landing ring without the colour; the same sign as the wrong-ball ghost on purpose: this shot is a foul
}
