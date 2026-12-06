// Friends (#247), from the Online hub: the player's code and a Share button, the add field (a code typed or pasted, or the
// one a runout.win/f/ link opened the app with), and the list with who is online, each with Remove and Block. The list is
// asked again every 30 s while the screen is up and the app in front. src/online/friends.ts holds the logic.
// Live matches (#249): Invite on a friend's row swaps the add panel for the match's rules, the cues (#253) and Send (back
// cancels; in landscape the strip's title names the friend, so every row fits a 640 x 360 window); the
// invites to the player come with the list, on top of it, each with Play and No. play = go to the match by its code.
// Turn by turn (#254): the invite's mode is a rule too. A turn-by-turn invite sent leaves the player here (the friend has
// a day to take it); push is asked for (device.ts pushOn) once the player has a friend, so a first invite reaches them, and
// again on sending or taking a turn-by-turn one. The running ones are listed on top, with whose turn it is; the web gets
// no push, and says so.
import { setStringAsync } from 'expo-clipboard';
import { useEffect, useRef, useState } from 'react';
import { AppState, KeyboardAvoidingView, Platform, Share, StyleSheet, View } from 'react-native';
import { friendsCall, gamesCall, inviteCall, invitesCall, pushOn } from '../../online/device';
import { type Act, CODE, codeOf, type Friend, type Game, type Invite, type Rules } from '../../online/friends';
import type { Me } from '../../online/protocol';
import { Btn } from '../Btn';
import { C, FONT, MODE } from '../../theme';
import { Cta, Field, Scroll, Shell, useFrame } from '../shell';
import { Txt } from '../slab';

// The rules of an invite in words: "9-ball · best of 3 · call the 8 · own cue stats".
const told = (r: Rules) => [`${r.game}-ball`, `best of ${2 * r.race - 1}`, ...(r.game === 8 ? [r.callAll ? 'call every shot' : 'call the 8'] : []), ...(r.stats === 'own' ? ['own cue stats'] : []), ...(r.async ? ['turn by turn'] : [])].join(' · ');
const WEB = Platform.OS === 'web' ? 'No push on the web: check Games for your turn.' : '';
// Whose turn: "Your turn · 23 h left".
const turnOf = (g: Game) => `${g.mine ? 'Your turn' : 'Their turn'}${g.left === null ? '' : ` · ${Math.max(1, Math.ceil(g.left / 3_600_000))} h left`}`;

