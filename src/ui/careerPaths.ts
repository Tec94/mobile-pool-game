// The Career's own marks, as paths in a 24 x 24 box: [path, stroke width], 0 = filled, all in one colour. The loot kit
// (src/ui/loot/marks.ts) has no star: CareerMarks.tsx draws these through Glyph's draw, and npm run frames draws each once.
import type { StageType } from '../progress/economy.ts';

export type Part = [d: string, stroke: number];
const ring = (x: number, y: number, r: number) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;
export const STAR: Part[] = [['M12 2.6 14.9 8.6 21.4 9.5 16.6 14.1 17.8 20.6 12 17.5 6.2 20.6 7.4 14.1 2.6 9.5 9.1 8.6z', 0]];
export const TICK: Part[] = [['M5 12.6 9.6 17.2 19 7.4', 2.8]];
// A stage's type on its map node: a rack (match), a target (solo), a bolt (arcade), a cue with its loan tag (drill), a
// weight (Getting Weight) and a crown (boss).
export const TYPE_MARKS: Record<StageType, Part[]> = {
  match: [['M5 6.4h14L12 18.6z', 0]],
  solo: [[ring(12, 12, 6.6), 2.6], [ring(12, 12, 2.3), 0]],
  arcade: [['M13.6 3 6.4 13.4h4.4L9.6 21 17.6 10.4h-4.6z', 0]],
  drill: [['M5 19 15.4 6', 2.6], ['M14.8 14.8h4.6v4.6h-4.6z', 1.8]],
  weight: [['M9.2 9.8h5.6L18 20H6z', 0], [ring(12, 6.6, 2.1), 1.8]],
  boss: [['M4 18.4V8l4.4 3.8L12 5.6l3.6 6.2L20 8v10.4z', 0]],
};
