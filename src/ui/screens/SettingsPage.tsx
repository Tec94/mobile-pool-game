import { Fragment, type ReactNode, useEffect, useState } from 'react';
import { type GestureResponderEvent, Linking, StyleSheet, View } from 'react-native';
import { C, CLOTHS, FONT } from '../../theme';
import type { Settings } from '../../settings/settings';
import type { Props } from '../Menus';
import { Scroll, Shell, useFrame } from '../shell';
import { Blocks, Chip, Keys, Txt, TYPE } from '../slab';
import { preview } from '../../sound/play';

const ABOVE = 680; // pt the nine rows take with their names above them and 12 pt between two rows, at text size 1 (9 x 63, 8 x 12, 10 on top, the links' overhang)
// Portrait, where the rows fit with their names above them in the room under the strip (40 pt) and over the foot gap (16 pt).
function useAbove() {
  const { land, height, pad, fs } = useFrame();
  return !land && height - pad.top - pad.bottom - 56 >= ABOVE * fs;
}
// A setting: its name, then its keys. Landscape (and a portrait phone without the room): the name in a set width, so
// every key group of a column starts on one left edge. Else the name above its keys, which then take the body's width.
function Line({ label, children }: { label: string; children: ReactNode }) {
  const { width } = useFrame();
  if (useAbove()) return <View style={styles.col}><Txt style={styles.label}>{label}</Txt>{children}</View>;
  return <View style={[styles.line, styles.row]}><Txt style={[styles.label, styles.lift, width < 700 ? styles.small : styles.name]}>{label}</Txt>{children}</View>;
}

// A volume, 0 to 10, as ten blocks: tap or drag along them; a screen reader steps it, and so do the arrow keys once
// it has the focus (the web's Tab). Let go and it plays at that volume. The aria-value props reach the web too.
const KEYS: Record<string, number> = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, Home: -10, End: 10 }; // Home: Off, End: 100%
const BAR = 160, READ = 52, LEVEL = BAR + READ; // the bar, its readout with the gap, and both: the widest control
const NAME = 114, SMALL = 101; // a name's width (a stage under 700 pt wide: the small names), 16 pt past "Table sounds"
function Level({ label, value, pick, hear, bar = BAR }: { label: string; value: number; pick: (v: number) => void; hear: (v: number) => void; bar?: number }) {
  const [v, setV] = useState(value); useEffect(() => setV(value), [value]);
  const { scale } = useFrame(), at = (e: GestureResponderEvent) => Math.max(0, Math.min(10, Math.round(e.nativeEvent.locationX / scale / bar * 10))); // past the bar's end is 10; the web's locationX is in window px, not stage points
  const done = (to: number) => { setV(to); pick(to); hear(to); }, step = (d: number) => done(Math.max(0, Math.min(10, v + d)));
  return (
    <View style={[styles.level, { width: bar + READ }]}
      onStartShouldSetResponder={() => true} onResponderTerminationRequest={() => false}
      onResponderGrant={e => setV(at(e))} onResponderMove={e => setV(at(e))} onResponderRelease={e => done(at(e))}
      accessible focusable accessibilityRole="adjustable" accessibilityLabel={label} aria-valuemin={0} aria-valuemax={10} aria-valuenow={v} aria-valuetext={v ? `${v * 10}%` : 'Off'}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]} onAccessibilityAction={e => step(e.nativeEvent.actionName === 'increment' ? 1 : -1)}
      onKeyDown={e => { const d = KEYS[e.nativeEvent.key]; if (d) { e.preventDefault(); step(d); } }}>
      <View pointerEvents="none" style={styles.levelRow}><Blocks value={v} width={bar} /><Txt style={[TYPE.small, TYPE.num, styles.levelNum, bar !== BAR && { textAlign: 'right' }]}>{v ? `${v * 10}%` : 'Off'}</Txt></View>
    </View>
  );
}

