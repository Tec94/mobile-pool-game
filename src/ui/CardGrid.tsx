// The tables of the Workshop as cards, a page of them at a time (nothing scrolls), and the picked one beside them, in portrait
// under them: the frame of Yours (screens/Workshop.tsx) and of the Shelf and Waiting (screens/Shelf.tsx).
import { type ReactNode, useEffect, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import type { Tab } from '../online/shelf';
import { C, DARK, FONT, SECOND } from '../theme';
import type { Table } from '../workshop/format';
import { Btn } from './Btn';
import { Card } from './Cards';
import { benchOf, MiniTable } from './MiniTable';
import { Shell, useFrame, usePanel } from './shell';
import { FitTxt, Slab, Txt } from './slab';
import { benchSizes, COUNT, ROW } from './stage';

export interface Tabs { all: Tab[]; at: Tab; to: (t: Tab) => void }
// A key of the panel. warn = its second tap does it.
export function Small({ label, press, warn = false, off = false }: { label: string; press: () => void; warn?: boolean; off?: boolean }) {
  return <Slab paint={warn ? [C.warn, '#A33A30'] : SECOND} lip={4} radius={3} disabled={off} onPress={press} accessibilityLabel={label} style={styles.small} face={styles.mid}><Txt numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.7} style={[styles.smallText, warn && { color: C.ink }]}>{label}</Txt></Slab>;
}

// top = the row of keys over the cards; lines = the most lines any panel here has under its name; panel = the picked table's:
// its lines, a row of keys and the last key; empty = the panel's words with no table. none = words in place of cards and panel.
// more = the server has more tables than these: load asks for them, tail = what a page shows until they are here.
export function CardGrid({ back, tabs, label, cards, at, pick, top, lines, panel, empty, none, more, load, tail, hid, children }: { back: () => void; tabs: Tabs; label: string; cards: { name: string; line: string; t: Table }[]; at: number; pick: (i: number) => void;
  top?: ReactNode; lines: number; panel?: { lines: string[]; keys: ReactNode; last: ReactNode }; empty?: string; none?: ReactNode; more?: boolean; load?: () => void; tail?: ReactNode; hid?: boolean; children?: ReactNode }) {
  const { land, side, pad, width, height, fs } = useFrame(), panelW = usePanel(), tabbed = tabs.all.length > 1, one = !tabbed || !top || (land && width - 2 * side - panelW >= 440); // one row holds every key
  const { cols, per, pages, cardW, cardH, pageKeys, gridH, panelH, lead, pic } = benchSizes({ land, width, height, side, top: pad.top, bottom: pad.bottom, fs, panelW, n: cards.length + (more ? 1 : 0), keys: one ? 1 : 2, lines });
  const [turned, setPage] = useState(-1), page = Math.min(turned < 0 ? Math.floor(Math.max(0, at) / per) : turned, Math.max(0, pages - 1)), here = cards.slice(page * per, (page + 1) * per), own = cards[at]; // it opens on the page of the picked card
  const short = !!more && (page + 1) * per >= cards.length;
  useEffect(() => { if (short) load?.(); }, [short, cards.length]); // before the page after this one is turned to
  const turn = <><Btn label="Back" name="The page before" off={page < 1} onPress={() => setPage(page - 1)} /><Txt style={[styles.count, { minWidth: COUNT * fs }]}>{`${page + 1} / ${pages}${more ? '+' : ''}`}</Txt><Btn label="Next" name="The next page" off={page > pages - 2} onPress={() => setPage(page + 1)} /></>;
  const words = own && panel && <View style={styles.words}><FitTxt style={styles.name}>{own.name}</FitTxt>{panel.lines.map((l, i) => (panel.lines.length > 1 || lines < 2 ? <FitTxt key={i} style={styles.line}>{l}</FitTxt> : <Txt key={i} numberOfLines={lines} adjustsFontSizeToFit minimumFontScale={0.7} style={styles.line}>{l}</Txt>))}</View>;
  return (
    <Shell title="Workshop" back={back} extra={land && <View style={styles.turn}>{!none && pages > 1 && turn}</View>}>
      <View style={[styles.body, { paddingHorizontal: side, paddingTop: lead, paddingBottom: Math.max(pad.bottom, 16) }, land && styles.beside]} aria-hidden={hid && Platform.OS === 'web'}>
        <View style={styles.flex}>
          {tabbed && <View style={styles.top}><View accessibilityRole="radiogroup" accessibilityLabel="Tables" style={styles.tabs}>{tabs.all.map(t => <Btn key={t} label={t} on={t === tabs.at} onPress={() => tabs.to(t)} />)}</View>{one && top && <View style={[styles.tabs, styles.end]}>{top}</View>}</View>}
          {top && !(tabbed && one) && <View style={styles.top}>{top}</View>}
          {none ? <View style={styles.none}>{none}</View> : <View accessibilityRole="radiogroup" accessibilityLabel={label} style={[styles.grid, { minHeight: gridH }]}>
            {here.map((o, k) => { const i = page * per + k; return (
              <View key={i} style={{ width: cardW, height: cardH }}>
                <Card id={`table-${i}`} name={`${o.name}, ${o.line}`} on={i === at} paint={DARK} onPress={() => pick(i)}>
                  <MiniTable width={cardW - 16} {...benchOf(o.t)} />
                  <FitTxt style={styles.cardName}>{o.name}</FitTxt>
                  <FitTxt style={styles.cardLine}>{o.line}</FitTxt>
                </Card>
              </View>
            ); })}
            {!here.length && tail}
          </View>}
          {!none && pageKeys && <View style={[styles.turn, { marginTop: 2, justifyContent: 'center' }]}>{turn}</View>}
        </View>
        {!none && <Slab paint={DARK} style={land ? { width: panelW } : { height: panelH }} face={styles.panel}>
          {!own || !panel ? <Txt style={styles.line}>{empty}</Txt>
            : land ? <>{words}<View style={styles.pic}><MiniTable width={pic} {...benchOf(own.t)} /></View><View style={styles.keys}>{panel.keys}</View><View style={styles.keys}>{panel.last}</View></>
            : <><View style={[styles.keys, { alignItems: 'center' }]}><MiniTable width={pic} {...benchOf(own.t)} />{words}</View><View style={styles.keys}>{panel.keys}{panel.last}</View></>}
        </Slab>}
      </View>
      {children}
    </Shell>
  );
}

