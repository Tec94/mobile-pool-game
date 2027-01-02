// The keys and the note of a Workshop table in play and in a replay (src/game/useSandbox.ts), in the boxes the match's have
// (shotLayout), so the table never moves. Play: Watch and Set up (a linked table: its Menu) in the strip, Take back where a cue's trick key sits (not on
// a table with a goal). Watch: the last shot again, with its speeds where the rail is and a bar to move through it. The
// solution of an opened table: the same, with the shot before and the next one under the speeds. Set up is BuilderHud.tsx.
// The note = the one line of sandbox.ts note(). The cream slab is the next step.
import { type ReactNode, useEffect, useReducer, useRef, useState } from 'react';
import { PanResponder, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import type { EdgeInsets } from 'react-native-safe-area-context';
import type { Table } from '../game/GameScreen';
import { P } from '../physics/engine';
import type { shotLayout } from '../render/cue';
import { RAIL } from '../render/table';
import { C, CREAM, DARK, FONT } from '../theme';
import { filmed, hasGoal, hasNext, moving, note, rolls, startWatch } from '../workshop/sandbox';
import { Note, type Open, type Sb } from './BenchCards';
import { Btn } from './Btn';
import { BuilderHud } from './BuilderHud';
import { Card } from './Cards';
import { Glyph } from './Glyph';
import { FADE, POP } from './motion';
import { Slab, Txt } from './slab';

export type Put = (t: Table) => void; // the table after an action goes on the screen

// show = after an action; drag = while a finger moves something, or a replay runs; onSolve = to a stroke of the solution; hint = how to shoot, for a player new to the game, where the note has room for it, and struck = after their first stroke; onOpen = a sheet of the builder, sheet = one is up.
export function SandboxHud({ onOpen, onBack, onWatch, onSolve, onDone, hint, struck, ...p }: { hint?: string; struck?: boolean; sb: Sb; sheet: boolean; lay: ReturnType<typeof shotLayout>; pad: EdgeInsets; calm: boolean; pause: ReactNode; show: Put; drag: Put; onOpen: (o: Open) => void; onBack: () => void; onWatch: () => void; onSolve: (k: number) => void; onDone: () => void }) {
  const { sb, lay, pad, calm, pause, show, drag } = p, { now } = sb, { land, ox, oy, s } = lay.view, { dial } = lay;
  if (now.state === 'set') return <BuilderHud {...p} onOpen={onOpen} />;
  const say = note(now), film = now.state !== 'play' ? sb.replay : undefined, solve = now.state === 'solve';
  const snug = !land && !lay.note && !film && hasGoal(now.t); // a phone with no band for the note: the goal stands between the keys, as it must not go after 3 seconds
  const foot = { position: 'absolute', left: dial.left, width: dial.width, top: dial.top - 4, height: 44 } as const; // the dial's box, as tall as its touch
  return (
    <View style={[StyleSheet.absoluteFill, styles.all]}>
      <View style={[styles.strip, { top: pad.top + 4, left: Math.max(pad.left, 8), right: Math.max(pad.right, 8) }]}>
        {pause}
        {film && land && solve && <View><Note say={say} /></View>}
        {film && land ? <Bar sb={sb} show={drag} style={styles.flex} /> : <View style={styles.flex}>{snug && <Note small say={say.replace(' · ', '\n')} />}</View>}
        {film ? <>
          <Slab paint={DARK} lip={3} radius={3} onPress={() => drag(sb.goOn())} accessibilityLabel={rolls(film) ? 'Pause the replay' : 'Play the replay'} face={styles.goOn}><Glyph id={rolls(film) ? 'pause' : 'play'} size={18} color={C.chalk} /></Slab>
          <Slab paint={CREAM} lip={3} radius={3} onPress={onDone} face={styles.play}><Txt style={styles.playText}>Done</Txt></Slab>
        </> : <><Btn label="Watch" name="Watch the last shot again" off={startWatch(now) === now} onPress={onWatch} />{now.own && <Btn label="Set up" onPress={() => show(sb.setUp())} />}{sb.shelf?.link && <Btn label="Menu" onPress={() => onOpen('menu')} />}</>}
      </View>
      {land ? !film && <Note say={say} more={hint} spent={struck} box={{ top: pad.top + 4, left: 0, right: 0, height: 44 }} />
        : lay.note ? <Note say={say} more={hint} spent={struck} box={lay.note} />
        : !snug && <Note key={`${say}${sb.dead}`} say={say} pop={calm ? FADE : POP} box={{ top: oy - RAIL * s + 4, left: ox - RAIL * s, width: (P.W + 2 * RAIL) * s }} />}
      {film && <Speeds sb={sb} box={lay.rail} />}
      {film && !land && <Bar sb={sb} show={drag} style={foot} />}
      {!film && !hasGoal(now.t) && <View style={[styles.at, lay.tools]}><Btn label={'Take\nback'} name="Take back: take your last shot back" tight={!!lay.note} off={!now.shots.length || moving(now)} onPress={onBack} /></View>}
      {solve && <><View style={[styles.at, land ? lay.spin : lay.tools]}><Btn label={'Shot\nbefore'} tight off={!now.k} onPress={() => onSolve(now.k - 1)} /></View>
        <View style={[styles.at, land ? lay.tools : lay.spin]}><Btn label={'Next\nshot'} tight off={!hasNext(now)} onPress={() => onSolve(now.k + 1)} /></View></>}
    </View>
  );
}

// The replay's speeds, in the rail's box.
function Speeds({ sb, box }: { sb: Sb; box: ReturnType<typeof shotLayout>['rail'] }) {
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel="Speed" style={[styles.cards, box]}>
      {([['1x', 'Full speed', 1], ['1/2x', 'Half speed', 0.5], ['1/4x', 'Quarter speed', 0.25]] as const).map(([text, name, v]) => <Card key={name} id={`speed-${v}`} name={name} on={sb.replay!.speed === v} onPress={() => sb.pace(v)}><Txt style={styles.speed}>{text}</Txt></Card>)}
    </View>
  );
}

