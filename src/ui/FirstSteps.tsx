// The first steps of a profile, for Online and for the Workshop's Shelf: the terms, then the age band (the store's, else a
// birth year), then a name (never for under 13). The steps are src/online/profile.ts; every screen fits without scrolling.
import { type ReactNode, useEffect, useState } from 'react';
import { KeyboardAvoidingView, Linking, Platform, StyleSheet, View } from 'react-native';
import { cloud } from '../account/device';
import { MOVED, MOVED_YOUNG } from '../account/signin';
import { bandOfYear } from '../online/age';
import { join, loadLocal, saveLocal, storeBand } from '../online/device';
import { checkName } from '../online/names';
import { DELETED, step, type Local } from '../online/profile';
import { type Me, TERMS } from '../online/protocol';
import { C, FONT } from '../theme';
import { type Action, Cta, Field, Scroll, Shell, useFrame } from './shell';
import { SignIn } from './screens/SignIn';
import { Txt, TYPE } from './slab';

const RULES = [
  'No hateful, sexual or abusive names or chat. Players who break the rules lose online play.',
  'Names and chat are checked automatically. You can report and block any player.',
  'Only an age group is kept. Under 13, other players see a made-up name.',
];

// title = the page they stand on. young = for a place that is closed under 13: called as soon as the age is known, before a
// profile is made. done = the profile is there.
export function FirstSteps({ title, back, done, young }: { title: string; back: () => void; done: (me: Me) => void; young?: () => void }) {
  const { land, side, pad, height } = useFrame();
  const [local, setLocal] = useState(loadLocal), [me, setMe] = useState<Me | null>(null), [busy, setBusy] = useState(false), [say, setSay] = useState('');
  const [typed, setTyped] = useState(''), [agreed, setAgreed] = useState(false), at = step(local, me, Platform.OS === 'web');
  const keep = (l: Local) => { saveLocal(l); setLocal(l); }; // a failed save holds in memory for this visit
  const call = async (name?: string) => {
    setBusy(true); setSay('');
    const r = await join(local, name, agreed); setBusy(false);
    if (r === DELETED) setLocal(loadLocal()); // deleted on another device: the terms again (join cleared them)
    else if (typeof r === 'string') setSay(r); else setMe(r);
  };
  // Dropped at a sign-in elsewhere (join got 410): sign in to play on. SignIn asks the age group itself when it is not known.
  const moved = !!cloud.account().merged, shut = !!young && (local.band === 'under13' || me?.band === 'under13');
  useEffect(() => { if (shut) { if (local.band !== 'under13') saveLocal({ ...local, band: 'under13' }); young!(); } else if (at === 'join' && !moved) call(); else if (at === 'hub' && !moved) done(me!); }, [at, moved, shut]);
  // The store's band is read once; its unknown is kept too, so the year is asked next and the store never again.
  useEffect(() => { if (at === 'age' && !moved) storeBand().then(band => keep({ ...local, band })); }, [at, moved]); // moved: SignIn asks

  // Under 13 (no sign-in): the sentence alone, pointing to Account's code and key rows.
  if (moved) return <SignIn back={back} title={title} lead={local.band === 'under13' ? MOVED_YOUNG : MOVED} done={() => setLocal(loadLocal())} />; // the band SignIn may have kept
  // A question: its title and lines on the left (on top in portrait), the field and the one button on the right. Above
  // the keyboard (an iPhone in landscape has room for little else): padding on iOS, no behavior elsewhere, as RN advises.
  // A window too short for the lines scrolls them (Scroll, with its More key), and under 340 pt the title is 24 pt, not 34.
  const ask = (head: string, lines: ReactNode, cta: Action, field?: ReactNode) => (
    <Shell title={title} back={back}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <Scroll style={{ flex: 1, marginBottom: Math.max(pad.bottom, 16) }} keyboardShouldPersistTaps="handled" contentContainerStyle={[{ flexGrow: 1, paddingHorizontal: side, paddingTop: 12 }, styles.ask, land && { flexDirection: 'row', alignItems: 'center' }]}>
          <View style={[styles.lines, land && { flex: 1 }]}>
            <Txt accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit style={[TYPE.title, height < 340 && { fontSize: 24, lineHeight: 28 }]}>{head}</Txt>
            {lines}
          </View>
          <View style={[styles.side, land && { width: 300 }]}>
            {field}
            {!!say && <Txt accessibilityRole="alert" style={styles.say}>{say}</Txt>}
            <Cta {...cta} />
          </View>
        </Scroll>
      </KeyboardAvoidingView>
    </Shell>
  );

  if (at === 'terms') return ask('Your profile',
    <>{RULES.map(t => <Txt key={t} style={styles.line}>{t}</Txt>)}
      <Txt accessibilityRole="link" onPress={() => { Linking.openURL('https://runout.win/terms').catch(() => {}); }} style={[styles.line, { textDecorationLine: 'underline' }]}>Read the terms</Txt></>,
    { label: 'I agree', name: 'I agree to the terms', onPress: () => { setAgreed(true); keep({ ...local, terms: TERMS }); } });

  if (at === 'age') return ask('Your age group', <Txt style={styles.line}>Asking your phone for your age group…</Txt>, { label: 'Wait…', onPress: () => {}, off: true, slim: true });

  if (at === 'year') {
    const band = /^\d{4}$/.test(typed) ? bandOfYear(+typed, new Date().getFullYear()) : null;
    const next = () => { if (band) { setTyped(''); keep({ ...local, band }); } };
    return ask('Your birth year', <Txt style={styles.line}>Only an age group is kept, never the year.</Txt>,
      { label: 'Continue', off: !band, onPress: next },
      <>
        <Field value={typed} set={t => setTyped(t.replace(/\D/g, ''))} done={next} name="Year you were born" placeholder="YYYY" max={4} numeric />
        {typed.length === 4 && !band && <Txt accessibilityRole="alert" style={styles.say}>Enter the year you were born.</Txt>}
      </>);
  }

  if (at === 'name' && me) {
    const named = checkName(typed), why = typed.trim() && 'reason' in named ? named.reason : '';
    const use = () => { if (!busy && 'name' in named) call(named.name); };
    return ask('Pick your name', <><Txt style={styles.line}>Other players see it. Until you pick one they see {me.name}.</Txt>{!!why && <Txt accessibilityRole="alert" style={styles.say}>{why}</Txt>}</>,
      { label: busy ? 'Saving…' : 'Use this name', off: busy || !('name' in named), onPress: use },
      <Field value={typed} set={t => { setTyped(t); setSay(''); }} done={use} name="Your name" placeholder="Name" max={16} />);
  }

  // The call; and the moment before done or young takes the screen.
  return ask('Your profile', <Txt style={styles.line}>{busy || !say ? 'Connecting…' : 'Your profile could not load.'}</Txt>,
    busy || !say ? { label: 'Connecting…', onPress: () => {}, off: true, slim: true } : { label: 'Try again', onPress: () => call() });
}

const styles = StyleSheet.create({
  ask: { gap: 18, justifyContent: 'center' },
  lines: { gap: 10 },
  side: { gap: 10, alignItems: 'stretch' },
  line: { fontFamily: FONT.bold, fontSize: 15, lineHeight: 20, color: C.chalk, maxWidth: 520 },
  say: { fontFamily: FONT.bold, fontSize: 13, lineHeight: 17, color: C.warn },
});
