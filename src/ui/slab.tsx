// The hand design's pieces: a slab is a flat face on a solid lip of a darker colour (no border, no blur shadow). A press
// moves the face down onto the lip, at once: no scale, no fade. Keys, chips, tiles and panels are slabs.
import * as Haptics from 'expo-haptics';
import { type ComponentRef, type ReactNode, useLayoutEffect, useRef } from 'react';
import { PixelRatio, Platform, Pressable, type StyleProp, StyleSheet, Text, type TextProps, View, type ViewStyle } from 'react-native';
import Animated, { type AnimatedStyle } from 'react-native-reanimated';
import { BALLS, C, CREAM, DARK, FONT, type Paint } from '../theme';
import { tap } from '../sound/play';
import { FIT, snap } from './stage';

const PRESS = 3; // pt the face moves down when pressed
export const SLOP = { top: 9, bottom: 9, left: 5, right: 5 }; const BACK = { ...SLOP, left: 7, right: 7 }; // a 36 x 34 pt key or a 26 pt tall chip takes a 44 pt touch at least; the 30 pt wide back chip needs 7 at its sides

// A haptic, never on the web (the QA build): feel(Haptics.selectionAsync) when a choice changes. A haptic that fails
// (no engine, low power mode) is not worth a red screen.
export const feel = (f: () => Promise<void>) => { if (Platform.OS !== 'web') f().catch(() => {}); };

// Text with the cap every label in the game has on the system text size.
export const Txt = (p: TextProps) => <Text maxFontSizeMultiplier={1.3} {...p} />;
// One line that shrinks to its room in place of an "…". The web has no adjustsFontSizeToFit: there it is measured before it shows,
// at each draw. style = from a StyleSheet (a class on the web), so the size put on the element here is the only one there.
export function FitTxt(p: TextProps) {
  const el = useRef<ComponentRef<typeof Text>>(null);
  useLayoutEffect(() => {
    if (Platform.OS !== 'web') return;
    const e = el.current as unknown as HTMLElement; e.style.textOverflow = 'clip'; e.style.fontSize = '';
    if (e.scrollWidth > e.clientWidth) e.style.fontSize = `${parseFloat(getComputedStyle(e).fontSize) * Math.max(FIT, (e.clientWidth - 1) / e.scrollWidth)}px`;
  });
  return <Text ref={el} maxFontSizeMultiplier={1.3} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={FIT} {...p} />;
}

export { num, short } from './count'; // pure, so src/ui/count.test.mjs checks them

type A11y = Pick<React.ComponentProps<typeof Pressable>, 'accessible' | 'accessibilityLabel' | 'accessibilityRole' | 'accessibilityState' | 'accessibilityHint' | 'accessibilityValue' | 'aria-checked' | 'aria-selected' | 'aria-hidden' | 'hitSlop' | 'accessibilityShowsLargeContentViewer' | 'accessibilityLargeContentTitle'>;
export interface SlabProps extends A11y {
  paint: Paint; lip?: number; radius?: number;
  onPress?: () => void; onLongPress?: () => void; disabled?: boolean; down?: boolean; // down = a static slab drawn pressed (a parent takes the press)
  chosen?: boolean;                 // the picked card: CHOSEN round it
  style?: StyleProp<ViewStyle>;     // the outer box: size, margins, position
  face?: StyleProp<ViewStyle>;      // the face: padding, layout of the children
  move?: StyleProp<AnimatedStyle<ViewStyle>>; // an animated style on the face: a landing presses it onto the lip
  children?: ReactNode;
}
// A face on a lip. Static without onPress. Disabled = 40% opacity. A press taps (src/sound/play.ts).
export function Slab({ paint: [face, lip], lip: h = 5, radius = 5, onPress, onLongPress, disabled, down, chosen, style, face: faceStyle, move, children, ...a11y }: SlabProps) {
  const body = (down: boolean) => { const f = [{ flexGrow: 1, marginBottom: h, backgroundColor: face, borderRadius: radius, overflow: 'hidden' } as const, faceStyle, down && { transform: [{ translateY: PRESS }] }];
    return <>
      {chosen && <View style={[StyleSheet.absoluteFill, CHOSEN]} />}{/* its own box: on the pressable it would take the place of the web's focus ring */}
      <View style={[StyleSheet.absoluteFill, { top: h, backgroundColor: lip, borderRadius: radius }]} />
      {move ? <Animated.View style={[f, move]}>{children}</Animated.View> : <View style={f}>{children}</View>}
    </>; };
  const box = [disabled && { opacity: 0.4 }, style]; // a style's own opacity wins: the stage button shows off as dark, not dim
  if (!onPress) return <View style={box} {...a11y}>{body(!!down)}</View>;
  return (
    <Pressable onPress={() => { tap(); onPress(); }} onLongPress={onLongPress} disabled={disabled} accessibilityRole="button" pressRetentionOffset={16} {...a11y}
      accessibilityState={{ disabled: !!disabled, ...a11y.accessibilityState }} style={box}
      onKeyDown={Platform.OS === 'web' && (a11y.accessibilityRole === 'radio' || a11y.accessibilityRole === 'switch') ? e => { if (e.nativeEvent.key === ' ' && !disabled && !e.nativeEvent.repeat) { e.preventDefault(); tap(); onPress(); } } : undefined}>{/* the web presses a radio or a switch on Enter only */}
      {({ pressed }) => body(pressed)}
    </Pressable>
  );
}

