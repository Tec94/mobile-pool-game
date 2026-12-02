import { type ReactNode, useEffect, useState } from 'react';
import { Clipboard, StyleSheet, TextInput, View } from 'react-native';
import type { Fail, Found } from '../../account/account';
import { cloud } from '../../account/device';
import { C, CREAM, DARK, FONT, type Paint } from '../../theme';
import type { Props } from '../Menus';
import { Shell, useFrame } from '../shell';
import { num, Slab, Txt, TYPE } from '../slab';

// Settings > Account: progress between devices with no login (crossplatform spec, section 1). Everything fits the screen,
// two columns in landscape: link this device or another, and the recovery key that brings a save back.
const SAY: Record<Fail, string> = {
  offline: 'No connection. Try again.', code: 'Wrong or expired code.', key: 'No cloud save for that key.', slow: 'Too many tries. Wait a minute.',
  full: 'This device has the unlock: make the code here and enter it on the other device.', damaged: 'Your saves could not be read. Start again on Home first.',
  size: 'Your save is too large to sync.', bad: 'The server did not take this save.',
};
const WARN: Paint = [C.warn, '#A33A30'], DELETED = 'Cloud save deleted.';
// 4 by 4, easier to read out; typing takes the spaces back out (account.ts clean).
const spaced = (s: string) => s.replace(/(.{4})(?=.)/g, '$1 ');

function Line({ label, children }: { label: string; children: ReactNode }) {
  return <View style={styles.line}><Txt style={styles.label}>{label}</Txt><View style={styles.row}>{children}</View></View>;
}
function Act({ label, name, onPress, off, paint = DARK }: { label: string; name?: string; onPress: () => void; off?: boolean; paint?: Paint }) {
  return (
    <Slab paint={paint} lip={3} radius={3} onPress={onPress} disabled={off} accessibilityLabel={name ?? label} hitSlop={{ top: 5, bottom: 5, left: 4, right: 4 }} face={styles.act}>
      <Txt style={[styles.actText, paint !== DARK && { color: C.ink }]}>{label}</Txt>
    </Slab>
  );
}
function Field({ value, set, len, name }: { value: string; set: (v: string) => void; len: number; name: string }) {
  return <TextInput value={value} onChangeText={t => set(t.toUpperCase())} maxLength={len + 8} autoCapitalize="characters" autoCorrect={false} autoComplete="off" spellCheck={false}
    returnKeyType="done" maxFontSizeMultiplier={1.3} accessibilityLabel={name} placeholder={len === 8 ? 'XXXX XXXX' : undefined} placeholderTextColor={C.chalk + '40'}
    style={[styles.input, { width: len > 8 ? 268 : 112 }]} />;
}

