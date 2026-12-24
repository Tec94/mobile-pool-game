// The pieces of a setup in the Cards layout: a card of the hand, the rack a game card shows, and the sheet over the choices.
import * as Haptics from 'expo-haptics';
import { type ReactNode, useEffect } from 'react';
import { BackHandler, Platform, Pressable, StyleSheet, View } from 'react-native';
import { P, rack } from '../physics/engine';
import { C, CREAM, DARK, FONT, type Paint } from '../theme';
import { useFrame } from './shell';
import { BallArt, feel, Slab, SLOP, Txt } from './slab';

// One card of a hand (a radio): as tall as its row. Picked = a 2 pt chalk outline; every card has that border, so a pick moves nothing in it.
export function Card({ id, name, on, paint = DARK, width, onPress, children }: { id: string; name: string; on: boolean; paint?: Paint; width?: number; onPress: () => void; children: ReactNode }) {
  return (
    <View testID={id} style={width ? { width } : { flex: 1 }}>
      <Slab paint={paint} onPress={() => { if (!on) feel(Haptics.selectionAsync); onPress(); }} accessibilityRole="radio" accessibilityLabel={name} accessibilityState={{ checked: on }} aria-checked={on}
        style={{ flex: 1 }} face={[styles.face, { borderColor: on ? C.chalk : paint[0] }]}>{children}</Slab>
    </View>
  );
}

// The rack of a game, its apex up. d = a ball's width.
export function Rack({ game, d }: { game: 8 | 9; d: number }) {
  const balls = rack(game), k = d / (2 * P.R), x0 = Math.min(...balls.map(b => b[1])), rows = Math.max(...balls.map(b => b[1])) - x0, w = game === 8 ? 5 : 3;
  return (
    <View style={{ width: w * d + 2, height: rows * k + d }}>
      {balls.map(([n, x, y]) => <View key={n} style={{ position: 'absolute', left: w * d / 2 + (y - P.W / 2) * k - d / 2, top: (x - x0) * k }}><BallArt n={n} size={d} /></View>)}
    </View>
  );
}

// A sheet over the choices: landscape, the left side (w pt wide), so the match panel stays in view; portrait, it stands on the foot.
// Done, Android back, Escape on the web and, in portrait, a tap beside it close it.
export function Sheet({ title, w, close, children }: { title: string; w: number; close: () => void; children: ReactNode }) {
  const { land, side, pad } = useFrame();
  useEffect(() => { // added after the Shell's back, so it runs first
    if (Platform.OS !== 'web') { const sub = BackHandler.addEventListener('hardwareBackPress', () => { close(); return true; }); return () => sub.remove(); }
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', key);
    return () => document.removeEventListener('keydown', key);
  }, [close]);
  // shortcut: with TalkBack on Android the strip stays reachable under a sheet (accessibilityViewIsModal is iOS only); hide it when a sheet is a screen of its own
  // shortcut: on the web the focus leaves the covered key but Tab still reaches it (as the Shop's sheet); hold it in the sheet when the web game has keyboard players
  useEffect(() => { if (Platform.OS === 'web') (document.activeElement as HTMLElement | null)?.blur(); }, []);
  return (
    <View style={[StyleSheet.absoluteFill, land && { right: undefined, width: side + w + 8 }]} accessibilityViewIsModal>
      {!land && <Pressable onPress={close} aria-hidden tabIndex={-1} style={[StyleSheet.absoluteFill, { backgroundColor: C.menu + 'A6' }]} />}
      <View testID="setup-sheet" style={[styles.sheet, land ? { top: 0, paddingLeft: side, paddingRight: 8, paddingTop: pad.top + 10, borderTopRightRadius: 5, borderBottomRightRadius: 5 } : { paddingHorizontal: side, borderTopLeftRadius: 8, borderTopRightRadius: 8 }, { paddingBottom: Math.max(pad.bottom, 16) }]}>
        <View style={styles.head}>
          <Txt accessibilityRole="header" style={styles.title}>{title}</Txt>
          <Slab paint={CREAM} lip={3} radius={3} onPress={close} hitSlop={SLOP} face={styles.done}><Txt style={styles.doneText}>Done</Txt></Slab>
        </View>
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  face: { borderWidth: 2, alignItems: 'center', justifyContent: 'center', gap: 4, paddingHorizontal: 2 },
  sheet: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: C.panel, paddingTop: 12, gap: 10 },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { fontFamily: FONT.display, fontSize: 18, lineHeight: 22, color: C.chalk },
  done: { height: 34, paddingHorizontal: 14, justifyContent: 'center' },
  doneText: { fontFamily: FONT.bold, fontSize: 13.5, lineHeight: 17, color: C.ink },
});
