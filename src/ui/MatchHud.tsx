// The match HUD (screens spec: player plates, the 9-ball strip, the banner) and the results card. What they show comes
// from src/ui/hud.ts; this file only draws it.
import { Children, type ReactNode, type RefObject, useEffect, useLayoutEffect, useMemo, useReducer, useRef, useState } from 'react';
import { AccessibilityInfo, type LayoutChangeEvent, Platform, ScrollView, StyleSheet, Text, useWindowDimensions, View, type ViewStyle } from 'react-native';
import Animated, { type SharedValue, useAnimatedStyle, useReducedMotion, useSharedValue } from 'react-native-reanimated';
import { scheduleOnUI } from 'react-native-worklets';
import type { EdgeInsets } from 'react-native-safe-area-context';
import { P } from '../physics/engine';
import type { State } from '../rules/rules';
import type { Box } from '../render/cue';
import { RAIL, type View as TableView } from '../render/table';
import { BALLS, C, CREAM, DARK, FONT, FOUL, MODE, type Paint, SECOND } from '../theme';
import { banner, clockText, FIRST_SHOT, fresh, lostNote, noteKey, type Plate, plates, spoken, strip, toShoot } from './hud';
import { BallArt, num, Slab, SLOP, Txt, TYPE } from './slab';
import { fmt } from './count';
import type { StyleId } from '../ai/styles';
import { NICK } from '../tournament/bracket';
import { Glyph } from './Glyph';
import { BEAT, BEAT_CALM, FADE, POP } from './motion';
import type { Clock, ClockDef } from '../career/clock';
import { levelOf } from '../progress/profile';
import { useFrame } from './shell';
import { paySizes } from './stage';
import { DropTile, type TileDrop } from './loot/DropTile';
import { Mark } from './loot/icons';
import { GOLD } from './loot/marks';
import { bump, Dust, eo, EZ, jump, keys, mix, Num, pressY, seg, useBeats, useClock, useReached } from './loot/play';
import { results, SKIP_GUARD } from './loot/timeline';

const LINE = C.chalk + '66'; // chalk hairline at 40%: 3:1 on the ground
export const CLOCK_W = 44; // the clock against the AI's slot: a 40 pt chip and a gap
const TOP = 4, PLATE = 44, STRIP = 24, STRIP_PIP = 18, LIP = 3, FRAME = 30, KEY = 56, NAME = 144; // KEY = the width of the pause button (Btn minWidth); NAME = the widest plate in landscape: a 14 letter name and its padding
// Screen units the HUD takes above the table: the plates, and in 9-ball the strip of balls under them.
export const hudHeight = (game: number) => TOP + PLATE + 8 + (game === 9 ? STRIP : 0);

