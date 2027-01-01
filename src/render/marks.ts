// What the rules ask the player to see on the table: the cue ball in hand and where it may go, and the called pocket.
// Drawn under the balls. The app and scripts/ball-frames.mjs both use it.
import type { Skia, SkCanvas, SkFont } from '@shopify/react-native-skia';
import type { Mark } from '../career/run.ts';
import { HOLES, P } from '../physics/engine.ts';
import { C } from '../theme.ts';
import { toScreen, type View } from './table.ts';

// hand = the cue ball at (x, y) may be dragged ('kitchen' = only above the head string); call = the called pocket,
// -1 none; ask = a pocket must be called before the shot; ms = a clock for the pulse and the settle; at = when on that clock the
// player called the pocket (none = long ago); zone = a lesson's ring [x, y, r] in metres, where the cue ball must stop;
// pulse = draw the ring that grows out of the cue ball in hand (false: the app draws it on the UI thread).
// stage = a solo run's marks (src/career/run.ts): a pocket mark is drawn (lit: the called pocket's ring in gold, at rest;
// closed: a chalk cross over the hole; label: its text by the pocket, with font; side: a ring at the hole's edge in that
// side's colour, outside the call rings, the player's wider than the opponent's so both show in one pocket), a gate (two
// gold posts and a line) and a ring (Hot Felt's zones: the lesson ring in gold or red). A rect is not drawn yet; a hazard
// ball is (balls.ts drawBalls).
// mine = the balls the player may hit first once the groups are set, each with an arc: a stripe can roll to look white or solid;
// balls = every ball on the table, which an arc keeps clear of (sides).
export interface Marks { hand: false | 'any' | 'kitchen'; x: number; y: number; call: number; ask: boolean; ms: number; at?: number; zone?: number[] | null; pulse?: boolean; stage?: Mark[]; font?: SkFont | null; mine?: { x: number; y: number }[]; balls?: { x: number; y: number }[] }
const SIDE = [C.accent, C.gold]; // the player's colour (the blue of its cue ball in hand), the opponent's (gold: clear on the hole, apart from the chalk and red call rings)
export const SETTLE = 240; // ms the called pocket takes to close its ring: the frame loop redraws the marks that long
// Where the arc of a ball at c starts, in degrees on the screen: below it, or when a ball lies there above it, then left, then right; with no free side below and above, so what shows of them still marks it. on = the balls, r = their radius, all in screen units.
export const sides = (c: { x: number; y: number }, on: { x: number; y: number }[], r: number) => {
  const free = (from: number) => [0, 40, 80].every(d => { const a = (from + d) * Math.PI / 180; return on.every(q => Math.hypot(c.x + 1.5 * r * Math.cos(a) - q.x, c.y + 1.5 * r * Math.sin(a) - q.y) > r); });
  const at = [50, 230, 140, 320].find(free);
  return at === undefined ? [50, 230] : [at];
};
export function drawMarks(api: typeof Skia, canvas: SkCanvas, v: View, m: Marks) {
  const r = P.R * v.s, p = api.Paint(); p.setAntiAlias(true);
  const ring = (x: number, y: number, rad: number, hex: string, a: number, w: number) => { p.setStyle(1); p.setColor(api.Color(hex)); p.setAlphaf(a); p.setStrokeWidth(w); canvas.drawCircle(x, y, rad, p); }; // 1 = PaintStyle.Stroke
  // A ring the cue ball stops in: a lesson's (chalk) or a stage's (gold or red), lit faintly inside.
  const zone = ([x, y, rad]: number[], hex: string) => { const c = toScreen(v, x, y); p.setStyle(0); p.setColor(api.Color(hex)); p.setAlphaf(0.1); canvas.drawCircle(c.x, c.y, rad * v.s, p); ring(c.x, c.y, rad * v.s, hex, 0.8, 2); };
  if (m.zone) zone(m.zone, C.chalk);
  for (const k of m.stage ?? []) if (k.t === 'ring') zone(k.at, k.tone === 'gold' ? C.gold : C.warn);
  const on = m.mine?.length ? (m.balls ?? []).map(b => toScreen(v, b.x, b.y)) : [];
  for (const b of m.mine ?? []) { // an arc, not a ring: a ring is a ghost ball, a landing or the ball in hand
    const c = toScreen(v, b.x, b.y), R = 1.5 * r; p.setStyle(1); p.setStrokeCap(1); p.setColor(api.Color(C.chalk)); p.setAlphaf(0.8); p.setStrokeWidth(Math.max(1, 0.2 * r));
    for (const from of sides(c, on, r)) canvas.drawArc(api.XYWHRect(c.x - R, c.y - R, 2 * R, 2 * R), from, 80, false, p);
  }
  if (m.hand === 'kitchen') { // the cue ball may only go above the head string: light that part of the cloth and the line
    const a = toScreen(v, 0, 0), b = toScreen(v, P.L / 4, P.W), h = toScreen(v, P.L / 4, 0);
    p.setStyle(0); p.setColor(api.Color(C.chalk)); p.setAlphaf(0.08);
    canvas.drawRect(api.XYWHRect(Math.min(a.x, b.x), Math.min(a.y, b.y), Math.abs(b.x - a.x), Math.abs(b.y - a.y)), p);
    p.setStyle(1); p.setAlphaf(0.7); p.setStrokeWidth(Math.max(1, 0.12 * r)); canvas.drawLine(h.x, h.y, b.x, b.y, p);
  }
  if (m.hand) { // a steady ring says "this ball moves"; a second ring grows out of it and fades, unless motion is reduced
    const c = toScreen(v, m.x, m.y), t = (m.ms % 1400) / 1400, e = 1 - (1 - t) ** 3;
    ring(c.x, c.y, 1.7 * r, C.accent, 0.95, Math.max(1.5, 0.22 * r));
    if (!v.calm && m.pulse !== false) ring(c.x, c.y, (1.7 + 1.6 * e) * r, C.accent, 0.7 * (1 - t), Math.max(1, 0.16 * r));
  }
  // The called pocket's light and ring (below), in hex, e of the way through its settle.
  const lit = (k: number, hex: string, e: number) => {
    const [x, y, rad] = HOLES[k], c = toScreen(v, x, y), R = rad * v.s, r = (0.86 - 0.22 * e) * R;
    const g = api.Paint(); g.setAntiAlias(true); g.setAlphaf(e); // the light: a tight halo on the ring, gone well inside it and before the rim, so the hole keeps its black centre and edge
    g.setShader(api.Shader.MakeRadialGradient(c, R, [hex + '00', hex + '80', hex + '00'].map(h => api.Color(h)), [0.4, 0.64, 0.9], 0)); canvas.drawCircle(c.x, c.y, R, g); // 0 = TileMode.Clamp
    p.setStyle(1); p.setStrokeCap(1); p.setColor(api.Color(hex)); p.setAlphaf(1); p.setStrokeWidth(0.24 * R); // 1 = PaintStyle.Stroke, StrokeCap.Round
    if (e >= 1) canvas.drawCircle(c.x, c.y, r, p);
    else { const box = api.XYWHRect(c.x - r, c.y - r, 2 * r, 2 * r); for (let i = 0; i < 3; i++) canvas.drawArc(box, 120 * i + 90 * e, 76 + 44 * e, false, p); }
  };
  for (const k of m.stage ?? []) {
    if (k.t === 'gate') { // two posts and the line between them, flat on the cloth: the cue ball goes through it
      const a = toScreen(v, ...k.a), b = toScreen(v, ...k.b);
      p.setStyle(1); p.setStrokeCap(1); p.setColor(api.Color(C.gold)); p.setAlphaf(0.75); p.setStrokeWidth(Math.max(1, 0.14 * r)); canvas.drawLine(a.x, a.y, b.x, b.y, p);
      p.setStyle(0); p.setAlphaf(1); for (const c of [a, b]) canvas.drawCircle(c.x, c.y, 0.4 * r, p);
      continue;
    }
    if (k.t !== 'pocket') continue;
    const [x, y, rad] = HOLES[k.pocket], c = toScreen(v, x, y), R = rad * v.s, d = 0.4 * R;
    if (k.lit) lit(k.pocket, C.gold, 1);
    if (k.side !== undefined) ring(c.x, c.y, (k.side ? 0.78 : 0.92) * R, SIDE[k.side], 1, 0.12 * R);
    if (k.closed) { p.setStyle(1); p.setStrokeCap(1); p.setColor(api.Color(C.chalk)); p.setAlphaf(0.8); p.setStrokeWidth(0.17 * R); canvas.drawLine(c.x - d, c.y - d, c.x + d, c.y + d, p); canvas.drawLine(c.x - d, c.y + d, c.x + d, c.y - d, p); }
    if (k.label && m.font) { const f = api.Paint(); f.setAntiAlias(true); f.setColor(api.Color(C.chalk)); canvas.drawText(k.label, c.x + 1.2 * R, c.y + 1.2 * R, f, m.font); }
  }
  // The pockets, all inside the black of the hole. A call is asked: a still chalk ring in every pocket. The called (or a
  // lesson's marked) pocket: three red arcs close into a red ring round a chalk dot, lit from behind, over SETTLE ms from m.at;
  // at rest it is a still picture. The other rings fall back while one is called.
  if (m.call < 0 && !m.ask) return;
  const e = v.calm ? 1 : 1 - (1 - Math.min(1, Math.max(0, (m.ms - (m.at ?? 0)) / SETTLE))) ** 4; // a strong ease-out
  p.setStyle(1); p.setStrokeCap(1); // 1 = StrokeCap.Round
  HOLES.forEach(([x, y, rad], k) => {
    if (k !== m.call && !m.ask) return;
    const c = toScreen(v, x, y), R = rad * v.s;
    if (k === m.call) { // the chalk dot tells the called pocket without the red, which a colour-blind player sees as the chalk of the others
      lit(k, C.call, e); p.setStyle(0); p.setColor(api.Color(C.chalk)); p.setAlphaf(e); canvas.drawCircle(c.x, c.y, 0.2 * R, p); p.setStyle(1); return; // 0 = PaintStyle.Fill, 1 = Stroke
    }
    p.setColor(api.Color(C.chalk)); p.setAlphaf(m.call < 0 ? 1 : 1 - 0.6 * e); p.setStrokeWidth(0.17 * R); // the others fall back to 40%: 3.5:1 on the hole
    canvas.drawCircle(c.x, c.y, 0.64 * R, p);
  });
}
