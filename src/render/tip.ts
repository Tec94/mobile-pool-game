// The tip and cue angle control: where the tip meets the cue ball (spin) and how far the cue is raised (jump, masse).
// The ring around the cue ball sets the elevation, and a side picture shows the cue tilt. The app and
// scripts/ball-frames.mjs both draw it with the functions below.
import type { Skia, SkCanvas } from '@shopify/react-native-skia';
import { CUE, type Cue, type Shot } from '../physics/engine.ts';
import { BALLS, C } from '../theme.ts';

// x, y = tip offset as a part of the miscue limit (right and up are positive); elev = cue elevation in whole degrees.
export interface Tip { x: number; y: number; elev: number }
export const LEVEL: Tip = { x: 0, y: 0, elev: 0 };
export const MAX_ELEV = 80, NOTCHES = [15, 44, 60];
export const SIDE = { w: 104, h: 84 }; // size of the side picture

// Where the spin sheet (w x h) opens: the first place, left side first (at the middle of a room one sheet wide, as in portrait), that covers none of clear (circles: the
// cue ball first, the ball it is aimed at, a lesson's ring), else the one that covers the fewest, the cue ball as two. area = the room: left, top, right, bottom.
export function sheetSpot(w: number, h: number, [l, t, r, b]: readonly number[], clear: readonly (readonly [number, number, number])[]) {
  const xs = r - l < 1.5 * w ? [(l + r - w) / 2] : [l, r - w], ys = [Math.max(t, (t + b - h) / 2), b - h, t], spots = xs.flatMap(x => ys.map(y => ({ x, y })));
  const hits = (p: { x: number; y: number }) => clear.reduce((n, [x, y, c], i) => n + (Math.hypot(x - Math.max(p.x, Math.min(x, p.x + w)), y - Math.max(p.y, Math.min(y, p.y + h))) < c ? (i ? 1 : 2) : 0), 0);
  return spots.reduce((a, p) => (hits(p) < hits(a) ? p : a));
}

export const shotTip = (t: Tip, cue = CUE) => ({ a: t.x * cue.tipLimit, b: t.y * cue.tipLimit, elev: t.elev * Math.PI / 180 });
export const tipOf = (s: Shot, cue: Cue): Tip => ({ x: s.a / cue.tipLimit, y: s.b / cue.tipLimit, elev: Math.round((s.elev ?? 0) * 180 / Math.PI) }); // the way back, for a stroke taken back
export const zone = (e: number) => (e >= 60 ? 'Massé' : e >= 44 ? 'Hop fades' : e >= 15 ? 'Jump' : 'Level');
export const zoneLabel = (t: Tip) => { const z = zone(t.elev); return z === 'Level' ? 'Level cue' : z === 'Jump' ? 'Jump zone' : z === 'Massé' ? (t.x ? 'Massé zone' : 'Massé: move the dot to one side') : z; };
export function spinLabel(t: Tip) {
  const m = Math.hypot(t.x, t.y); if (m < 0.01) return 'Centre ball. No spin';
  const v = t.y > 0.15 ? 'top, follows through' : t.y < -0.15 ? 'bottom, draws back' : '', h = t.x > 0.15 ? 'right side' : t.x < -0.15 ? 'left side' : '';
  const s = [v, h].filter(Boolean).join(' with ') || 'slight spin';
  return `${s[0].toUpperCase() + s.slice(1)} · ${Math.round(m * 100)}%`;
}

// Each change gives the new tip and `bump`: true at the moments the hand must feel (the miscue ring, the catch at
// centre ball, a zone edge). low = how far below centre the tip may go, as a part of the limit (the Fallen Star: a half).
export function moveSpin(t: Tip, x: number, y: number, low = 1) {
  const m = Math.hypot(x, y), was = t.x !== 0 || t.y !== 0, atLimit = Math.hypot(t.x, t.y) > 0.999; let bump = false;
  if (m > 1) { x /= m; y /= m; bump = !atLimit; }
  if (y < -low) { bump ||= t.y > -low; y = -low; }
  if (m < 0.12) { x = y = 0; bump = was; }
  return { tip: { ...t, x, y }, bump };
}
export function tapSpin(t: Tip, x: number, y: number, low = 1) {
  for (const [mx, my] of [[0.7, 0], [-0.7, 0], [0, 0.7], [0, -0.7 * low]]) if (Math.hypot(x - mx, y - my) < 0.18) { x = mx; y = my; }
  return moveSpin(t, x, y, low);
}
export function moveElev(t: Tip, e: number) {
  const elev = Math.round(Math.min(MAX_ELEV, Math.max(0, e)));
  return { tip: { ...t, elev }, bump: NOTCHES.some(n => (t.elev < n) !== (elev < n)) };
}

// Geometry of the control in a square of side D. The numbers are the approved prototype's, on its 214 unit grid:
// ring radius 92 (94 there, which clipped the bead), the ball inside 70% of the square, the dot travels 73% of the ball's radius (the miscue limit).
const U = 214, RING = 92, PAD = 0.35, REACH = 0.73, ang = (deg: number) => 180 + deg * 1.5; // 0 degrees at 9 o'clock, clockwise
export const padReach = (D: number) => PAD * D * REACH; // screen units of dot travel from centre to the miscue ring
// [degrees of elevation under the point, distance from the centre on the 214 grid]
export function ringAt(px: number, py: number, D: number) {
  const x = px / D * U - U / 2, y = py / D * U - U / 2; let a = Math.atan2(y, x) * 180 / Math.PI; if (a < 90) a += 360;
  return [(a - 180) / 1.5, Math.hypot(x, y)];
}
// Elevation change between two ringAt readings, by the short way round: a finger that crosses the cut at 6 o'clock
// (a full turn is 240 on this scale) does not throw the cue from level to full masse.
export const ringTurn = (from: number, to: number) => ((to - from + 360) % 240) - 120;
export function grab(px: number, py: number, D: number): 'ring' | 'pad' | null {
  const [deg, d] = ringAt(px, py, D);
  return d < PAD * U ? 'pad' : d >= 78 && deg >= -12 && deg <= 92 ? 'ring' : null;
}