// The plates row sits above the table. The pause button comes in as `pause` at the start of the row (top left); the push
// out button, when the rules offer one and it has no other place, comes in as a child at the end (keep = hold its room). wait = what the AI is doing, for the banner.
// score = frames won in a race, as a chip beside each plate; races = each side's race when the sides race to different
// counts or by a Career rule sheet (career/sheet.ts), under its score on the chip.
// Every box of the row is as tall as the row (PLATE), by `alignItems: 'stretch'`, with its text at the centre of its
// face. On a phone a slab in a row of a fixed height takes that height anyway (Yoga's legacy stretch), where a browser
// keeps it small: the stretch makes the two agree.
// clock = a live match's shot clock (ShotClock), after the pause button. The plates and frame chips are each a polite live
// region, not the row: Android reads a region out whole on any change inside it, so a row with the clock in it would be
// read every second.
// style = the AI's tournament style (seat 1): its glyph after the name.
// trick = the state of the player's cue trick, after the player's name: its uses left as pips, or a short word
// (dim = it cannot act now; label = the same for a screen reader). token = the opponent's slot of the same shape, after
// its name (a boss's trick or a mood's meter); none draws nothing. fouls = the three-fouls counts (hud.ts plates).
// down = the balls that fell in the shot in play (hud.ts plates), read at each draw; drop = the frame loop draws this HUD again, alone, as one falls.
export interface Trick { text: string; dim?: boolean; label: string }
export function MatchHud({ rules, names, push, view, pad, calm, wait, tag, score, races, pause, clock, style, trick, token, free, fouls, down, drop, rule, band, came, mine, cheer, seat, held, dead, keep, novice, children }: { dead?: number; rules: State; names: string[]; push: boolean; view: TableView; pad: EdgeInsets; calm: boolean; came?: boolean; mine?: boolean; cheer?: boolean; seat?: number; held?: boolean; wait?: string; tag?: string; score?: readonly number[]; races?: readonly number[]; pause: ReactNode; clock?: ReactNode; style?: StyleId; trick?: Trick | null; token?: Trick | null; free?: boolean; fouls?: readonly number[]; down: () => number[]; drop: RefObject<() => void>; rule?: string; band?: Box; keep?: boolean; novice?: boolean; children?: ReactNode }) {
  const [, draw] = useReducer((n: number) => n + 1, 0); useEffect(() => { drop.current = draw; return () => { drop.current = () => {}; }; }, []);
  const [a, b] = plates(rules, names, fouls, down()), nine = strip(rules, down()), next = nine.find(q => q.next);
  // Landscape: the banner sits between the plates, above the table, where it covers no pocket. Portrait: in
  // its band under the table (band: cue.ts shotLayout), or with none over the foot rail, between the corner pockets.
  // 9-ball: both players share the balls, so the strip sits under the seam of the two plates. Landscape: that is the
  // middle of the table. Portrait: it hangs on the seam itself, as the pause button and the rail shift that off the table's middle.
  const left = Math.max(pad.left, 8), right = Math.max(pad.right, 8), wide = 9 * STRIP_PIP + 8 * 4;
  // Landscape: the banner lies at the middle of the row and may be as wide as the free part of the row lets it be on its
  // narrower side (the row's own gaps stay clear): it never meets a plate, a chip or the push out button. The free part
  // keeps 160 pt: on a narrow phone the plates give way first (down to their 112), then the banner.
  const row = useWindowDimensions().width - left - right, [room, setRoom] = useState(160);
  const fit = (e: LayoutChangeEvent) => { const { x, width } = e.nativeEvent.layout; setRoom(2 * Math.min(row / 2 - x, x + width - row / 2)); };
  const frames = (i: number) => score && (
    <Slab paint={i ? DARK : CREAM} lip={LIP} radius={3} face={styles.frames}>
      <Txt accessibilityLiveRegion="polite" accessibilityLabel={races ? `${names[i]}: ${score[i]} of ${races[i]} ${races[i] === 1 ? 'rack' : 'racks'}` : `${names[i]}: ${score[i]} ${score[i] === 1 ? 'frame' : 'frames'}`} style={[styles.framesText, !i && { color: C.ink }]}>{score[i]}</Txt>
      {races && <Txt aria-hidden style={[styles.raceText, !i && { color: C.ink }]}>{`of ${races[i]}`}</Txt>}
    </Slab>
  );
  const balls = nine.length > 0 && (
    <View style={[styles.nine, view.land ? { top: pad.top + TOP + PLATE + 7, left: view.ox + P.L * view.s / 2 - wide / 2, width: wide } : { top: PLATE + 7, left: -wide / 2, width: wide }]} accessible accessibilityLabel={`${next ? `Ball ${next.id} to hit. ` : ''}Potted: ${nine.filter(q => q.gone).map(q => q.id).join(', ') || 'none'}`}>
      {nine.map(q => (
        <Pip key={q.id} id={q.id} gone={q.gone} size={STRIP_PIP} style={q.next ? styles.next : undefined}>
          <Text maxFontSizeMultiplier={1} style={[styles.num, { color: q.gone ? C.chalk + '80' : q.id === 8 ? C.white : C.ink }]}>{q.id}</Text>
        </Pip>
      ))}
    </View>
  );
  const shooter = toShoot(rules, (a.on ? a : b).label), told = useRef<Told>({ last: null, shooter }); // here, not in the banner: a turn of the phone mounts that again
  const say = <Banner rules={rules} shooter={shooter} told={told} push={push} calm={calm} wait={wait} tag={tag} free={free} rule={rule} came={came} mine={mine} names={names} novice={novice} cheer={cheer} seat={seat} held={held} dead={dead} fill={view.land ? room : band?.width ?? 0} style={view.land ? styles.over : band ? { position: 'absolute', ...band } : { position: 'absolute', top: view.oy - RAIL * view.s + 4, left: view.ox, width: P.W * view.s, paddingHorizontal: 0.12 * view.s }} />;
  return (
    <>
      {/* Landscape: the rail starts under the HUD, so the row spans the window. The plates are as wide as their text and
          sit at the two ends; the banner lies over the middle of the row, which is the middle of the table. A spacer
          the size of the pause button keeps the two sides alike when no push out button is there. */}
      <View style={[styles.hud, { top: pad.top + TOP, left, right }]}>
        <View style={styles.row}>
          {pause}{clock}<PlateView p={a} land={view.land} trick={trick} />{frames(0)}{view.land && <View style={styles.gap} onLayout={fit} />}{!view.land && balls && <View style={styles.seam}>{balls}</View>}{frames(1)}<PlateView p={b} land={view.land} style={style} trick={token} />{(view.land || keep || Children.toArray(children).length > 0) && <View style={styles.end}>{children}</View>}
        </View>
        {view.land && say}
      </View>
      {view.land && balls}
      {!view.land && say}
    </>
  );
}

// How to shoot, in portrait, for a player new to the game on a table with no match HUD (a lesson, a linked table): in the banner's band,
// else over the head rail, clear of its two pockets: at the foot rail it covered the line to the first lesson's pocket.
export const FirstShot = ({ rules, view, band, calm }: { rules: State; view: TableView; band?: Box; calm: boolean }) => {
  const told = useRef<Told>({ last: null, shooter: '' });
  return <Banner rules={rules} shooter="" told={told} push={false} calm={calm} wait={FIRST_SHOT} fill={band?.width ?? 0}
    style={{ position: 'absolute', ...band ?? { top: view.oy, left: view.ox, width: P.W * view.s, height: (P.L + RAIL) * view.s - 4, paddingHorizontal: 0.12 * view.s, justifyContent: 'flex-end' } }} />;
};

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
        <Txt numberOfLines={1} adjustsFontSizeToFit accessibilityLabel={c.label} style={[styles.framesText, c.red && { color: FOUL.dark }]}>{c.text}</Txt>
      </Slab>
    </View>
  );
}

// The clock against the AI (career/clock.ts), in the tools slot or the HUD row's spacer slot (GameScreen.tsx): the seconds left, red for the last 10, a bank of a
// minute or more as minutes and seconds, and an extension as its seconds ("+30", faded once spent) under them; a press with one left adds it. It
// polls the clock Game ticks and draws only when what it shows changes. The last 5 seconds beat once a second.
// The player's colours and "You" over the seconds: in landscape it ends the row after the opponent's plate (a slot after the
// pause key squeezes the banner at 667x375, QA #328 r2), so it must not read as the opponent's, nor its "+30" as a boss's pip.
export function AimClock({ clock, def, calm, onExtend }: { clock: RefObject<Clock | null>; def: ClockDef; calm: boolean; onExtend: () => void }) {
  const [, tick] = useReducer((n: number) => n + 1, 0), shown = useRef('');
  useEffect(() => { const id = setInterval(() => { const c = clock.current, k = c ? `${Math.ceil(c.left / 1000)} ${c.ext}` : ''; if (k !== shown.current) { shown.current = k; tick(); } }, 100); return () => clearInterval(id); }, []);
  const c = clock.current;
  if (!c) return null;
  const s = Math.ceil(c.left / 1000), of = 'shot' in def ? def.extensions ?? 0 : 0, add = 'shot' in def && c.ext > 0 && !c.out, beat = s > 0 && s <= 5;
  const label = `${'bank' in def ? 'Your aim bank' : 'Your clock'}: ${s} seconds${of ? `. ${c.ext} of ${of} ${of === 1 ? 'extension' : 'extensions'} left${add ? `. Tap for ${def.shot} seconds more` : ''}` : ''}`;
  return (
    <View style={{ flexDirection: 'row' }}>
      <Slab paint={CREAM} lip={LIP} radius={3} style={{ height: PLATE }} face={styles.clock} onPress={add ? onExtend : undefined} hitSlop={add ? SLOP : undefined} accessibilityRole={add ? 'button' : 'text'} accessibilityLabel={label}>
        <Txt aria-hidden style={[styles.raceText, styles.you]}>You</Txt>
        <Animated.View key={beat ? s : 'still'} style={[styles.clockIn, beat && (calm ? BEAT_CALM : BEAT)]}>
          <Txt numberOfLines={1} style={[styles.framesText, styles.clockText, { color: s <= 10 ? FOUL.cream : C.ink }]}>{s >= 60 ? `${Math.floor(s / 60)}:${`${s % 60}`.padStart(2, '0')}` : `${s}`}</Txt>
        </Animated.View>
        {of > 0 && <Txt aria-hidden numberOfLines={1} style={[styles.raceText, styles.you, !c.ext && { opacity: 0.3 }]}>{`+${(def as { shot: number }).shot}${of > 1 ? ` ×${c.ext}` : ''}`}</Txt>}
      </Slab>
    </View>
  );
}

