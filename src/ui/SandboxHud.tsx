// The free table's keys and note (src/game/useSandbox.ts), in the boxes the match's have (shotLayout), so the table never
// moves. Play: Set up in the strip, Take back where a cue's trick key sits. Set up: the cards where the rail is, Remove, and
// Play. The note = the one line of sandbox.ts note().
import * as Haptics from 'expo-haptics';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { PanResponder, StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';
import type { EdgeInsets } from 'react-native-safe-area-context';
import type { Table } from '../game/GameScreen';
import type { useSandbox } from '../game/useSandbox';
import { P } from '../physics/engine';
import type { shotLayout } from '../render/cue';
import { RAIL, toScreen, toTable } from '../render/table';
import { DRAG } from '../shot/aim';
import { C, CREAM, DARK, FONT } from '../theme';
import { type Card as CardId, moving, note, pickAt } from '../workshop/sandbox';
import { Btn } from './Btn';
import { Card, Rack } from './Cards';
import { FADE, POP } from './motion';
import { useFrame } from './shell';
import { BallArt, feel, Slab, Txt } from './slab';

type Sb = NonNullable<ReturnType<typeof useSandbox>>;
type Put = (t: Table) => void; // the table after an action goes on the screen

// show = after an action; drag = while a finger moves a ball.
export function SandboxHud({ sb, lay, pad, calm, pause, show, drag, onBack }: { sb: Sb; lay: ReturnType<typeof shotLayout>; pad: EdgeInsets; calm: boolean; pause: ReactNode; show: Put; drag: Put; onBack: () => void }) {
  const { now } = sb, { land, ox, oy, s } = lay.view, say = note(now), set = now.state === 'set', { dial } = lay;
  const play = <Slab paint={CREAM} lip={3} radius={3} onPress={() => show(sb.play())} style={!land && { position: 'absolute', left: dial.left, width: dial.width, top: dial.top - 4, height: 44 }} face={styles.play}><Txt style={styles.playText}>Play</Txt></Slab>;
  return (
    <>
      {set && <Cloth sb={sb} view={lay.view} show={show} drag={drag} />}
      <View style={[styles.strip, { top: pad.top + 4, left: Math.max(pad.left, 8), right: Math.max(pad.right, 8) }]}>
        {pause}
        <View style={styles.flex} />
        {!set ? <Btn label="Set up" onPress={() => show(sb.setUp())} /> : land && play}
      </View>
      {land ? <Note say={say} box={{ top: pad.top + 4, left: 0, right: 0, height: 44 }} />
        : lay.note ? <Note say={say} box={lay.note} />
        : <Note key={`${say}${sb.dead}`} say={say} pop={calm ? FADE : POP} box={{ top: oy - RAIL * s + 4, left: ox - RAIL * s, width: (P.W + 2 * RAIL) * s }} />}
      {set && <Cards sb={sb} box={lay.rail} show={show} />}
      {set && !land && play}
      <View style={[styles.at, lay.tools]}>{set ? typeof now.pick === 'number' && now.pick > 0 && <Btn label="Remove" name={`Remove the ${now.pick}`} tight onPress={() => show(sb.remove())} />
        : <Btn label={'Take\nback'} name="Take back: take your last shot back" tight={!!lay.note} off={!now.shots.length || moving(now)} onPress={onBack} />}</View>
    </>
  );
}

// The four cards, one over the other in the rail's box.
function Cards({ sb, box, show }: { sb: Sb; box: ReturnType<typeof shotLayout>['rail']; show: Put }) {
  const { fs } = useFrame(), d = Math.min(8, ((box.height - 24) / 4 - 13 - 26 * fs) / 4.5); // a rack is 4.5 balls tall; the rest of a card: its lip, padding, gap and two lines
  const card = (c: CardId, name: string, art: ReactNode) => <Card key={c} id={`free-${c}`} name={name} on={sb.now.pick === c} onPress={() => show(sb.card(c))}>{art}<Txt style={styles.cardText}>{name}</Txt></Card>;
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel="Set up" style={[styles.cards, box]}>
      {card('ball', 'Ball', <BallArt n={1} size={20} />)}
      {card('8', '8-ball rack', <Rack game={8} d={d} />)}
      {card('9', '9-ball rack', <Rack game={9} d={d} />)}
      {card('clear', 'Clear', <View style={styles.cue} />)}
    </View>
  );
}

