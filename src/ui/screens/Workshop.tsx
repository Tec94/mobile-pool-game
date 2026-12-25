// The Workshop: the player's tables as cards, a page of them at a time (nothing scrolls), and the picked one beside them, in
// portrait under them. New table and Edit open the builder; a code opens its table in play and saves nothing.
import { getStringAsync } from 'expo-clipboard';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, View } from 'react-native';
import { FULL } from '../../game/useSandbox';
import { C, DARK, FONT, SECOND } from '../../theme';
import { cardLine, goalLine, whyNot } from '../../workshop/build';
import { codeOf, freeTable, playable, readCode } from '../../workshop/format';
import { wordsOf } from '../../workshop/names';
import { CUE_ONLY } from '../../workshop/sandbox';
import { loadTables, MOST_TABLES, saveTables } from '../../workshop/save';
import { copyCode, newName } from '../BenchCards';
import { Btn } from '../Btn';
import { Card, Sheet } from '../Cards';
import type { Props, WorkshopProps } from '../Menus';
import { benchOf, MiniTable } from '../MiniTable';
import { Cta, Field, Shell, useFrame, usePanel, useToast } from '../shell';
import { Slab, Txt } from '../slab';
import { benchSizes, ROW } from '../stage';

let last = 0; // the card picked last, for the way back from its table

export function Workshop({ go, bench }: Pick<Props, 'go'> & WorkshopProps) {
  const { land, side, pad, width, height, fs } = useFrame(), panelW = usePanel(), [toast, say] = useToast();
  const [list, setList] = useState(loadTables), [at, setAt] = useState(Math.min(last, list.length - 1)), [sure, setSure] = useState(false), [open, setOpen] = useState(false);
  const { cols, per, pages, cardW, cardH, pageKeys, panelH, lead, pic } = benchSizes({ land, width, height, side, top: pad.top, bottom: pad.bottom, fs, panelW, n: list.length });
  const [turned, setPage] = useState(-1), page = Math.min(turned < 0 ? Math.floor(Math.max(0, at) / per) : turned, Math.max(0, pages - 1)); // it opens on the page of the picked card
  const pick = (i: number) => { last = i; setAt(i); setSure(false); }, own = list[at];
  const add = () => { if (list.length >= MOST_TABLES) return say(FULL); if (!saveTables([...list, { t: freeTable(CUE_ONLY), name: newName() }])) return say('Not saved'); last = list.length; bench(list.length); };
  const remove = () => { if (!sure) return setSure(true); const left = list.filter((_, i) => i !== at); setSure(false); if (!saveTables(left)) return say('Not saved'); setList(left); pick(Math.max(0, Math.min(at, left.length - 1))); };
  const copy = () => { const no = whyNot(own.t); if (no) say(no); else copyCode(codeOf(own.t), say); };
  const turn = <><Btn label="Back" name="The page before" off={page < 1} onPress={() => setPage(page - 1)} /><Txt style={styles.count}>{`${page + 1} / ${pages}`}</Txt><Btn label="Next" name="The next page" off={page > pages - 2} onPress={() => setPage(page + 1)} /></>;
  const words = own && <View style={styles.words}><Txt numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={styles.name}>{wordsOf(own.name)}</Txt><Txt numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={styles.line}>{goalLine(own.t.goal)}</Txt></View>;
  const small = (label: string, press: () => void, warn = false) => <Slab paint={warn ? [C.warn, '#A33A30'] : SECOND} lip={4} radius={3} onPress={press} accessibilityLabel={label} style={styles.small} face={styles.mid}><Txt numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.7} style={[styles.smallText, warn && { color: C.ink }]}>{label}</Txt></Slab>;
  const keys = own && <>{small('Copy code', copy)}{small(sure ? 'Tap again to remove' : 'Remove', remove, sure)}</>, edit = own && <Cta small label="Edit" name={`Edit ${wordsOf(own.name)}`} onPress={() => bench(at)} />;
  const panel = (
    <Slab paint={DARK} style={land ? { width: panelW } : { height: panelH }} face={styles.panel}>
      {!own ? <Txt style={styles.line}>No tables yet. Tap “New table”.</Txt>
        : land ? <>{words}<View style={styles.pic}><MiniTable width={pic} {...benchOf(own.t)} /></View><View style={styles.keys}>{keys}</View>{edit}</>
        : <><View style={[styles.keys, { alignItems: 'center' }]}><MiniTable width={pic} {...benchOf(own.t)} />{words}</View><View style={styles.keys}>{keys}<View style={styles.flex}>{edit}</View></View></>}
    </Slab>
  );
  return (
    <Shell title="Workshop" back={() => go('learn')} extra={land && pages > 1 && <View style={styles.turn}>{turn}</View>}>
      <View style={[styles.body, { paddingHorizontal: side, paddingTop: lead, paddingBottom: Math.max(pad.bottom, 16) }, land && styles.beside]} aria-hidden={open && Platform.OS === 'web'}>
        <View style={styles.flex}>
          <View style={styles.top}><Btn label="New table" onPress={add} /><Btn label="Open a code" onPress={() => setOpen(true)} /></View>
          <View accessibilityRole="radiogroup" accessibilityLabel="Your tables" style={styles.grid}>
            {list.slice(page * per, (page + 1) * per).map((o, k) => { const i = page * per + k; return (
              <View key={i} style={{ width: cardW, height: cardH }}>
                <Card id={`table-${i}`} name={`${wordsOf(o.name)}, ${cardLine(o.t)}`} on={i === at} paint={DARK} onPress={() => pick(i)}>
                  <MiniTable width={cardW - 16} {...benchOf(o.t)} />
                  <Txt numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={styles.cardName}>{wordsOf(o.name)}</Txt>
                  <Txt numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={styles.cardLine}>{cardLine(o.t)}</Txt>
                </Card>
              </View>
            ); })}
          </View>
          {pageKeys && <View style={[styles.turn, { marginTop: 2, justifyContent: 'center' }]}>{turn}</View>}
        </View>
        {panel}
      </View>
      {open && <OpenCode close={() => setOpen(false)} bench={bench} />}
      {toast}
    </Shell>
  );
}

