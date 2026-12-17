// The feedback card (src/account/feedback.ts): a mood, an optional note, Send. Over whatever opened it (the results card's
// nudge, Settings' Feedback link), on its own dimmed ground, so nothing under it takes a touch. Comes in with POP, leaves
// at once (motion rules). While the keyboard is up only the note and the keys show, so a landscape phone fits it.
import { useEffect, useState } from 'react';
import { Keyboard, KeyboardAvoidingView, Platform, StyleSheet, TextInput, View } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import { BASE } from '../account/device';
import { body, MOODS, NOTE_MAX, nudges, pays, readShown, REWARD } from '../account/feedback';
import { last } from '../account/review';
import { dayKey } from '../daily/daily';
import { give, profile, stash } from '../progress';
import { levelOf } from '../progress/profile';
import { C, CREAM, DARK, FONT } from '../theme';
import { Act } from './MatchHud';
import { FADE, POP } from './motion';
import { Keys, Txt } from './slab';

type Sent = null | 'paid' | 'thanks' | 'fail';
// at = where it was opened (results | settings), sent with the note; done = close it.
export function FeedbackCard({ at, done }: { at: 'results' | 'settings'; done: () => void }) {
  const calm = useReducedMotion(), [mood, setMood] = useState<number | null>(null), [note, setNote] = useState(''), [sent, setSent] = useState<Sent>(null), [busy, setBusy] = useState(false);
  const [typing, setTyping] = useState(false);
  useEffect(() => { const a = Keyboard.addListener('keyboardDidShow', () => setTyping(true)), b = Keyboard.addListener('keyboardDidHide', () => setTyping(false)); return () => { a.remove(); b.remove(); }; }, []);
  const today = dayKey(new Date()), owed = pays('x'.repeat(20), stash().noteDay, today); // a note now would pay
  const send = async () => {
    if (busy) return;
    setBusy(true); Keyboard.dismiss();
    const v: string = require('../../app.json').expo.version ?? '';
    const ok = await fetch(`${BASE}/api/feedback`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body(mood, note, at, v, Platform.OS, levelOf(profile().xp).level)), signal: AbortSignal.timeout(8000) })
      .then(r => r.ok, () => false);
    // paid only once the server has the note: a failed send keeps the words on the card to try again
    setSent(!ok ? 'fail' : pays(note, stash().noteDay, today) && give(REWARD, s => ({ ...s, noteDay: today })) ? 'paid' : 'thanks');
    setBusy(false);
  };
  const thanks = sent === 'paid' || sent === 'thanks';
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.sheet} onStartShouldSetResponder={() => true}>
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.dim, FADE]} />
      <Animated.View style={[styles.card, calm ? FADE : POP]} accessibilityViewIsModal>
        {thanks ? <>
          <Txt accessibilityRole="header" style={styles.title}>Thanks!</Txt>
          <Txt style={styles.note}>{sent === 'paid' ? 'We read every note. A Hard Case is yours: open it in the Shop.' : 'We read every note.'}</Txt>
          <View style={styles.acts}><Act paint={CREAM} label="Done" onPress={done} /></View>
        </> : <>
          {!typing && <Txt accessibilityRole="header" style={styles.title}>How's Runout playing?</Txt>}
          {!typing && <Keys fill label="How it plays" value={mood} pick={m => setMood(m === mood ? null : m)} options={MOODS.map((t, i) => [t, i])} />}
          <TextInput value={note} onChangeText={setNote} multiline maxLength={NOTE_MAX} maxFontSizeMultiplier={1.3} accessibilityLabel="Your note"
            placeholder="What should we fix or add? (optional)" placeholderTextColor={C.chalk + '66'} style={[styles.input, typing && styles.short]} />
          {!typing && (sent === 'fail' ? <Txt accessibilityRole="alert" style={[styles.note, { color: C.warn }]}>Could not send. Check the connection and try again.</Txt>
            : owed && <Txt style={styles.note}>A note of a sentence or more gets a Hard Case, once a week.</Txt>)}
          <View style={styles.acts}>
            <Act paint={CREAM} label={busy ? 'Sending' : 'Send'} disabled={busy || (mood === null && !note.trim())} onPress={send} />
            <Act label="Not now" onPress={done} />
          </View>
        </>}
      </Animated.View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  sheet: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, alignItems: 'center', justifyContent: 'center', padding: 16 },
  dim: { backgroundColor: C.menu + 'D9' },
  card: { width: 420, maxWidth: '100%', padding: 16, gap: 10, borderRadius: 5, backgroundColor: DARK[0], borderBottomWidth: 5, borderColor: DARK[1] },
  title: { color: C.chalk, fontFamily: FONT.display, fontSize: 22, lineHeight: 26 },
  note: { color: C.chalk, fontFamily: FONT.semi, fontSize: 14, lineHeight: 19 },
  input: { height: 76, padding: 10, borderRadius: 3, backgroundColor: C.chalk + '12', borderBottomWidth: 2, borderBottomColor: C.chalk, color: C.chalk, fontFamily: FONT.semi, fontSize: 16, lineHeight: 21, textAlignVertical: 'top' },
  short: { height: 64 },
  acts: { flexDirection: 'row-reverse', gap: 8, justifyContent: 'flex-start' },
});

// A finished match's results nudge to the card (feedback.ts nudges): asked once, at the match's end, after rated() (review.ts
// last). True marks the day in feedback.json, so the line shows on this card only; not saved = no nudge.
export function nudgeNow() {
  try {
    const { loadJson, saveJson } = require('../progress/save') as typeof import('../progress/save');
    const today = dayKey(new Date());
    return nudges(last.n, last.asked, readShown(loadJson('feedback')), stash().noteDay, today) && saveJson('feedback', { shown: today }, false);
  } catch { return false; }
}
