import { type ReactNode, useEffect, useState } from 'react';
import { type GestureResponderEvent, Linking, StyleSheet, View } from 'react-native';
import { C, CLOTHS, FONT } from '../../theme';
import type { Settings } from '../../settings/settings';
import type { Props } from '../Menus';
import { Scroll, Shell, useFrame } from '../shell';
import { Blocks, Chip, Keys, Txt, TYPE } from '../slab';
import { preview } from '../../sound/play';

// A setting: its name, an optional line on what it does, and its keys. Landscape: one row, every key group on one left
// edge. Portrait: a column, so name, note and keys each start at the gutter.
function Line({ label, note, children }: { label: string; note?: string; children: ReactNode }) {
  const { land } = useFrame();
  if (!land) return (
    <View style={styles.col}>
      <Txt style={styles.label}>{label}</Txt>
      {note && <Txt style={[styles.note, { flex: 0, minWidth: 0 }]}>{note}</Txt>}
      {children}
    </View>
  );
  return (
    <View style={styles.line}>
      <Txt style={[styles.label, styles.lift]}>{label}</Txt>
      <Txt style={[styles.note, styles.lift]}>{note ?? ''}</Txt>
      <View style={styles.keys}>{children}</View>
    </View>
  );
}

// A volume, 0 to 10, as ten blocks: tap or drag along them; a screen reader steps it. Let go and it plays at that volume.
const BAR = 160;
function Level({ label, value, pick, hear }: { label: string; value: number; pick: (v: number) => void; hear: (v: number) => void }) {
  const [v, setV] = useState(value); useEffect(() => setV(value), [value]);
  const { scale } = useFrame(), at = (e: GestureResponderEvent) => Math.max(0, Math.min(10, Math.round(e.nativeEvent.locationX / scale / BAR * 10))); // past the bar's end is 10; the web's locationX is in window px, not stage points
  const done = (to: number) => { setV(to); pick(to); hear(to); };
  return (
    <View style={styles.level}
      onStartShouldSetResponder={() => true} onResponderTerminationRequest={() => false}
      onResponderGrant={e => setV(at(e))} onResponderMove={e => setV(at(e))} onResponderRelease={e => done(at(e))}
      accessible accessibilityRole="adjustable" accessibilityLabel={label} accessibilityValue={{ min: 0, max: 10, now: v, text: v ? `${v * 10}%` : 'Off' }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]} onAccessibilityAction={e => done(Math.max(0, Math.min(10, v + (e.nativeEvent.actionName === 'increment' ? 1 : -1))))}>
      <View pointerEvents="none" style={styles.levelRow}><Blocks value={v} width={BAR} /><Txt style={[TYPE.small, TYPE.num, styles.levelNum]}>{v ? `${v * 10}%` : 'Off'}</Txt></View>
    </View>
  );
}

export function SettingsPage({ set, change, go }: Props) {
  const { land, side, pad } = useFrame();
  return (
    // The account sits in the strip: the settings rows fill a landscape phone.
    <Shell title="Settings" back={() => go('home')} extra={<Chip onPress={() => go('account')} name="Account" style={{ marginTop: 3 }}>Account ›</Chip>}>
      <Scroll style={{ flex: 1, marginBottom: pad.bottom + 16 }} contentContainerStyle={{ paddingHorizontal: side, paddingTop: 10, gap: land ? 8 : 20 }}>
        <Line label="Calling">
          <Keys label="Calling" value={set.callAll} pick={callAll => change({ callAll })} options={[['Every shot', true], ['Only the 8-ball', false]]} />
        </Line>
        <Line label="Bank shots">
          <Keys<Settings['bank']> label="Bank shots" value={set.bank} pick={bank => change({ bank })} options={[['Off', 0], ['8-ball only', 1], ['Every ball', 2]]} />
        </Line>
        <Line label="Table felt"><Keys label="Table felt" value={set.cloth} pick={cloth => change({ cloth })} options={CLOTHS.map((c, i) => [c.name, i])} /></Line>
        <Line label="Menu orientation">
          <Keys<Settings['menus']> label="Menu orientation" value={set.menus} pick={menus => change({ menus })} options={[['Landscape', 0], ['Portrait', 1]]} />
        </Line>
        <Line label="Match orientation" note="Auto follows the phone, even mid-match.">
          <Keys<Settings['orient']> label="Match orientation" value={set.orient} pick={orient => change({ orient })} options={[['Auto', 0], ['Landscape', 2], ['Portrait', 1]]} />
        </Line>
        <Line label="Cue angle zones" note="Colours on the cue angle ring. One colour: learn the angles yourself.">
          <Keys label="Cue angle zones" value={set.zones} pick={zones => change({ zones })} options={[['Colours', true], ['One colour', false]]} />
        </Line>
        <Line label="Table sounds" note="Recorded by KVV_Audio, freesound.org, CC BY 4.0.">
          <Level label="Table sounds" value={set.table} pick={table => change({ table, mute: false })} hear={v => preview('table', v)} />
        </Line>
        <Line label="Taps" note="Menu presses and the shot controls' ticks.">
          <Level label="Taps" value={set.taps} pick={taps => change({ taps, mute: false })} hear={v => preview('taps', v)} />
        </Line>
        {/* #252: no one reads chat or reports; an appeal or a problem with a player is an email. */}
        <Line label="Support" note="Questions, appeals and problems with a player.">
          <View style={styles.links}>
            <Txt accessibilityRole="link" onPress={() => { Linking.openURL('mailto:support@runout.win').catch(() => {}); }} style={styles.link}>support@runout.win</Txt>
            <Txt accessibilityRole="link" onPress={() => { Linking.openURL('https://runout.win/terms').catch(() => {}); }} style={styles.link}>Terms ›</Txt>
          </View>
        </Line>
      </Scroll>
    </Shell>
  );
}

const styles = StyleSheet.create({
  line: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 12, rowGap: 6, minHeight: 42 },
  label: { fontFamily: FONT.display, fontSize: 16, color: C.chalk, width: 160 },
  note: { ...TYPE.body, flex: 1, minWidth: 180, opacity: 0.82 },
  lift: { marginBottom: 3 }, // centre on the key face, not face and lip
  keys: { width: 212, alignItems: 'flex-start' },
  col: { alignItems: 'flex-start', gap: 6 },
  level: { width: 212, paddingVertical: 12 }, // a 34 pt touch on a 10 pt bar
  levelRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  levelNum: { width: 40 },
  links: { width: 212 },
  link: { fontFamily: FONT.bold, fontSize: 15, lineHeight: 20, paddingVertical: 12, color: C.gold }, // a 44 pt touch
});
