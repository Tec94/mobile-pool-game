// The shot controls: the power rail (pull down, release to strike) and the fine aim dial. The numbers are in
// src/shot/aim.ts and the drawing in src/render/cue.ts; this file is the React Native shell around them.
// Feel: every haptic fires on the touch move that causes it, one per step, and the picture alone says the same.
import { useEffect, useReducer, useRef, useSyncExternalStore } from 'react';
import { PanResponder, PixelRatio, Platform, StyleSheet } from 'react-native';
import { Canvas, matchFont, Picture, Skia, SkCanvas } from '@shopify/react-native-skia';
import Animated, { useSharedValue } from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import * as sound from '../sound/play';
import { Box, DIAL, drawDial, drawRail, pullOf } from '../render/cue';
import { dialTurn, keyPower, nudge, powerTick, pullPower, railLabel, release, TAP_MS, WHEEL, wheelPx } from '../shot/aim';
import { railFace } from './fonts';
import { feel } from './slab';

// The shot being set up lives outside React state, as the tip does: a frame of aiming or pulling redraws Skia
// pictures through shared values and never renders the game screen.
// aim = radians in the table frame; power = 0..1; fine = the dial was used for this shot; locked = balls are moving;
// shown = the AI lines up its shot on the controls: drawn undimmed, still locked to touch.
export interface ShotState { aim: number; power: number; fine: boolean; locked: boolean; shown?: boolean }
export interface ShotStore { get: () => ShotState; set: (s: Partial<ShotState>) => void; sub: (f: () => void) => () => void }
export function shotStore(aim: number): ShotStore {
  let v: ShotState = { aim, power: 0, fine: false, locked: false }; const subs = new Set<() => void>();
  return { get: () => v, set: s => { v = { ...v, ...s }; subs.forEach(f => f()); }, sub: f => { subs.add(f); return () => { subs.delete(f); }; } };
}
const picture = (draw: (c: SkCanvas) => void) => { const rec = Skia.PictureRecorder(); draw(rec.beginRecording()); return rec.finishRecordingAsPicture(); };
const EMPTY = picture(() => {});
// The rail label's face: the system font at 13 pt semibold, grown with the text size setting up to 1.15x as the React label was.
const RAIL_SIZE = 13 * Math.min(1.15, PixelRatio.getFontScale());
export let RAIL_FONT = (() => { try { return matchFont({ fontFamily: Platform.select({ ios: 'System', default: 'sans-serif' }), fontSize: RAIL_SIZE, fontWeight: '600' }); } catch { return null; } })();
railFace?.then(f => { if (f) RAIL_FONT = Skia.Font(f, RAIL_SIZE); }); // the web only: matchFont throws there
const tick = () => { feel(Haptics.selectionAsync); sound.tick(); };
const dimmed = (store: ShotStore) => () => { const v = store.get(); return v.locked && !v.shown; };
const dim = (locked: boolean) => ({ opacity: locked ? 0.35 : 1, transitionProperty: 'opacity', transitionDuration: '200ms' }) as const; // the controls wait while balls move

const TEXT = 'input, textarea, select, [contenteditable]';
// The web's keys and mouse wheel: f gets an event the shot may take. live = the player may aim now and nothing lies over
// the table (GameScreen aimable). A text field keeps its keys, and any modifier but Shift is the browser's (Ctrl and the wheel: its zoom).
function useInput<K extends 'keydown' | 'wheel'>(type: K, live: () => boolean, f: (e: DocumentEventMap[K]) => void) {
  const now = useRef({ live, f }); now.current = { live, f };
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const on = (e: DocumentEventMap[K]) => {
      if (e.defaultPrevented || e.ctrlKey || e.altKey || e.metaKey || (document.activeElement as HTMLElement | null)?.matches(TEXT) || !now.current.live()) return;
      now.current.f(e);
    };
    document.addEventListener(type, on); return () => document.removeEventListener(type, on);
  }, []);
}

