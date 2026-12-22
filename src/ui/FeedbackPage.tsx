// The feedback page (src/account/feedback.ts): type a note, pick a mood (optional), Send. A whole page with the menus' back
// key and title, from the What's New card (NewsCard.tsx) and Settings (Menus.tsx routes both), and over the results card
// from its nudge (GameScreen.tsx). back = to where it was opened, by the back key, Android's back and Done alike.
// A tap beside the fields or the keyboard's Done drops the keyboard. Landscape with the keyboard up: only the note and Send
// under the strip, so a 320 pt phone keeps both above the keyboard.
import { useEffect, useRef, useState } from 'react';
import { BackHandler, Keyboard, KeyboardAvoidingView, Platform, StyleSheet, TextInput, View } from 'react-native';
import { BASE } from '../account/device';
import { body, MOODS, NOTE_MAX, nudges, pays, readShown, REWARD } from '../account/feedback';
import { last } from '../account/review';
import { dayKey } from '../daily/daily';
import { give, profile, stash } from '../progress';
import { levelOf } from '../progress/profile';
import { C, FONT } from '../theme';
import { Cta, Shell, useFrame } from './shell';
import { Keys, Txt } from './slab';

type Sent = null | 'paid' | 'note' | 'mood' | 'down' | 'later'; // down = no connection; later = the server refused or timed out
const ios = Platform.OS === 'ios';
let draft = ''; // the words not sent yet: leaving the page doesn't lose them. Empty during a send, so leaving then can't send them twice; a failed send puts them back
// at = where it was opened (results | settings | news) and mode = the match it follows ('' but from the results), sent with the note; back's sent = something was sent.
export function FeedbackPage({ at, mode = '', back }: { at: 'results' | 'settings' | 'news'; mode?: string; back: (sent: boolean) => void }) {
  const { land, side, pad } = useFrame(), [mood, setMood] = useState<number | null>(null), [note, setNote] = useState(draft), [sent, setSent] = useState<Sent>(null);
  const [typing, setTyping] = useState(false), busy = useRef(false), [wait, setWait] = useState(false), tight = typing && land; // tight: landscape with the keyboard up
  const thanks = sent === 'paid' || sent === 'note' || sent === 'mood', leave = () => back(thanks), now = useRef(leave); now.current = leave;
  useEffect(() => { // iOS: Will, so the page changes as the keyboard starts to move, not after it lands
    const a = Keyboard.addListener(ios ? 'keyboardWillShow' : 'keyboardDidShow', () => setTyping(true)), b = Keyboard.addListener(ios ? 'keyboardWillHide' : 'keyboardDidHide', () => setTyping(false));
    let c: { remove: () => void } | undefined; const t = setTimeout(() => { c = BackHandler.addEventListener('hardwareBackPress', () => { now.current(); return true; }); }); // a tick late: after App.tsx's (to Home), so this one runs first
    return () => { a.remove(); b.remove(); clearTimeout(t); c?.remove(); };
  }, []);
  const today = dayKey(new Date()), owed = pays('x'.repeat(20), stash().noteDay, today); // a note now would pay
  const send = async () => {
    if (busy.current) return; // a ref: two taps before the next render send once
    busy.current = true; draft = ''; setWait(true); Keyboard.dismiss();
    const v: string = require('../../app.json').expo.version ?? '';
    const stop = new AbortController(), late = setTimeout(() => stop.abort(), 15000); // a hung call must not hold the page
    const status = await fetch(`${BASE}/api/feedback`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body(mood, note, at, mode, v, Platform.OS, levelOf(profile().xp).level)), signal: stop.signal })
      .then(r => r.status, () => stop.signal.aborted ? -1 : 0).finally(() => clearTimeout(late)); // -1: timed out, the server's slow, not the player
    // paid only once the server has the note: a failed send keeps the words to try again
    const ok = status >= 200 && status < 300;
    if (!ok) draft ||= note;
    setSent(!ok ? (status ? 'later' : 'down') : pays(note, stash().noteDay, today) && give(REWARD, s => ({ ...s, noteDay: today })) ? 'paid' : note.trim() ? 'note' : 'mood');
    busy.current = false; setWait(false);
  };
  const page = thanks ? <View style={styles.thanks}>
    <Txt accessibilityRole="header" style={styles.title}>Thanks!</Txt>
    {sent !== 'mood' && <Txt style={[styles.line, { textAlign: 'center' }]}>{sent === 'paid' ? 'We read every note. A Hard Case is yours: open it in the Shop.' : 'We read every note.'}</Txt>}
    <View style={styles.done}><Cta label="Done" onPress={leave} /></View>
  </View> : <>
    <View style={[styles.write, !land && styles.short]}>
      {!tight && <Txt style={styles.label}>What should we fix or add?</Txt>}
      <TextInput value={note} onChangeText={t => { draft = t; setNote(t); setSent(null); }} editable={!wait} multiline disableFullscreenUI maxLength={NOTE_MAX} maxFontSizeMultiplier={1.3} accessibilityLabel="Your feedback" returnKeyType="done" submitBehavior="blurAndSubmit"
        placeholder="Type your feedback" placeholderTextColor={C.chalk + '80'} style={styles.input} />
    </View>
    <View style={[styles.side, land && { width: tight ? 140 : 264 }]}>
      {!tight && <Txt style={styles.label}>How's Runout playing?</Txt>}
      {!tight && <Keys fill label="How it plays" value={mood} pick={m => { setMood(m === mood ? null : m); setSent(null); }} options={MOODS.map((t, i) => [t, i])} />}
      {!tight && (sent ? <Txt accessibilityRole="alert" style={[styles.line, { color: C.warn }]}>{sent === 'down' ? 'Could not send. Check the connection and try again.' : 'Could not send right now. Try again later.'}</Txt>
        : owed && <Txt style={styles.line}>A full sentence gets a Hard Case, once a week.</Txt>)}
      <View style={land && !tight && styles.foot}><Cta label={wait ? 'Sending' : 'Send'} onPress={send} off={wait || mood === null && !note.trim()} small={typing} /></View>
    </View>
  </>;
  return (
    <View style={StyleSheet.absoluteFill} accessibilityViewIsModal>{/* over the results: nothing under it takes a touch, and VoiceOver reads only this */}
      <Shell title="Send feedback" back={leave}>
        <KeyboardAvoidingView behavior={ios ? 'padding' : undefined} style={{ flex: 1 }} onStartShouldSetResponder={() => true} onResponderRelease={() => Keyboard.dismiss()}>
          <View style={[styles.body, { paddingHorizontal: side, paddingBottom: typing ? 8 : Math.max(pad.bottom, 16) }, land && styles.row]}>{page}</View>
        </KeyboardAvoidingView>
      </Shell>
    </View>
  );
}