function OpenCode({ close, bench }: { close: () => void } & WorkshopProps) {
  const [text, setText] = useState(''), [bad, setBad] = useState(false), put = (v: string) => { setText(v); setBad(false); };
  const go = () => { const code = text.replace(/\s+/g, ''), t = readCode(code); if (t && playable(t)) bench(code); else setBad(true); }; // a chat can break a long line
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} pointerEvents="box-none" style={StyleSheet.absoluteFill}>
      <Sheet title="Open a code" w={300} close={close}>
        <View style={styles.keys}><View style={styles.flex}><Field value={text} set={put} done={go} name="Table code" placeholder="Code" max={2000} /></View>
          <Slab paint={SECOND} lip={4} radius={3} onPress={() => { getStringAsync().then(put, () => setBad(true)); }} style={styles.paste} face={styles.mid}><Txt style={styles.smallText}>Paste</Txt></Slab></View>
        <Txt accessibilityRole="alert" style={styles.line}>{bad ? 'That is not a table code.' : ' '}</Txt>
        <Cta small label="Open" off={!text} onPress={go} />
      </Sheet>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  body: { flex: 1, gap: 12 },
  beside: { flexDirection: 'row', gap: 16 },
  flex: { flex: 1 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 8, height: ROW, marginBottom: 5 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  turn: { flexDirection: 'row', alignItems: 'center', gap: 8, height: ROW },
  count: { color: C.chalk, fontFamily: FONT.semi, fontSize: 12, lineHeight: 16, fontVariant: ['tabular-nums'] },
  cardName: { color: C.chalk, fontFamily: FONT.display, fontSize: 14, lineHeight: 17, marginTop: 2 },
  cardLine: { color: C.chalk + 'B3', fontFamily: FONT.semi, fontSize: 11, lineHeight: 14, marginTop: -4 },
  panel: { padding: 12, gap: 8 },
  words: { flexShrink: 1, flexGrow: 1 },
  pic: { flexGrow: 1, alignItems: 'center', justifyContent: 'center' },
  name: { color: C.chalk, fontFamily: FONT.display, fontSize: 18, lineHeight: 22 },
  line: { color: C.chalk, fontFamily: FONT.semi, fontSize: 13, lineHeight: 16 },
  keys: { flexDirection: 'row', gap: 8 },
  small: { flex: 1, height: 46 },
  paste: { width: 72, height: 46 },
  mid: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  smallText: { color: C.chalk, fontFamily: FONT.bold, fontSize: 13, lineHeight: 16, textAlign: 'center' },
});
