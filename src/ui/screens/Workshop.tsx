// The Workshop: the player's tables as cards, a page of them at a time (nothing scrolls), and the picked one beside them, in
// portrait under them. New table and Edit open the builder; a code opens its table in play and saves nothing. Where the Shelf
// shows, it has two tabs, Yours and Shelf (./Shelf.tsx), and Waiting for the staff.
import { getStringAsync } from 'expo-clipboard';
import { useEffect, useReducer, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, View } from 'react-native';
import { cardOf, follow, isMine, SAY, type Tab } from '../../online/shelf';
import { C, FONT, SECOND } from '../../theme';
import { goalLine, whyNot } from '../../workshop/build';
import { codeOf, playable, readCode } from '../../workshop/format';
import { wordsOf } from '../../workshop/names';
import { addTable, keepMore, keptOf, loadTables, saveTables } from '../../workshop/save';
import { copyCode, newName, newTable } from '../BenchCards';
import { Btn } from '../Btn';
import { CardGrid, Small, type Tabs } from '../CardGrid';
import { Sheet } from '../Cards';
import type { Props, WorkshopProps } from '../Menus';
import { Cta, Field, useToast } from '../shell';
import { Slab, Txt } from '../slab';
import { askMine, copyLink, landing, letGo, tabs, takeOff } from '../useShelf';
import { Shelf } from './Shelf';

let last = 0; // the card picked last, for the way back from its table

export function Workshop({ go, bench }: Pick<Props, 'go'> & WorkshopProps) {
  const [tab, setTab] = useState<Tab>(() => (landing.at < 0 && tabs().find(t => t === keptOf().tab)) || 'Yours'), [, told] = useReducer((n: number) => n + 1, 0); // the tab used last; after a post, the player's own
  const all = tabs(), bar: Tabs = { all, at: tab, to: t => { letGo(); keepMore({ tab: t }); setTab(t); } }; // a tab that could not be kept is no progress: Yours opens next time
  const p = { bench, back: () => { letGo(); go('learn'); }, tabs: bar, told };
  return tab === 'Yours' ? <Yours {...p} /> : <Shelf key={tab} {...p} />;
}

function Yours({ bench, back, tabs, told }: WorkshopProps & { back: () => void; tabs: Tabs; told: () => void }) {
  const [toast, say] = useToast(() => { const { say, at } = landing; if (at >= 0) last = at; landing.say = ''; landing.at = -1; return say; });
  const [list, setList] = useState(loadTables), [at, setAt] = useState(Math.min(last, list.length - 1)), [sure, setSure] = useState(false), [open, setOpen] = useState(false);
  const [states, setStates] = useState<Record<string, number>>({}), own = list[at], state = own?.shelf ? states[own.shelf] : undefined; // what the server says of the posted ones
  // Each time the tab opens. Only an answer with a list changes a card.
  const on = useRef(true), ask = async () => {
    const m = await askMine(); if (!on.current) return; told();
    if (!isMine(m)) return;
    setStates(Object.fromEntries(m.rows.map(r => [r.id, r.state])));
    const was = loadTables(), now = follow(was, m.rows); if (now !== was) { if (saveTables(now)) setList(now); else say('Not saved'); }
  };
  useEffect(() => { on.current = true; ask(); return () => { on.current = false; }; }, []);
  const pick = (i: number) => { last = i; setAt(i); setSure(false); }, to = (i: number | string) => { if (typeof i === 'string') return say(i); last = i; bench(i); };
  const remove = () => { if (!sure) return setSure(true); const left = list.filter((_, i) => i !== at); setSure(false); if (!saveTables(left)) return say('Not saved'); setList(left); pick(Math.max(0, Math.min(at, left.length - 1))); };
  const copy = () => { const no = whyNot(own.t); if (no) say(no); else copyCode(codeOf(own.t), say); };
  const off = async () => {
    if (!sure) return setSure(true); setSure(false);
    const id = own.shelf!, done = await takeOff(id); if (!done) return say(SAY.gone); if (done === 'none') { say(SAY.off); return ask(); }
    const left = loadTables().map(o => (o.shelf === id ? { t: o.t, name: o.name } : o)); if (saveTables(left)) setList(left); else say('Not saved');
  };
  const edit = <Small label="Edit a copy" press={() => to(addTable({ t: own.t, name: newName() }))} />, gone = <Small label={sure ? 'Tap again to remove' : 'Remove'} warn={sure} press={remove} />;
  const panel = own && (!own.shelf ? { lines: [goalLine(own.t.goal)], keys: <><Small label="Copy code" press={copy} />{gone}</>, last: <View style={styles.flex}><Cta small label="Edit" name={`Edit ${wordsOf(own.name)}`} onPress={() => to(at)} /></View> }
    : state === 2 ? { lines: [`Removed from the Shelf. ${SAY.ask}`], keys: edit, last: gone }
    : { lines: [goalLine(own.t.goal), cardOf(own, state)], keys: <>{edit}{state === 1 && <Small label="Copy link" press={() => copyLink(own.shelf!, say)} />}</>, last: <Small label={sure ? 'Tap again to take off' : 'Take off the Shelf'} warn={sure} press={off} /> });
  return (
    <CardGrid back={back} tabs={tabs} label="Your tables" cards={list.map(o => ({ name: wordsOf(o.name), line: cardOf(o, states[o.shelf ?? '']), t: o.t }))} at={at} pick={pick} lines={list.some(o => states[o.shelf ?? ''] === 2) ? 3 : list.some(o => o.shelf) ? 2 : 1} panel={panel} empty="No tables yet. Tap “New table”." hid={open}
      top={<><Btn label="New table" onPress={() => to(newTable())} /><Btn label="Open a code" onPress={() => setOpen(true)} /></>}>
      {open && <OpenCode close={() => setOpen(false)} bench={bench} />}
      {toast}
    </CardGrid>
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
  flex: { flex: 1 },
  line: { color: C.chalk, fontFamily: FONT.semi, fontSize: 13, lineHeight: 16 },
  keys: { flexDirection: 'row', gap: 8 },
  paste: { width: 72, height: 46 },
  mid: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  smallText: { color: C.chalk, fontFamily: FONT.bold, fontSize: 13, lineHeight: 16, textAlign: 'center' },
});
