// The Workshop's builder over the table (src/workshop/build.ts): the seven cards where the rail is, the keys of what is
// picked in the strip (landscape: beside the table), the touches on the cloth, and Goal, Share and Test it under the table.
import * as Haptics from 'expo-haptics';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { PanResponder, StyleSheet, View } from 'react-native';
import type { EdgeInsets } from 'react-native-safe-area-context';
import { P } from '../physics/engine';
import type { shotLayout } from '../render/cue';
import { RAIL, toTable } from '../render/table';
import { GRID } from '../rules/rules';
import { DRAG } from '../shot/aim';
import { C, CREAM, DARK, FONT } from '../theme';
import { ballOf, bend, flip, type Grab, hitAt, pageOf, remove, renumber, type Tool, whyNot } from '../workshop/build';
import { note, type Sandbox } from '../workshop/sandbox';
import { Note, type Open, type Sb } from './BenchCards';
import { Btn } from './Btn';
import { Card } from './Cards';
import { FADE, POP } from './motion';
import type { Put } from './SandboxHud';
import { useFrame } from './shell';
import { BallArt, feel, Slab, Txt } from './slab';

const NAME: Record<Tool, string> = { ball: 'Ball', wall: 'Wall', gate: 'Gate', post: 'Post', bumper: 'Bumper', ramp: 'Ramp', track: 'Track' };

export function BuilderHud({ sb, sheet, lay, pad, calm, pause, show, drag, onOpen }: { sb: Sb; sheet: boolean; lay: ReturnType<typeof shotLayout>; pad: EdgeInsets; calm: boolean; pause: ReactNode; show: Put; drag: Put; onOpen: (o: Open) => void }) {
  const { now } = sb, { land, ox, oy, s } = lay.view, say = note(now), left = Math.max(pad.left, 8), right = Math.max(pad.right, 8);
  const test = () => { const no = whyNot(now.t); show(no ? sb.refuse(no) : sb.play()); };
  const keys = keysOf(now).map(([label, name, to]) => <Btn key={label} label={label} name={name} tight={land || label.length === 1} off={!to(now)} onPress={() => show(sb.set(to))} />);
  const foot = <>
    <Slab paint={DARK} lip={3} radius={3} onPress={() => onOpen('goal')} style={!land && styles.flex} face={styles.key}><Txt style={styles.keyText}>Goal</Txt></Slab>
    <Slab paint={DARK} lip={3} radius={3} onPress={() => onOpen('share')} style={!land && styles.flex} face={styles.key}><Txt style={styles.keyText}>Share</Txt></Slab>
    <Slab paint={CREAM} lip={3} radius={3} onPress={test} style={!land && styles.most} face={styles.key}><Txt style={[styles.keyText, { color: C.ink }]}>Test it</Txt></Slab>
  </>;
  return (
    <View style={[StyleSheet.absoluteFill, styles.all]}>
      <Cloth sb={sb} view={lay.view} show={show} drag={drag} />
      <View style={[styles.strip, { top: pad.top + 4, left, right }]}>{pause}{land ? <>{sheet ? <View style={styles.flex} /> : <Note say={say} />}{foot}</> : <><View style={styles.flex} />{keys}</>}</View>
      {land ? <View style={[styles.column, { left: lay.tools.left, top: lay.spin.top }]}>{keys}</View> : <>
        {lay.note ? <Note say={say} box={lay.note} /> : <Note key={`${say}${sb.dead}`} say={say} pop={calm ? FADE : POP} box={{ top: oy - RAIL * s + 4, left: ox - RAIL * s, width: (P.W + 2 * RAIL) * s }} />}
        <View style={[styles.strip, { top: lay.dial.top - 4, left, right }]}>{foot}</View>
      </>}
      <Hand sb={sb} box={lay.rail} show={show} />
    </View>
  );
}

