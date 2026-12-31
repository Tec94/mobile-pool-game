// A small table drawn with plain Views (no Skia: a screen can hold 20 of them), in the engine's table frame (metres,
// P.L x P.W, as Lesson.cue / balls / Goal.zone). The tile around it carries the name, so it hides from screen readers.
import { View } from 'react-native';
import { type Lesson, litCushions } from '../learn/lessons';
import { nose } from '../rules/rules';
import { HOLES, P, rack } from '../physics/engine';
import { BALLS, C, CLOTHS } from '../theme';
import { GRID } from '../rules/rules';
import { type Piece, RADIUS, type Table as Bench } from '../workshop/format';
import { breaking, open } from '../workshop/sandbox';
import { miniH } from './stage';
export { miniH };

export interface Table { cue?: [number, number]; balls?: [number, number, number][]; packed?: boolean; ring?: number; rings?: boolean; lit?: number[]; zone?: [number, number, number]; pieces?: Piece[] }

// ring = the called pocket (index into HOLES, as Goal.pocket); rings = every pocket asks for a call; lit = cushion ids 0..5 as nose(k).
// packed = the balls touch (a rack): drawn bigger than true size, they would overlap into a blob, so they spread out
// from their middle to keep a hairline between them.
export function MiniTable({ width: w, cue, balls = [], packed, ring, rings, lit = [], zone, pieces = [], cloth = 0 }: Table & { width: number; cloth?: number }) {
  const f = Math.max(4, w * 0.06), iw = w - 2 * f, s = iw / P.L, r = Math.max(2.5, Math.min(w * 0.022, packed ? Math.max(P.R * s, w * 0.016) : P.R * s)), pr = r * 1.3;
  if (packed && balls.length) balls = spread(balls, (r + 0.6) / (P.R * s));
  const disc = (x: number, y: number, d: number) => ({ position: 'absolute' as const, left: f + x * s - d / 2, top: f + y * s - d / 2, width: d, height: d, borderRadius: d / 2 });
  // A line between two places (px in the picture), th thick.
  const line = (key: string, [ax, ay]: number[], [bx, by]: number[], th: number, backgroundColor: string) => { const l = Math.hypot(bx - ax, by - ay); return <View key={key} style={{ position: 'absolute', left: (ax + bx) / 2 - l / 2, top: (ay + by) / 2 - th / 2, width: l, height: th, borderRadius: th / 2, backgroundColor, transform: [{ rotate: `${Math.atan2(by - ay, bx - ax)}rad` }] }} />; };
  return (
    <View style={{ width: w, height: miniH(w), backgroundColor: C.frame, borderRadius: 6 }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <View style={{ position: 'absolute', left: f, top: f, width: iw, height: iw / 2, backgroundColor: CLOTHS[cloth]?.felt ?? CLOTHS[0].felt, borderRadius: 2 }} />
      {lit.map(k => {
        const [x0, y0, x1, y1] = nose(k), across = x0 === x1, t = 3;
        return <View key={k} style={{ position: 'absolute', backgroundColor: C.chalk, boxShadow: '0 0 6px #fff9',
          left: f + (across ? (x0 ? iw - t : 0) : Math.min(x0, x1) * s), top: f + (across ? Math.min(y0, y1) * s : (y0 ? iw / 2 - t : 0)),
          width: across ? t : Math.abs(x1 - x0) * s, height: across ? Math.abs(y1 - y0) * s : t }} />;
      })}
      {HOLES.map(([x, y], i) => {
        // the hole sits in the rail: draw it on the felt corner / side point, as the table reads at this size
        const hx = Math.min(P.L, Math.max(0, x)), hy = Math.min(P.W, Math.max(0, y)), on = ring === i;
        return <View key={i} style={[disc(hx, hy, 2 * pr), { backgroundColor: C.pocket }, (on || rings) && { outlineColor: on ? C.call : C.chalk, outlineWidth: on ? 2 : 1.5, outlineOffset: 1, outlineStyle: 'solid' }]} />;
      })}
      {zone && <View style={[disc(zone[0], zone[1], 2 * zone[2] * s), { borderWidth: 1.5, borderColor: C.chalk, opacity: 0.8 }]} />}
      {pieces.map(({ k, at }, i) => { // a Workshop table's: a gate and a ramp have a tick on the side a ball goes to
        const pts = at.map(([x, y]) => [f + x * GRID * s, f + (P.W - y * GRID) * s]), [a, b] = pts, th = Math.max(1.5, r * 0.8), hue = k === 'track' || k === 'ramp' ? C.chalk : C.frame;
        if (k === 'post' || k === 'bumper') { const d = Math.max(4, 2 * RADIUS[k] * GRID * s); return <View key={`p${i}`} style={[disc(at[0][0] * GRID, P.W - at[0][1] * GRID, d), { backgroundColor: hue }, k === 'bumper' && { borderWidth: 1, borderColor: C.chalk }]} />; }
        const l = Math.hypot(b[0] - a[0], b[1] - a[1]), mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], to = [mid[0] - (b[1] - a[1]) / l * 2.4 * r, mid[1] + (b[0] - a[0]) / l * 2.4 * r];
        return <View key={`p${i}`} style={{ position: 'absolute' }}>{pts.slice(1).map((q, j) => line(`${j}`, pts[j], q, k === 'wall' ? th : th * 0.6, hue))}{(k === 'gate' || k === 'ramp') && line('way', mid, to, th * 0.6, hue)}</View>;
      })}
      {balls.map(([n, x, y]) => (
        <View key={n} style={[disc(x, y, 2 * r), { backgroundColor: n > 8 ? C.white : BALLS[(n - 1) % 8], overflow: 'hidden', boxShadow: '1px 1px 0 #0007', justifyContent: 'center' }]}>
          {n > 8 && <View style={{ height: r, backgroundColor: BALLS[(n - 1) % 8] }} />}
        </View>
      ))}
      {cue && <View style={[disc(cue[0], cue[1], 2 * r), { backgroundColor: C.white, boxShadow: '1px 1px 0 #0007' }]} />}
    </View>
  );
}