export function Friends({ me, code, back, play }: { me: Me; code: string; back: () => void; play: (match: string) => void }) {
  const { land, side, pad } = useFrame();
  const [list, setList] = useState<Friend[] | null>(null), [say, setSay] = useState(''), [typed, setTyped] = useState(code), [busy, setBusy] = useState(false), [sure, setSure] = useState('');
  const [inv, setInv] = useState<Invite[]>([]), [to, setTo] = useState<Friend | null>(null), [rules, setRules] = useState<Rules>({ game: 8, race: 2, callAll: false, stats: 'equal', async: false });
  const [gm, setGm] = useState<Game[]>([]);
  const had = useRef(false); // a list came: a failed poll keeps it and says nothing
  const acts = useRef(0), acting = useRef(false); // actions started, one in flight: a poll that overlaps one is dropped
  const call = async (act?: Act) => {
    const n = act ? ++acts.current : acts.current;
    if (act) { acting.current = true; setBusy(true); setSay(''); }
    const r = await friendsCall(act);
    if (!act && (acting.current || n !== acts.current)) return; // the action's answer is the newer list
    if (act) { acting.current = false; setBusy(false); }
    if (typeof r !== 'string') { had.current = true; setList(r); if (act && 'add' in act) setTyped(''); } else if (act || !had.current) setSay(r);
  };
  const look = () => { // a failed poll keeps the invites and games shown
    invitesCall().then(r => { if (typeof r !== 'string') setInv(r); });
    gamesCall().then(r => { if (typeof r !== 'string') setGm(r); });
  };
  // An invite sent or taken, or one turned down: the match to play (sent = a turn-by-turn invite out: no match to wait
  // on, what to tell the player instead), or what to tell the player.
  const answer = async (job: Promise<string | Invite[]>, sent?: string) => {
    if (busy) return;
    setBusy(true); setSay('');
    const r = await job; setBusy(false);
    if (Array.isArray(r)) setInv(r); else if (CODE.test(r) && sent) { setTo(null); setSay(sent); } else if (CODE.test(r)) play(r); else { setSay(r); look(); } // a gone invite leaves the list now
  };
  // Polls only while the app is in front (on the web AppState follows the tab's visibility): a hidden one is not online.
  useEffect(() => {
    let t: ReturnType<typeof setInterval> | undefined;
    const poll = (a?: string | null) => { clearInterval(t); t = undefined; if (a === 'active') { call(); look(); t = setInterval(() => { call(); look(); }, 30000); } };
    poll(AppState.currentState);
    const sub = AppState.addEventListener('change', poll);
    return () => { clearInterval(t); sub.remove(); };
  }, []);
  useEffect(() => { if (code) setTyped(code); }, [code]); // a link that came while the screen is up
  useEffect(() => { if (list?.length) pushOn(); }, [!!list?.length]); // a friend can invite this player now
  const add = () => { const c = codeOf(typed); if (busy) return; if (c) call({ add: c }); else setSay('Enter an 8-character code or a runout.win/f/ link.'); };
  const share = () => {
    const link = `https://runout.win/f/${me.code}`;
    // The web shares where the browser can, else copies; a closed share sheet is no failure.
    Share.share({ message: `Add me on Runout: ${link}` }).catch(e => { if (e?.name !== 'AbortError') setStringAsync(link).then(() => setSay('Link copied.'), () => setSay(link)); });
  };

  const row = (f: Friend) => (
    <View key={f.pid} style={styles.row}>
      <View accessible accessibilityLabel={`${f.name}, ${f.online ? 'online' : 'offline'}`} style={styles.who}>
        <View style={[styles.dot, { backgroundColor: f.online ? MODE.cues[0] : C.chalk + '40' }]} />
        <Txt numberOfLines={1} style={styles.name}>{f.name}</Txt>
      </View>
      <Btn label="Invite" name={`Invite ${f.name} to a match`} off={busy} onPress={() => { setTo(f); setSay(''); }} />
      <Btn label="Remove" name={`Remove ${f.name}`} off={busy} onPress={() => call({ remove: f.pid })} />
      {/* asks once: the first press arms it, the second blocks */}
      <Btn label={sure === f.pid ? 'Block?' : 'Block'} name={sure === f.pid ? `Block ${f.name}? Press again to block` : `Block ${f.name}`} off={busy}
        onPress={() => { if (sure !== f.pid) return setSure(f.pid); setSure(''); call({ block: f.pid }); }} />
    </View>
  );
  // A row of choices for one rule: the one in force is on.
  const pick = (opts: [string, Partial<Rules>][]) => (
    <View accessibilityRole="radiogroup" style={styles.row}>
      {opts.map(([label, r]) => <Btn key={label} label={label} on={Object.entries(r).every(([k, v]) => rules[k as keyof Rules] === v)} off={busy} onPress={() => setRules({ ...rules, ...r })} />)}
    </View>
  );
  const spaced = me.code.replace(/(.{4})(?=.)/, '$1 ');
  return (
    <Shell title={to && land ? `Invite ${to.name}` : 'Friends'} back={to ? () => { setTo(null); setSay(''); } : back}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <View style={{ flex: 1, flexDirection: land ? 'row' : 'column', gap: 16, paddingHorizontal: side, paddingTop: 12, paddingBottom: Math.max(pad.bottom, 16) }}>
          {to ? <View style={[{ gap: 6 }, land && { width: 300 }]}>
            {!land && <Txt accessibilityRole="header" numberOfLines={1} style={styles.code}>{`Invite ${to.name}`}</Txt>}
            {/* landscape: game and mode share a row so the panel fits 360 px high without scrolling */}
            <View style={land ? styles.row : { gap: 6 }}>
              {pick([['8-ball', { game: 8 }], ['9-ball', { game: 9 }]])}
              {pick([['Live', { async: false }], ['Turn by turn', { async: true }]])}
            </View>
            {pick([['Best of 1', { race: 1 }], ['3', { race: 2 }], ['5', { race: 3 }]])}
            {rules.game === 8 && pick([['Call every shot', { callAll: true }], ['The 8', { callAll: false }]])}
            {/* #253: equal = both on the House Cue; own = each player's cue and its stats. Every cue trick is off online */}
            {pick([['Equal cues', { stats: 'equal' }], ['Own cue stats', { stats: 'own' }]])}
            {rules.async && <Txt style={styles.label}>{WEB || 'A day for each turn. We tell you when it is yours.'}</Txt>}
            {!!say && <Txt accessibilityRole="alert" style={styles.say}>{say}</Txt>}
            <View style={styles.row}>
              <View style={{ flex: 1 }}><Cta label={busy ? 'Sending…' : 'Send invite'} name={`Send the invite to ${to.name}: ${told(rules)}`} off={busy}
                onPress={() => { if (rules.async) pushOn(); answer(inviteCall({ to: to.pid, ...rules }), rules.async ? `Invite sent. ${to.name} has a day to take it.` : undefined); }} /></View>
              <Btn label="Cancel" off={busy} onPress={() => { setTo(null); setSay(''); }} />
            </View>
          </View> : <View style={[{ gap: 10 }, land && { width: 300 }]}>
            <View style={styles.row}>
              <View accessible accessibilityLabel={`Your friend code, ${me.code.split('').join(' ')}`} style={{ flex: 1 }}>
                <Txt style={styles.label}>Your friend code</Txt>
                <Txt style={styles.code}>{spaced}</Txt>
              </View>
              <Btn label="Share" name="Share your friend link" onPress={share} />
            </View>
            <Field value={typed} set={t => { setTyped(t); setSay(''); }} done={add} name="Friend code or link" placeholder="Friend code" max={200} caps />
            {!!say && <Txt accessibilityRole="alert" style={styles.say}>{say}</Txt>}
            <Cta label={busy ? 'Adding…' : 'Add friend'} off={busy || !typed.trim()} onPress={add} />
          </View>}
          <Scroll style={{ flex: 1 }} keyboardShouldPersistTaps="handled">
            {!!gm.length && <Txt accessibilityRole="header" style={styles.label}>{`Games${WEB && ` · ${WEB}`}`}</Txt>}
            {gm.map(g => (
              <View key={g.match} style={styles.row}>
                <View accessible style={styles.invite}>
                  <Txt numberOfLines={1} style={styles.name}>{`${g.with.name} · ${turnOf(g)}`}</Txt>
                  <Txt numberOfLines={1} style={styles.label}>{told(g)}</Txt>
                </View>
                <Btn label="Play" name={`Play ${g.with.name}: ${turnOf(g)}`} off={busy} onPress={() => play(g.match)} />
              </View>
            ))}
            {inv.map(i => (
              <View key={i.match} style={styles.row}>
                <View accessible style={styles.invite}>
                  <Txt numberOfLines={1} style={styles.name}>{`${i.from.name} invites you`}</Txt>
                  <Txt numberOfLines={1} style={styles.label}>{told(i)}</Txt>
                </View>
                <Btn label="Play" name={`Play ${i.from.name}: ${told(i)}`} off={busy} onPress={() => { if (i.async) pushOn(); answer(inviteCall({ accept: i.match })); }} />
                <Btn label="No" name={`Turn down the invite from ${i.from.name}`} off={busy} onPress={() => answer(invitesCall(i.match))} />
              </View>
            ))}
            {list === null ? <Txt style={styles.line}>Loading…</Txt>
              : !list.length ? <Txt style={styles.line}>No friends yet. Share your code, or add theirs.</Txt>
              : <View style={{ gap: 6 }}>{list.map(row)}</View>}
          </Scroll>
        </View>
      </KeyboardAvoidingView>
    </Shell>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44 },
  who: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, minWidth: 0 },
  invite: { flex: 1, minWidth: 0 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  name: { flexShrink: 1, fontFamily: FONT.bold, fontSize: 16, lineHeight: 20, color: C.chalk },
  label: { fontFamily: FONT.bold, fontSize: 12, lineHeight: 16, color: C.chalk, opacity: 0.7 },
  code: { fontFamily: FONT.display, fontSize: 24, lineHeight: 28, color: C.chalk, fontVariant: ['tabular-nums'] },
  line: { fontFamily: FONT.bold, fontSize: 15, lineHeight: 20, color: C.chalk },
  say: { fontFamily: FONT.bold, fontSize: 13, lineHeight: 17, color: C.warn },
});
