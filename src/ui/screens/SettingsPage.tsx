import { Fragment, type ReactNode, useEffect, useState } from 'react';
import { type GestureResponderEvent, Linking, Platform, StyleSheet, View } from 'react-native';
import { C, CLOTHS, CREAM, FONT } from '../../theme';
import type { Settings } from '../../settings/settings';
import type { Props } from '../Menus';
import { Scroll, Shell, useFrame } from '../shell';
import { levelAt, listLinks, listNames } from '../stage';
import { Chip, FitTxt, Keys, Slab, Txt, TYPE } from '../slab';
import { preview } from '../../sound/play';
import { CLIP } from '../../clip';
import { rate, STORE } from '../../account/review';

const ABOVE = 680; // pt the nine rows take with their names above them and 12 pt between two rows, at text size 1 (9 x 63, 8 x 12, 10 on top, the links' overhang)
// Portrait, where the rows fit with their names above them in the room under the strip (40 pt) and over the foot gap (16 pt).
function useAbove() {
  const { land, height, pad, fs } = useFrame();
  return !land && height - pad.top - pad.bottom - 56 >= ABOVE * Math.max(1, fs); // the keys and the bars do not shrink with smaller text
}
// The width of the names beside the keys (a stage under 700 pt wide: the small names); snug = one list on a narrow phone, where the keys need part of the names' room.
function useNames() {
  const { width, side, fs } = useFrame(), above = useAbove(), { snug, name } = listNames(width - 2 * side, fs);
  return { snug: snug && !above, name: width < 700 ? name : NAME };
}
// A setting: its name, then its keys. Landscape (and a portrait phone without the room): the name in a set width, so
// every key group of a column starts on one left edge; w = the width its keys share; text = the name is only as wide as its word. Else the name above its keys, which then take the body's width.
function Line({ label, w, text, children }: { label: string; w?: number; text?: boolean; children: ReactNode }) {
  const { width } = useFrame(), { name } = useNames();
  if (useAbove()) return <View style={styles.col}><Txt style={styles.label}>{label}</Txt>{children}</View>;
  return <View style={[styles.line, styles.row]}><Txt style={[styles.label, styles.lift, width < 700 ? styles.small : styles.name, text ? { flexShrink: 0 } : { width: name }]}>{label}</Txt>{w ? <View style={{ width: w }}>{children}</View> : children}</View>;
}

// A volume, 0 to 10, as a slider: a cream handle on a track, tap or drag along it (never the gold blocks: those are a cue's stats, read only);
// a screen reader steps it, and so do the arrow keys once it has the focus (the web's Tab). Let go and it plays at that volume. The aria-value props reach the web too.
const KEYS: Record<string, number> = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, Home: -10, End: 10 }; // Home: Off, End: 100%
const BAR = 154, GRIP = 16, READ = 52, LEVEL = BAR + READ; // the track, its handle's width, its readout with the gap, and track and readout: the widest control
const FOOT = 6; // pt the body starts lower where its last row is a line of text in a 44 pt row
const NAME = 125; // a name's width, 16 pt past "Button sounds"; the small names': ../stage.ts listNames
function Level({ label, value, pick, hear, bar = BAR }: { label: string; value: number; pick: (v: number) => void; hear: (v: number) => void; bar?: number }) {
  const [v, setV] = useState(value); useEffect(() => setV(value), [value]);
  const { scale } = useFrame(), at = (e: GestureResponderEvent) => levelAt(e.nativeEvent.locationX / scale, bar, GRIP); // the web's locationX is in window px, not stage points
  const done = (to: number) => { setV(to); pick(to); hear(to); }, step = (d: number) => done(Math.max(0, Math.min(10, v + d)));
  return (
    <View style={[styles.level, { width: bar + READ }]}
      onStartShouldSetResponder={() => true} onResponderTerminationRequest={() => false}
      onResponderGrant={e => setV(at(e))} onResponderMove={e => setV(at(e))} onResponderRelease={e => done(at(e))}
      accessible focusable accessibilityRole="adjustable" accessibilityLabel={label} aria-valuemin={0} aria-valuemax={10} aria-valuenow={v} aria-valuetext={v ? `${v * 10}%` : 'Off'}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]} onAccessibilityAction={e => step(e.nativeEvent.actionName === 'increment' ? 1 : -1)}
      onKeyDown={e => { const d = KEYS[e.nativeEvent.key]; if (d) { e.preventDefault(); step(d); } }}>
      <View pointerEvents="none" style={styles.levelRow}><View style={[styles.rail, { width: bar }]}><View style={[styles.loud, { width: GRIP / 2 + v / 10 * (bar - GRIP) }]} /><Slab paint={CREAM} lip={3} radius={3} style={[styles.grip, { left: v / 10 * (bar - GRIP) }]} /></View><Txt style={[TYPE.small, TYPE.num, styles.levelNum, bar !== BAR && { textAlign: 'right' }]}>{v ? `${v * 10}%` : 'Off'}</Txt></View>
    </View>
  );
}

