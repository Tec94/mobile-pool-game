// The Shelf and Waiting tabs of the Workshop: the tables other players made, newest first, and for the staff those that wait
// for a look. A page of cards at a time; the server is asked for 12 at a time (../useShelf.ts).
import { type ReactNode, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { SAY, type Shown } from '../../online/shelf';
import { C, FONT } from '../../theme';
import { goalLine } from '../../workshop/build';
import { wordsOf } from '../../workshop/names';
import { addTable } from '../../workshop/save';
import { newName } from '../BenchCards';
import { CardGrid, Small, type Tabs } from '../CardGrid';
import { FirstSteps } from '../FirstSteps';
import type { WorkshopProps } from '../Menus';
import { Cta, useToast } from '../shell';
import { Txt } from '../slab';
import { TableMenu } from '../TableMenu';
import { askAgain, askMine, copyLink, firstOf, judge, mineOf, useTables } from '../useShelf';

// Words in place of the cards, and the key under them.
const Words = ({ say, label, go }: { say: string; label?: string; go?: () => void }) => <><Txt role="status" style={styles.say}>{say}</Txt>{label && <View style={styles.key}><Cta small label={label} onPress={go!} /></View>}</>;
type Page = WorkshopProps & { back: () => void; tabs: Tabs; told: () => void }; // told = the server spoke on who this player is: the tabs may change

export function Shelf(p: Page) {
  const [steps, setSteps] = useState(false), [young, setYoung] = useState(false), before = firstOf(), yours = () => p.tabs.to('Yours');
  const frame = (none: ReactNode) => <CardGrid back={p.back} tabs={p.tabs} label="Tables" cards={[]} at={-1} pick={() => {}} lines={2} none={none} />;
  if (young) return frame(<Words say={SAY.young} label="Your tables" go={yours} />);
  if (steps || before === 'age') return <FirstSteps title="Workshop" back={() => (steps ? setSteps(false) : yours())} done={() => { askAgain(); setSteps(false); }} young={() => { setSteps(false); setYoung(true); }} />;
  const first = <Words say="Tables other players made." label="Continue" go={() => setSteps(true)} />;
  return before ? frame(first) : <List {...p} first={first} frame={frame} />;
}

function List({ back, tabs, told, bench, first, frame }: Page & { first: ReactNode; frame: (none: ReactNode) => ReactNode }) {
  const waiting = tabs.at === 'Waiting', { rows, next, no, more, drop, again, at, pick } = useTables(waiting ? 'waiting' : 'shelf'), [toast, say] = useToast();
  const [menu, setMenu] = useState(false), [sure, setSure] = useState(false), [busy, setBusy] = useState(false), row = rows?.[at];
  useEffect(() => { let on = true; if (!mineOf()) askMine().then(() => { if (on) told(); }); return () => { on = false; }; }, []);
  const lost = <Words say={SAY.gone} label="Try again" go={rows ? more : again} />;
  if (!rows) return frame(no === undefined ? <Words say={SAY.loading} /> : no === 'profile' ? first : no === 'banned' ? <Words say={SAY.banned} /> : lost);
  if (!rows.length && !next) return <>{frame(<Words say={SAY.empty} />)}{toast}</>;
  // The server gives 50 at the most: after the last one here it is asked again.
  const rule = async (r: Shown, keep: boolean) => {
    if (busy) return; if (!keep && !sure) return setSure(true);
    setBusy(true); setSure(false); const ok = await judge(r.id, keep); setBusy(false);
    if (ok) { drop(x => x.id === r.id); if (rows.length === 1) again(); say(keep ? 'Kept.' : 'Removed.'); } else { say(SAY.gone); again(); }
  };
  const by = (r: Shown) => `Par ${r.par}${r.by ? ` · By ${r.by}` : ''}`, mark = (r: Shown) => (r.flag === 1 ? 'Reported · ' : ''); // Waiting: a table on the Shelf that was reported
  const copy = () => { const i = addTable({ t: row!.table, name: newName() }); if (typeof i === 'number') bench(i); else { setMenu(false); say(i); } };
  return (
    <CardGrid back={back} tabs={tabs} label={waiting ? 'Tables that wait' : 'Tables on the Shelf'} cards={rows.map(r => ({ name: wordsOf(r.name), line: mark(r) ? `${mark(r)}Par ${r.par}` : by(r), t: r.table }))} at={at} pick={i => { setSure(false); pick(i); }} lines={2} more={next} load={more}
      tail={<View style={styles.tail}>{no === undefined ? <Words say={SAY.loading} /> : lost}</View>} hid={menu}
      panel={row && { lines: [goalLine(row.table.goal), mark(row) + by(row)], keys: waiting ? <><Small label={sure ? 'Tap again to remove.' : 'Remove'} warn={sure} press={() => rule(row, false)} /><Small label="Keep" press={() => rule(row, true)} /></> : <Small label="Menu" press={() => setMenu(true)} />,
        last: <View style={styles.flex}><Cta small label="Play" name={`Play ${wordsOf(row.name)}`} onPress={() => bench(row)} /></View> }}>
      {menu && row && <TableMenu title={wordsOf(row.name)} row={row} close={() => setMenu(false)} keys={[['Show the solution', () => bench({ ...row, solve: true })], ['Edit a copy', copy], ['Copy link', () => { setMenu(false); copyLink(row.id, say); }]]}
        left={(did, words) => { setMenu(false); drop(r => (did === 'block' ? r.pid === row.pid : r.id === row.id)); say(words); }} />}
      {toast}
    </CardGrid>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  say: { color: C.chalk, fontFamily: FONT.bold, fontSize: 15, lineHeight: 20, textAlign: 'center', maxWidth: 420 },
  key: { width: 200 },
  tail: { flex: 1, alignItems: 'center', gap: 16, paddingTop: 24 },
});