export function SettingsPage({ set, change, go }: Props) {
  const { land, side, pad, width, fs } = useFrame(), above = useAbove(), bar = above ? width - 2 * side - READ : BAR; // names above: the bars run to the body's right edge, as the key groups do
  // two columns, each half the body, where a name and the widest control fit in a half (scaled by the text size, at most 1.3); else one list, which may scroll
  const two = land && width - 2 * side >= 2 * ((width < 700 ? SMALL : NAME) + LEVEL) * fs;
  const call = <Line key="call" label="Calling">
    <Keys fill={above} label="Calling" value={set.callAll} pick={callAll => change({ callAll })} options={[['Every shot', true], ['Only the 8-ball', false]]} />
  </Line>;
  const bank = <Line key="bank" label="Bank shots">
    <Keys<Settings['bank']> fill={above} label="Bank shots" value={set.bank} pick={bank => change({ bank })} options={[['Off', 0], ['8-ball only', 1], ['Every ball', 2]]} />
  </Line>;
  const felt = <Line key="felt" label="Table felt"><Keys fill={above} label="Table felt" value={set.cloth} pick={cloth => change({ cloth })} options={CLOTHS.map((c, i) => [c.name, i])} /></Line>;
  const menus = <Line key="menus" label="Menus">
    <Keys<Settings['menus']> fill={above} label="Menu orientation" value={set.menus} pick={menus => change({ menus })} options={[['Landscape', 0], ['Portrait', 1]]} />
  </Line>;
  const match = <Line key="match" label="Match">
    <Keys<Settings['orient']> fill={above} label="Match orientation" value={set.orient} pick={orient => change({ orient })} options={[['Auto', 0], ['Landscape', 2], ['Portrait', 1]]} />
  </Line>;
  const zones = <Line key="zones" label="Angle zones">
    <Keys fill={above} label="Cue angle zones" value={set.zones} pick={zones => change({ zones })} options={[['Colours', true], ['One colour', false]]} />
  </Line>;
  // the recording's credit (CC BY 4.0) is on the Account screen
  const table = <Line key="table" label="Table sounds">
    <Level bar={bar} label="Table sounds" value={set.table} pick={table => change({ table, mute: false })} hear={v => preview('table', v)} />
  </Line>;
  const taps = <Line key="taps" label="Taps">
    <Level bar={bar} label="Taps" value={set.taps} pick={taps => change({ taps, mute: false })} hear={v => preview('taps', v)} />
  </Line>;
  // #252: no one reads chat or reports; an appeal or a problem with a player is an email.
  const support = <Line key="support" label="Support">
    <View style={[styles.links, above && { marginBottom: -12 }]}>{/* names above: the last line of text ends the body, its touch reaches into the foot gap */}
      <Txt accessibilityRole="link" onPress={() => { Linking.openURL('mailto:support@runout.win').catch(() => {}); }} style={styles.link}>support@runout.win</Txt>
      <Txt accessibilityRole="link" onPress={() => { Linking.openURL('https://runout.win/terms').catch(() => {}); }} style={styles.link}>Terms ›</Txt>
    </View>
  </Line>;
  // Landscape: two columns of four 44 pt rows, the right one from the body's centre, and Support under both. One list
  // (no room for the names above): nine 44 pt rows. The space between rows grows to 28 pt (names above: from 12 pt to 42), then the rows centre.
  const pair = (a: ReactNode, b: ReactNode) => <View style={styles.pair}><View style={styles.half}>{a}</View><View style={styles.half}>{b}</View></View>;
  const list = [call, bank, felt, menus, match, zones, table, taps, support], rows = two ? [pair(call, menus), pair(bank, match), pair(felt, table), pair(zones, taps), support] : list;
  return (
    // The account sits in the strip: the settings rows fill a landscape phone, in two columns where they fit. Under 390 pt
    // wide its chevron goes and its padding gives the last point, so "Settings" is whole beside a coins chip of five characters.
    <Shell title="Settings" back={() => go('home')} extra={<Chip onPress={() => go('account')} name="Account" style={{ marginTop: 3, flexShrink: 1 }}>{width < 390 ? 'Account' : 'Account ›'}</Chip>}>
      <Scroll style={{ flex: 1, marginBottom: pad.bottom + 4 }} contentContainerStyle={[{ paddingHorizontal: side, paddingTop: 10, paddingBottom: 12 }, styles.fill]}>{/* 12 pt of the 16 pt foot gap is the content's: a link's touch may reach into it */}
        {rows.map((r, i) => <Fragment key={i}>{i > 0 && <View style={[styles.space, above && { minHeight: 12, maxHeight: 42 }]} />}{r}</Fragment>)}
      </Scroll>
    </Shell>
  );
}

const styles = StyleSheet.create({
  line: { flexDirection: 'row', alignItems: 'center' },
  row: { height: 44 }, // the 44 pt touch of the links; the keys and the bar, 37 pt as laid out, sit centred in it
  fill: { flexGrow: 1, justifyContent: 'center' },
  pair: { flexDirection: 'row' },
  half: { flex: 1 },
  space: { flexGrow: 1, minHeight: 4, maxHeight: 28 },
  label: { fontFamily: FONT.display, fontSize: 16, lineHeight: 20, color: C.chalk },
  name: { width: NAME, fontSize: 15 },
  small: { width: SMALL, fontSize: 13, lineHeight: 17, marginTop: 1.25 }, // a 667 pt phone: both columns fit; 0.6 pt down puts the ink on the key face's centre
  lift: { marginBottom: 3 }, // centre on the key face, not face and lip
  col: { gap: 6 },
  level: { paddingVertical: 12, marginTop: -2, marginBottom: 1 }, // a 38 pt touch on a 14 pt row, laid out 37 pt tall like a key on its lip, the bar on the key faces' line: rows keep one pitch
  levelRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  levelNum: { width: 40, marginTop: 1.5 }, // 0.75 pt down: the ink on the bar's centre line
  links: { flexDirection: 'row', gap: 16, marginTop: -4, marginBottom: -2 }, // laid out 38 pt tall, the ink on the key faces' line; the touch overhangs
  link: { fontFamily: FONT.bold, fontSize: 15, lineHeight: 20, paddingVertical: 12, color: C.gold }, // a 44 pt touch
});