// back = to the tab that opened it (Menus.tsx).
export function SettingsPage({ set, change, go, back }: Props & { back: () => void }) {
  const { land, side, pad, width, fs } = useFrame(), above = useAbove(), body = width - 2 * side, { snug, name } = useNames();
  // two columns, each half the body, where a name and the widest control fit in a half (scaled by the text size, at most 1.3); else one list, which may scroll
  const two = land && body >= 2 * (name + LEVEL) * fs;
  // a bar with its readout ends on the body's right edge, as the strip does (one list: no longer than on an 852 pt stage)
  const bar = above ? body - READ : two ? body / 2 - name - READ : Math.min(244, body - name - READ);
  // Two columns with the room: the keys of a group share its column, the left one to 14 pt before the right column's names, the right one to the
  // body's edge, so no key group ends short. shortcut: the room is three keys of 82 pt ("8-ball only", measured on the web, and 3 pt); measure the keys if a label changes. A 932 pt phone with 59 pt safe areas and a 956 pt one with 62 have just that room
  const wide = two && (body / 2 - name - 14 - 8) / 3 >= 82 * fs, fill = snug ? 'snug' : above || wide, lw = wide ? body / 2 - name - 14 : snug ? body - name : undefined, rw = wide ? body / 2 - name : lw;
  const call = <Line key="call" label="Call shots" w={lw}>
    <Keys fill={fill} label="Call shots" value={set.callAll} pick={callAll => change({ callAll })} options={[['Every shot', true], ['Only the 8-ball', false]]} />
  </Line>;
  const bank = <Line key="bank" label="Bank shots" w={lw}>
    <Keys<Settings['bank']> fill={fill} label="Bank shots" value={set.bank} pick={bank => change({ bank })} options={[['Off', 0], ['8-ball only', 1], ['Every ball', 2]]} />
  </Line>;
  const felt = <Line key="felt" label="Table felt" w={lw}><Keys fill={fill} label="Table felt" value={set.cloth} pick={cloth => change({ cloth })} options={CLOTHS.map((c, i) => [c.name, i])} /></Line>;
  const menus = <Line key="menus" label="Menus" w={rw}>
    <Keys<Settings['menus']> fill={fill} label="Menu orientation" value={set.menus} pick={menus => change({ menus })} options={[['Landscape', 0], ['Portrait', 1]]} />
  </Line>;
  const match = <Line key="match" label="Match screen" w={rw}>
    <Keys<Settings['orient']> fill={fill} label="Match orientation" value={set.orient} pick={orient => change({ orient })} options={[['Auto', 0], ['Landscape', 2], ['Portrait', 1]]} />
  </Line>;
  const zones = <Line key="zones" label="Angle zones" w={lw}>
    <Keys fill={fill} label="Cue angle zones" value={set.zones} pick={zones => change({ zones })} options={[['Colours', true], ['One colour', false]]} />
  </Line>;
  // the recording's credit (CC BY 4.0) is on the Account screen
  // muted, both bars stand at Off: a tap there changes nothing, so the volumes stay for the unmute
  const table = <Line key="table" label="Table sounds">
    <Level bar={bar} label="Table sounds" value={set.mute ? 0 : set.table} pick={table => (table || !set.mute) && change({ table, mute: false })} hear={v => preview('table', v)} />
  </Line>;
  const taps = <Line key="taps" label="Button sounds">
    <Level bar={bar} label="Button sounds" value={set.mute ? 0 : set.taps} pick={taps => (taps || !set.mute) && change({ taps, mute: false })} hear={v => preview('taps', v)} />
  </Line>;
  // #252: no one reads chat or reports; an appeal or a problem with a player is an email.
  // One list: the mail is "Email", so four links fit one line on a 320 pt phone, spread beside the name (../stage.ts listLinks; the address is in the mail it opens).
  // Web: no Rate link, and often no mail app for mailto, so the address itself shows where Feedback, it and Terms fit (311 pt).
  const web = Platform.OS === 'web' && (above ? body : body - name) >= 311;
  const store = !CLIP && STORE[Platform.OS];
  const { spread, grow } = above || two ? { spread: false, grow: 1.3 } : listLinks(body, fs, store ? 4 : 3);
  // where the list is tight the touch stays 44 pt tall at a larger text, so the last row never makes the list scroll
  const link = { accessibilityRole: 'link' as const, maxFontSizeMultiplier: grow, style: [styles.link, (snug || spread) && { paddingVertical: 22 - 10 * Math.min(fs, grow) }] };
  const mail = <Txt {...link} accessibilityLabel="Email support@runout.win" onPress={() => { Linking.openURL('mailto:support@runout.win').catch(() => {}); }}>{two || web ? 'support@runout.win' : 'Email'}</Txt>;
  const terms = <Txt {...link} onPress={() => { Linking.openURL('https://runout.win/terms').catch(() => {}); }}>Terms</Txt>;
  // Feedback: its page (FeedbackPage.tsx). Rate: the store's own review page, a lasting link the stores allow (never the
  // rating sheet, which a tap must not call, and no reward: review.ts rate). The apps only, not the App Clip.
  const feedback = <Txt {...link} onPress={() => go('feedback')}>Feedback</Txt>;
  const rating = !!store && <Txt {...link} onPress={() => rate(Platform.OS)}>Rate</Txt>;
  // names above: the last line of text ends the body, its touch reaches into the foot gap
  const links = (...a: ReactNode[]) => <View style={[styles.links, above && { marginBottom: -12 }, spread && { flex: 1, justifyContent: 'space-between', gap: 0, marginLeft: 8 }]}>{a.map((x, i) => <Fragment key={i}>{x}</Fragment>)}</View>;
  const support = <Line key="support" label="Support" text={spread}>{links(feedback, mail, rating, terms)}</Line>;
  // Landscape: two columns of four 44 pt rows, the right one from the body's centre, and a fifth with a link in each: the
  // mail under the left controls, the terms under the right ones. One list (no room for the names above): nine 44 pt rows.
  // The space between rows grows to 40 pt (names above: from 12 pt), then the rows centre. The last row is text:
  // 12 pt of its touch is in the foot gap, and the body starts FOOT pt lower, so the ink has the same room over and under it.
  const pair = (a: ReactNode, b: ReactNode) => <View style={styles.pair}><View style={styles.half}>{a}</View><View style={styles.half}>{b}</View></View>;
  const list = [call, bank, felt, menus, match, zones, table, taps, support];
  const rows = two ? [pair(call, menus), pair(bank, match), pair(felt, table), pair(zones, taps), pair(<Line label="Support">{links(feedback, mail)}</Line>, <Line label="">{links(rating, terms)}</Line>)] : list;
  return (
    // The account sits in the strip: the settings rows fill a landscape phone, in two columns where they fit. Under 390 pt
    // wide (507 at text size 1.3) its chevron goes and its padding gives the last point, so "Settings" is whole beside a coins chip of five characters.
    <Shell title="Settings" back={back} extra={<Chip onPress={() => go('account')} name="Account" style={{ marginTop: 3, flexShrink: 1 }}><FitTxt style={styles.account}>{width < 390 * fs ? 'Account' : 'Account ›'}</FitTxt></Chip>}>
      <Scroll style={{ flex: 1, marginBottom: pad.bottom + 4 }} contentContainerStyle={[{ paddingHorizontal: side, paddingTop: above ? 10 : 10 + FOOT, paddingBottom: 12 }, styles.fill]}>{/* 12 pt of the 16 pt foot gap is the content's: a link's touch may reach into it */}
        {rows.map((r, i) => <Fragment key={i}>{i > 0 && <View style={[styles.space, above && { minHeight: 12 }]} />}{!above && i === rows.length - 1 ? <View style={styles.last}>{r}</View> : r}</Fragment>)}
      </Scroll>
    </Shell>
  );
}

