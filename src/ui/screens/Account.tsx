import { type ReactNode, useEffect, useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { setStringAsync } from 'expo-clipboard';
import { clean, type Fail, type Found } from '../../account/account';
import { cloud, counts, unlock } from '../../account/device';
import { C, CREAM, DARK, FONT } from '../../theme';
import { Act, SAY, Versus, WARN } from '../acts';
import { CountsCard } from '../CountsCard';
import type { Props } from '../Menus';
import { Scroll, Shell, useFrame } from '../shell';
import { num, Txt, TYPE } from '../slab';
import { CLIP } from '../../clip';
import { MOVED } from '../../account/signin';
import { loadLocal } from '../../online/device';
import { SignIn } from './SignIn';

// Settings > Account: progress between devices with no login (crossplatform spec, section 1). Everything fits the screen,
// two columns in landscape; a window too short for it scrolls, with the More key (Scroll). The fields come first in each column, so the keyboard of a 667 x 375 phone leaves them in sight.
const NAMES = { apple: 'Apple', google: 'Google', email: 'email' } as const;
type At = 'make' | 'enter' | 'key' | 'delete'; // the row a line belongs to
// 4 by 4, easier to read out; typing takes the spaces back out (account.ts clean).
const spaced = (s: string) => s.replace(/(.{4})(?=.)/g, '$1 ');

// A row: its name, its controls, and the line of what just happened there (an error in warn red).
function Line({ label, say, ok, children }: { label: string; say?: string; ok?: boolean; children: ReactNode }) {
  return (
    <View style={styles.line}>
      <Txt style={styles.label}>{label}</Txt>
      <View style={styles.row}>{children}</View>
      {!!say && <Txt accessibilityRole="alert" style={[styles.say, ok && { color: C.chalk }]}>{say}</Txt>}
    </View>
  );
}
// The recovery key and its Copy (also on the paywall once, after a web purchase).
export function KeyRow({ id }: { id: string }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => { if (!copied) return; const t = setTimeout(() => setCopied(false), 2000); return () => clearTimeout(t); }, [copied]);
  return (
    <Line label="Recovery key · keep private">
      <Txt selectable style={styles.key}>{spaced(id)}</Txt>
      <Act label={copied ? 'Copied' : 'Copy'} name="Copy recovery key" onPress={() => { setStringAsync(id).then(setCopied, () => {}); }} />
    </Line>
  );
}
// 16 px text: iOS Safari zooms the page into a smaller field. The 26-char key takes two lines, so all of it shows.
function Field({ value, set, len, name }: { value: string; set: (v: string) => void; len: number; name: string }) {
  const key = len > 12;
  return <TextInput value={value} onChangeText={t => set(t.replace(/\n/g, '').toUpperCase())} maxLength={len + 8} autoCapitalize="characters" autoCorrect={false} autoComplete="off" spellCheck={false}
    multiline={key} submitBehavior="blurAndSubmit" returnKeyType="done" maxFontSizeMultiplier={1.3} accessibilityLabel={name} placeholder={key ? undefined : 'XXXX XXXX'} placeholderTextColor={C.chalk + '40'}
    style={[styles.input, key ? { width: 262, height: 64, paddingVertical: 9, lineHeight: 22 } : { width: 180 }]} />;
}

