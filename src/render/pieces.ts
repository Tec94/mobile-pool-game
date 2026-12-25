// The Workshop's pieces on the cloth, under the balls. A picture of their own in the app (useGameLoop.ts), drawn again only
// when the table is set, and drawn by scripts/ball-frames.mjs too. Places come in as the table's grid steps (workshop/format.ts).
import type { Skia, SkCanvas } from '@shopify/react-native-skia';
import { P } from '../physics/engine.ts';
import { GRID } from '../rules/rules.ts';
import { C } from '../theme.ts';
import { type Piece, RADIUS } from '../workshop/format.ts';
import { toScreen, type View } from './table.ts';

const ARM = 0.022; // m: half the width of a chevron
// The chevrons on a gate or a ramp, each a line of three points (metres) with its tip in the middle: a ball passes the way they point.
export function chevrons({ at: [a, b] }: Pick<Piece, 'at'>) {
  const [ax, ay, bx, by] = [...a, ...b].map(v => v * GRID), l = Math.hypot(bx - ax, by - ay), ex = (bx - ax) / l, ey = (by - ay) / l, n = Math.max(1, Math.round(l / 0.09));
  return Array.from({ length: n }, (_, i) => { const u = l * (i + 0.5) / n, x = ax + ex * u, y = ay + ey * u; // ahead = the line's right
    return [[x - (ex + ey) * ARM, y - (ey - ex) * ARM], [x + ey * ARM, y - ex * ARM], [x + (ex - ey) * ARM, y + (ey + ex) * ARM]]; });
}

// pick = the piece in hand, with a ring on each point it can be dragged by; bad = the places that make the table one that cannot be played (format.ts faults), ringed in red.
export function drawPieces(api: typeof Skia, canvas: SkCanvas, v: View, pieces: Piece[], pick?: Piece, bad: number[][] = []) {
  const r = P.R * v.s, p = api.Paint(), dpr = v.dpr || 1; p.setAntiAlias(true); p.setStrokeCap(1); p.setStrokeJoin(1); // round, round
  const to = ([x, y]: number[]) => toScreen(v, x * GRID, y * GRID);
  const pen = (hex: string, w: number, a = 1) => { p.setColor(api.Color(hex)); p.setAlphaf(a); p.setStyle(w ? 1 : 0); p.setStrokeWidth(w); return p; }; // w 0 = filled
  const line = (pts: { x: number; y: number }[], hex: string, w: number, a?: number, d = 0) => canvas.drawPath(api.Path.Polygon(pts.map(q => ({ x: q.x + d, y: q.y + d })), false), pen(hex, w, a));
  const ring = (q: number[], rad: number, hex: string, w: number, a?: number) => { const c = to(q); canvas.drawCircle(c.x, c.y, rad, pen(hex, w, a)); };
  const flat = pieces.filter(o => o.k === 'track' || o.k === 'ramp'), solid = pieces.filter(o => !flat.includes(o)); // what lies on the cloth, then what stands on it
  for (const o of [...flat, ...solid]) {
    const pts = o.at.map(to);
    if (o.k === 'track') { line(pts, C.shade, 0.9 * r, 0.55); line(pts, C.chalk, 0.16 * r, 0.7); ring(o.at[0], 1.35 * r, C.chalk, 0.2 * r); ring(o.at[o.at.length - 1], 0.35 * r, C.chalk, 0); } // the open ring takes the ball
    else if (o.k === 'post' || o.k === 'bumper') {
      const rad = RADIUS[o.k] * GRID * v.s, [c] = pts; canvas.drawCircle(c.x + 0.2 * r, c.y + 0.26 * r, rad, pen(C.shade, 0, 0.45));
      canvas.drawCircle(c.x, c.y, rad, pen(C.frame, 0)); if (o.k === 'bumper') { canvas.drawCircle(c.x, c.y, 0.62 * rad, pen(C.ink, 0)); canvas.drawCircle(c.x, c.y, 0.62 * rad, pen(C.chalk, 0.16 * r)); }
    } else { // a wall in maple; a gate thinner, a ramp a chalk lip, both with chevrons
      const w = (o.k === 'wall' ? 0.42 : 0.26) * r;
      if (o.k !== 'ramp') line(pts, C.shade, w, 0.45, 0.16 * r);
      line(pts, o.k === 'ramp' ? C.chalk : C.frame, w, o.k === 'ramp' ? 0.85 : 1);
      if (o.k !== 'wall') for (const c of chevrons(o)) line(c.map(([x, y]) => toScreen(v, x, y)), o.k === 'gate' ? C.frame : C.chalk, Math.max(1.5, 0.2 * r));
    }
  }
  if (pick) for (const q of pick.at) ring(q, Math.max(9, 1.7 * r), C.chalk, Math.max(1.5, 1 / dpr), 0.95);
  for (const q of bad) ring(q, 1.7 * r, C.call, Math.max(2, 0.24 * r));
}