export function Account({ go }: Pick<Props, 'go'>) {
  const { land, side, pad } = useFrame(), [busy, setBusy] = useState(false), [say, setSay] = useState(''), [, tick] = useState(0);
  const [code, setCode] = useState<{ code: string; expires: number } | null>(null), [typed, setTyped] = useState(''), [key, setKey] = useState('');
  const [found, setFound] = useState<Found | null>(null), [copied, setCopied] = useState(false), [sure, setSure] = useState(false), a = cloud.account();
  const left = code ? Math.ceil((code.expires - Date.now()) / 60000) : 0;
  useEffect(() => { if (!code) return; const t = setInterval(() => tick(n => n + 1), 10000); return () => clearInterval(t); }, [code]); // the minutes left count down
  // One call at a time; a failure says why, and the player tries again.
  const call = async <T,>(f: () => Promise<T | Fail>, then: (r: T) => void) => {
    setBusy(true); setSay(''); setSure(false);
    const r = await f(); setBusy(false);
    if (typeof r === 'string') setSay(SAY[r as Fail]); else then(r);
  };
  // A save that has progress is replaced only when the player says so, seeing both totals; adopting remounts the app (App.tsx).
  const take = (f: Found) => { if (f.mine > 0) setFound(f); else if (!cloud.adopt(f)) setSay(SAY.offline); };
  if (found) return (
    <Shell title="Account" back={() => setFound(null)}>
      <View style={[styles.body, { paddingHorizontal: side, paddingBottom: Math.max(pad.bottom, 16), justifyContent: 'center', alignItems: 'center' }]}>
        <Txt accessibilityRole="header" style={[TYPE.title, { textAlign: 'center' }]}>Replace this device's progress?</Txt>
        <View style={styles.vs}>
          {[['This device', found.mine], ['Linked save', found.theirs]].map(([who, xp]) => (
            <View key={who} style={styles.side}><Txt style={styles.label}>{who}</Txt><Txt style={[styles.xp, TYPE.num]}>{`${num(+xp)} XP`}</Txt></View>
          ))}
        </View>
        <View style={styles.row}>
          <Act label="Keep mine" onPress={() => setFound(null)} />
          <Act label="Replace" name={`Replace ${num(found.mine)} XP with ${num(found.theirs)} XP`} paint={WARN} onPress={() => { if (!cloud.adopt(found)) { setFound(null); setSay(SAY.offline); } }} />
        </View>
      </View>
    </Shell>
  );
  const linkCol = <View style={[styles.col, land && { flex: 1 }]}>
    <Line label="Link a device">
      {code && left > 0 ? <>
        <Txt accessibilityLabel={`Code ${code.code.split('').join(' ')}`} style={styles.code}>{spaced(code.code)}</Txt>
        <Txt style={[styles.label, TYPE.num]}>{`${left} min left`}</Txt>
      </> : <Act label={busy ? 'Wait…' : 'Make a code'} off={busy} onPress={() => call(cloud.link, setCode)} />}
    </Line>
    <Line label="Enter a code">
      <Field value={typed} set={setTyped} len={8} name="Code from your other device" />
      <Act label="Link" off={busy || !typed.trim()} onPress={() => call(async () => { const id = await cloud.redeem(typed); return id.length === 26 ? cloud.load(id, 'code') : (id as Fail); }, take)} />
    </Line>
  </View>;
  // 344 pt: the key and Copy, or the field and Use, on one line, so a 667 pt landscape phone still fits the column.
  const keyCol = <View style={[styles.col, land && { width: 344 }]}>
    <Line label="Recovery key · keep private">
      <Txt selectable style={styles.key}>{spaced(a.id)}</Txt>
      <Act label={copied ? 'Copied' : 'Copy'} name="Copy recovery key" onPress={() => { Clipboard.setString(a.id); setCopied(true); }} />
    </Line>
    <Line label="Enter recovery key">
      <Field value={key} set={setKey} len={26} name="Recovery key" />
      <Act label="Use" off={busy || !key.trim()} onPress={() => call(() => cloud.load(key), take)} />
    </Line>
    <Line label="Cloud save">
      <Act label={sure ? 'Tap again: delete' : 'Delete cloud save'} name={sure ? 'Tap again to delete the cloud save' : 'Delete cloud save'} paint={sure ? WARN : DARK} off={busy || !a.sync}
        onPress={() => (sure ? call(cloud.forget, () => { setCode(null); setSay(DELETED); }) : setSure(true))} />
    </Line>
  </View>;
  return (
    <Shell title="Account" back={() => go('settings')}>
      <View style={[styles.body, { paddingHorizontal: side, paddingBottom: Math.max(pad.bottom, 16) }]}>
        <View style={[styles.cols, land && { flexDirection: 'row' }]}>{linkCol}{keyCol}</View>
        {!!say && <Txt accessibilityRole="alert" style={[styles.say, say === DELETED && { color: C.chalk }]}>{say}</Txt>}
      </View>
    </Shell>
  );
}

const styles = StyleSheet.create({
  body: { flex: 1, paddingTop: 12, gap: 14 },
  cols: { gap: 20 },
  col: { gap: 16, minWidth: 0 },
  line: { gap: 6, alignItems: 'flex-start' },
  label: { fontFamily: FONT.display, fontSize: 16, lineHeight: 19, color: C.chalk },
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  act: { height: 34, paddingHorizontal: 12, alignItems: 'center', justifyContent: 'center' },
  actText: { fontFamily: FONT.bold, fontSize: 13, lineHeight: 16, color: C.chalk },
  input: { maxWidth: '100%', height: 34, paddingHorizontal: 10, borderRadius: 3, backgroundColor: C.chalk + '12', borderBottomWidth: 2, borderBottomColor: C.chalk, color: C.chalk, fontFamily: FONT.bold, fontSize: 13.5, letterSpacing: 1 },
  code: { fontFamily: FONT.display, fontSize: 30, lineHeight: 34, color: CREAM[0], letterSpacing: 2, fontVariant: ['tabular-nums'] },
  key: { fontFamily: FONT.bold, fontSize: 13, lineHeight: 18, color: C.chalk, letterSpacing: 0.3, fontVariant: ['tabular-nums'] },
  say: { fontFamily: FONT.bold, fontSize: 13, lineHeight: 17, color: C.warn },
  vs: { flexDirection: 'row', gap: 40, marginVertical: 18 },
  side: { alignItems: 'center', gap: 4 },
  xp: { fontFamily: FONT.display, fontSize: 28, lineHeight: 32, color: C.gold },
});