export function Account({ go }: Pick<Props, 'go'>) {
  const { land, side, pad } = useFrame(), [busy, setBusy] = useState(false), [say, setSay] = useState<{ at: At; text: string; ok?: boolean } | null>(null), [, tick] = useState(0);
  const [code, setCode] = useState<{ code: string; expires: number } | null>(null), [typed, setTyped] = useState(''), [key, setKey] = useState('');
  // held = the id a code gave: the code is spent, so a failed load or "Keep mine" can try again without a new code.
  const [held, setHeld] = useState<string | null>(null), [found, setFound] = useState<{ f: Found; at: At } | null>(null);
  const [sure, setSure] = useState(0), [ask, setAsk] = useState(false), a = cloud.account(), stuck = cloud.stuck();
  const left = code ? Math.ceil((code.expires - Date.now()) / 60000) : 0;
  useEffect(() => { if (!code) return; const t = setInterval(() => tick(n => n + 1), 10000); return () => clearInterval(t); }, [code]); // the minutes left count down
  // sure = when Delete account was first tapped: the second tap counts within 5 s, but not under 400 ms (a double tap)
  useEffect(() => { if (!sure) return; const t = setTimeout(() => setSure(0), 5000); return () => clearTimeout(t); }, [sure]);
  const line = (at: At) => (say?.at === at ? say.text : undefined);
  // One call at a time; a failure says why in its row, and the player tries again.
  const call = async <T,>(at: At, f: () => Promise<T | Fail>, then: (r: T) => void) => {
    setBusy(true); setSay(null); setSure(0);
    const r = await f(); setBusy(false);
    if (typeof r === 'string') setSay({ at, text: SAY[r as Fail] }); else then(r);
  };
  // A save with progress is replaced only when the player says so, seeing both totals. Adopting remounts the app (App.tsx).
  const take = (at: At) => (f: Found) => { if (f.mine > 0) setFound({ f, at }); else if (!cloud.adopt(f)) setSay({ at, text: SAY.offline }); };
  // The code field also takes a gift code (12 chars, worker.js gift): the full game for free, Jack's friends. One field
  // keeps the screen within a 375 x 667 phone (no scrolling). Not where nothing sells, nor on iOS (unlock.ts gifts).
  const gift = unlock.gifts && !!clean(typed, 12), label = unlock.gifts ? 'Code from your other device, or a gift code' : 'Code from your other device';
  const enter = () => gift ? call('enter', () => cloud.gift(typed), () => { setTyped(''); unlock.gifted(); setSay({ at: 'enter', text: 'Full game unlocked.', ok: true }); }) : call('enter', async () => {
    const id = held ?? (await cloud.redeem(typed));
    if (id.length !== 26) return id as Fail;
    setHeld(id);
    return cloud.load(id, 'code');
  }, take('enter'));

  // The id was dropped at a sign-in on another device: sign in to get the progress back (re-rendered once signed in).
  // Under 13 (no sign-in): the rows below, so a code or the recovery key adopts the kept id (adopt clears merged).
  if (a.merged && loadLocal().band !== 'under13') return <SignIn back={() => go('settings')} title="Account" lead={MOVED} done={() => tick(n => n + 1)} />;
  if (found) {
    const { f, at } = found, more = f.mine > f.theirs;
    return (
      <Versus title="Replace this device's progress?" back={() => setFound(null)} sides={[['This device', f.mine], ['Linked save', f.theirs]]}>
        {/* Keep mine is the cream choice when this device has more */}
        <Act label="Keep mine" paint={more ? CREAM : DARK} onPress={() => setFound(null)} />
        <Act label={`Replace ${num(f.mine)} XP with ${num(f.theirs)} XP`} paint={WARN} onPress={() => { if (!cloud.adopt(f)) { setFound(null); setSay({ at, text: SAY.offline }); } }} />
      </Versus>
    );
  }
  const linkCol = <View style={[styles.col, land && { flex: 1 }]}>
    <Line label={label} say={line('enter')} ok={say?.at === 'enter' && say.ok}>
      <Field value={typed} set={t => { setTyped(t); setHeld(null); }} len={12} name={label} />
      <Act label={gift ? 'Redeem' : 'Link'} off={busy || (!typed.trim() && !held)} onPress={enter} />
    </Line>
    <Line label="Code for your other device" say={line('make') ?? (stuck ? SAY[stuck] : undefined)}>
      {code && left > 0 ? <>
        <Txt accessibilityLabel={`Code ${code.code.split('').join(' ')}`} style={styles.code}>{spaced(code.code)}</Txt>
        <Txt style={[styles.label, TYPE.num]}>{`${left} min left`}</Txt>
      </> : <Act label={busy ? 'Wait…' : 'Make a code'} off={busy} onPress={() => call('make', cloud.link, setCode)} />}
    </Line>
    {/* Sign-in (#258): its own screen. Never for under 13 or in the App Clip. */}
    {!CLIP && loadLocal().band !== 'under13' && (a.login ? <Line label="Signed in"><Txt style={styles.actText}>{`With ${NAMES[a.login]}`}</Txt></Line>
      : <Line label="Sign in to keep your progress"><Act label="Sign in ›" name="Sign in" onPress={() => go('signin')} /></Line>)}
  </View>;
  // 344 pt: the key and Copy, or the field and Use, on one line, so a 667 pt landscape phone still fits the column.
  const keyCol = <View style={[styles.col, land && { width: 344 }]}>
    <Line label="Enter recovery key" say={line('key')}>
      <Field value={key} set={setKey} len={26} name="Recovery key" />
      <Act label="Use" off={busy || !key.trim()} onPress={() => call('key', () => cloud.load(key), take('key'))} />
    </Line>
    <KeyRow id={a.id} />
    {/* Account deletion (#259), the same call the runout.win/delete page sends players to. Online asks the terms again after. */}
    <Line label="Online account" say={sure ? 'Deletes your profile, friends, boards, sign-in and cloud save. Progress stays here.' : line('delete')} ok={!!sure || say?.ok}>
      <Act label={sure ? 'Tap again: delete' : 'Delete account'} name={sure ? 'Tap again to delete your account' : 'Delete account'} paint={sure ? WARN : DARK} off={busy}
        onPress={() => (!sure ? setSure(Date.now()) : Date.now() - sure >= 400 && call('delete', cloud.forget, () => { setCode(null); setSay({ at: 'delete', text: 'Account deleted.', ok: true }); }))} />
    </Line>
  </View>;
  return (<>
    <Shell title="Account" back={() => go('settings')}>
      <Scroll style={{ flex: 1, marginBottom: Math.max(pad.bottom, 16) }} contentContainerStyle={[styles.body, { paddingHorizontal: side }]} keyboardShouldPersistTaps="handled">
        <View style={[styles.cols, land && { flexDirection: 'row' }]}>{linkCol}{keyCol}</View>
        {/* One line, so the play counts' link adds no height: an iPhone SE and a 13 mini have none to spare. */}
        <View style={[styles.row, { columnGap: 12, rowGap: 0 }]}>
          {/* the CC BY 4.0 licence of the table sounds asks for this credit */}
          <Txt style={[TYPE.small, { opacity: 0.6 }]}>Table sounds: KVV_Audio, freesound.org, CC BY 4.0</Txt>
          {counts.on && <Txt accessibilityRole="button" style={[TYPE.small, styles.link]} onPress={() => setAsk(true)}>Play counts: {counts.sends() ? 'on' : 'off'}</Txt>}
        </View>
      </Scroll>
    </Shell>
    {ask && <CountsCard done={() => setAsk(false)} />}
  </>);
}

