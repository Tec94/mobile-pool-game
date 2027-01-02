// The menu of a table of the Shelf, from its panel (screens/Shelf.tsx) or on the table a link opened (BenchCards.tsx): the
// place's own keys, then Report and Block maker, or Take off the Shelf on the maker's own. Each of the three asks a second tap.
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { SAY } from '../online/shelf';
import { C, FONT } from '../theme';
import { Small } from './CardGrid';
import { Sheet } from './Cards';
import { Act } from './MatchHud';
import { Txt } from './slab';
import { askMine, block, copyLink, mineOf, own, reportTable, takeOff } from './useShelf';

const WORDS = { report: ['Report this table', 'Tap again to report.', SAY.told], block: ['Block maker', 'Tap again to block. This also ends a friendship with them.', SAY.blocked], off: ['Take off the Shelf', SAY.sure, 'Taken off the Shelf.'] };
type Did = keyof typeof WORDS;

// On the card of a table that a link opened and the player cleared. The key says what came of it, so the card keeps its size.
export function CopyLink({ id }: { id: string }) {
  const [said, setSaid] = useState('');
  return <Act label={!said ? 'Copy link' : said === SAY.copied ? 'Link copied' : 'Not copied'} onPress={() => copyLink(id, setSaid)} />;
}

// row.pid = its maker, known to a player with a profile. say = what a key of the place answered. link = with a key for the table's link. left = told that the table
// left this player's list, with the words for it; none = the menu says them itself.
export function TableMenu({ title, row, keys: more, say = '', link, close, left }: { title: string; row: { id: string; pid?: string; by?: string }; keys: [label: string, press: () => void, off?: boolean][]; say?: string; link?: boolean; close: () => void; left?: (did: Did, say: string) => void }) {
  const [sure, setSure] = useState<Did | ''>(''), [said, setSaid] = useState(''), [done, setDone] = useState<Did[]>([]), [busy, setBusy] = useState(false), [ready, setReady] = useState(!row.pid || !!mineOf()); // ready: it is known if this is the player's own
  useEffect(() => { let on = true; if (!ready) askMine().then(() => { if (on) setReady(true); }); return () => { on = false; }; }, []);
  useEffect(() => { if (say) setSaid(''); }, [say]); // a key of the place answered after Copy link
  const go = async (did: Did) => {
    if (busy) return; if (sure !== did) { setSaid(''); return setSure(did); }
    setBusy(true); setSure('');
    const ok = await (did === 'report' ? reportTable(row.id) : did === 'off' ? takeOff(row.id) : block(row.pid!)); setBusy(false);
    if (!ok) return setSaid(SAY.gone);
    const words = ok === 'none' ? SAY.off : WORDS[did][2];
    if (left) return left(did, words);
    setSaid(words); setDone(d => [...d, did]);
  };
  const key = (did: Did) => !done.includes(did) && <Small key={did} label={WORDS[did][sure === did ? 1 : 0]} warn={sure === did} press={() => go(did)} />, mine = own(row.pid);
  const keys: typeof more = [...more, ...link ? [['Copy link', () => copyLink(row.id, setSaid)] as [string, () => void]] : []], rows = keys.flatMap((_, i) => (i % 2 ? [] : [keys.slice(i, i + 2)]));
  return (
    <Sheet title={title} w={320} close={close}>
      {!!row.by && <Txt style={styles.line}>{`By ${row.by}`}</Txt>}
      {rows.map(r => <View key={r[0][0]} style={styles.row}>{r.map(([label, press, off]) => <Small key={label} label={label} press={press} off={off} />)}</View>)}
      <View style={styles.row}>{mine ? key('off') : key('report')}</View>
      {!mine && ready && !!row.pid && <View style={styles.row}>{key('block')}</View>}
      <Txt accessibilityRole="alert" style={styles.line}>{said || say || ' '}</Txt>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 8 },
  line: { color: C.chalk, fontFamily: FONT.semi, fontSize: 13, lineHeight: 17 },
});
