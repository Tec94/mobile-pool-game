// The strip above the table in a lesson (screens spec, the lesson screen): which lesson and step, the goal, and in the
// guided step the spin and power to use. The pause button comes in as `pause` at the start of the row (top left), and
// other buttons as children at the end.
import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { EdgeInsets } from 'react-native-safe-area-context';
import { type Lesson, SOLO_RUN, type Stage } from '../learn/lessons';
import { BAR } from '../render/table';
import { spinLabel, zoneLabel } from '../render/tip';
import { C, DARK, FONT } from '../theme';
import { Slab } from './slab';

export const LESSON_HUD = 92; // screen units above the table: the step, the goal on up to two lines, one line of help

const STEP: Record<Stage, string> = { watch: 'Watch', guided: 'Guided', solo: 'Solo' };
// A scenario names itself and its tries in head and line. hint = a line more in landscape on the first lesson, whose goal leaves its second line free; a no-break space keeps the room.
export function LessonHud({ lesson, n, stage, run, land, pad, head, line: said, hint, pause, children }: { lesson: Lesson; n: number; stage: Stage; run: number; land: boolean; pad: EdgeInsets; head?: string; line?: string; hint?: string; pause: ReactNode; children?: ReactNode }) {
  const { tip, power } = lesson.ref;
  const line = said ?? (stage === 'guided' ? `${spinLabel(tip)}${tip.elev ? ` · ${zoneLabel(tip)} ${tip.elev}°` : ''} · power about ${Math.round(power * 100)}%`
    : stage === 'solo' ? `${run} of ${SOLO_RUN} in a row. No help with spin and power.` : 'Watch the spin and the power.');
  return (
    <View style={[styles.hud, { top: pad.top + 4, left: Math.max(pad.left, 8), right: Math.max(pad.right, 8) + (land ? BAR : 0) }]}>
      <View style={styles.key}>{pause}</View>
      {/* a slab, as a stage's banner: the cue lies under the strip when it points down the table */}
      <View style={styles.slab} accessible accessibilityLiveRegion="polite"><Slab paint={DARK} lip={3} radius={3} style={{ flex: 1 }} face={styles.text}>
        <Text maxFontSizeMultiplier={1.1} numberOfLines={1} style={styles.eyebrow}>{head ?? `Lesson ${n + 1} · ${STEP[stage]}`}</Text>
        <Text maxFontSizeMultiplier={1.1} numberOfLines={2} style={styles.say}>{lesson.say}</Text>
        <Text maxFontSizeMultiplier={1.1} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={styles.line}>{line}</Text>
        {!!hint && <Text maxFontSizeMultiplier={1.1} numberOfLines={1} style={styles.line}>{hint}</Text>}
      </Slab></View>
      {!!children && <View style={styles.key}>{children}</View>}
    </View>
  );
}

const styles = StyleSheet.create({
  hud: { position: 'absolute', flexDirection: 'row', alignItems: 'center', gap: 8, height: LESSON_HUD - 8 },
  // A button of the strip is as tall as in a match (a plate, 44), at the top of the strip, where the pause button of a match
  // is. The box has a height of its own: on a phone a slab laid straight in the strip grows to the height of the strip
  // (Yoga's legacy stretch).
  key: { height: 44, flexDirection: 'row', alignSelf: 'flex-start' },
  slab: { flex: 1, height: LESSON_HUD - 8 },
  text: { gap: 2, justifyContent: 'center', paddingHorizontal: 12 }, // three rows and two lines of goal are 80 of the face's 81 pt at the largest text: no padding above and below
  eyebrow: { color: C.chalk + 'B3', fontFamily: FONT.bold, fontSize: 11, lineHeight: 14, letterSpacing: 0.9, textTransform: 'uppercase' },
  say: { color: C.chalk, fontFamily: FONT.display, fontSize: 16, lineHeight: 19 },
  line: { color: C.chalk, fontFamily: FONT.semi, fontSize: 13, lineHeight: 17 },
});