const styles = StyleSheet.create({
  body: { paddingTop: 10, gap: 14 },
  cols: { gap: 20 },
  col: { gap: 14, minWidth: 0 },
  line: { gap: 6, alignItems: 'flex-start' },
  label: { fontFamily: FONT.display, fontSize: 16, lineHeight: 19, color: C.chalk },
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  link: { color: C.chalk, textDecorationLine: 'underline', paddingVertical: 15, marginVertical: -15 }, // a 44 pt touch
  actText: { fontFamily: FONT.bold, fontSize: 14, lineHeight: 18, color: C.chalk },
  input: { maxWidth: '100%', height: 44, paddingHorizontal: 10, borderRadius: 3, backgroundColor: C.chalk + '12', borderBottomWidth: 2, borderBottomColor: C.chalk, color: C.chalk, fontFamily: FONT.bold, fontSize: 16, letterSpacing: 0.5 },
  code: { fontFamily: FONT.display, fontSize: 30, lineHeight: 36, color: CREAM[0], letterSpacing: 2, fontVariant: ['tabular-nums'] },
  key: { fontFamily: FONT.bold, fontSize: 13, lineHeight: 18, color: C.chalk, letterSpacing: 0.3, fontVariant: ['tabular-nums'] },
  say: { fontFamily: FONT.bold, fontSize: 13, lineHeight: 17, color: C.warn, maxWidth: 344 },
});