// The picked card: a chalk outline round its slab (a picked key is cream). 4 pt outside the box: a parent that clips needs that much room.
export const CHOSEN = { outlineColor: C.chalk, outlineWidth: 2, outlineOffset: 2, outlineStyle: 'solid', borderRadius: 5 } as const;

// A key of a key group (a radio): 34 pt, off = flat chalk at 11%, on = cream on its lip. name = what a screen reader says.
// fill = it takes an even share of its row; 'snug' = a share by its text, with 4 pt at its sides at least.
export function Key({ label, name, on, off, onPress, icon, fill }: { label: string; name?: string; on: boolean; off?: boolean; onPress: () => void; icon?: ReactNode; fill?: boolean | 'snug' }) {
  return (
    <Slab paint={on ? CREAM : [C.keyOff, 'transparent']} lip={on ? PRESS : 0} radius={3} onPress={() => { if (!on) feel(Haptics.selectionAsync); onPress(); }} disabled={off} hitSlop={SLOP}
      accessibilityRole="radio" accessibilityLabel={name ?? label} accessibilityState={{ checked: on, disabled: !!off }} aria-checked={on}
      style={[{ marginBottom: on ? 0 : PRESS }, fill && (fill === 'snug' ? { flexGrow: 1 } : { flex: 1 })]} face={[styles.key, fill === 'snug' && { paddingHorizontal: 4 }]}>
      {icon}<Txt style={[styles.keyText, { color: on ? C.ink : C.chalk }]}>{label}</Txt>
    </Slab>
  );
}

// A radio group of keys. label = the group's name for a screen reader; show = an optional small label in front;
// fill = the keys share the group's width evenly; 'snug' = by their text, on one line. gap = the room between the keys.
export function Keys<T>({ label, show, value, pick, options, fill, gap = 4 }: { label: string; show?: string; value: T; pick: (v: T) => void; options: ([string, T] | [string, T, string])[]; fill?: boolean | 'snug'; gap?: number }) {
  return (
    <View style={[styles.keys, fill === 'snug' && { flexWrap: 'nowrap' }, { columnGap: gap }]} accessibilityRole="radiogroup" accessibilityLabel={label}>
      {show && <Txt style={styles.keyLabel}>{show}</Txt>}
      {options.map(([text, v, name]) => <Key key={text} label={text} name={name} on={v === value} onPress={() => pick(v)} fill={fill} />)}
    </View>
  );
}

// A chip: a small dark slab for coins, diamonds, back and small facts. Pressable with onPress, and only then on a lip; back = the narrow back chip.
export function Chip({ children, onPress, name, style, back }: { children: ReactNode; onPress?: () => void; name?: string; style?: StyleProp<ViewStyle>; back?: boolean }) {
  return (
    // A named fact chip is one element, so a screen reader says its name ("800 coins"), not the bare number.
    <Slab paint={DARK} lip={onPress ? PRESS : 0} radius={3} onPress={onPress} hitSlop={onPress && (back ? BACK : SLOP)} accessibilityLabel={name} style={style} face={styles.chip}
      {...(name && !onPress && { accessible: true, accessibilityRole: 'text' as const })}>
      {typeof children === 'string' ? <Txt style={styles.chipText}>{children}</Txt> : children}
    </Slab>
  );
}