// The keys of what is picked: the label, the spoken name, and what it does (build.ts; null = off).
function keysOf(s: Sandbox): [string, string, (s: Sandbox) => Sandbox | null][] {
  const { pick } = s, id = ballOf(s), k = pick && 'piece' in pick ? s.t.pieces[pick.piece].k : undefined;
  if (!pick || id === 0) return [];
  return [
    ...(id ? [['−', `Number down from ${id}`, s => renumber(s, -1)], ['+', `Number up from ${id}`, s => renumber(s, 1)]] satisfies ReturnType<typeof keysOf> : []),
    ...(k === 'gate' || k === 'ramp' ? [['Flip', `Flip the ${k}`, flip]] satisfies ReturnType<typeof keysOf> : []),
    ...(k === 'track' ? [['Add\nbend', 'Add a bend to the track', bend]] satisfies ReturnType<typeof keysOf> : []),
    ['Remove', `Remove the ${id ?? k}`, remove],
  ];
}

// The hand of cards, one over the other in the rail's box. A box too short for all seven shows pages of them (build.ts pageOf).
function Hand({ sb, box, show }: { sb: Sb; box: ReturnType<typeof shotLayout>['rail']; show: Put }) {
  const { fs } = useFrame(), [page, setPage] = useState(0), { tools, slots, tall } = pageOf(box.height, page), words = 43 * fs <= box.width - 8 && 20 + 4 + 13 * fs + 9 <= tall; // 43 = "Bumper" at 11 pt; 9 = the card's lip and padding
  const size = { height: tall, width: box.width };
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel="Pieces" style={[styles.hand, box]}>
      {tools.map(k => <View key={k} style={size}><Card id={`tool-${k}`} name={NAME[k]} on={sb.now.tool === k} onPress={() => show(sb.tool(k))}><Sign k={k} />{words && <Txt style={styles.cardText}>{NAME[k]}</Txt>}</Card></View>)}
      {slots > tools.length && tools.length < 7 && <View style={[size, styles.last]}><Slab paint={DARK} onPress={() => setPage(page + 1)} accessibilityLabel="More pieces" style={styles.flex} face={styles.key}><Txt numberOfLines={1} adjustsFontSizeToFit style={styles.cardText}>More</Txt></Slab></View>}
    </View>
  );
}

// A piece as its card shows it, as the table draws it (render/pieces.ts); a ramp from its side, as from above it is a gate in another colour.
const Way = () => <View style={styles.way} />;
function Sign({ k }: { k: Tool }) {
  return (
    <View style={styles.sign}>
      {k === 'ball' ? <BallArt n={1} size={20} /> : k === 'wall' ? <View style={styles.wall} /> : k === 'post' ? <View style={styles.post} /> : k === 'bumper' ? <View style={styles.bumper}><View style={styles.ring} /></View>
        : k === 'track' ? <><View style={styles.mouth} /><View style={styles.rail} /></> : k === 'ramp' ? <View style={styles.wedge} /> : <><View style={styles.gate} /><Way /><Way /></>}
    </View>
  );
}

