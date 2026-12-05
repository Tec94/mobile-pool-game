// Sign in (#258), from Settings > Account, and in place of Account and Online when this device's id was dropped at a sign-in
// elsewhere (lead says so). Apple (iOS), Google (the web, once its client id is set) or an emailed 6-digit code; no password. The
// logic is src/account/signin.ts; everything fits the screen, the text left of the buttons in landscape. Sign-in is how a
// lost device gets its progress back, so it never needs Online: when Online has not asked the age group yet, it is asked
// here first, the same steps (the store once, else the birth year) kept in online.json the same way, and sent with the proof.
import { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, TextInput, View } from 'react-native';
import type { Fail } from '../../account/account';
import { APPLE, appleToken, cloud, GOOGLE_ON } from '../../account/device';
import { GOOGLE } from '../../account/keys';
import type { Choose, Proof } from '../../account/signin';
import { type Band, bandOfYear } from '../../online/age';
import { loadLocal, saveLocal, storeBand } from '../../online/device';
import { ageStep } from '../../online/profile';
import { C, CREAM, FONT } from '../../theme';
import { Shell, useFrame } from '../shell';
import { num, Txt } from '../slab';
import { Act, SAY, Versus, WARN } from '../acts';

// done = signed in on this id (the login's id remounts the app instead, src/account/sync.ts).
export function SignIn({ back, title = 'Sign in', lead, done = back }: { back: () => void; title?: string; lead?: string; done?: () => void }) {
  const { land, side, pad } = useFrame(), [local, setLocal] = useState(loadLocal), band = local.band, age = ageStep(band, Platform.OS === 'web');
  const [busy, setBusy] = useState(false), [say, setSay] = useState(''), [email, setEmail] = useState(''), [code, setCode] = useState(''), [sent, setSent] = useState('');
  const [ask, setAsk] = useState<{ c: Choose; proof: Proof } | null>(null), [year, setYear] = useState('');
  const fail = (f: Fail) => setSay(SAY[f]);
  // A failed save holds in memory for this visit, as on Online: the age is asked again next time.
  const keepBand = (b: Band) => { const l = { ...local, band: b }; saveLocal(l); setLocal(l); };
  // The store's band is read once; its unknown is kept too, so the year is asked next and the store never again.
  useEffect(() => { if (age === 'age') storeBand().then(keepBand); }, [age]);
  const born = /^\d{4}$/.test(year) ? bandOfYear(+year, new Date().getFullYear()) : null;
  const next = () => { if (born) { setYear(''); keepBand(born); } };
  const send = async (proof: Proof, keep?: 'login' | 'device') => {
    setBusy(true); setSay(''); setAsk(null);
    const r = await cloud.signIn({ ...proof, band }, keep); setBusy(false);
    if (r === true) done(); else if (typeof r === 'string') fail(r); else setAsk({ c: r, proof });
  };
  // Apple's sheet: closed = nothing to say; a throw = a failed sign-in.
  const apple = async () => {
    setSay('');
    const t = await appleToken().catch(() => undefined);
    if (t) send({ provider: 'apple', token: t }); else if (t === undefined) fail('token');
  };
  const mail = async () => { setBusy(true); setSay(''); const r = await cloud.sendCode(email); setBusy(false); if (r === true) { setSent(email.trim()); setCode(''); } else fail(r); };

  if (ask) {
    const { c, proof } = ask;
    // The login's progress is the default (cream); keeping this device's drops the account's other progress (warn red).
    return (
      <Versus title="Which progress do you keep?" back={() => setAsk(null)} sides={[['This device', c.mine], ['Your account', c.theirs]]}>
        <Act label={`Keep the account's ${num(c.theirs)} XP`} paint={CREAM} off={busy} onPress={() => send(proof, 'login')} />
        <Act label={`Keep this device's ${num(c.mine)} XP`} paint={WARN} off={busy} onPress={() => send(proof, 'device')} />
      </Versus>
    );
  }
  const buttons = band === 'under13' ? null : age === 'age' ? <Txt style={styles.line}>Asking your phone for your age group…</Txt> : age === 'year' ? <>
    <View style={styles.row}>
      <Field value={year} set={t => setYear(t.replace(/\D/g, ''))} done={next} name="Year you were born" placeholder="YYYY" kind="year" />
      <Act label="Continue" off={!born} onPress={next} />
    </View>
    {year.length === 4 && !born && <Txt accessibilityRole="alert" style={styles.say}>Enter the year you were born.</Txt>}
  </> : <>
    {APPLE && <AppleButton off={busy} onPress={apple} />}
    {GOOGLE_ON && <GoogleWeb onToken={t => send({ provider: 'google', token: t })} />}
    <View style={styles.row}>
      <Field value={email} set={t => { setEmail(t); setSent(''); }} done={mail} name="Email address" placeholder="Email" kind="email" />
      <Act label="Send code" off={busy || !email.trim()} onPress={mail} />
    </View>
    {!!sent && <View style={styles.row}>
      <Field value={code} set={t => setCode(t.replace(/\D/g, '').slice(0, 6))} done={() => code.length === 6 && send({ provider: 'email', email: sent, code })} name={`Code sent to ${sent}`} placeholder="6-digit code" kind="code" />
      <Act label="Sign in" off={busy || code.length !== 6} onPress={() => send({ provider: 'email', email: sent, code })} />
    </View>}
  </>;
  return (
    <Shell title={title} back={back}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <View style={[styles.body, { paddingHorizontal: side, paddingBottom: Math.max(pad.bottom, 16) }, land && { flexDirection: 'row', alignItems: 'center' }]}>
          <View style={[styles.lines, land && { flex: 1 }]}>
            <Txt style={styles.line}>{lead ?? 'Keep your progress safe and get it back on a new device. No password.'}</Txt>
            {band === 'under13' && !lead && <Txt style={styles.line}>{SAY.age}</Txt>}
            {age === 'year' && <Txt style={styles.line}>Sign-in is for players 13 and over. Your birth year first: only an age group is kept, never the year.</Txt>}
            {!!sent && <Txt style={styles.line}>{`Code sent to ${sent}. It works for 10 minutes.`}</Txt>}
            {!!say && <Txt accessibilityRole="alert" style={styles.say}>{say}</Txt>}
          </View>
          <View style={[styles.side, land && { width: 320 }]}>{buttons}</View>
        </View>
      </KeyboardAvoidingView>
    </Shell>
  );
}

