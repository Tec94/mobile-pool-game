// The pieces of a setup in the Cards layout: a card of the hand, the rack a game card shows, the Rules key with its rows, and the sheet over the choices.
import * as Haptics from 'expo-haptics';
import { type ReactNode, useEffect } from 'react';
import { BackHandler, Platform, Pressable, StyleSheet, type TextStyle, View, type ViewStyle } from 'react-native';
import { P, rack } from '../physics/engine';
import type { Settings } from '../settings/settings';
import { C, CREAM, DARK, FONT, type Paint } from '../theme';
import { whole } from './setupText';
import { useFrame, usePanel } from './shell';
import { BallArt, feel, Keys, Slab, SLOP, Txt } from './slab';
import { KEY, ROW } from './stage';

// One card of a hand (a radio): as tall as its row. Picked = CHOSEN round it, so a pick moves nothing in it. closed = a tap picks nothing: no haptic.
export function Card({ id, name, on, closed, paint = DARK, width, onPress, children }: { id: string; name: string; on: boolean; closed?: boolean; paint?: Paint; width?: number; onPress: () => void; children: ReactNode }) {
  return (
    <View testID={id} style={width ? { width } : { flex: 1 }}>
      <Slab paint={paint} onPress={() => { if (!on && !closed) feel(Haptics.selectionAsync); onPress(); }} accessibilityRole="radio" accessibilityLabel={name} accessibilityState={{ checked: on }} aria-checked={on}
        hitSlop={{ top: 2, bottom: 2 }} chosen={on} style={{ flex: 1 }} face={styles.face}>{children}</Slab>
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
  // shortcut: on the web the caller makes the whole body inert, so in landscape the match panel is dead there and live on a phone, and Tab still reaches Back in the strip; hold the focus in the sheet when the web game has keyboard players
  // shortcut: with TalkBack on Android the strip stays reachable under a sheet (accessibilityViewIsModal is iOS only); hide it when a sheet is a screen of its own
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

// The key of the rules in force: it opens their rows (RuleRows) in a Sheet; 9-ball has none. It is then as a locked key, not dimmed whole: its text can be read. show = a narrow key has room for its name or the rules only; face = the caller's own style on the face.
export function RulesKey({ game, rules, height, show, face, onPress }: { game: 8 | 9; rules: string; height: number; show?: 'name' | 'rules'; face?: ViewStyle | false; onPress: () => void }) {
  const none = game === 9, text = none ? 'None in 9-ball' : rules, faint = none && { opacity: C.lockText };
  return (
    <Slab paint={none ? [C.keyLock, 'transparent'] : DARK} lip={3} radius={3} onPress={onPress} disabled={none} style={{ opacity: 1 }} hitSlop={{ top: 4, bottom: 4 }} accessibilityLabel={`Rules: ${text}`} face={[TERM.wideKey, face, { height }]}>
      {show !== 'rules' && <Txt style={TERM.cap}>Rules</Txt>}
      <Txt numberOfLines={2} style={[TERM.value, { flex: 1 }, faint]}>{show !== 'name' && whole(text)}</Txt>
      <Txt style={[TERM.dim, faint]}>›</Txt>
    </Slab>
  );
}

type Rules = Pick<Settings, 'callAll' | 'bank'>;
// The 8-ball rules' two rows. wide = the screen's panel is the wide one.
export const RuleRows = ({ value, pick, wide }: { value: Rules; pick: (p: Partial<Rules>) => void; wide?: boolean }) => <>
  <Line label="Call shots" wide={wide}><Keys label="Call shots" value={value.callAll} pick={callAll => pick({ callAll })} options={[['Every shot', true], ['Only the 8-ball', false]]} /></Line>
  <Line label="Bank shots" wide={wide}><Keys<Rules['bank']> label="Bank shots" value={value.bank} pick={bank => pick({ bank })} options={[['Off', 0], ['8-ball only', 1], ['Every ball', 2]]} /></Line>
</>;

const LABEL = 82; // a row label's width beside its keys: "BANK SHOTS" (76.3 pt) on one line
const NARROW = 430; // up to NARROW pt wide a row's label goes above its keys

// A row: its label, centred on the key face, then its keys. Up to 430 pt wide the label goes above.
// The keys' box has a set width and stretches its child: on a phone, Yoga sizes a wrapping row that shrinks to its
// keys a fraction too narrow, so the last key wraps, and gives the row one line's height, so rows overlap.
function Line({ label, wide, children }: { label: string; wide?: boolean; children: ReactNode }) {
  const { width, side, land } = useFrame(), narrow = width <= NARROW, panel = usePanel(wide);
  return (
    <View style={[styles.line, narrow && { flexDirection: 'column', alignItems: 'stretch', gap: 4 }]}>
      <Txt style={[styles.label, !narrow && { marginBottom: 3 }]}>{label}</Txt>
      <View style={!narrow && { width: width - 2 * side - LABEL - (land ? panel + 16 : 0) }}>{children}</View>
    </View>
  );
}

// The type of a setup's terms, and a wide key's face.
export const TERM = {
  cap: { fontFamily: FONT.bold, fontSize: 11, lineHeight: 14, letterSpacing: 0.6, textTransform: 'uppercase', color: C.chalk, opacity: 0.6 },
  value: { fontFamily: FONT.bold, fontSize: 12.5, lineHeight: 14.5, color: C.chalk, fontVariant: ['tabular-nums'] },
  dim: { fontFamily: FONT.semi, fontSize: 12, lineHeight: 15, color: C.chalk + 'B3', fontVariant: ['tabular-nums'] },
  wideKey: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 10 },
} satisfies Record<string, TextStyle | ViewStyle>;

const styles = StyleSheet.create({
  face: { alignItems: 'center', justifyContent: 'center', gap: 4, paddingHorizontal: 4, paddingVertical: 2 },
  line: { flexDirection: 'row', alignItems: 'center' },
  label: { ...TERM.cap, width: LABEL },
  sheet: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: C.panel, paddingTop: 12, gap: 10 },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', height: ROW, marginVertical: (KEY - ROW) / 2 }, // Done takes a 44 pt touch, and nothing moves
  title: { fontFamily: FONT.display, fontSize: 18, lineHeight: 22, color: C.chalk },
  done: { height: 34, paddingHorizontal: 14, justifyContent: 'center' },
  doneText: { fontFamily: FONT.bold, fontSize: 13.5, lineHeight: 17, color: C.ink },
});