// A ball as the design draws it: a flat disc on a hard offset shadow, a chalk rim, a highlight tick, the number on a
// white dot. label = the text on the dot (a level), n = the colour (1 to 15; above 8 they repeat).
export function BallArt({ n, size, label }: { n: number; size: number; label?: string | number }) {
  const r = size / 2, col = BALLS[(n - 1) % 8], tick = r * 0.42, line = Math.max(1, r * 0.11);
  return (
    <View style={{ width: size, height: size }} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
      <View style={[styles.disc, { width: size, height: size, borderRadius: r, left: r * 0.2, top: r * 0.24, backgroundColor: C.shade, opacity: 0.6 }]} />
      <View style={[styles.disc, { width: size, height: size, borderRadius: r, backgroundColor: col, borderWidth: 0.8, borderColor: C.chalk + '73', alignItems: 'center', justifyContent: 'center' }]}>
        {r >= 8 && <View style={{ width: r * 0.88, height: r * 0.88, borderRadius: r, backgroundColor: C.white, alignItems: 'center', justifyContent: 'center' }}>
          <Text allowFontScaling={false} style={{ fontFamily: FONT.display, fontSize: r * 0.56, lineHeight: r * 0.7, color: C.ink }}>{label ?? n}</Text>
        </View>}
      </View>
      {r >= 7 && <View style={[styles.disc, { width: tick, height: line, borderRadius: line, left: r * 0.5 - tick / 2, top: r * 0.5 - line / 2, backgroundColor: '#FFFFFFBF', transform: [{ rotate: '-45deg' }] }]} />}
    </View>
  );
}

// value of 10 as blocks, gold filled: a cue stat against the absolute top.
// tuned = how many of the value's blocks are points from cue levels: gold too (they are owned), ringed in chalk.
// Blocks and gaps are whole pixels of the screen, so every block draws the same width. On a scaled web stage the
// browser snaps a box to the stage's own pixels before it scales the stage, so those are the pixels to snap to there.
export function Blocks({ value, max = 10, width = 200, tuned = 0 }: { value: number; max?: number; width?: number; tuned?: number }) {
  const k = PixelRatio.get(), gap = snap(2, k), bw = snap((width - (max - 1) * 2) / max, k);
  return (
    <View style={[styles.blocks, { width: max * bw + (max - 1) * gap, gap }]}>
      {Array.from({ length: max }, (_, i) => <View key={i} style={[styles.block, { width: bw }, i < value && { backgroundColor: C.gold }, i < value && i >= value - tuned && styles.tunedBlock]} />)}
    </View>
  );
}

// The XP bar: gold on a chalk track, share 0 to 1. shortcut: plain gold, not hatched; hatch it if the plain bar reads flat.
export function Hatch({ share, style }: { share: number; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.track, style]}><View style={[styles.fill, { width: `${100 * Math.min(1, Math.max(0, share))}%` }]} /></View>;
}

// The type of the design: titles in Bricolage Grotesque, the rest in Instrument Sans. Chalk; on a face, add { color: inkOn(paint) }.
export const TYPE = StyleSheet.create({
  title: { fontFamily: FONT.display, fontSize: 34, lineHeight: 38, color: C.chalk, letterSpacing: -0.5 },
  name: { fontFamily: FONT.display, fontSize: 16, lineHeight: 17, color: C.chalk },
  body: { fontFamily: FONT.semi, fontSize: 12.5, lineHeight: 17, color: C.chalk },
  small: { fontFamily: FONT.semi, fontSize: 10.5, lineHeight: 14, color: C.chalk },
  num: { fontVariant: ['tabular-nums'] },
});

const styles = StyleSheet.create({
  key: { height: 34, paddingHorizontal: 8, minWidth: 36, flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center', flexGrow: 0 },
  keyText: { fontFamily: FONT.bold, fontSize: 12.5, lineHeight: 16, fontVariant: ['tabular-nums'] },
  keys: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', rowGap: 8, flexShrink: 1, maxWidth: '100%' },
  keyLabel: { fontFamily: FONT.bold, fontSize: 11, color: C.chalk, opacity: 0.7, marginRight: 4, marginBottom: 3 }, // centred on the key face, not face and lip
  chip: { minHeight: 26, paddingHorizontal: 9, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5 }, // centred: the 30 pt back chip's glyph overflows its padding evenly
  chipText: { fontFamily: FONT.bold, fontSize: 13, lineHeight: 16, color: C.chalk, fontVariant: ['tabular-nums'] },
  disc: { position: 'absolute', left: 0, top: 0 },
  blocks: { flexDirection: 'row' },
  tunedBlock: { borderWidth: 1.5, borderColor: C.chalk },
  block: { height: 10, borderRadius: 1, backgroundColor: C.chalk + '1F' },
  track: { height: 9, borderRadius: 2, backgroundColor: C.chalk + '1F', overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: C.gold },
});