const fill = (api: typeof Skia, hex: string, a = 1) => { const p = api.Paint(); p.setAntiAlias(true); p.setColor(api.Color(hex)); p.setAlphaf(a); return p; };
const line = (api: typeof Skia, hex: string, w: number, a = 1) => { const p = fill(api, hex, a); p.setStyle(1); p.setStrokeWidth(w); p.setStrokeCap(1); return p; }; // stroke, round cap
// The cue ball with the tip dot on it, radius r at (cx, cy). The same picture is the spin button in the control bar.
// low < 1: the pad is cut by a flat line that far below centre, and the lower mark sits inside it.
export function drawTipBall(api: typeof Skia, canvas: SkCanvas, cx: number, cy: number, r: number, t: Tip, marks = false, low = 1) {
  const ball = api.Paint(); ball.setAntiAlias(true);
  ball.setShader(api.Shader.MakeRadialGradient({ x: cx - 0.3 * r, y: cy - 0.4 * r }, 1.5 * r, [api.Color(C.white), api.Color('#BFC4BC')], [0, 1], 0)); // 0 = TileMode.Clamp
  canvas.drawCircle(cx, cy, r, ball);
  if (marks) { // the miscue ring and the four 70% marks
    canvas.drawCircle(cx, cy, REACH * r + 0.1 * r, line(api, C.ink, 1, 0.3));
    for (const [mx, my] of [[0.7, 0], [-0.7, 0], [0, 0.7], [0, -0.7 * low]]) canvas.drawCircle(cx + mx * REACH * r, cy - my * REACH * r, 3, fill(api, C.ink, 0.3));
    if (low < 1) { const y = cy + low * REACH * r + 0.1 * r, half = Math.sqrt(Math.max(0, (REACH * r + 0.1 * r) ** 2 - (y - cy) ** 2)); canvas.drawLine(cx - half, y, cx + half, y, line(api, C.ink, 1.5, 0.45)); }
  }
  canvas.drawCircle(cx + t.x * REACH * r, cy - t.y * REACH * r, marks ? 11 : Math.max(4, 0.21 * r), fill(api, BALLS[2]));
}
// Zone colours for the blended ring: level, jump, hop fades, massé. Each one blends into the next over BLEND degrees.
export const ZONE_HUES = [C.chalk, BALLS[1], BALLS[3], BALLS[4]], BLEND = 4;
// The whole control in a square of side D: the elevation ring with the bead, and the cue ball inside. The ring is one
// stroke with flat ends, so no zone overlaps the next. It is bright from level up to the bead.
// blend = the four zones in their own colours, blended at the edges; false = one colour, the player learns the angles.
export function drawTip(api: typeof Skia, canvas: SkCanvas, D: number, t: Tip, blend = true, low = 1) {
  const k = D / U, c = D / 2, r = RING * k, oval = api.XYWHRect(c - r, c - r, 2 * r, 2 * r), a = ang(t.elev) * Math.PI / 180;
  const arc = (to: number, alpha: number) => {
    const p = line(api, C.chalk, 9 * k, alpha); p.setStrokeCap(0); // butt
    if (blend) {
      const edges = [0, ...NOTCHES, MAX_ELEV], stops: number[] = [], hues: string[] = [];
      ZONE_HUES.forEach((h, i) => { for (const e of [edges[i] + (i ? BLEND : 0), edges[i + 1] - (i < 3 ? BLEND : 0)]) { stops.push(e / MAX_ELEV); hues.push(h); } });
      p.setShader(api.Shader.MakeSweepGradient(c, c, hues.map(h => api.Color(h)), stops, 0, null, 0, ang(0), ang(MAX_ELEV))); // 0 = TileMode.Clamp
    }
    if (to > 0) canvas.drawArc(oval, ang(0), to * 1.5, false, p);
  };
  arc(MAX_ELEV, blend ? 0.55 : 0.22);
  arc(t.elev, 1);
  drawTipBall(api, canvas, c, c, PAD * D, t, true, low);
  const bx = c + r * Math.cos(a), by = c + r * Math.sin(a);
  canvas.drawCircle(bx, by, 12 * k, fill(api, C.ink)); canvas.drawCircle(bx, by, 12 * k, line(api, C.chalk, 4 * k));
}
// Side view: the cue ball on the cloth and the cue at its real tilt. The cue is 62 pt long, shorter where that keeps
// its butt 4 pt inside the picture (raised, the sheet's top edge would cut it flat).
export function drawSide(api: typeof Skia, canvas: SkCanvas, elev: number, felt: string) {
  const e = elev * Math.PI / 180, ux = -Math.cos(e), uy = -Math.sin(e), px = 72 + ux * 13, py = 58 + uy * 13, len = Math.min(62, (px - 4) / -ux, (py - 4) / -uy);
  canvas.drawRect(api.XYWHRect(0, 70, SIDE.w, 14), fill(api, felt));
  canvas.drawOval(api.XYWHRect(63, 67.5, 22, 5), fill(api, C.shade, 0.5));
  canvas.drawCircle(72, 58, 12, fill(api, C.white));
  canvas.drawLine(px, py, px + ux * len, py + uy * len, line(api, C.frame, 5));
  canvas.drawLine(px, py, px + ux * 4, py + uy * 4, line(api, C.accent, 5)); // the chalked tip
}
