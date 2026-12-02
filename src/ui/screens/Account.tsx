import { type ReactNode, useEffect, useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { setStringAsync } from 'expo-clipboard';
import type { Fail, Found } from '../../account/account';
import { cloud } from '../../account/device';
import { C, CREAM, DARK, FONT, type Paint } from '../../theme';
import type { Props } from '../Menus';
import { Shell, useFrame } from '../shell';
import { num, Slab, Txt, TYPE } from '../slab';

// Settings > Account: progress between devices with no login (crossplatform spec, section 1). Everything fits the screen,
// two columns in landscape. The fields come first in each column, so the keyboard of a 667 x 375 phone leaves them in sight.
const SAY: Record<Fail, string> = {
  offline: 'No connection. Try again.', code: 'Wrong or expired code.', key: 'No cloud save for that key.', slow: 'Too many tries. Wait a minute.',
  full: 'This device has the unlock: make the code here and enter it on the other device.', damaged: 'Your saves could not be read. Start again on Home first.',
  size: 'Your save is too large to sync.', bad: 'The server did not take this save.',
};
const WARN: Paint = [C.warn, '#A33A30'];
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
export function Act({ label, name, onPress, off, paint = DARK }: { label: string; name?: string; onPress: () => void; off?: boolean; paint?: Paint }) {
  return (
    <Slab paint={paint} lip={3} radius={3} onPress={onPress} disabled={off} accessibilityLabel={name ?? label} face={styles.act}>
      <Txt style={[styles.actText, paint !== DARK && { color: C.ink }]}>{label}</Txt>
    </Slab>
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
  const key = len > 8;
  return <TextInput value={value} onChangeText={t => set(t.replace(/\n/g, '').toUpperCase())} maxLength={len + 8} autoCapitalize="characters" autoCorrect={false} autoComplete="off" spellCheck={false}
    multiline={key} submitBehavior="blurAndSubmit" returnKeyType="done" maxFontSizeMultiplier={1.3} accessibilityLabel={name} placeholder={key ? undefined : 'XXXX XXXX'} placeholderTextColor={C.chalk + '40'}
    style={[styles.input, key ? { width: 262, height: 64, paddingVertical: 9, lineHeight: 22 } : { width: 124 }]} />;
}

export function Account({ go }: Pick<Props, 'go'>) {
  const { land, side, pad } = useFrame(), [busy, setBusy] = useState(false), [say, setSay] = useState<{ at: At; text: string; ok?: boolean } | null>(null), [, tick] = useState(0);
  const [code, setCode] = useState<{ code: string; expires: number } | null>(null), [typed, setTyped] = useState(''), [key, setKey] = useState('');
  // held = the id a code gave: the code is spent, so a failed load or "Keep mine" can try again without a new code.
  const [held, setHeld] = useState<string | null>(null), [found, setFound] = useState<{ f: Found; at: At } | null>(null);
  const [sure, setSure] = useState(false), a = cloud.account(), stuck = cloud.stuck();
  const left = code ? Math.ceil((code.expires - Date.now()) / 60000) : 0;
  useEffect(() => { if (!code) return; const t = setInterval(() => tick(n => n + 1), 10000); return () => clearInterval(t); }, [code]); // the minutes left count down
  useEffect(() => { if (!sure) return; const t = setTimeout(() => setSure(false), 5000); return () => clearTimeout(t); }, [sure]); // a second tap, soon
  const line = (at: At) => (say?.at === at ? say.text : undefined);
  // One call at a time; a failure says why in its row, and the player tries again.
  const call = async <T,>(at: At, f: () => Promise<T | Fail>, then: (r: T) => void) => {
    setBusy(true); setSay(null); setSure(false);
    const r = await f(); setBusy(false);
    if (typeof r === 'string') setSay({ at, text: SAY[r as Fail] }); else then(r);
  };
  // A save with progress is replaced only when the player says so, seeing both totals. Adopting remounts the app (App.tsx).
  const take = (at: At) => (f: Found) => { if (f.mine > 0) setFound({ f, at }); else if (!cloud.adopt(f)) setSay({ at, text: SAY.offline }); };
  const enter = () => call('enter', async () => {
    const id = held ?? (await cloud.redeem(typed));
    if (id.length !== 26) return id as Fail;
    setHeld(id);
    return cloud.load(id, 'code');
  }, take('enter'));

  if (found) {
    const { f, at } = found, more = f.mine > f.theirs;
    return (
      <Shell title="Account" back={() => setFound(null)}>
        <View style={[styles.body, { paddingHorizontal: side, paddingBottom: Math.max(pad.bottom, 16), justifyContent: 'center', alignItems: 'center' }]}>
          <Txt accessibilityRole="header" style={[TYPE.title, { textAlign: 'center' }]}>Replace this device's progress?</Txt>
          <View style={styles.vs}>
            {([['This device', f.mine], ['Linked save', f.theirs]] as const).map(([who, xp]) => (
              <View key={who} style={styles.side}><Txt style={styles.label}>{who}</Txt><Txt style={[styles.xp, TYPE.num]}>{`${num(xp)} XP`}</Txt></View>
            ))}
          </View>
          {/* Keep mine is the cream choice when this device has more */}
          <View style={[styles.row, { gap: 24, justifyContent: 'center' }]}>
            <Act label="Keep mine" paint={more ? CREAM : DARK} onPress={() => setFound(null)} />
            <Act label={`Replace ${num(f.mine)} XP with ${num(f.theirs)} XP`} paint={WARN} onPress={() => { if (!cloud.adopt(f)) { setFound(null); setSay({ at, text: SAY.offline }); } }} />
          </View>
        </View>
      </Shell>
    );
  }
  const linkCol = <View style={[styles.col, land && { flex: 1 }]}>
    <Line label="Code from your other device" say={line('enter')}>
      <Field value={typed} set={t => { setTyped(t); setHeld(null); }} len={8} name="Code from your other device" />
      <Act label="Link" off={busy || (!typed.trim() && !held)} onPress={enter} />
    </Line>
    <Line label="Code for your other device" say={line('make') ?? (stuck ? SAY[stuck] : undefined)}>
      {code && left > 0 ? <>
        <Txt accessibilityLabel={`Code ${code.code.split('').join(' ')}`} style={styles.code}>{spaced(code.code)}</Txt>
        <Txt style={[styles.label, TYPE.num]}>{`${left} min left`}</Txt>
      </> : <Act label={busy ? 'Wait…' : 'Make a code'} off={busy} onPress={() => call('make', cloud.link, setCode)} />}
    </Line>
  </View>;
  // 344 pt: the key and Copy, or the field and Use, on one line, so a 667 pt landscape phone still fits the column.
  const keyCol = <View style={[styles.col, land && { width: 344 }]}>
    <Line label="Enter recovery key" say={line('key')}>
      <Field value={key} set={setKey} len={26} name="Recovery key" />
      <Act label="Use" off={busy || !key.trim()} onPress={() => call('key', () => cloud.load(key), take('key'))} />
    </Line>
    <KeyRow id={a.id} />
    <Line label="Cloud save" say={sure ? 'Other linked devices put it back when they next play.' : line('delete')} ok={sure || say?.ok}>
      <Act label={sure ? 'Tap again: delete' : 'Delete cloud save'} name={sure ? 'Tap again to delete the cloud save' : 'Delete cloud save'} paint={sure ? WARN : DARK} off={busy || !a.sync}
        onPress={() => (sure ? call('delete', cloud.forget, () => { setCode(null); setSay({ at: 'delete', text: 'Cloud save deleted.', ok: true }); }) : setSure(true))} />
    </Line>
  </View>;
  return (
    <Shell title="Account" back={() => go('settings')}>
      <View style={[styles.body, { paddingHorizontal: side, paddingBottom: Math.max(pad.bottom, 16) }]}>
        <View style={[styles.cols, land && { flexDirection: 'row' }]}>{linkCol}{keyCol}</View>
      </View>
    </Shell>
  );
}

const styles = StyleSheet.create({
  body: { flex: 1, paddingTop: 10, gap: 14 },
  cols: { gap: 20 },
  col: { gap: 14, minWidth: 0 },
  line: { gap: 6, alignItems: 'flex-start' },
  label: { fontFamily: FONT.display, fontSize: 16, lineHeight: 19, color: C.chalk },
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  act: { height: 44, paddingHorizontal: 14, alignItems: 'center', justifyContent: 'center' },
  actText: { fontFamily: FONT.bold, fontSize: 14, lineHeight: 18, color: C.chalk },
  input: { maxWidth: '100%', height: 44, paddingHorizontal: 10, borderRadius: 3, backgroundColor: C.chalk + '12', borderBottomWidth: 2, borderBottomColor: C.chalk, color: C.chalk, fontFamily: FONT.bold, fontSize: 16, letterSpacing: 0.5 },
  code: { fontFamily: FONT.display, fontSize: 30, lineHeight: 36, color: CREAM[0], letterSpacing: 2, fontVariant: ['tabular-nums'] },
  key: { fontFamily: FONT.bold, fontSize: 13, lineHeight: 18, color: C.chalk, letterSpacing: 0.3, fontVariant: ['tabular-nums'] },
  say: { fontFamily: FONT.bold, fontSize: 13, lineHeight: 17, color: C.warn, maxWidth: 344 },
  vs: { flexDirection: 'row', gap: 40, marginVertical: 18 },
  side: { alignItems: 'center', gap: 4 },
  xp: { fontFamily: FONT.display, fontSize: 28, lineHeight: 32, color: C.gold },
});