// The place in the shot, drawn as the volume sliders of Settings are (SettingsPage.tsx Level). A tap or a drag goes there; the
// replay stands while the finger holds the bar, and then runs on unless it was paused.
const GRIP = 16;
function Bar({ sb, show, style }: { sb: Sb; show: Put; style: object }) {
  const [w, setW] = useState(0), held = useRef<{ x: number; on: boolean } | null>(null), [, tell] = useReducer((n: number) => n + 1, 0);
  useEffect(() => { const id = setInterval(tell, 1000); return () => clearInterval(id); }, []); // a running replay does not render: a screen reader's place in the shot is at most a second old
  const { ms } = sb.loop.current.replay!, all = filmed(sb.now).ms, sec = (n: number) => (n / 1000).toFixed(1);
  const to = (x: number) => Math.max(0, Math.min(1, (x - GRIP / 2) / (w - GRIP))), seek = (x: number, on: boolean) => show(sb.seek(to(x), on));
  const end = (dx: number) => { const h = held.current; held.current = null; if (h) seek(h.x + dx, h.on); tell(); };
  const now = useRef({ seek, end, sb }); now.current = { seek, end, sb }; // the pan responder is created once
  const pan = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onPanResponderGrant: e => { const x = e.nativeEvent.locationX, { seek, sb } = now.current; held.current = { x, on: sb.loop.current.replay!.on }; seek(x, false); },
    onPanResponderMove: (_, g) => { if (held.current) now.current.seek(held.current.x + g.dx, false); },
    onPanResponderRelease: (_, g) => now.current.end(g.dx),
    onPanResponderTerminationRequest: () => false,
    onPanResponderTerminate: (_, g) => now.current.end(g.dx),
  })).current;
  const { at } = sb; // not sb in the worklets: all of it would be copied to the UI thread, the replay too, and a development build freezes what it copies
  const grip = useAnimatedStyle(() => ({ transform: [{ translateX: at.value * Math.max(0, w - GRIP) }] }), [w]), past = useAnimatedStyle(() => ({ width: GRIP / 2 + at.value * Math.max(0, w - GRIP) }), [w]);
  const step = (d: number) => { const r = sb.loop.current.replay!; show(sb.seek(Math.max(0, Math.min(1, sb.at.value + d)), r.on)); tell(); };
  return (
    <View {...pan.panHandlers} onLayout={e => setW(e.nativeEvent.layout.width)} style={[styles.bar, style]} accessible focusable accessibilityRole="adjustable" accessibilityLabel="Place in the shot" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(100 * ms / all)} aria-valuetext={`${sec(ms)} of ${sec(all)} seconds`}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]} onAccessibilityAction={e => step(e.nativeEvent.actionName === 'increment' ? 0.1 : -0.1)}
      onKeyDown={e => { const d = e.nativeEvent.key === 'ArrowRight' ? 0.05 : e.nativeEvent.key === 'ArrowLeft' ? -0.05 : 0; if (d) { e.preventDefault(); step(d); } }}>
      <View pointerEvents="none" style={styles.track}>
        <Animated.View style={[styles.past, past]} />
        <Animated.View style={[styles.grip, grip]}><Slab paint={CREAM} lip={3} radius={3} style={styles.flex} /></Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  all: { pointerEvents: 'box-none', userSelect: 'none' }, // as on the /play page (demo/index.html): a mouse that drags a ball over a card selects no text, which would stop the next drag
  strip: { position: 'absolute', flexDirection: 'row', alignItems: 'stretch', gap: 8, height: 44 },
  flex: { flex: 1 },
  at: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
  play: { paddingHorizontal: 18, alignItems: 'center', justifyContent: 'center' },
  playText: { color: C.ink, fontFamily: FONT.display, fontSize: 17, lineHeight: 21 },
  goOn: { width: 56, alignItems: 'center', justifyContent: 'center' },
  speed: { color: C.chalk, fontFamily: FONT.display, fontSize: 15, lineHeight: 19 },
  bar: { justifyContent: 'center' },
  track: { height: 8, borderRadius: 2, backgroundColor: C.keyOff },
  past: { height: 8, borderRadius: 2, backgroundColor: CREAM[1] },
  grip: { position: 'absolute', top: -9, left: 0, width: GRIP, height: 29 },
  cards: { position: 'absolute', gap: 8 },
});
