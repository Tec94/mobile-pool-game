// The three tabs, Play, Cues and Shop (SPEC D12): a rail on the left in landscape, a bar at the foot in portrait, with
// the loot kit's tab icons. A tab switches at once, with no motion. The Shop tab carries a dot while a case is held: the
// Daily Case ready is one. The screen inside sizes from the room left (shell.tsx Chrome).
import * as Haptics from 'expo-haptics';
import { createContext, type ReactNode, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { stash } from '../progress';
import { C, DARK, FONT, type Paint } from '../theme';
import { TabIcon } from './loot/icons';
import { Chrome } from './shell';
import { feel, Slab, Txt } from './slab';

export type Tab = 'home' | 'cues' | 'shop';
const TABS = [['home', 'play', 'Play'], ['cues', 'cues', 'Cues'], ['shop', 'shop', 'Shop']] as const;
const OFF: Paint = ['transparent', 'transparent'], BAR = 56; // a tab not on: no face; the portrait bar's height above the safe area
// A scene over the whole window, the tabs too (the Shop's case reveal): cover(node) shows it, cover(null) ends it.
export const Cover = createContext<(scene: ReactNode) => void>(() => {});

export function Tabs({ tab, go, children }: { tab: Tab; go: (to: Tab) => void; children: ReactNode }) {
  const win = useWindowDimensions(), safe = useSafeAreaInsets(), land = win.width > win.height, [cover, setCover] = useState<ReactNode>(null);
  const cut = land ? { left: safe.left + Math.max(56, Math.round(0.08 * win.width)), bottom: 0 } : { left: 0, bottom: safe.bottom + BAR }; // the rail: 8% of the width
  const held = Object.values(stash().cases.held).some(h => h.length);
  const nav = (
    <View accessibilityRole="tablist" style={land ? [styles.rail, { width: cut.left, paddingLeft: safe.left + 6, paddingTop: safe.top + 10, paddingBottom: Math.max(safe.bottom, 16) }] : [styles.bar, { height: cut.bottom, paddingBottom: safe.bottom }]}>
      {TABS.map(([id, icon, name]) => {
        const on = id === tab, dot = id === 'shop' && held;
        return (
          <Slab key={id} paint={on ? DARK : OFF} lip={on ? 4 : 0} radius={4} onPress={() => { if (!on) { feel(Haptics.selectionAsync); go(id); } }}
            accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={dot ? `${name}, a case to open` : name} style={styles.key} face={[styles.face, !land && styles.row, !on && { marginBottom: 4 }]}>
            <View style={!on && styles.dim}><TabIcon id={icon} size={24} color={C.chalk} /></View>
            <Txt numberOfLines={1} style={[styles.label, !on && styles.dim]}>{name}</Txt>
            {dot && <View style={styles.dot} />}
          </Slab>
        );
      })}
    </View>
  );
  return (
    <Cover.Provider value={setCover}>
      <View style={[styles.root, { flexDirection: land ? 'row' : 'column' }]}>
        {land && nav}
        <View style={styles.body}><Chrome.Provider value={cut}>{children}</Chrome.Provider></View>
        {!land && nav}
        {cover}
      </View>
    </Cover.Provider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.menu },
  body: { flex: 1, minWidth: 0, minHeight: 0 },
  rail: { gap: 8, paddingRight: 2 },
  bar: { flexDirection: 'row', gap: 8, paddingHorizontal: 16, paddingTop: 4 },
  key: { flex: 1, maxHeight: 120 },
  face: { alignItems: 'center', justifyContent: 'center', gap: 4 },
  row: { flexDirection: 'row', gap: 8 },
  label: { fontFamily: FONT.bold, fontSize: 13, lineHeight: 16, color: C.chalk },
  dim: { opacity: 0.6 },
  dot: { position: 'absolute', top: 7, right: 7, width: 8, height: 8, borderRadius: 4, backgroundColor: C.chalk },
});
