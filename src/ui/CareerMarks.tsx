// The Career's marks as images (careerPaths.ts), drawn once per mark, size and colour by Glyph's draw, like the loot
// marks. Decorative: the row or key they sit in carries the name.
import { Image, StyleSheet, View } from 'react-native';
import type { StageType } from '../progress/economy';
import { C, FONT } from '../theme';
import { type Part, STAR, TICK, TYPE_MARKS } from './careerPaths';
import { draw } from './Glyph';
import { Txt } from './slab';

function Pic({ id, parts, size, color }: { id: string; parts: Part[]; size: number; color: string }) {
  const uri = draw(`career ${id} ${size} ${color}`, size, 24, parts.map(([d, w]) => [d, w, color]));
  return uri ? <Image source={{ uri }} style={{ width: size, height: size }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" /> : null;
}
export const TypeMark = ({ type, size, color }: { type: StageType; size: number; color: string }) => <Pic id={type} parts={TYPE_MARKS[type]} size={size} color={color} />;
export const Star = ({ size, color = C.chalk }: { size: number; color?: string }) => <Pic id="star" parts={STAR} size={size} color={color} />;
export const Tick = ({ size, color = C.chalk }: { size: number; color?: string }) => <Pic id="tick" parts={TICK} size={size} color={color} />;
// Three stars, n of them earned: the rest are dim.
export function Stars({ n, size, color = C.chalk }: { n: number; size: number; color?: string }) {
  return (
    <View style={styles.stars} accessible accessibilityRole="text" accessibilityLabel={`${n} of 3 stars`}>
      {[0, 1, 2].map(i => <View key={i} style={{ opacity: i < n ? 1 : 0.25 }}><Star size={size} color={color} /></View>)}
    </View>
  );
}
// A stage's three star lines, a star and its goal each: every goal counts alone (one and three can be done without two), so
// a line never shows more than its own star, bright with a tick when its bit is in bits.
export function StarLines({ goals, bits, row = 17, color = C.chalk }: { goals: readonly string[]; bits: number; row?: number; color?: string }) {
  return (
    <View>
      {goals.map((g, i) => (
        <View key={g} style={[styles.line, { height: row }]} accessible accessibilityRole="text" accessibilityLabel={`Star ${i + 1}: ${g}${bits >> i & 1 ? ', done' : ''}`}>
          <View style={{ opacity: bits >> i & 1 ? 1 : 0.25 }}><Star size={10} color={color} /></View>
          <Txt numberOfLines={1} style={[styles.goal, { color }]}>{g}</Txt>
          {!!(bits >> i & 1) && <Tick size={13} color={color} />}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  stars: { flexDirection: 'row', gap: 1 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  goal: { flex: 1, fontFamily: FONT.bold, fontSize: 12.5, lineHeight: 16 },
});
