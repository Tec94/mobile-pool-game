// The match HUD (screens spec: player plates, the 9-ball strip, the banner) and the results card. What they show comes
// from src/ui/hud.ts; this file only draws it.
import { type ReactNode, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { type LayoutChangeEvent, ScrollView, StyleSheet, Text, useWindowDimensions, View, type ViewStyle } from 'react-native';
import Animated from 'react-native-reanimated';
import type { EdgeInsets } from 'react-native-safe-area-context';
import { P } from '../physics/engine';
import type { State } from '../rules/rules';
import { RAIL, type View as TableView } from '../render/table';
import { BALLS, C, CREAM, DARK, FONT, MODE, type Paint } from '../theme';
import { banner, clockText, fresh, type Plate, plates, strip } from './hud';
import { num, Slab, Txt, TYPE } from './slab';
import type { StyleId } from '../ai/styles';
import { NICK } from '../tournament/bracket';
import { Glyph } from './Glyph';

const RED = BALLS[2]; // fouls reuse the three-ball red (Quiet Slate)
const LINE = C.chalk + '66'; // chalk hairline at 40%: 3:1 on the ground
const GOLD: Paint = [C.gold, '#B48C12'];
const POP = { animationName: { from: { opacity: 0, transform: [{ scale: 0.95 }] } }, animationDuration: '200ms', animationTimingFunction: 'ease-out' } as const; // a new ruling pops in
const TOP = 4, PLATE = 44, STRIP = 24, STRIP_PIP = 18, LIP = 3, FRAME = 30, KEY = 56, NAME = 144; // KEY = the width of the pause button (Btn minWidth); NAME = the widest plate in landscape: a 14 letter name and its padding
// Screen units the HUD takes above the table: the plates, and in 9-ball the strip of balls under them.
export const hudHeight = (game: number) => TOP + PLATE + 8 + (game === 9 ? STRIP : 0);

// The plates row sits above the table. The pause button comes in as `pause` at the start of the row (top left); the push
// out button, when the rules offer one, comes in as a child at the end. wait = what the AI is doing, for the banner.
// score = frames won in a race, as a chip beside each plate.
// Every box of the row is as tall as the row (PLATE), by `alignItems: 'stretch'`, with its text at the centre of its
// face. On a phone a slab in a row of a fixed height takes that height anyway (Yoga's legacy stretch), where a browser
// keeps it small: the stretch makes the two agree.
// clock = a live match's shot clock (ShotClock), after the pause button. The plates and frame chips are each a polite live
// region, not the row: Android reads a region out whole on any change inside it, so a row with the clock in it would be
// read every second.
// style = the AI's tournament style (seat 1): its glyph after the name.
// trick = the state of the player's cue trick, after the player's name: its uses left as pips, or a short word
// (dim = it cannot act now; label = the same for a screen reader).
export interface Trick { text: string; dim?: boolean; label: string }
export function MatchHud({ rules, names, push, view, pad, calm, wait, tag, score, pause, clock, style, trick, free, children }: { rules: State; names: string[]; push: boolean; view: TableView; pad: EdgeInsets; calm: boolean; wait?: string; tag?: string; score?: readonly number[]; pause: ReactNode; clock?: ReactNode; style?: StyleId; trick?: Trick | null; free?: boolean; children?: ReactNode }) {
  const [a, b] = plates(rules, names), nine = strip(rules), next = nine.find(q => q.next);
  // Landscape: the banner sits between the plates, above the table, where it covers no pocket. Portrait: over the
  // foot rail, between the corner pockets.
  // 9-ball: both players share the balls, so the strip sits under the seam of the two plates. Landscape: that is the
  // middle of the table. Portrait: the seam, measured, as the pause button and the rail shift it off the table's middle.
  const [seam, setSeam] = useState(0), left = Math.max(pad.left, 8), right = Math.max(pad.right, 8), wide = 9 * STRIP_PIP + 8 * 4;
  // Landscape: the banner lies at the middle of the row and may be as wide as the free part of the row lets it be on its
  // narrower side (the row's own gaps stay clear): it never meets a plate, a chip or the push out button. The free part
  // keeps 160 pt: on a narrow phone the plates give way first (down to their 112), then the banner.
  const row = useWindowDimensions().width - left - right, [room, setRoom] = useState(160);
  const fit = (e: LayoutChangeEvent) => { const { x, width } = e.nativeEvent.layout; setRoom(2 * Math.min(row / 2 - x, x + width - row / 2)); };
  const mid = !view.land && seam ? left + seam - (score ? 3 * 8 + 2 * FRAME : 8) / 2 : view.ox + (view.land ? P.L : P.W) * view.s / 2; // the middle of the gaps (8) and frame chips between the plates
  const frames = (i: number) => score && (
    <Slab paint={i ? DARK : CREAM} lip={LIP} radius={3} face={styles.frames}>
      <Txt accessibilityLiveRegion="polite" accessibilityLabel={`${names[i]}: ${score[i]} ${score[i] === 1 ? 'frame' : 'frames'}`} style={[styles.framesText, !i && { color: C.ink }]}>{score[i]}</Txt>
    </Slab>
  );
  const say = <Banner rules={rules} push={push} calm={calm} wait={wait} tag={tag} free={free} fill={view.land ? room : 0} style={view.land ? styles.over : { position: 'absolute', top: view.oy - RAIL * view.s + 4, left: view.ox, width: P.W * view.s, paddingHorizontal: 0.12 * view.s }} />;
  return (
    <>
      {/* Landscape: the rail starts under the HUD, so the row spans the window. The plates are as wide as their text and
          sit at the two ends; the banner lies over the middle of the row, which is the middle of the table. A spacer
          the size of the pause button keeps the two sides alike when no push out button is there. */}
      <View style={[styles.hud, { top: pad.top + TOP, left, right }]}>
        <View style={styles.row}>
          {pause}{clock}<PlateView p={a} land={view.land} trick={trick} />{frames(0)}{view.land && <View style={styles.gap} onLayout={fit} />}{frames(1)}<PlateView p={b} land={view.land} onX={setSeam} style={style} />{children || (view.land && <View style={styles.even} />)}
        </View>
        {view.land && say}
      </View>
      {nine.length > 0 && (
        <View style={[styles.nine, { top: pad.top + TOP + PLATE + 7, left: mid - wide / 2, width: wide }]} accessible accessibilityLabel={`${next ? `Ball ${next.id} to hit. ` : ''}Potted: ${nine.filter(q => q.gone).map(q => q.id).join(', ') || 'none'}`}>
          {nine.map(q => (
            <Pip key={q.id} id={q.id} gone={q.gone} size={STRIP_PIP} style={q.next ? styles.next : undefined}>
              <Text maxFontSizeMultiplier={1} style={[styles.num, { color: q.gone ? C.chalk + '80' : q.id === 8 ? C.white : C.ink }]}>{q.id}</Text>
            </Pip>
          ))}
        </View>
      )}
      {!view.land && say}
    </>
  );
}

// A live match's shot clock: the whole seconds left, counted down from the server's last clock (a new object each time it
// is sent), red for the last 10. Nothing while it is stopped. Not a live region: it would be read out every second.
// left counts the last shot's roll too, so the chip holds at 45 while the balls move and counts once they rest.
// A turn-by-turn game's clock (#254) is a day: hours, then minutes, then seconds (hud.ts clockText).
export function ShotClock({ clock, async }: { clock: { left: number } | null; async: boolean }) {
  const from = useMemo(() => Date.now(), [clock]), [, tick] = useReducer((n: number) => n + 1, 0);
  useEffect(() => { const id = setInterval(tick, 250); return () => clearInterval(id); }, []);
  if (!clock?.left) return null;
  const c = clockText(Math.max(0, Math.ceil((clock.left - (Date.now() - from)) / 1000)), async);
  return (
    <View style={{ flexDirection: 'row' }}>
      <Slab paint={DARK} lip={LIP} radius={3} face={styles.frames}>
        <Txt numberOfLines={1} adjustsFontSizeToFit accessibilityLabel={c.label} style={[styles.framesText, c.red && { color: RED }]}>{c.text}</Txt>
      </Slab>
    </View>
  );
}

// Line 1 the name; line 2 the group's pips (hollow once potted), or Open / Break / On the 8, or the 9-ball foul warning.
// The player to shoot is a cream slab with ink text, the other a dark one.
function PlateView({ p, land, onX, style, trick }: { p: Plate; land: boolean; onX?: (x: number) => void; style?: StyleId; trick?: Trick | null }) {
  const ink = p.on ? C.ink : C.chalk, edge = p.on ? C.ink + '66' : LINE;
  return (
    <View onLayout={onX && (e => onX(e.nativeEvent.layout.x))} accessible accessibilityLiveRegion="polite" accessibilityLabel={style ? `${p.label}, ${NICK[style]}` : trick ? `${p.label}, ${trick.label}` : p.label} style={land ? styles.plateLand : styles.plate}>
      <Slab paint={p.on ? CREAM : DARK} lip={LIP} radius={3} style={{ flex: 1 }} face={styles.plateFace}>
        <View style={styles.l1}><Text maxFontSizeMultiplier={1.2} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={[styles.name, { color: ink, flexShrink: 1 }]}>{p.name}</Text>{style && <Glyph id={style} size={12} color={ink} />}{!!trick?.text && <Text maxFontSizeMultiplier={1.2} numberOfLines={1} style={[styles.l2Text, { color: ink, opacity: trick.dim ? 0.4 : 0.85 }]}>{trick.text}</Text>}</View>
        {(p.pips.length > 0 || !!p.text) && <View style={styles.l2}>{/* 9-ball has no line 2 until the foul warning: the name sits at the centre */}
          {p.pips.map(q => <Pip key={q.id} id={q.id} gone={q.gone} size={10} edge={edge} />)}
          {!!p.text && <Text maxFontSizeMultiplier={1.2} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={[styles.l2Text, { color: ink + 'B3' }, p.warn && { color: RED }]}>{p.text}</Text>}
        </View>}
      </Slab>
    </View>
  );
}

// A ball as a flat disc: solid, or a white disc with a colour band for a stripe; a potted ball is an outline only.
// edge = the outline colour on the face behind it (dark balls on the dark ground, white ones on cream).
function Pip({ id, gone, size, edge = LINE, style, children }: { id: number; gone: boolean; size: number; edge?: string; style?: ViewStyle; children?: ReactNode }) {
  const hue = BALLS[(id - 1) % 8];
  return (
    <View style={[{ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center' }, gone ? { borderWidth: 1.5, borderColor: edge } : { backgroundColor: id > 8 ? C.white : hue, overflow: 'hidden' }, (edge !== LINE ? id > 8 : id === 7 || id === 8) && !gone && { borderWidth: 1, borderColor: edge }, style]}>
      {!gone && id > 8 && <View style={{ position: 'absolute', left: 0, right: 0, top: size / 4, height: size / 2, backgroundColor: hue }} />}
      {children}
    </View>
  );
}

// The ruling on the last shot for a moment (a foul a little longer, in red), then only what the player still has to do
// (drag the cue ball in hand, call the 8, push out on), which stays until it is done.
// fill = landscape: the banner is as tall as the row, at most this wide; 0 = portrait: it is as small as its text.
function Banner({ rules, push, calm, wait, tag, free, fill, style }: { rules: State; push: boolean; calm: boolean; wait?: string; tag?: string; free?: boolean; fill: number; style: ViewStyle }) {
  const { note, foul, hint } = banner(rules, push, wait, free, tag), [shown, setShown] = useState({ n: 0, old: true }), last = useRef<{ note: string; balls: number[] } | null>(null);
  useEffect(() => { // a new shot (its balls) or a new ruling pops the note; anything else ends it
    if (!fresh(last.current, note, rules.balls)) { setShown(s => (s.old ? s : { ...s, old: true })); return; }
    last.current = { note, balls: rules.balls };
    setShown(s => ({ n: s.n + 1, old: false }));
    const t = setTimeout(() => setShown(s => ({ ...s, old: true })), foul ? 2800 : 2600);
    return () => clearTimeout(t);
  }, [note, foul, rules.balls]);
  const say = shown.old ? '' : note;
  return (
    <View pointerEvents="none" style={[{ alignItems: 'center' }, style]}>
      {!!(say || hint) && <Animated.View key={shown.n} role="status" accessibilityLiveRegion="polite" style={[styles.banner, !!fill && { flex: 1, maxWidth: fill }, !calm && POP]}>
        <Slab paint={DARK} lip={LIP} radius={3} style={!!fill && { flex: 1 }} face={styles.bannerFace}>
          <Text maxFontSizeMultiplier={1.3} numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.75} style={styles.bannerText}>
            {!!say && <Text style={foul && { color: RED }}>{say}</Text>}{say && hint ? ' ' : ''}{hint}
          </Text>
        </Slab>
      </Animated.View>}
    </View>
  );
}

// The end of the rack, as a mosaic: a tall slab says who won and why (gold when the player at the phone won, or anyone in
// pass and play; dark when the AI won), with the frame score huge in a race; the pay, the level and the buttons come in
// as children beside it (under it in portrait). foot = a last line on the slab (the Rival's rating).
export function Results({ rules, title, kind = 'Pass and play', gold, score, names, foot, children }: { rules: State; title: string; kind?: string; gold: boolean; score?: readonly number[]; names: string[]; foot?: string; children: ReactNode }) {
  const { width, height } = useWindowDimensions(), land = width > height, ink = gold ? C.ink : C.chalk;
  return (
    <View style={styles.sheet} pointerEvents="box-none">
      <ScrollView style={styles.scroll} contentContainerStyle={[styles.mosaic, land && styles.wide]} accessibilityViewIsModal>
        <Slab paint={gold ? GOLD : DARK} style={land ? styles.tall : undefined} face={styles.win}>
          <Txt style={[TYPE.small, { color: ink }]}>{kind} · {rules.game}-ball</Txt>
          <Txt accessibilityRole="header" style={[styles.title, { color: ink }]}>{title}</Txt>
          {!!rules.note && <Txt style={[TYPE.body, { color: ink }]}>{rules.note}</Txt>}
          {score && <Txt accessibilityLabel={`${names[0]} ${score[0]}, ${names[1]} ${score[1]}`} style={[styles.score, { color: ink }]}>{score[0]}–{score[1]}</Txt>}
          {!!foot && <Txt style={[TYPE.body, styles.foot, { color: ink }]}>{foot}</Txt>}
        </Slab>
        <View style={[styles.side, land && { flex: 1 }]}>{children}</View>
      </ScrollView>
    </View>
  );
}

// A pay line of the results: the XP in a gold chip, "× 2" in a blue chip when Fresh Chalk doubled it, and what it paid.
// A line that paid nothing is not shown.
export function PayRow({ label, xp, coins, twice }: { label: string; xp: number; coins: number; twice?: boolean }) {
  if (!xp && !coins) return null;
  const k = twice ? 2 : 1;
  return (
    <View style={styles.payRow} accessible accessibilityLabel={`${label}: ${k * xp} XP, ${k * coins} coins${twice ? ', doubled by Fresh Chalk' : ''}`}>
      <Txt style={[TYPE.body, styles.payLabel]}>{label}</Txt>
      <Slab paint={GOLD} lip={LIP} radius={3} face={styles.payChip}><Txt style={styles.chipNum}>{num(xp)}</Txt></Slab>
      {twice && <><Txt style={TYPE.body}>×</Txt><Slab paint={MODE.daily} lip={LIP} radius={3} face={styles.payChip}><Txt style={styles.chipNum}>2</Txt></Slab><Txt style={[TYPE.small, { color: C.blue }]}>Fresh Chalk</Txt></>}
      <Txt style={[TYPE.body, styles.payAll]}>{num(k * xp)} XP · {num(k * coins)} coins</Txt>
    </View>
  );
}

// The total of the pay: XP in gold, coins in chalk. None when the match paid nothing.
export function PayTotal({ xp, coins }: { xp: number; coins: number }) {
  if (!xp && !coins) return null;
  return (
    <Slab paint={DARK} face={styles.total}>
      <Txt style={[styles.big, { color: C.gold }]}>+{num(xp)} XP</Txt>
      <Txt style={styles.big}>+{num(coins)} coins</Txt>
    </Slab>
  );
}

// A button of a card or the results: cream = the one that goes on (Resume, Rematch, Next rack), dark on the ground, or by
// default a key-off face, which reads on a dark card. Its lip's room is padding, so the flat one is a 44 pt touch too.
// disabled = dim, and takes no tap.
export function Act({ label, paint, disabled, onPress }: { label: string; paint?: Paint; disabled?: boolean; onPress: () => void }) {
  return (
    <Slab paint={paint ?? [C.keyOff, 'transparent']} lip={paint ? LIP : 0} radius={3} onPress={onPress} disabled={disabled} accessibilityLabel={label} style={!paint && { paddingTop: LIP }} face={styles.act}>
      <Txt style={[styles.actText, paint === CREAM && { color: C.ink }]}>{label}</Txt>
    </Slab>
  );
}

const styles = StyleSheet.create({
  hud: { position: 'absolute' },
  even: { width: KEY },
  gap: { flex: 1, minWidth: 160 },
  row: { flexDirection: 'row', alignItems: 'stretch', gap: 8, height: PLATE },
  over: { position: 'absolute', top: 0, bottom: 0, left: 0, right: 0 }, // the banner in landscape: over the middle of the row
  plate: { flex: 1 }, // portrait: the two plates share the row
  plateLand: { minWidth: 112, maxWidth: NAME, flexShrink: 1 }, // 112 = seven pips (7 x 10 + 6 x 3) and the padding: the plate keeps its width when the groups are set
  plateFace: { paddingHorizontal: 12, justifyContent: 'center', gap: 4 },
  name: { fontFamily: FONT.display, fontSize: 14, lineHeight: 17 },
  l1: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  l2: { flexDirection: 'row', alignItems: 'center', gap: 3, height: 14 }, // fixed height: the plate never grows
  l2Text: { fontFamily: FONT.bold, fontSize: 12, lineHeight: 14, fontVariant: ['tabular-nums'] },
  frames: { width: FRAME, alignItems: 'center', justifyContent: 'center' },
  framesText: { fontFamily: FONT.display, fontSize: 17, color: C.chalk, fontVariant: ['tabular-nums'] },
  nine: { position: 'absolute', flexDirection: 'row', justifyContent: 'center', gap: 4, height: STRIP_PIP },
  num: { fontFamily: FONT.bold, fontSize: 10, lineHeight: 18, fontVariant: ['tabular-nums'] },
  next: { borderWidth: 2, borderColor: C.chalk }, // inside the box: the pip keeps its size
  banner: { maxWidth: '100%' },
  bannerFace: { paddingVertical: 4, paddingHorizontal: 12, justifyContent: 'center' },
  bannerText: { color: C.chalk, fontFamily: FONT.bold, fontSize: 13, lineHeight: 16, textAlign: 'center' },
  sheet: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, alignItems: 'center', justifyContent: 'center', padding: 16, backgroundColor: C.menu + 'E6' },
  scroll: { flexGrow: 0, maxWidth: '100%' }, // a long pay list scrolls on a short landscape phone
  mosaic: { width: 340, maxWidth: '100%', gap: 16 },
  wide: { width: 700, flexDirection: 'row', alignItems: 'center', gap: 24 }, // the slab is as tall as its text, at the middle of the pay beside it
  tall: { width: 280 },
  win: { padding: 16, gap: 6 },
  title: { fontFamily: FONT.display, fontSize: 30, lineHeight: 32, letterSpacing: -0.5, writingDirection: 'ltr' }, // ltr: a right-to-left name must not turn the sentence round
  score: { fontFamily: FONT.display, fontSize: 84, lineHeight: 88, letterSpacing: -2, fontVariant: ['tabular-nums'] },
  foot: { paddingTop: 6 },
  side: { gap: 8, justifyContent: 'center' },
  payRow: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 34 },
  payLabel: { minWidth: 64 },
  payChip: { minWidth: 44, height: 26, paddingHorizontal: 8, alignItems: 'center', justifyContent: 'center' },
  chipNum: { fontFamily: FONT.display, fontSize: 15, color: C.ink, fontVariant: ['tabular-nums'] },
  payAll: { marginLeft: 'auto', fontVariant: ['tabular-nums'] },
  total: { flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap', columnGap: 12, paddingHorizontal: 16, paddingVertical: 8 },
  big: { fontFamily: FONT.display, fontSize: 26, lineHeight: 30, color: C.chalk, fontVariant: ['tabular-nums'] },
  act: { minHeight: 41, paddingHorizontal: 16, paddingVertical: 4, alignItems: 'center', justifyContent: 'center' },
  actText: { fontFamily: FONT.bold, fontSize: 15, color: C.chalk, textAlign: 'center' },
});