const styles = StyleSheet.create({
  account: { fontFamily: FONT.bold, fontSize: 13, lineHeight: 16, color: C.chalk, flexShrink: 1 }, // the chip's text, smaller where large text leaves the strip short
  line: { flexDirection: 'row', alignItems: 'center' },
  row: { height: 44 }, // the 44 pt touch of the links; the keys and the bar, 37 pt as laid out, sit centred in it
  fill: { flexGrow: 1, justifyContent: 'center' },
  pair: { flexDirection: 'row' },
  half: { flex: 1 },
  space: { flexGrow: 1, minHeight: 4, maxHeight: 40 },
  last: { marginTop: -9, marginBottom: -12 }, // a line of text in a 44 pt row: as far from the keys over it as two rows of keys are apart, and its foot in the foot gap
  label: { fontFamily: FONT.display, fontSize: 16, lineHeight: 20, color: C.chalk },
  name: { fontSize: 15 },
  small: { fontSize: 13, lineHeight: 17, marginTop: 1.25 }, // a 667 pt phone: both columns fit; 0.6 pt down puts the ink on the key face's centre
  lift: { marginBottom: 3 }, // centre on the key face, not face and lip
  col: { gap: 6 },
  level: { paddingVertical: 12, marginTop: -2, marginBottom: 1 }, // a 38 pt touch on a 14 pt row, laid out 37 pt tall like a key on its lip, the bar on the key faces' line: rows keep one pitch
  levelRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  rail: { height: 8, borderRadius: 2, backgroundColor: C.keyOff },
  loud: { height: 8, borderRadius: 2, backgroundColor: CREAM[1] },
  grip: { position: 'absolute', top: -8, width: GRIP, height: 26 }, // its face, not its lip, centred on the track
  levelNum: { width: 40, marginTop: 1.5 }, // 0.75 pt down: the ink on the bar's centre line
  links: { flexDirection: 'row', gap: 16, marginTop: -4, marginBottom: -2 }, // laid out 38 pt tall, the ink on the key faces' line; the touch overhangs
  link: { fontFamily: FONT.bold, fontSize: 15, lineHeight: 20, paddingVertical: 12, color: C.chalk, textDecorationLine: 'underline' }, // a 44 pt touch; underlined, never gold: gold is XP and coins
});