// Touches on the table: a tap on a ball or a piece picks it, a drag moves it, or its end; a tap on free cloth adds one of
// the card in hand. What is held keeps its distance from the finger.
// shortcut: a screen reader user cannot drag a piece, so the builder needs touch or a mouse; add move keys to the picked thing's keys when such a player asks.
const REACH = 24; // px: a touch this near a ball or a piece is on it
function Cloth({ sb, view, show, drag }: { sb: Sb; view: ReturnType<typeof shotLayout>['view']; show: Put; drag: Put }) {
  const now = useRef({ sb, view, show, drag }); now.current = { sb, view, show, drag }; // the pan responder is created once
  const held = useRef<{ g: Grab | null; x: number; y: number; moved: boolean } | null>(null);
  const drop = () => { const h = held.current, { sb, show } = now.current; held.current = null; if (h?.moved && h.g) show(sb.drop()); return h; };
  useEffect(() => () => { drop(); }, []); // the cloth went under a finger: the drag so far is saved
  const pan = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onPanResponderGrant: (_, e) => {
      const { sb, view, show } = now.current, p = toTable(view, e.x0, e.y0), { t } = sb.cur.current, g = hitAt(sb.cur.current, p.x, p.y, REACH / view.s);
      const from = !g ? null : 'ball' in g ? t.balls[g.ball].slice(1) : t.pieces[g.piece].at[g.point ?? 0];
      held.current = { g, x: from ? from[0] * GRID - p.x : 0, y: from ? from[1] * GRID - p.y : 0, moved: false };
      if (g) { feel(Haptics.selectionAsync); show(sb.pick(g)); }
    },
    onPanResponderMove: (_, e) => {
      const h = held.current, { sb, view, drag } = now.current; if (!h) return;
      if (e.numberActiveTouches > 1) { drop(); return; } // a second finger moves the centre of the touches: nothing follows that
      if (!h.moved && Math.hypot(e.dx, e.dy) < DRAG) return;
      h.moved = true; if (!h.g) return; // a swipe on free cloth adds nothing
      const p = toTable(view, e.moveX, e.moveY); drag(sb.drag(h.g, p.x + h.x, p.y + h.y));
    },
    onPanResponderRelease: (_, e) => {
      const h = drop(), { sb, view, show } = now.current; if (!h || h.moved || h.g) return;
      const p = toTable(view, e.x0, e.y0); feel(Haptics.selectionAsync); show(sb.place(p.x, p.y));
    },
    onPanResponderTerminate: () => { drop(); },
  })).current;
  const r = RAIL * view.s, [w, h] = view.land ? [P.L, P.W] : [P.W, P.L];
  return <View {...pan.panHandlers} style={{ position: 'absolute', left: view.ox - r, top: view.oy - r, width: w * view.s + 2 * r, height: h * view.s + 2 * r }} />;
}


const styles = StyleSheet.create({
  all: { pointerEvents: 'box-none', userSelect: 'none' }, // as on the /play page (demo/index.html): a mouse that drags a ball over a card selects no text, which would stop the next drag
  strip: { position: 'absolute', flexDirection: 'row', alignItems: 'stretch', gap: 8, height: 44 },
  column: { position: 'absolute', gap: 10, width: 56, marginTop: -5, paddingVertical: 5 }, // 5 pt of room for the touch of the first key and the last (Btn hitSlop)
  flex: { flex: 1 },
  most: { flex: 1.4 },
  key: { paddingHorizontal: 12, alignItems: 'center', justifyContent: 'center' },
  keyText: { color: C.chalk, fontFamily: FONT.display, fontSize: 16, lineHeight: 20 },
  hand: { position: 'absolute', gap: 8 },
  last: { position: 'absolute', left: 0, bottom: 0 },
  cardText: { color: C.chalk, fontFamily: FONT.bold, fontSize: 11, lineHeight: 13, textAlign: 'center' },
  sign: { height: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 2 },
  wall: { width: 28, height: 6, borderRadius: 2, backgroundColor: C.frame },
  gate: { width: 4, height: 20, borderRadius: 1, backgroundColor: C.frame, marginRight: 1 },
  wedge: { borderLeftWidth: 26, borderBottomWidth: 14, borderLeftColor: 'transparent', borderBottomColor: C.chalk },
  way: { width: 9, height: 9, borderTopWidth: 2.5, borderRightWidth: 2.5, borderColor: C.chalk, transform: [{ rotate: '45deg' }], marginLeft: -3 },
  post: { width: 14, height: 14, borderRadius: 7, backgroundColor: C.frame },
  bumper: { width: 20, height: 20, borderRadius: 10, backgroundColor: C.frame, alignItems: 'center', justifyContent: 'center' },
  ring: { width: 13, height: 13, borderRadius: 7, backgroundColor: C.ink, borderWidth: 2, borderColor: C.chalk },
  mouth: { width: 13, height: 13, borderRadius: 7, borderWidth: 2, borderColor: C.chalk },
  rail: { width: 16, height: 3, marginLeft: -2, backgroundColor: C.chalk },
});