const styles = StyleSheet.create({
  body: { flex: 1, gap: 12 },
  beside: { flexDirection: 'row', gap: 16 },
  flex: { flex: 1 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 8, height: ROW, marginBottom: 5 },
  tabs: { flexDirection: 'row', alignItems: 'center', gap: 8, height: ROW },
  end: { marginLeft: 'auto' },
  none: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  turn: { flexDirection: 'row', alignItems: 'center', gap: 8, height: ROW },
  count: { color: C.chalk, fontFamily: FONT.semi, fontSize: 12, lineHeight: 16, textAlign: 'center', fontVariant: ['tabular-nums'] },
  cardName: { color: C.chalk, fontFamily: FONT.display, fontSize: 14, lineHeight: 17, marginTop: 2 },
  cardLine: { color: C.chalk + 'B3', fontFamily: FONT.semi, fontSize: 11, lineHeight: 14, marginTop: -4 },
  panel: { padding: 12, gap: 8 },
  words: { flexShrink: 1, flexGrow: 1 },
  pic: { flexGrow: 1, alignItems: 'center', justifyContent: 'center' },
  name: { color: C.chalk, fontFamily: FONT.display, fontSize: 18, lineHeight: 22 },
  line: { color: C.chalk, fontFamily: FONT.semi, fontSize: 13, lineHeight: 16 },
  keys: { flexDirection: 'row', gap: 8 },
  small: { flex: 1, height: 46 },
  mid: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  smallText: { color: C.chalk, fontFamily: FONT.bold, fontSize: 13, lineHeight: 16, textAlign: 'center' },
});