// Line 1 the name; line 2 the group's pips (hollow once potted), or Open table / To break / On the 8, or the 9-ball foul warning.
// The player to shoot is a cream slab with ink text, the other a dark one. Its text stops at 1.2 times, so at the largest
// iOS text sizes a long press shows the plate in the middle of the screen (the large content viewer). The banner takes no touch: it has none.
function PlateView({ p, land, style, trick }: { p: Plate; land: boolean; style?: StyleId; trick?: Trick | null }) {
  const ink = p.on ? C.ink : C.chalk, red = p.on ? FOUL.cream : FOUL.dark, edge = p.on ? C.ink + '8C' : LINE; // ink at 55%: 3.7 : 1 on cream
  const label = [p.label, style && NICK[style], trick?.label].filter(Boolean).join(', ');
  return (
    <View accessible accessibilityLiveRegion="polite" accessibilityLabel={label} accessibilityShowsLargeContentViewer accessibilityLargeContentTitle={label} style={land ? styles.plateLand : styles.plate}>
      <Slab paint={p.on ? CREAM : DARK} lip={LIP} radius={3} style={{ flex: 1 }} face={[styles.plateFace, !p.pips.length && (!p.text || p.warn) && { paddingBottom: 5 }]}>
        <View style={styles.l1}><Text maxFontSizeMultiplier={1.2} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={[styles.name, { color: ink, flexShrink: 1 }]}>{p.name}</Text>{style && <Glyph id={style} size={12} color={ink} />}{!!trick?.text && <Text maxFontSizeMultiplier={1.2} numberOfLines={1} style={[styles.l2Text, { color: ink, opacity: trick.dim ? 0.4 : 0.85 }]}>{trick.text}</Text>}</View>
        {p.fouls > 0 && <View aria-hidden pointerEvents="none" style={styles.fouls}>{Array.from({ length: Math.min(2, p.fouls) }, (_, i) => <Text key={i} maxFontSizeMultiplier={1.2} style={[styles.foul, { color: red }]}>✕</Text>)}</View>}{/* fouls in a row under the three-fouls rule, one over the other in the plate's right padding: neither line has room on a portrait plate (the label reads them; the second foul's ruling warns) */}
        {(p.pips.length > 0 || !!p.text) && <View style={[styles.l2, p.warn && styles.warn]}>{/* 9-ball has no line 2: the name sits near the centre, and the foul warning goes under it, out of the flow, so the name does not rise */}
          {p.pips.map(q => <Pip key={q.id} id={q.id} gone={q.gone} size={10} edge={edge} />)}
          {!!p.text && <Text maxFontSizeMultiplier={1.2} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={[styles.l2Text, { color: ink + 'B3' }, p.warn && [styles.warnText, { color: red }]]}>{p.text}</Text>}
        </View>}
      </Slab>
    </View>
  );
}

