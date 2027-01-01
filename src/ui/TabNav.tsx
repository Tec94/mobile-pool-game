// The three tabs, Play, Cues and Shop (SPEC D12): a rail on the left in landscape, a bar at the foot in portrait, with
// the loot kit's tab icons. A tab switches at once, with no motion. The Shop tab says Free while a case waits to be
// opened (shop.ts waits): the Daily Case ready is one. The Cues tab says Up while the cue in use can level up and the
// player can pay (levels.ts cueKey). Each mark lies over its key, out of the layout, so nothing moves when it comes or goes. The tabs are part of the stage (shell.tsx useFrame), so on the web
// they scale with it, and the screen inside sizes from the room they leave (shell.tsx Chrome).
import * as Haptics from 'expo-haptics';
import { createContext, type ReactNode, useEffect, useReducer, useState } from 'react';
import { BackHandler, Platform, StyleSheet, View } from 'react-native';
import { cueStash, profile, stash } from '../progress';
import { cueKey } from '../progress/levels';
import { waits } from '../progress/shop';
import { C, CREAM, DARK, FONT, type Paint } from '../theme';
import { TabIcon } from './loot/icons';
import { Chrome, useFrame } from './shell';
import { feel, Slab, Txt } from './slab';
import { tabRoom } from './tabs';

export type Tab = 'home' | 'cues' | 'shop';
const TABS = [['home', 'play', 'Play'], ['cues', 'cues', 'Cues'], ['shop', 'shop', 'Shop']] as const;
const OFF: Paint = ['transparent', 'transparent']; // a tab not on: no face
// A scene over the whole stage, the tabs too (the Shop's case reveal): cover(node) shows it, cover(null) ends it.
export const Cover = createContext<(scene: ReactNode) => void>(() => {});

// A screen of a tab calls this after it changes a save, so the tabs' marks are right (Cues: a level-up).
export const Recheck = createContext<() => void>(() => {});

// A part of the stage, w x h of its points: on the web drawn at the stage's scale from its top left, as Shell draws a menu.
export function Part({ w, h, scale, children }: { w: number; h: number; scale: number; children: ReactNode }) {
  return Platform.OS !== 'web' ? <View style={{ width: w, height: h }}>{children}</View>
    : <View style={{ width: w * scale, height: h * scale }}><View style={{ width: w, height: h, transform: [{ scale }], transformOrigin: 'top left' }}>{children}</View></View>;
}

export function Tabs({ tab, go, children }: { tab: Tab; go: (to: Tab) => void; children: ReactNode }) {
  const { land, pad, width, height, scale } = useFrame(), [cover, setCover] = useState<ReactNode>(null), [, recheck] = useReducer((n: number) => n + 1, 0); // the whole stage: this is outside Chrome
  const cut = tabRoom(land, pad, width), free = waits(stash()), levelsUp = cueKey(profile(), cueStash(), profile().cue).up;
  // Android back during a scene does nothing: the case reveal a player paid for plays to its end. Added after App.tsx's, so it runs first.
  const up = !!cover;
  useEffect(() => {
    if (!up) return;
    if (Platform.OS === 'web') { (document.activeElement as HTMLElement | null)?.blur(); return; } // the focus leaves the hidden screen: Chrome drops aria-hidden over a focused key
    const sub = BackHandler.addEventListener('hardwareBackPress', () => true); return () => sub.remove();
  }, [up]);
  const keys = TABS.map(([id, icon, name]) => {
    const on = id === tab, mark = id === 'shop' && free ? ['Free', 'a free case to open'] : id === 'cues' && levelsUp ? ['Up', 'your cue can level up'] : null;
    return (
      <Slab key={id} paint={on ? DARK : OFF} lip={on ? 4 : 0} radius={4} onPress={() => { if (!on) { feel(Haptics.selectionAsync); go(id); } }}
        accessibilityRole="tab" aria-selected={on} accessibilityLabel={mark ? `${name}, ${mark[1]}` : name} accessibilityShowsLargeContentViewer accessibilityLargeContentTitle={name} style={styles.key} face={[styles.face, !land && styles.row, !on && { marginBottom: 4 }]}>
        <View style={!on && styles.dim}><TabIcon id={icon} size={24} color={C.chalk} /></View>
        <Txt numberOfLines={1} style={[styles.label, !on && styles.dim]}>{name}</Txt>
        {mark && <View style={[styles.mark, land ? styles.under : styles.corner]}><Txt maxFontSizeMultiplier={1} style={styles.markText}>{mark[0]}</Txt></View>}
      </Slab>
    );
  });
  const nav = land
    ? <Part w={cut.left} h={height} scale={scale}><View accessibilityRole="tablist" aria-hidden={up} style={[styles.rail, { paddingLeft: pad.left + 6, paddingTop: pad.top + 10, paddingBottom: Math.max(pad.bottom, 16) }]}>{keys}</View></Part>
    : <Part w={width} h={cut.bottom} scale={scale}><View accessibilityRole="tablist" aria-hidden={up} style={[styles.bar, { paddingBottom: pad.bottom }]}>{keys}</View></Part>;
  return (
    <Cover.Provider value={setCover}>
      <View style={[styles.root, { flexDirection: land ? 'row' : 'column' }]}>
        {land && nav}
        <View style={[styles.body, { marginRight: cut.right * scale }]} aria-hidden={up}><Recheck.Provider value={recheck}><Chrome.Provider value={cut}>{children}</Chrome.Provider></Recheck.Provider></View>
        {!land && nav}
        {/* modal here, where it has siblings to hide from a screen reader: the tabs and the screen under the scene (aria-hidden on them: TalkBack and the web, where the modal flag does nothing) */}
        {cover && <View style={StyleSheet.absoluteFill} accessibilityViewIsModal><Part w={width} h={height} scale={scale}>{cover}</Part></View>}
      </View>
    </Cover.Provider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.menu },
  body: { flex: 1, minWidth: 0, minHeight: 0 },
  rail: { flex: 1, gap: 8, paddingRight: 2 },
  bar: { flex: 1, flexDirection: 'row', gap: 8, paddingHorizontal: 16, paddingTop: 4 },
  key: { flex: 1, maxHeight: 120 },
  face: { alignItems: 'center', justifyContent: 'center', gap: 4 },
  row: { flexDirection: 'row', gap: 8 },
  label: { fontFamily: FONT.bold, fontSize: 13, lineHeight: 16, color: C.chalk },
  dim: { opacity: 0.6 },
  corner: { top: 3, right: 3 }, // a 320 pt phone has no room for it in the row
  under: { top: '50%', marginTop: 26 }, // the icon and the label are 44 pt, centred
  mark: { position: 'absolute', backgroundColor: CREAM[0], borderRadius: 3, paddingHorizontal: 4, paddingVertical: 1 },
  markText: { fontFamily: FONT.bold, fontSize: 11, lineHeight: 13, color: C.ink },
});