// The power rail. A pull starts anywhere on it and is measured from where the finger went down, so the thumb never
// has to find the cue. Release above 5% strikes; under 5%, or a touch the system takes away, cancels.
// The label is drawn in the rail's picture: as React text it rendered and laid out the rail once per whole percent.
// shortcut: one finger at a time, so the aim cannot be turned during a pull; that needs gesture-handler.
// shortcut: no Strike control "Tap" mode; the settings screen adds it.
// wait = a pocket must be called first: the rail alone looks and acts locked, the aim stays live. onDead = a finger came down on it then.
// For a cue's trick: snap = where a pull lands (the Ratchet's steps), with a tick at each change; marks = the pulls
// to notch on the rail, read at every draw; shown = the power a pull stands for, for the label (the Ram's Overdrive);
// note = the label of a pull, in place of its percent (the Optic: how far the pull rolls the cue ball); fill = the pull
// the fill is drawn to (a power limit's: it stops at the mark while the pull goes on).
export function PowerRail({ store, box, live, onStrike, wait = false, onDead, snap, marks, shown, note, fill }: { store: ShotStore; box: Box; live: () => boolean; onStrike: (power: number) => void; wait?: boolean; onDead?: () => void; snap?: (pull: number) => number; marks?: () => number[]; shown?: (pull: number) => number; note?: (pull: number) => string; fill?: (pull: number) => number }) {
  const locked = useSyncExternalStore(store.sub, () => store.get().locked) || wait, [, render] = useReducer((n: number) => n + 1, 0);
  const pic = useSharedValue(EMPTY), pull = useRef<{ from: number; hist: number[][]; id: number; y: number } | null>(null);
  const now = useRef({ box, onStrike, wait, onDead, snap, marks, shown, note, fill }); now.current = { box, onStrike, wait, onDead, snap, marks, shown, note, fill }; // the pan responder is created once, so it reads the latest
  useEffect(() => {
    let was = '';
    const draw = () => {
      const { power } = store.get(), label = power >= 0.05 && now.current.note ? now.current.note(power) : railLabel(power, !!pull.current, now.current.shown?.(power)), marks = now.current.marks?.() ?? [], to = now.current.fill?.(power) ?? power, key = `${power} ${to} ${label} ${marks} ${!!RAIL_FONT}`;
      if (key !== was) { was = key; pic.set(picture(c => drawRail(Skia, c, box.width, box.height, to, label, RAIL_FONT, marks))); }
    };
    draw(); railFace?.then(draw); return store.sub(draw);
  }, [box.width, box.height]);
  const setPower = (to: number) => {
    const snap = now.current.snap, p = snap ? snap(to) : to, k = snap ? (p === store.get().power || p <= 0.05 ? 0 : p >= 1 ? 2 : 1) : powerTick(store.get().power, p);
    if (k === 2) { feel(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy)); sound.firm(); } else if (k) tick();
    store.set({ power: p });
  };
  const pan = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => !store.get().locked,
    onPanResponderGrant: e => { if (now.current.wait) return now.current.onDead?.(); pull.current = { from: store.get().power, hist: [], id: e.nativeEvent.identifier, y: e.nativeEvent.pageY }; },
    onPanResponderMove: e => { // the pull is the travel of the finger that went down on the rail: a second finger elsewhere does not change the power
      const d = pull.current, f = d && e.nativeEvent.touches.find(t => t.identifier === d.id); if (!d || !f) return;
      const to = pullPower(f.pageY - d.y, pullOf(now.current.box.height), d.from), p = now.current.snap ? now.current.snap(to) : to;
      d.hist.push([Date.now(), p]); if (d.hist.length > 60) d.hist.shift();
      setPower(p);
    },
    onPanResponderRelease: () => {
      const d = pull.current; pull.current = null; if (!d) return;
      const p = release(d.hist, Date.now(), store.get().power);
      if (p) now.current.onStrike(p); else store.set({ power: 0 });
    },
    onPanResponderTerminationRequest: () => false, // a second finger on the table must not take the pull
    onPanResponderTerminate: () => { pull.current = null; store.set({ power: 0 }); },
  })).current;

  // VoiceOver and TalkBack: swipe up and down set the power in steps of 10%, a double tap strikes at that power.
  // The value is read when the rail renders: on a lock change and on these actions, not on every step of a pull.
  const pct = Math.round(store.get().power * 100);
  const act = (name: string) => {
    const p = store.get().power; if (store.get().locked || wait) return;
    if (name === 'activate') { if (p > 0.05) onStrike(p); }
    else { setPower(Math.min(1, Math.max(0, Math.round(p * 10 + (name === 'increment' ? 1 : -1)) / 10))); render(); }
  };
  // The web's keys: Up and Down move the power, Space strikes at it. Not during a pull, nor while a pocket must be called.
  useInput('keydown', live, e => {
    if (wait || pull.current) return;
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); setPower(keyPower(store.get().power, e.key === 'ArrowUp' ? 1 : -1, snap)); render(); }
    else if (e.key === ' ' && !document.activeElement?.closest('button, a, [role=button], [role=radio], [role=switch], [role=link]')) { e.preventDefault(); if (!e.repeat) act('activate'); } // on a key reached with Tab, Space presses that key
  });
  // A click or a tap leaves the focus on the key it pressed, and Space would press that key again: it gives the focus back. A
  // click made with the keyboard has an empty pointerType: a key reached with Tab keeps the focus.
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const drop = (e: MouseEvent) => { const at = document.activeElement as HTMLElement | null; if ((e as PointerEvent).pointerType && !at?.matches(TEXT)) at?.blur(); };
    document.addEventListener('click', drop, true); return () => document.removeEventListener('click', drop, true); // capture: a key stops its click from going up
  }, []);
  return (
    <Animated.View {...pan.panHandlers} style={[styles.at, box, dim(useSyncExternalStore(store.sub, dimmed(store)) || wait)]} accessible accessibilityRole="adjustable" accessibilityLabel="Power" accessibilityHint="Pull down and release to shoot"
      accessibilityState={{ disabled: locked }} accessibilityValue={{ min: 0, max: 100, now: pct, text: `${pct} percent` }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }, { name: 'activate', label: 'Shoot' }]} onAccessibilityAction={e => act(e.nativeEvent.actionName)}>
      <Canvas style={StyleSheet.absoluteFill} pointerEvents="none"><Picture picture={pic} /></Canvas>
    </Animated.View>
  );
}