// A finished match's results nudge to the page (feedback.ts nudges): asked once, at the match's end, after rated() (review.ts
// last). True marks the day in feedback.json, so the line shows on those results only; not saved = no nudge.
export function nudgeNow() {
  try {
    const { loadJson, saveJson } = require('../progress/save') as typeof import('../progress/save');
    const today = dayKey(new Date());
    return nudges(last.n, last.asked, readShown(loadJson('feedback')), stash().noteDay, today) && saveJson('feedback', { shown: today }, false);
  } catch { return false; }
}

const styles = StyleSheet.create({
  body: { flex: 1, paddingTop: 12, gap: 16 },
  row: { flexDirection: 'row' },
  write: { flex: 1, minHeight: 0, gap: 8 },
  short: { maxHeight: 320 }, // portrait: not a whole tall phone of empty field
  side: { gap: 8 },
  foot: { marginTop: 'auto' }, // Send on the note's bottom edge
  thanks: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10 },
  done: { width: 220, marginTop: 6 },
  title: { color: C.chalk, fontFamily: FONT.display, fontSize: 28, lineHeight: 32 },
  label: { color: C.chalk, fontFamily: FONT.display, fontSize: 16, lineHeight: 20 },
  line: { color: C.chalk, fontFamily: FONT.semi, fontSize: 14, lineHeight: 19 },
  input: { flex: 1, minHeight: 0, padding: 12, borderRadius: 3, backgroundColor: C.chalk + '12', borderBottomWidth: 2, borderBottomColor: C.chalk, color: C.chalk, fontFamily: FONT.semi, fontSize: 16, lineHeight: 21, textAlignVertical: 'top' },
});
