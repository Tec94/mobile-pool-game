// The feedback card (src/account/feedback.ts): a mood, an optional note, Send. Over whatever opened it (the results card's
// nudge, Settings' Feedback link), on its own dimmed ground, so nothing under it takes a touch. Comes in with POP, leaves
// at once (motion rules). A tap on the ground or the keyboard's Done drops the keyboard; Android's back closes the card.
// Landscape with the keyboard up: only the note and Send, in one row, so a 320 pt phone keeps Send above the keyboard.
import { useEffect, useRef, useState } from 'react';
import { BackHandler, Keyboard, KeyboardAvoidingView, Platform, StyleSheet, TextInput, View } from 'react-native';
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
import { useFrame } from './shell';
import { Keys, Txt } from './slab';

type Sent = null | 'paid' | 'note' | 'mood' | 'down' | 'later'; // down = no connection; later = the server refused or timed out (the table not live yet)
const ios = Platform.OS === 'ios';
// at = where it was opened (results | settings | news) and mode = the match it follows ('' from Settings), sent with the note; done = close it.
export function FeedbackCard({ at, mode = '', done }: { at: 'results' | 'settings' | 'news'; mode?: string; done: () => void }) {
  const calm = useReducedMotion(), { land } = useFrame(), [mood, setMood] = useState<number | null>(null), [note, setNote] = useState(''), [sent, setSent] = useState<Sent>(null);
  const [typing, setTyping] = useState(false), busy = useRef(false), [wait, setWait] = useState(false), tight = typing && land; // tight: landscape with the keyboard up
  useEffect(() => { // iOS: Will, so the card changes as the keyboard starts to move, not after it lands
    const a = Keyboard.addListener(ios ? 'keyboardWillShow' : 'keyboardDidShow', () => setTyping(true)), b = Keyboard.addListener(ios ? 'keyboardWillHide' : 'keyboardDidHide', () => setTyping(false));
    const c = BackHandler.addEventListener('hardwareBackPress', () => { if (!busy.current) done(); return true; }); // registered last, so it runs before the screen's under it; not mid-send
    return () => { a.remove(); b.remove(); c.remove(); };
  }, []);
  const today = dayKey(new Date()), owed = pays('x'.repeat(20), stash().noteDay, today); // a note now would pay
  const send = async () => {
    if (busy.current) return; // a ref: two taps before the next render send once
    busy.current = true; setWait(true); Keyboard.dismiss();
    const v: string = require('../../app.json').expo.version ?? '';
    const stop = new AbortController(), late = setTimeout(() => stop.abort(), 15000); // a hung call must not hold the card
    const status = await fetch(`${BASE}/api/feedback`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body(mood, note, at, mode, v, Platform.OS, levelOf(profile().xp).level)), signal: stop.signal })
      .then(r => r.status, () => stop.signal.aborted ? -1 : 0).finally(() => clearTimeout(late)); // -1: timed out, the server's slow, not the player
    // paid only once the server has the note: a failed send keeps the words on the card to try again
    const ok = status >= 200 && status < 300;
    setSent(!ok ? (status ? 'later' : 'down') : pays(note, stash().noteDay, today) && give(REWARD, s => ({ ...s, noteDay: today })) ? 'paid' : note.trim() ? 'note' : 'mood');
    busy.current = false; setWait(false);
  };
  const thanks = sent === 'paid' || sent === 'note' || sent === 'mood';
  const keys = (cta: string, onPress: () => void, off: boolean, close: boolean) => <View style={[styles.acts, land && styles.flip]}>
    <Act paint={CREAM} label={cta} disabled={off} onPress={onPress} />{close && <Act label={at === 'results' ? 'Not now' : 'Close'} onPress={done} />}
  </View>;
  return (
    <KeyboardAvoidingView behavior={ios ? 'padding' : undefined} style={[styles.sheet, tight && { padding: 8 }]} onStartShouldSetResponder={() => true} onResponderRelease={() => Keyboard.dismiss()}>
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.dim, at !== 'news' && FADE]} />{/* from the news card: its ground is already down */}
      <Animated.View style={[styles.card, tight && styles.row, calm ? FADE : POP]} accessibilityViewIsModal>
        {thanks ? <>
          <Txt accessibilityRole="header" style={styles.title}>Thanks!</Txt>
          {sent !== 'mood' && <Txt style={styles.note}>{sent === 'paid' ? 'We read every note. A Hard Case is yours: open it in the Shop.' : 'We read every note.'}</Txt>}
          {keys('Done', done, false, false)}
        </> : <>
          {!tight && <Txt accessibilityRole="header" style={styles.title}>How's Runout playing?</Txt>}
          {!tight && <Keys fill label="How it plays" value={mood} pick={m => { setMood(m === mood ? null : m); setSent(null); }} options={MOODS.map((t, i) => [t, i])} />}
          <TextInput value={note} onChangeText={t => { setNote(t); setSent(null); }} multiline disableFullscreenUI maxLength={NOTE_MAX} maxFontSizeMultiplier={1.3} accessibilityLabel="Your note" returnKeyType="done" submitBehavior="blurAndSubmit"
            placeholder="What should we fix or add? (optional)" placeholderTextColor={C.chalk + '66'} style={[styles.input, tight && styles.short]} />
          {!tight && (sent === 'down' || sent === 'later' ? <Txt accessibilityRole="alert" style={[styles.note, { color: C.warn }]}>{sent === 'down' ? 'Could not send. Check the connection and try again.' : 'Could not send right now. Try again later.'}</Txt>
            : owed && <Txt style={styles.note}>A full sentence gets a Hard Case, once a week.</Txt>)}
          {keys('Send', send, wait || mood === null && !note.trim(), !tight && !wait)}{/* mid-send: no way out, so the reward can't land unseen */}
        </>}
      </Animated.View>
    </KeyboardAvoidingView>
  );
}

// A finished match's results nudge to the card (feedback.ts nudges): asked once, at the match's end, after rated() (review.ts
// last). True marks the day in feedback.json, so the line shows on this card only; not saved = no nudge.
export function nudgeNow() {
  try {
    const { loadJson, saveJson } = require('../progress/save') as typeof import('../progress/save');
    const today = dayKey(new Date());
    return nudges(last.n, last.asked, readShown(loadJson('feedback')), stash().noteDay, today) && saveJson('feedback', { shown: today }, false);
  } catch { return false; }
}

const styles = StyleSheet.create({
  sheet: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, alignItems: 'center', justifyContent: 'center', padding: 16 },
  dim: { backgroundColor: C.menu + 'B3' }, // as the pause card's ground
  card: { width: 420, maxWidth: '100%', padding: 16, gap: 10, borderRadius: 5, backgroundColor: DARK[0], borderBottomWidth: 5, borderColor: DARK[1] },
  row: { width: 560, flexDirection: 'row', alignItems: 'flex-end', padding: 10 }, // the keyboard up in landscape: the note and Send side by side
  title: { color: C.chalk, fontFamily: FONT.display, fontSize: 24, lineHeight: 28 },
  note: { color: C.chalk, fontFamily: FONT.semi, fontSize: 14, lineHeight: 19 },
  input: { height: 76, padding: 10, borderRadius: 3, backgroundColor: C.chalk + '12', borderBottomWidth: 2, borderBottomColor: C.chalk, color: C.chalk, fontFamily: FONT.semi, fontSize: 16, lineHeight: 21, textAlignVertical: 'top' },
  short: { flex: 1, height: 54 },
  acts: { flexDirection: 'row', gap: 8 }, // portrait: the cream key first; landscape: at the far right, as the results lay them
  flip: { flexDirection: 'row-reverse' },
});
