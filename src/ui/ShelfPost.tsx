// "Post to the Shelf" in the Share sheet (BenchCards.tsx). A tap asks one thing at a time (src/online/shelf.ts need): the first
// steps of a profile, the paywall, the Shelf rules once, and then the table is sent. In the phone apps with the switch off:
// one line that says how to post, for a player with the full game.
import { type ReactNode, useRef, useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';
import { SAY } from '../online/shelf';
import { RULES } from '../online/protocol';
import { C, FONT } from '../theme';
import { keepMore, keptOf } from '../workshop/save';
import { Sheet } from './Cards';
import { FirstSteps } from './FirstSteps';
import type { Sb } from './BenchCards';
import { Cta } from './shell';
import { Txt } from './slab';
import { askAgain, askMine, landing, post } from './useShelf';

// wall = to the paywall, which leads back here; home = to the Workshop. on = the table can be posted; line = what the Share sheet shows, under = the words under its key, say = the answer
// that stands in their place, over = what stands in place of the sheet.
export function usePost(sb: Sb, wall: () => void, home: () => void): { on: boolean; line: ReactNode; under: ReactNode; say: string; over: ReactNode; busy: boolean } {
  const [at, setAt] = useState<'steps' | 'rules' | null>(null), [busy, setBusy] = useState(false), [say, setSay] = useState(''), latest = useRef(0), sent = useRef(false); // latest = the server's number of the Shelf rules, when it is not this app's
  const { t } = sb.now, kind = post.line(), on = kind === 'post' && t.goal.kind !== 255 && !!t.proof.length;
  const run = async () => {
    setAt(null); setBusy(true); setSay('');
    let next = post.need(keptOf().rules ?? 0);
    if (next === 'mine') { await askMine(); next = post.need(keptOf().rules ?? 0); }
    if (next === 'send') {
      const r = await post.send({ t, name: sb.name()! }, keptOf().rules!);
      if ('id' in r) { landing.at = sb.nth(); landing.say = sb.posted(r.id) ? SAY.posted : 'Posted, but this device could not save that.'; return home(); }
      setBusy(false);
      if ('say' in r) return setSay(r.say);
      latest.current = r.rules; return setAt('rules');
    }
    setBusy(false);
    if (next === 'steps' || next === 'rules') setAt(next); else if (next === 'wall') wall(); else setSay(SAY[next as 'young' | 'gone' | 'banned']);
  };
  const go = () => { if (sent.current) return; sent.current = true; run().finally(() => { sent.current = false; }); }; // a second tap in the same frame
  const tap = () => { if (!sent.current) askAgain(); go(); };
  const agree = () => { if (keepMore({ rules: latest.current || RULES })) go(); else { setAt(null); setSay('Not saved'); } };
  const link = (label: string, url: string) => <Txt accessibilityRole="link" onPress={() => { Linking.openURL(url).catch(() => {}); }} style={styles.link}>{label}</Txt>;
  return {
    on, say, busy,
    line: kind === 'phone' ? <Txt style={styles.say}>{SAY.phone}</Txt> : kind && <Cta small label={busy ? 'Posting…' : 'Post to the Shelf'} off={!on || busy} onPress={tap} />,
    under: kind === 'post' && <Txt style={styles.say}>{SAY.plays}</Txt>,
    over: at === 'steps' ? <View style={StyleSheet.absoluteFill} accessibilityViewIsModal onStartShouldSetResponder={() => true}><FirstSteps title="Workshop" back={() => setAt(null)} done={tap} young={() => { setAt(null); setSay(SAY.young); }} /></View>
      : at === 'rules' ? <Sheet title="Shelf rules" w={300} close={() => setAt(null)}><Txt style={styles.say}>{SAY.rules}</Txt>{link('Read the Shelf rules', 'https://runout.win/shelf-rules')}<Cta small label="I agree" name="I agree to the Shelf rules" onPress={agree} /></Sheet> : null,
  };
}

const styles = StyleSheet.create({
  say: { color: C.chalk, fontFamily: FONT.semi, fontSize: 13, lineHeight: 17 },
  link: { color: C.chalk, fontFamily: FONT.semi, fontSize: 13, lineHeight: 17, paddingVertical: 14, marginVertical: -4, textDecorationLine: 'underline' },
});