// A ball as a flat disc: solid, or a white disc with a colour band for a stripe; a potted ball is an outline only.
// edge = the outline colour on the face behind it (the dark balls on the dark ground, every ball on cream: yellow and green fade into it).
function Pip({ id, gone, size, edge = LINE, style, children }: { id: number; gone: boolean; size: number; edge?: string; style?: ViewStyle; children?: ReactNode }) {
  const hue = BALLS[(id - 1) % 8];
  return (
    <View style={[{ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center' }, gone ? { borderWidth: 1.5, borderColor: edge } : { backgroundColor: id > 8 ? C.white : hue, overflow: 'hidden' }, (edge !== LINE || id === 7 || id === 8) && !gone && { borderWidth: 1, borderColor: edge }, style]}>
      {!gone && id > 8 && <View style={{ position: 'absolute', left: 0, right: 0, top: size / 4, height: size / 2, backgroundColor: hue }} />}
      {children}
    </View>
  );
}

// The ruling on the last shot for a moment (a foul a little longer, in red), then only what the player still has to do
// (drag the cue ball in hand, call the 8, push out on), which stays until it is done.
// fill = landscape, or portrait's band: the banner is as tall as the row or the band, at most this wide; 0 = portrait on the
// cloth: it is as small as its text.
// rule = the rack's rule (a Vesper rack). It stands dim when a banner with a fill has nothing else to say; on the cloth it
// does not stand (GameScreen.tsx puts it under the controls).
// The standing rule is no live region: the rack's first note said it once.
// Landscape: two lines at most (the banner is as tall as the row), the rule in a smaller face to fit two at 667x375.
// The hint waits for the note to go: side by side, the hint slid to the middle as the note went, and on a narrow banner they cut each other.
const LONG = 60; // a note of more characters (a stage's rule line, a long foul with "Your turn.") is drawn smaller, or on more lines in portrait
type Told = { last: { note: string; balls: number[] } | null; shooter: string }; // what VoiceOver said last
function Banner({ rules, shooter, told, push, calm, wait, tag, free, rule, came, mine, names, novice, cheer, seat, held, dead = 0, fill, style }: { dead?: number; rules: State; shooter: string; told: RefObject<Told>; push: boolean; calm: boolean; came?: boolean; mine?: boolean; names?: string[]; novice?: boolean; cheer?: boolean; seat?: number; held?: boolean; wait?: string; tag?: string; free?: boolean; rule?: string; fill: number; style: ViewStyle }) {
  const { note, foul, hint, turn } = banner(rules, push, wait, free, tag, came, mine, names, novice, cheer, seat), key = noteKey(note, came), [shown, setShown] = useState({ n: 0, old: true, ms: 0 }), last = useRef<{ note: string; balls: number[] } | null>(null), born = useRef(true), kept = useRef({ n: -1, say: '', turn: '' });
  useLayoutEffect(() => { // before the frame is drawn, or the hint shows alone for one frame; a new shot (its balls) or a new ruling pops the note, and so does the turn that comes back with an old one (a push out passed back); anything else ends it
    const first = born.current; born.current = false;
    if (!fresh(last.current, key, rules.balls)) { setShown(s => (s.old ? s : { ...s, old: true })); return; }
    last.current = { note: key, balls: rules.balls };
    setShown(s => ({ n: s.n + 1, old: false, ms: (first && !novice) || rules.phase === 'break' ? 5000 : foul ? 2800 : 2600 })); // the line a match or a rack opens on is read, not glanced at; a new player needs the one behind it, how to shoot
  }, [key, foul, rules.balls, rules.phase]);
  useEffect(() => { // live regions are Android and the web only: on iOS the banner says the ruling and the turn itself. Not at the end of a rack: the results say it
    if (Platform.OS !== 'ios' || rules.phase === 'over') return;
    const was = told.current, words = spoken(fresh(was.last, key, rules.balls) ? note : '', was.shooter, shooter);
    told.current = { last: key ? { note: key, balls: rules.balls } : was.last, shooter };
    if (words) AccessibilityInfo.announceForAccessibility(words);
  }, [key, shooter, rules.balls, rules.phase]);
  const pulled = useRef(dead);
  useEffect(() => { // dead = the pulls on a power bar that waits for a pocket: the line that asks for it comes in again, over a ruling too
    if (pulled.current === dead) return;
    pulled.current = dead; setShown(s => ({ ...s, n: s.n + 1, old: true }));
  }, [dead]);
  useEffect(() => { // held = the pause card is up: a note that came under it, or before it, has its whole time after it
    if (held || shown.old) return;
    const t = setTimeout(() => setShown(s => ({ ...s, old: true })), shown.ms);
    return () => clearTimeout(t);
  }, [held, shown]);
  const say = shown.old ? '' : note, was = kept.current, gone = !!say && !turn && was.n === shown.n && was.say === say && !!was.turn, said = gone ? was.turn : (say && turn) || ''; // gone = the player struck: "Your turn." goes, its room stays, so the note does not slide
  kept.current = { n: shown.n, say, turn: said };
  const words = said ? `${say} ${said}` : say, tip = say ? '' : hint, stand = !say && !tip && !!fill && !!rule, long = say === rule || words.length > LONG, small = !!fill && !tip && (stand || long);
  return (
    <View pointerEvents="none" style={[{ alignItems: 'center' }, style]}>
      {!!(say || tip || stand) && <Animated.View key={shown.n} role={stand ? undefined : 'status'} accessibilityLiveRegion={stand ? 'none' : 'polite'} aria-hidden={stand} style={[styles.banner, !!fill && { flex: 1, maxWidth: fill }, calm ? FADE : POP]}>{/* a new ruling pops in */}
        <Slab paint={DARK} lip={LIP} radius={3} style={!!fill && { flex: 1 }} face={styles.bannerFace}>
          <Text maxFontSizeMultiplier={1.3} numberOfLines={fill ? 2 : 4} adjustsFontSizeToFit minimumFontScale={0.75} accessibilityLabel={gone ? say : undefined} style={[styles.bannerText, small && styles.small]}>{/* on the cloth a text may take a third or a fourth line: 320 wide has room for about 20 letters in one */}
            {!!say && <Text style={foul && { color: FOUL.dark }}>{say}</Text>}<Text aria-hidden={gone} style={gone && { color: 'transparent' }}>{words.slice(say.length)}</Text>{tip}{stand && <Text style={styles.rule}>{rule}</Text>}
          </Text>
        </Slab>
      </Animated.View>}
    </View>
  );
}

// The end of the rack (the design's playResults): an opaque sheet, a screen of its own. A tall slab says who won and why
// (gold when the player at the phone won, or anyone in pass and play; dark when the AI won), with the frame score as a
// scoreboard in a race (brief = in the first line instead: hud.ts briefScore); beside it (under it in portrait) the pay rows, the total, the level and the drops, then the
// children: notes and the buttons. foot = a last line on the slab (the Rival's rating). onSlab = more on the slab, under
// its note (a Career stage's three goals: beside the pay they do not fit a 393 pt landscape phone).
// pay = the rows as shown (Fresh Chalk's ×2 already in) and their total; level = the player's whole XP before and after
// the pay; drops = what the match dropped, real drops only: with them, a level-up adds its own level tile, last (4 tiles
// at most); why = what they were paid for (the first win of a day), under the row's name. The Drops row is 88 pt: beside it a landscape phone has room for one line of notes before the sheet scrolls.
// A gold sheet with pay plays the win (src/ui/loot/timeline.ts results): the slab lands, the pay deals in, coins fly to the
// total and start the one count, which the totals and the XP bar ride; a tap skips to its end. Anything else is the quiet
// sheet: the slab settles, the rest is there. The buttons are on from frame 0 but take a tap only from the timeline's dead
// time (a guard against a tap meant for the table), or 90 ms after a skip's tap.
export type PayLines = { rows: { label: string; xp: number; coins: number; twice?: boolean }[]; total: { xp: number; coins: number } };
export function Results({ rules, title, kind = 'Pass and play', bare, gold, score, brief, names, foot, pay, level, drops, why, onSlab, children }: { rules: State; title: string; kind?: string; bare?: boolean; gold: boolean; score?: readonly number[]; brief?: boolean; names: string[]; foot?: string; pay?: PayLines; level?: { from: number; to: number }; drops?: TileDrop[]; why?: string[]; onSlab?: ReactNode; children: ReactNode }) {
  const { land, width, height, fs, pad } = useFrame(), ink = gold ? C.ink : C.chalk, calm = useReducedMotion(), narrow = width < 800;
  const band = width >= 852 ? 700 : Math.min(640, width - 32), side = land && width >= 600 ? 16 : 8; // the mosaic's width; the rows' side padding
  const rows = pay?.rows.filter(r => r.xp || r.coins) ?? [], a = level && levelOf(level.from), b = level && levelOf(level.to), up = !!a && !!b && b.level > a.level;
  const real = drops ?? [], lvTile = up && real.length > 0; // alone, a level-up adds no row: the level row says it, and the sheet with its notes must fit a 393 pt landscape phone
  const tiles: TileDrop[] = lvTile ? [...real.slice(0, 3), { kind: 'level' as const, n: b.level }] : real.slice(0, 4);
  const over = width < 340 && tiles.length > 2; // no room beside three tiles: the words on a line over them, so no tile falls under the fold
  const [p] = useState(() => results({ win: gold && rows.length > 0, rows: rows.length, level: !!b, up, tiles: tiles.length, levelTile: lvTile, reduced: calm })); // the plan is read at mount: later props do not replay it
  const w = p.kind === 'move' ? p : null; // the moving win; null = everything at its end from frame 0
  const t = useClock(Math.max(p.end, p.dead)), skipped = useSharedValue(false), liveAt = useSharedValue<number>(p.dead), faded = useSharedValue<number>(p.sheet.d);
  const live = useReached(t, liveAt), still = useReached(t, faded);
  useBeats(t, skipped, p.beats);
  const end = p.end, dead = p.dead, E = Math.max(end, dead);
  const skip = () => scheduleOnUI(() => {
    'worklet';
    const s = t.get();
    if (skipped.get() || s >= E) return;
    const J = Math.max(end, s), r = Math.max(dead, s + SKIP_GUARD) - s; // the end state at once; the buttons wait out their dead time, at least 90 ms
    skipped.set(true); liveAt.set(J + r); jump(t, J, J + r);
  });
  const sheet = useAnimatedStyle(() => ({ opacity: seg(t.get(), 0, p.sheet.d, EZ.out) }));
  const q = p.kind === 'quiet' ? p.slab : null; // the quiet slab settles; reduced or calm, it does not move
  const slab = useAnimatedStyle(() => ({ transform: [{ translateY: w ? mix(seg(t.get(), w.slab.at, w.slab.d, EZ.fall), -24, 0) : q ? mix(seg(t.get(), q.at, q.d, EZ.out), 8, 0) : 0 }] }));
  const press = useAnimatedStyle(() => ({ transform: [{ translateY: w ? pressY(t.get(), w.land) : 0 }] }));
  const tx = pay?.total.xp ?? 0, tc = pay?.total.coins ?? 0; // the columns are sized for the end values
  const slabW = band >= 700 ? 280 : 240, col = land ? band - slabW - 24 : Math.min(361, width - 32); // 24 = styles.wide's gap
  const { gap, cell: cw, name, size } = paySizes(col - 2 * side, fs, fmt(tx), fmt(tc), Math.max(...rows.map(r => r.label.length)), rows.some(r => r.twice)), cell = { width: cw };
  // pin: portrait, and the shortest landscape (568x320): the last child, the key row, stands under the scroll, at the thumb, as Home's tabs do: on a short phone the rest scrolls and the keys stay. under = the room below them; the same over the rest, where there is room, keeps it centred
  const notes = Children.toArray(children), pin = !land || height < 360, keys = pin ? notes.splice(-1) : [], under = Math.max(16, pad.bottom + 8);
  const counted = (n: number) => { return (x: number) => { 'worklet'; return fmt(w ? n * eo(seg(x, w.count.at, w.count.d)) : n); }; };
  // the XP bar and its label ride the count. A level-up: the bar fills to its end in the first 160 ms, the ball and the
  // level swap on that frame, and the rest of the XP runs into the new bar in the last 200 ms
  const xp = (x: number) => {
    'worklet';
    if (!a || !b) return [0, 0];
    if (!w || x >= w.count.at + w.count.d) return [b.need ? b.into : 1, b.need];
    if (!up) { const k = eo(seg(x, w.count.at, w.count.d)); return [a.into + (level!.to - level!.from) * k, a.need]; }
    const ms = seg(x, w.count.at, w.count.d) * w.count.d, F = w.full;
    return ms < F ? [mix(eo(ms / F), a.into, a.need), a.need] : [b.into * eo((ms - F) / (w.count.d - F)), b.need];
  };
  const bar = useAnimatedStyle(() => { const [x, of] = xp(t.get()); return { transform: [{ scaleX: of ? Math.min(1, x / of) : 1 }] }; });
  const xpText = (x: number) => { 'worklet'; const [v, of] = xp(x); return of ? `${fmt(v)} / ${fmt(of)} XP` : 'Top level'; };
  const xpW = { width: Math.max(104, 7.5 * xpText(Infinity).length) }; // sized for the end value: about 7.5 pt a character at 12.5 pt
  const swapped = (x: number) => { 'worklet'; return !w || x >= w.swap; };
  const oldBall = useAnimatedStyle(() => ({ opacity: up && !swapped(t.get()) ? 1 : 0 })), newBall = useAnimatedStyle(() => ({ opacity: up && !swapped(t.get()) ? 0 : 1 }));
  const ballBump = useAnimatedStyle(() => ({ transform: [{ scale: w && up ? bump(t.get(), [w.swap]) : 1 }] }));
  const coinBump = useAnimatedStyle(() => ({ transform: [{ scale: w ? bump(t.get(), w.bumps) : 1 }] }));
  const cells = (n: number, mark: 'xp' | 'coin', big?: boolean, text?: (x: number) => string, style?: object) => <>
    {text ? <Num t={t} text={text} style={[styles.cell, cell, styles.bigNum, { fontSize: size }]} /> : <Txt maxFontSizeMultiplier={1} style={[styles.cell, cell, styles.rowNum]}>{num(n)}</Txt>}
    {style ? <Animated.View style={[styles.mark, style]}><Mark id={mark} size={20} /></Animated.View> : <View style={styles.mark}><Mark id={mark} size={big ? 20 : 13} /></View>}
  </>;
  const deal = (i: number) => w ? w.deal[i] : -1, dd = w?.dealD ?? 0; // -1: no deal, there from frame 0
  return (
    <View style={StyleSheet.absoluteFill} onStartShouldSetResponder={() => true} onResponderRelease={p.kind === 'quiet' ? undefined : skip}>{/* the catcher: never on a view that fades from 0 */}
      <Animated.View style={[StyleSheet.absoluteFill, styles.sheet, sheet]} needsOffscreenAlphaCompositing={!still} renderToHardwareTextureAndroid={!still} accessibilityViewIsModal>
        <ScrollView style={styles.flex} contentContainerStyle={[styles.scroll, pin && { paddingBottom: 0 }]}>
          {!land && <View style={{ flexGrow: 1, maxHeight: under - 16 }} />}
          <View style={land ? [styles.wide, { width: band }] : [styles.mosaic, { width: col }]}>
            <Animated.View style={[land && { width: slabW }, slab]}>
              <Slab paint={gold ? [GOLD[0], GOLD[1]] : DARK} style={land && { flex: 1 }} face={styles.win} move={w ? press : undefined}>
                <View style={styles.top}>
                  <Txt style={[TYPE.small, { color: ink, flexShrink: brief ? 0 : 1 }]}>{bare ? kind : `${kind} · ${rules.game}-ball`}</Txt>{/* bare: no game (a Career run plays none) */}
                  {score && brief && <View style={styles.brief} accessible accessibilityLabel={`${names[0]} ${score[0]}, ${names[1]} ${score[1]}`}>
                    {[names[0], `${score[0]} – ${score[1]}`, names[1]].map((x, i) => <Txt key={i} numberOfLines={1} style={[TYPE.body, styles.briefText, { color: ink, flexShrink: i === 1 || x.length < 4 ? 0 : 1 }]}>{x}</Txt>)}{/* the score and a short name ("You") stay whole, a long name is cut */}
                  </View>}
                </View>
                <Txt accessibilityRole="header" style={[styles.title, { color: ink }]}>{title}</Txt>
                {!!rules.note && <Txt style={[TYPE.body, { color: ink, marginTop: 6 }]}>{lostNote(rules, names)}</Txt>}
                {onSlab}
                {!brief && <View style={styles.spacer} />}
                {score && !brief && <View style={styles.board} accessible accessibilityLabel={`${names[0]} ${score[0]}, ${names[1]} ${score[1]}`}>
                  {[0, 1].map(i => <View key={i} style={[styles.scoreCol, { opacity: score[i] >= score[1 - i] ? 1 : 0.68 }]}>
                    <Txt numberOfLines={1} style={[TYPE.body, { color: ink }]}>{names[i]}</Txt>
                    <Txt maxFontSizeMultiplier={1} style={[styles.score, { color: ink }]}>{score[i]}</Txt>
                  </View>)}
                </View>}
                {!!foot && <Txt style={[TYPE.body, styles.foot, { color: ink }]}>{foot}</Txt>}
              </Slab>
              {w && <Dust t={t} at={w.land} n={9} far={16} color={C.chalk} style={styles.slabDust} />}
            </Animated.View>
            <View style={[styles.pay, land && { flex: 1 }]}>
              {rows.map((r, i) => <Deal key={r.label} t={t} at={deal(i)} d={dd}>
                <View style={[styles.payRow, { paddingHorizontal: side, gap }]} accessible accessibilityLabel={`${r.label}: ${r.xp} XP, ${r.coins} coins${r.twice ? ', doubled by Fresh Chalk' : ''}`}>
                  <Txt style={[TYPE.body, { minWidth: name }]}>{r.label}</Txt>
                  {r.twice && <Slab paint={[DARK[0], MODE.daily[1]]} lip={LIP} radius={3} face={styles.twice}><Mark id="chalk" size={13} /><Txt maxFontSizeMultiplier={1} style={styles.twiceText}>×2</Txt></Slab>}
                  <View style={styles.flex} />{cells(r.xp, 'xp')}{cells(r.coins, 'coin')}
                </View>
              </Deal>)}
              {rows.length > 0 && <Deal t={t} at={deal(rows.length)} d={dd}>{/* a match that paid nothing shows no total */}
                <Slab paint={DARK} face={[styles.total, { paddingHorizontal: side, gap }]} accessible accessibilityLabel={`Total: ${tx} XP, ${tc} coins`}>
                  <Txt style={[TYPE.body, { minWidth: name, opacity: 0.7 }]}>Total</Txt><View style={styles.flex} />
                  {cells(tx, 'xp', true, counted(tx))}{cells(tc, 'coin', true, counted(tc), coinBump)}
                </Slab>
              </Deal>}
              {a && b && <Deal t={t} at={deal(rows.length + 1)} d={dd}>
                <View style={[styles.level, { paddingHorizontal: side }]} accessible accessibilityLabel={`Level ${b.level}${b.need ? `, ${b.into} of ${b.need} XP` : ', top level'}`}>
                  <Animated.View style={ballBump}>
                    {up && <Animated.View style={[styles.stack, oldBall]}><BallArt n={a.level} size={26} /></Animated.View>}
                    <Animated.View style={newBall}><BallArt n={b.level} size={26} /></Animated.View>
                  </Animated.View>
                  <View style={styles.levelName}>{/* the two levels stacked: the swap and the bump share a frame */}
                    {up && <Animated.View style={[styles.stack, oldBall]}><Txt maxFontSizeMultiplier={1} style={styles.levelText}>{`Level ${a.level}`}</Txt></Animated.View>}
                    <Animated.View style={newBall}><Txt maxFontSizeMultiplier={1} style={styles.levelText}>{`Level ${b.level}`}</Txt></Animated.View>
                  </View>
                  <View style={styles.track}><Animated.View style={[styles.fill, bar]} /></View>
                  <Num t={t} text={xpText} style={[styles.xpText, xpW]} />
                </View>
              </Deal>}
              {tiles.length > 0 && <View style={[styles.drops, { paddingHorizontal: side, gap: narrow ? 4 : 6 }]}>
                <Deal t={t} at={w ? w.dropsAt : -1} d={w?.tileD ?? 0} to={0.7}><View style={over && [styles.whyRow, { width: col - 2 * side }]}>
                  <Txt style={[TYPE.body, styles.label, narrow && { minWidth: over ? 0 : 64 }]}>Drops</Txt>{why?.map(x => <Txt key={x} maxFontSizeMultiplier={1} style={styles.why}>{x}</Txt>)}</View></Deal>
                {tiles.map((d, i) => w?.lv && i === tiles.length - 1 ? <LevelTile key={i} t={t} lv={w.lv} drop={d} /> : <Deal key={i} t={t} at={w ? w.starts[i] : -1} d={w?.tileD ?? 0} y><DropTile drop={d} size={68} /></Deal>)}
              </View>}
              {notes.length > 0 && <View style={[styles.kids, land && styles.acts]} pointerEvents={live ? 'auto' : 'none'}>{notes}</View>}
              {w && tc > 0 && w.coins.map((at, i) => <Coin key={i} t={t} at={at} d={w.flight} right={side + 4} dy={rows.length * (ROW + 8) + 8.5} />)}
            </View>
          </View>
        </ScrollView>
        {keys.length > 0 && <View style={{ width: land ? band : col, alignSelf: 'center', paddingTop: 8, paddingBottom: under }} pointerEvents={live ? 'auto' : 'none'}>{keys}</View>}
      </Animated.View>
    </View>
  );
}
const ROW = 28; // a pay row's height: the coins' flight to the total is laid out from it
// A pay row, the total or the level row dealt in: translateX 12 to 0 (y: translateY 8 to 0, a drop tile) and its
// opacity to `to`, d ms from at. at -1: still.
function Deal({ t, at, d, to = 1, y, children }: { t: SharedValue<number>; at: number; d: number; to?: number; y?: boolean; children: ReactNode }) {
  const st = useAnimatedStyle(() => { const k = at < 0 ? 1 : seg(t.get(), at, d, EZ.out); return { opacity: to * k, transform: [y ? { translateY: 8 * (1 - k) } : { translateX: 12 * (1 - k) }] }; });
  return <Animated.View style={st}>{children}</Animated.View>;
}
// The level tile: one 10 pt fall (it shows in its first 26 ms), lands with the press and gold dust: the Success.
function LevelTile({ t, lv, drop }: { t: SharedValue<number>; lv: { at: number; fall: number; show: number; hit: number }; drop: TileDrop }) {
  const st = useAnimatedStyle(() => ({ opacity: seg(t.get(), lv.at, lv.show), transform: [{ translateY: mix(seg(t.get(), lv.at, lv.fall, EZ.fall), -10, 0) }] }));
  const face = useAnimatedStyle(() => ({ transform: [{ translateY: pressY(t.get(), lv.hit) }] }));
  return <Animated.View style={st}><DropTile drop={drop} size={68} move={face} /><Dust t={t} at={lv.hit} n={7} far={14} color={C.gold} style={styles.tileDust} /></Animated.View>;
}
// A coin from the first pay row's coin to the total's: it shows in 7 ms, falls on gravity, is gone in its last 7 ms.
function Coin({ t, at, d, right, dy }: { t: SharedValue<number>; at: number; d: number; right: number; dy: number }) {
  const st = useAnimatedStyle(() => { const p = Math.min(1, Math.max(0, (t.get() - at) / d)); return { opacity: keys(p, [0, 0.04, 0.96, 1], [0, 1, 1, 0], [EZ.out, EZ.out, EZ.lin]), transform: [{ translateY: dy * EZ.coin(p) }] }; });
  return <Animated.View pointerEvents="none" style={[styles.coin, { right }, st]}><Mark id="coin" size={13} /></Animated.View>;
}

// A button of a card or the results: cream = the one that goes on (Resume, Rematch, Next rack); by default the second
// button's dark slab, the same on every card. disabled = dim, and takes no tap. room = the longest
// label the key can show (a second tap's): the key has its size from the start, so the change moves no other key.
export function Act({ label, room, paint = SECOND, disabled, onPress }: { label: string; room?: string; paint?: Paint; disabled?: boolean; onPress: () => void }) {
  return (
    <Slab paint={paint} lip={LIP} radius={3} onPress={onPress} disabled={disabled} accessibilityLabel={label} face={styles.act}>
      {!!room && <Txt aria-hidden style={[styles.actText, { opacity: 0 }]}>{room}</Txt>}
      <View style={!!room && styles.actOver}><Txt style={[styles.actText, paint === CREAM && { color: C.ink }]}>{label}</Txt></View>
    </Slab>
  );
}

const styles = StyleSheet.create({
  hud: { position: 'absolute' },
  end: { flexDirection: 'row', gap: 8, minWidth: KEY }, // the keys at the end of the row, their room kept while there is none: the plates stay where they are as one comes and goes
  seam: { width: 0, marginHorizontal: -4 }, // no width in the row: half the gap (8) goes back on each side
  gap: { flex: 1, minWidth: 160 },
  row: { flexDirection: 'row', alignItems: 'stretch', gap: 8, height: PLATE },
  over: { position: 'absolute', top: 0, bottom: 0, left: 0, right: 0 }, // the banner in landscape: over the middle of the row
  plate: { flex: 1 }, // portrait: the two plates share the row
  plateLand: { minWidth: 112, maxWidth: NAME, flexShrink: 1 }, // 112 = seven pips (7 x 10 + 6 x 3) and the padding: the plate keeps its width when the groups are set
  plateFace: { paddingHorizontal: 12, justifyContent: 'center', gap: 4 },
  name: { fontFamily: FONT.display, fontSize: 14, lineHeight: 17 },
  l1: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  l2: { flexDirection: 'row', alignItems: 'center', gap: 3, height: 14 }, // fixed height: the plate never grows
  warn: { position: 'absolute', left: 12, right: 12, bottom: 1, height: 12 },
  warnText: { fontSize: 10, lineHeight: 12 },
  l2Text: { fontFamily: FONT.bold, fontSize: 12, lineHeight: 14, fontVariant: ['tabular-nums'] },
  fouls: { position: 'absolute', top: 0, bottom: 0, right: 1, width: 11, alignItems: 'center', justifyContent: 'center' }, // inside the face's 12 pt padding: no line's text reaches it
  foul: { fontFamily: FONT.bold, fontSize: 12, lineHeight: 16 },
  frames: { width: FRAME, alignItems: 'center', justifyContent: 'center' },
  clock: { width: CLOCK_W - 4, alignItems: 'center', justifyContent: 'center' }, // the clock against the AI: four characters (1:30), and a key
  clockIn: { alignItems: 'center' },
  clockText: { lineHeight: 19 }, // three lines in the plate's height: You, the seconds, the extension
  you: { color: C.ink, fontSize: 8, lineHeight: 10 },
  framesText: { fontFamily: FONT.display, fontSize: 17, color: C.chalk, fontVariant: ['tabular-nums'] },
  raceText: { fontFamily: FONT.bold, fontSize: 9, lineHeight: 11, color: C.chalk, opacity: 0.7, fontVariant: ['tabular-nums'] },
  nine: { position: 'absolute', flexDirection: 'row', justifyContent: 'center', gap: 4, height: STRIP_PIP },
  num: { fontFamily: FONT.bold, fontSize: 10, lineHeight: 18, fontVariant: ['tabular-nums'] },
  next: { borderWidth: 2, borderColor: C.chalk }, // inside the box: the pip keeps its size
  banner: { maxWidth: '100%' },
  bannerFace: { paddingVertical: 4, paddingHorizontal: 12, justifyContent: 'center' },
  bannerText: { color: C.chalk, fontFamily: FONT.bold, fontSize: 13, lineHeight: 16, textAlign: 'center' },
  rule: { color: C.chalk + 'B3' }, // the standing rule reads under a fresh ruling
  small: { fontSize: 11, lineHeight: 14 },
  whyRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', columnGap: 10 },
  why: { fontFamily: FONT.semi, fontSize: 11, lineHeight: 14, color: C.chalk },
  sheet: { backgroundColor: C.menu }, // opaque: a screen of its own, not a card over the table
  scroll: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', padding: 16 },
  mosaic: { gap: 16, flexGrow: 1, justifyContent: 'center' },
  wide: { flexDirection: 'row', alignItems: 'stretch', gap: 24 }, // the slab as tall as the pay beside it
  win: { padding: 16 },
  title: { fontFamily: FONT.display, fontSize: 30, lineHeight: 32, letterSpacing: -0.5, marginTop: 6, writingDirection: 'ltr' }, // ltr: a right-to-left name must not turn the sentence round
  spacer: { flexGrow: 1, minHeight: 12 },
  flex: { flex: 1 },
  board: { flexDirection: 'row' },
  top: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  brief: { flexDirection: 'row', gap: 6, flexShrink: 1 },
  briefText: { lineHeight: 14, fontVariant: ['tabular-nums'] }, // the first line's own height: the score costs none
  scoreCol: { flex: 1 },
  score: { fontFamily: FONT.display, fontSize: 84, lineHeight: 80, letterSpacing: -2, fontVariant: ['tabular-nums'] },
  foot: { paddingTop: 6 },
  pay: { gap: 8, minWidth: 0 },
  payRow: { flexDirection: 'row', alignItems: 'center', height: ROW },
  label: { minWidth: 74 },
  twice: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingTop: 3, paddingBottom: 3, paddingLeft: 5, paddingRight: 7 },
  twiceText: { fontFamily: FONT.display, fontSize: 12, lineHeight: 14, color: C.chalk },
  cell: { textAlign: 'right', fontVariant: ['tabular-nums'] }, // every row shares its edges
  rowNum: { fontFamily: FONT.bold, fontSize: 13, lineHeight: 17, color: C.chalk },
  bigNum: { fontFamily: FONT.display, fontSize: 24, lineHeight: 28, height: 28, color: C.gold },
  mark: { width: 20, alignItems: 'center' },
  total: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8 },
  level: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingTop: 2 },
  stack: { position: 'absolute', left: 0, top: 0 },
  levelName: { minWidth: 74 },
  levelText: { fontFamily: FONT.display, fontSize: 20, lineHeight: 24, color: C.chalk },
  track: { flex: 1, height: 9, borderRadius: 2, backgroundColor: C.chalk + '1F', overflow: 'hidden' },
  fill: { ...StyleSheet.absoluteFill, backgroundColor: C.gold, transformOrigin: 'left' }, // fills by scaleX from the left
  xpText: { width: 104, textAlign: 'right', fontFamily: FONT.semi, fontSize: 12.5, lineHeight: 17, height: 17, color: C.chalk, opacity: 0.8 },
  drops: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', paddingTop: 2 },
  kids: { gap: 8 }, // the notes and the buttons
  acts: { flexGrow: 1, justifyContent: 'flex-end', paddingTop: 6 }, // landscape: the buttons at the foot of the pay
  coin: { position: 'absolute', top: (ROW - 13) / 2 },
  slabDust: { left: 14, right: 14, bottom: 1 },
  tileDust: { left: 4, right: 4, top: 79 },
  act: { minHeight: 41, paddingHorizontal: 16, paddingVertical: 4, alignItems: 'center', justifyContent: 'center' },
  actOver: { position: 'absolute', top: 0, bottom: 0, left: 12, right: 12, alignItems: 'center', justifyContent: 'center' },
  actText: { fontFamily: FONT.bold, fontSize: 15, color: C.chalk, textAlign: 'center' },
});