// The fine aim dial: a drag along it turns the aim 0.0012 rad per px with a tick each half degree, and a tap on
// either half nudges 0.1 degree toward that side. It lies under the table in portrait and stands beside it in landscape.
// shortcut: no undo of a big swing and no aim sensitivity setting (dialTurn's sens in aim.ts); both come with the settings screen.
export function AimDial({ store, box, live }: { store: ShotStore; box: Box; live: () => boolean }) {
  const locked = useSyncExternalStore(store.sub, () => store.get().locked);
  const pic = useSharedValue(EMPTY), drag = useRef<{ last: number; moved: number; t: number; side: number } | null>(null);
  const size = useRef(box); size.current = box;
  useEffect(() => {
    let was = NaN;
    const draw = () => { const { aim } = store.get(); if (aim !== was) { was = aim; pic.set(picture(c => drawDial(Skia, c, box.width, box.height, aim))); } };
    draw(); return store.sub(draw);
  }, [box.width, box.height]);
  const pan = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => !store.get().locked,
    onPanResponderGrant: e => {
      const { width, height } = size.current, { locationX: x, locationY: y } = e.nativeEvent;
      drag.current = { last: 0, moved: 0, t: Date.now(), side: (height > width ? y > height / 2 : x > width / 2) ? 1 : -1 };
    },
    onPanResponderMove: (_, g) => {
      const d = drag.current; if (!d) return;
      const at = size.current.height > size.current.width ? g.dy : g.dx, step = at - d.last; d.last = at; d.moved += Math.abs(step);
      if (d.moved < 4) return; // slop: a tap that slips is not a turn
      const to = dialTurn(store.get().aim, step); if (to.tick) tick();
      store.set({ aim: to.aim, fine: true });
    },
    onPanResponderRelease: () => {
      const d = drag.current; drag.current = null;
      if (d && d.moved < 4 && Date.now() - d.t < TAP_MS) { store.set({ aim: nudge(store.get().aim, d.side), fine: true }); tick(); }
    },
    onPanResponderTerminationRequest: () => false,
    onPanResponderTerminate: () => { drag.current = null; },
  })).current;
  // The web's keys and wheel: Right and a wheel turned down go as a drag of the dial to the right does, clockwise on the glass.
  const turn = (to: { aim: number; tick: boolean }) => { if (to.tick) tick(); store.set({ aim: to.aim, fine: true }); };
  useInput('wheel', live, e => { const px = wheelPx(e.deltaX, e.deltaY, e.deltaMode, e.shiftKey); if (px) turn(dialTurn(store.get().aim, px, WHEEL)); });
  useInput('keydown', live, e => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault(); store.set({ aim: nudge(store.get().aim, (e.key === 'ArrowRight' ? 1 : -1) * (e.shiftKey ? 10 : 1)), fine: true }); tick();
  });
  return (
    <Animated.View {...pan.panHandlers} hitSlop={box.height > box.width ? { left: (44 - DIAL) / 2, right: (44 - DIAL) / 2 } : { top: (44 - DIAL) / 2, bottom: (44 - DIAL) / 2 }} style={[styles.at, box, dim(useSyncExternalStore(store.sub, dimmed(store)))]} accessible accessibilityRole="adjustable" accessibilityLabel="Fine aim" accessibilityHint="A tenth of a degree for each step"
      accessibilityState={{ disabled: locked }} accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={e => { if (!store.get().locked) store.set({ aim: nudge(store.get().aim, e.nativeEvent.actionName === 'increment' ? 1 : -1), fine: true }); }}>
      <Canvas style={StyleSheet.absoluteFill} pointerEvents="none"><Picture picture={pic} /></Canvas>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  at: { position: 'absolute' },
});
