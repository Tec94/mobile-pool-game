// What the reward scenes (Results, ChestOpen) move with: one clock per scene (a shared value, ms), and every element's
// style a worklet of it, segment by segment, on the curves of timeline.ts. A skip moves the clock; nothing else runs.
import * as Haptics from 'expo-haptics';
import { useEffect, useState } from 'react';
import { type StyleProp, StyleSheet, TextInput, type TextStyle, View, type ViewStyle } from 'react-native';
import Animated, { cancelAnimation, Easing, ReduceMotion, type SharedValue, useAnimatedProps, useAnimatedReaction, useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { feel } from '../slab';
import { BUMP, type Beat, CURVE, DUST, HAPTIC_GAP, type Haptic, PRESS } from './timeline';

type Ease = (x: number) => number;
const bz = (c: readonly number[]) => Easing.bezierFn(c[0], c[1], c[2], c[3]);
const lin: Ease = x => { 'worklet'; return x; };
export const EZ = { out: bz(CURVE.out), inout: bz(CURVE.inout), fall: bz(CURVE.fall), rise: bz(CURVE.rise), coin: bz(CURVE.coin), lin };
export const eo = (k: number) => { 'worklet'; return 1 - (1 - Math.min(1, Math.max(0, k))) ** 3; }; // a count's ease-out cubic, its progress clamped to 0..1

// The eased share of the segment [at, at + d] the clock is at: 0 before it, 1 after it.
// No default here or in bump may name a constant of this file: on a phone it throws and closes the app (src/ui/worklets.test.mjs).
export const seg = (t: number, at: number, d: number, ease?: Ease) => { 'worklet'; return t <= at ? 0 : t >= at + d ? 1 : (ease ?? lin)((t - at) / d); };
export const mix = (k: number, a: number, b: number) => { 'worklet'; return a + (b - a) * k; };
// Keyframes over a share p (0 to 1): vals at offs, each stretch on its own curve (eases[i] runs offs[i] to offs[i + 1]).
export const keys = (p: number, offs: readonly number[], vals: readonly number[], eases?: readonly Ease[]) => {
  'worklet';
  for (let i = 1; i < offs.length; i++) if (p < offs[i]) return p <= offs[0] ? vals[0] : mix((eases ? eases[i - 1] : lin)((p - offs[i - 1]) / (offs[i] - offs[i - 1])), vals[i - 1], vals[i]);
  return vals[vals.length - 1];
};
// A landing: the face 3 pt down onto its lip in the first 50 ms, back in 150 (ease-out both ways).
export const pressY = (t: number, at: number, depth = 3) => {
  'worklet';
  const p = (t - at) / PRESS.d;
  return p <= 0 || p >= 1 ? 0 : p < PRESS.down ? depth * EZ.out(p / PRESS.down) : depth * (1 - EZ.out((p - PRESS.down) / (1 - PRESS.down)));
};
// A mark that takes hits: 1.15 to 1 from each; when they overlap, the latest wins.
export const bump = (t: number, ats: readonly number[], from = 1.15, len?: number) => {
  'worklet';
  const d = len ?? BUMP;
  let s = 1;
  for (const a of ats) if (t >= a && t < a + d) s = mix(EZ.out((t - a) / d), from, 1);
  return s;
};

// A clock running to `to` in d ms, linear. Never cut short by reduced motion: the scene's own reduced plan is the fades.
export const run = (to: number, d: number) => { 'worklet'; return withTiming(to, { duration: d, easing: Easing.linear, reduceMotion: ReduceMotion.Never }); };
// A scene's clock: 0 to end in end ms, from its first frame.
export function useClock(end: number) {
  const t = useSharedValue(0);
  useEffect(() => { t.set(run(end, end)); return () => cancelAnimation(t); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return t;
}
// Jump the clock to `to` and run on to `then` (a skip: the end state at once, then the time a guard still needs).
export const jump = (t: SharedValue<number>, to: number, then: number) => {
  'worklet';
  t.set(then > to ? withSequence(ReduceMotion.Never, run(to, 0), run(then, then - to)) : run(to, 0));
};

const HAPTIC: Record<Haptic, () => Promise<void>> = {
  light: () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light), medium: () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium),
  heavy: () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy), success: () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success),
};
let last = -1e9, gap: ReturnType<typeof setTimeout> | undefined;
// The one place the scenes' haptics fire, at once. No two closer than HAPTIC_GAP: one that comes sooner (a skip's
// Success just after an impact) waits out the rest of the gap.
export function buzz(kind: Haptic) {
  const now = Date.now(), wait = Math.max(0, last + HAPTIC_GAP - now);
  last = now + wait;
  if (wait) gap = setTimeout(() => feel(HAPTIC[kind]), wait); else feel(HAPTIC[kind]);
}
export const held = () => Math.max(0, last + HAPTIC_GAP - Date.now()); // ms until a haptic would be clear of the last
// Each beat fires on the frame the clock crosses it. A skip's jump (skipped set) crosses many: only a Success fires.
export function useBeats(t: SharedValue<number>, skipped: SharedValue<boolean>, beats: readonly Beat[]) {
  useEffect(() => () => clearTimeout(gap), []); // a held haptic dies with its scene
  useAnimatedReaction(() => t.get(), (now, prev) => {
    if (prev === null) return;
    for (const b of beats) if (prev < b.at && now >= b.at && (b.kind === 'success' || !skipped.get())) scheduleOnRN(buzz, b.kind);
  });
}
// Whether the clock has reached at (a shared value: a skip moves it, and may put it ahead again). A render when it
// changes, not one a frame.
export function useReached(t: SharedValue<number>, at: SharedValue<number>) {
  const [on, setOn] = useState(false);
  useAnimatedReaction(() => t.get() >= at.get(), (now, prev) => { if (now !== (prev ?? false)) scheduleOnRN(setOn, now); });
  return on;
}