// Apple's own button (its design rules), loaded only on iOS.
function AppleButton({ onPress, off }: { onPress: () => void; off: boolean }) {
  const A = require('expo-apple-authentication') as typeof import('expo-apple-authentication');
  return <A.AppleAuthenticationButton buttonType={A.AppleAuthenticationButtonType.CONTINUE} buttonStyle={A.AppleAuthenticationButtonStyle.WHITE} cornerRadius={3}
    onPress={off ? () => {} : onPress} style={styles.provider} />;
}

// The web: Google Identity Services draws Google's own button into the View (a div on the web) and hands back an ID token.
// Its script loads only here, once the web client id is set.
function GoogleWeb({ onToken }: { onToken: (token: string) => void }) {
  const cb = useRef(onToken);
  cb.current = onToken;
  useEffect(() => {
    const draw = () => {
      const id = (window as any).google?.accounts?.id;
      const box = document.getElementById('google-signin');
      if (!id || !box) return;
      id.initialize({ client_id: GOOGLE.web, callback: (c: { credential?: string }) => { if (c.credential) cb.current(c.credential); } });
      id.renderButton(box, { theme: 'filled_black', size: 'large', text: 'continue_with', width: 300 });
    };
    if ((window as any).google?.accounts?.id) return draw();
    const s = Object.assign(document.createElement('script'), { src: 'https://accounts.google.com/gsi/client', async: true, onload: draw });
    document.head.append(s);
  }, []);
  return <View nativeID="google-signin" style={{ height: 44 }} />; // nativeID is the div's id on the web
}

// 16 px text: iOS Safari zooms the page into a smaller field.
const KINDS = {
  email: { maxLength: 254, keyboardType: 'email-address', autoComplete: 'email', textContentType: 'emailAddress' },
  code: { maxLength: 6, keyboardType: 'number-pad', autoComplete: 'one-time-code', textContentType: 'oneTimeCode' },
  year: { maxLength: 4, keyboardType: 'number-pad', autoComplete: 'off', textContentType: 'none' },
} as const;
function Field({ value, set, done, name, placeholder, kind }: { value: string; set: (v: string) => void; done: () => void; name: string; placeholder: string; kind: keyof typeof KINDS }) {
  return <TextInput value={value} onChangeText={set} onSubmitEditing={done} autoCapitalize="none" autoCorrect={false} spellCheck={false} {...KINDS[kind]}
    returnKeyType="done" maxFontSizeMultiplier={1.3} accessibilityLabel={name} placeholder={placeholder} placeholderTextColor={C.chalk + '40'} style={styles.input} />;
}

const styles = StyleSheet.create({
  body: { flex: 1, paddingTop: 12, gap: 18, justifyContent: 'center' },
  lines: { gap: 10 },
  side: { gap: 10, alignItems: 'stretch' },
  row: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  provider: { height: 44 },
  line: { fontFamily: FONT.bold, fontSize: 15, lineHeight: 20, color: C.chalk, maxWidth: 520 },
  say: { fontFamily: FONT.bold, fontSize: 13, lineHeight: 17, color: C.warn, maxWidth: 520 },
  input: { flex: 1, minWidth: 0, height: 44, paddingHorizontal: 10, borderRadius: 3, backgroundColor: C.chalk + '12', borderBottomWidth: 2, borderBottomColor: C.chalk, color: C.chalk, fontFamily: FONT.bold, fontSize: 16 },
});