// The balls moved out from their middle by k (k <= 1: as they are).
function spread(balls: [number, number, number][], k: number): [number, number, number][] {
  if (k <= 1) return balls;
  const mx = balls.reduce((a, b) => a + b[1], 0) / balls.length, my = balls.reduce((a, b) => a + b[2], 0) / balls.length;
  return balls.map(([n, x, y]) => [n, mx + (x - mx) * k, my + (y - my) * k]);
}

// A lesson's or a scenario's table: its pocket, its target ring, and the lit cushions of a bank table.
export const tableOf = (l: Lesson): Table => ({ cue: l.cue, balls: l.balls, ring: l.goal.pocket, zone: l.goal.zone, lit: litCushions(l) ?? undefined });
// A Workshop table. The small table is drawn with y down, the table in play with y up: turned over, so it is the picture the player set up.
export const benchOf = (t: Bench): Table => { const [cue, ...balls] = t.balls.map(([id, x, y]) => [id, x * GRID, P.W - y * GRID] as [number, number, number]); return { cue: [cue[1], cue[2]], balls, packed: breaking(open(t)), pieces: t.pieces }; };
// The break: the real rack and the cue ball on the head spot.
export const rackOf = (game: 8 | 9): Table => ({ cue: [P.L / 4, P.W / 2], balls: rack(game), packed: true });

// Where a lesson hits the cue ball: a white disc with a red dot at the tip (x right, y up, -1..1 to 36% of the size).
export function SpinDot({ tip, size }: { tip: { x: number; y: number }; size: number }) {
  const d = size * 0.26;
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: C.white, boxShadow: '2px 2px 0 #0006' }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <View style={{ position: 'absolute', width: d, height: d, borderRadius: d / 2, backgroundColor: C.call, left: size * (0.5 + tip.x * 0.36) - d / 2, top: size * (0.5 - tip.y * 0.36) - d / 2 }} />
    </View>
  );
}