// Touches on the table in set up: a tap on a ball picks it, a drag moves it, a tap on free cloth adds one. The ball keeps its distance from the finger.
function Cloth({ sb, view, show, drag }: { sb: Sb; view: ReturnType<typeof shotLayout>['view']; show: Put; drag: Put }) {
  const now = useRef({ sb, view, show, drag }); now.current = { sb, view, show, drag }; // the pan responder is created once
  const held = useRef<{ i: number; x: number; y: number; moved: boolean } | null>(null);
  const drop = () => { const h = held.current, { sb, show } = now.current; held.current = null; if (h?.moved && h.i >= 0) show(sb.drop()); return h; };
  useEffect(() => () => { drop(); }, []); // the cloth went under a finger: the drag so far is saved
  const pan = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onPanResponderGrant: (_, g) => {
      const { sb, view, show } = now.current, p = toTable(view, g.x0, g.y0), { B } = sb.cur.current;
      const i = pickAt(B.map(b => { const at = toScreen(view, b.x, b.y); return Math.hypot(at.x - g.x0, at.y - g.y0); }));
      held.current = { i, x: i < 0 ? 0 : B[i].x - p.x, y: i < 0 ? 0 : B[i].y - p.y, moved: false };
      if (i >= 0) { feel(Haptics.selectionAsync); show(sb.pick(i)); }
    },
    onPanResponderMove: (_, g) => {
      const h = held.current, { sb, view, drag } = now.current; if (!h) return;
      if (g.numberActiveTouches > 1) { drop(); return; } // a second finger moves the centre of the touches: the ball does not follow that
      if (!h.moved && Math.hypot(g.dx, g.dy) < DRAG) return;
      h.moved = true; if (h.i < 0) return; // a swipe on free cloth adds nothing
      const p = toTable(view, g.moveX, g.moveY); drag(sb.drag(h.i, p.x + h.x, p.y + h.y));
    },
    onPanResponderRelease: (_, g) => {
      const h = drop(), { sb, view, show } = now.current; if (!h || h.moved || h.i >= 0) return;
      const p = toTable(view, g.x0, g.y0); feel(Haptics.selectionAsync); show(sb.place(p.x, p.y));
    },
    onPanResponderTerminate: () => { drop(); },
  })).current;
  const r = RAIL * view.s, [w, h] = view.land ? [P.L, P.W] : [P.W, P.L];
  return <View {...pan.panHandlers} style={{ position: 'absolute', left: view.ox - r, top: view.oy - r, width: w * view.s + 2 * r, height: h * view.s + 2 * r }} />;
}

// pop = over the foot rail, where it covers cloth: it comes in as the match's banner does and goes after 3 seconds.
function Note({ say, box, pop }: { say: string; box: object; pop?: typeof POP | typeof FADE }) {
  const [gone, setGone] = useState(false);
  useEffect(() => { if (!pop) return; const id = setTimeout(() => setGone(true), 3000); return () => clearTimeout(id); }, []);
  if (!say || gone) return null;
  return (
    <Animated.View pointerEvents="none" style={[styles.note, box, pop]}>
      <Slab paint={DARK} lip={3} radius={3} style={styles.fits} face={styles.noteFace}><Txt role="status" accessibilityLiveRegion="polite" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={styles.noteText}>{say}</Txt></Slab>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  strip: { position: 'absolute', flexDirection: 'row', alignItems: 'stretch', gap: 8, height: 44 },
  flex: { flex: 1 },
  at: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
  note: { position: 'absolute', flexDirection: 'row', justifyContent: 'center' },
  fits: { maxWidth: '100%' }, // large system text on a 320 pt phone: the line shrinks a little
  noteFace: { paddingVertical: 6, paddingHorizontal: 12, justifyContent: 'center' },
  play: { paddingHorizontal: 18, alignItems: 'center', justifyContent: 'center' },
  playText: { color: C.ink, fontFamily: FONT.display, fontSize: 17, lineHeight: 21 },
  cards: { position: 'absolute', gap: 8 },
  cardText: { color: C.chalk, fontFamily: FONT.bold, fontSize: 11, lineHeight: 13, textAlign: 'center' },
  cue: { width: 18, height: 18, borderRadius: 9, backgroundColor: C.white },
  noteText: { color: C.chalk, fontFamily: FONT.bold, fontSize: 13, lineHeight: 16, textAlign: 'center' },
});