// Chalk dust (proto dust()): n small squares thrown from the top edge of its box, left to right, up (dir -1) or down:
// out fast (80 ms), seen for 190 ms, gone at 320. Mounted only inside its window (a skip jumps past it: never mounted).
export function Dust({ t, at, n, far, color, dir = 1, style }: { t: SharedValue<number>; at: number; n: number; far: number; color: string; dir?: number; style: StyleProp<ViewStyle> }) {
  const [on, setOn] = useState(false);
  useAnimatedReaction(() => t.get() >= at - 100 && t.get() < at + DUST.d, (now, prev) => { if (now !== prev) scheduleOnRN(setOn, now); });
  return on ? <View pointerEvents="none" style={[styles.dust, style]}>{Array.from({ length: n }, (_, i) => <Speck key={i} t={t} at={at} i={i} n={n} far={far} color={color} dir={dir} />)}</View> : null;
}
const OP = [0, 0.9, 0.8, 0], GO = [0, 0.6, 0.86, 1], DUST_EASE = [EZ.out, lin, lin];
function Speck({ t, at, i, n, far, color, dir }: { t: SharedValue<number>; at: number; i: number; n: number; far: number; color: string; dir: number }) {
  const u = n === 1 ? 0.5 : i / (n - 1), s = 4 + (i * 7) % 3, dx = (u - 0.5) * 2 * far * 1.4 + ((i * 37) % 9 - 4), dy = dir * far * (0.55 + ((i * 53) % 10) / 22), turn = [0, 20 + i * 9, 38 + i * 11, 50 + i * 13];
  const st = useAnimatedStyle(() => {
    const p = Math.min(1, Math.max(0, (t.get() - at) / DUST.d)), go = keys(p, DUST.keys, GO, DUST_EASE);
    return { opacity: keys(p, DUST.keys, OP, DUST_EASE), transform: [{ translateX: dx * go }, { translateY: dy * go }, { rotate: `${keys(p, DUST.keys, turn, DUST_EASE)}deg` }] };
  });
  return <Animated.View style={[{ left: `${u * 100}%`, top: -s / 2, marginLeft: -s / 2, width: s, height: s, backgroundColor: color }, styles.speck, st]} />;
}

const Input = Animated.createAnimatedComponent(TextInput);
// A number that changes every frame (a count, the XP label): text = a worklet of the clock. A non-editable input takes
// new text without a render; its width is fixed, so nothing beside it moves. Hidden from a screen reader (aria-hidden on
// web): its row or chip carries the label. text takes the clock only: it also gives the first frame in render.
export function Num({ t, text, style }: { t: SharedValue<number>; text: (t: number) => string; style: StyleProp<TextStyle> }) {
  // defaultValue too: when a count ends, Reanimated renders its last props in React, where TextInput makes text from defaultValue: with the first one the total went back to 0.
  const props = useAnimatedProps(() => { const s = text(t.get()); return { text: s, defaultValue: s } as object; });
  return <Input editable={false} focusable={false} pointerEvents="none" caretHidden maxFontSizeMultiplier={1} underlineColorAndroid="transparent" accessibilityElementsHidden
    importantForAccessibility="no" aria-hidden defaultValue={text(0)} animatedProps={props} style={[styles.num, style]} />;
}

const styles = StyleSheet.create({
  dust: { position: 'absolute', height: 0 },
  speck: { position: 'absolute' },
  // no borderWidth or backgroundColor: on Android, setting them again at the end of a count brings back the field's own padding, which cuts the digits
  num: { padding: 0, margin: 0, fontVariant: ['tabular-nums'], textAlignVertical: 'center', includeFontPadding: false },
});
