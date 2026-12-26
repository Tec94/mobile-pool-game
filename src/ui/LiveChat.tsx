// Chat in a live match (#252): the opponent's last line as a banner over their side of the table for 4 s, and the chat
// card the HUD's Chat button opens: the presets, a text field only in a free match (src/online/match.ts chat), and mute
// (this device only), report and block of the opponent, each of the last two asked once. A block also mutes: the server
// drops the lines both ways (site/worker.js Match), and the match goes on. hide = a card the chat card may not cover is
// up (GameScreen noTalk): the banner still shows, so no line is missed.
import { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, View, type ViewStyle } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import { blockCall, type Live, reportCall } from '../online/device';
import { CHAT, type Line, PRESETS } from '../online/protocol';
import { C, CREAM, DARK, FONT } from '../theme';
import { Act } from './MatchHud';
import { Field } from './shell';
import { Chip, Txt } from './slab';
import { FADE, POP } from './motion';

const SHOW_MS = 4000;
const lineOf = (l: Line) => l.text ?? PRESETS[l.preset!];
type Props = { live: Live; open: boolean; close: () => void; hide: boolean; table: ViewStyle; at?: ViewStyle | false }; // table = the felt's top edge and width

export function LiveChat({ live, open, close, hide, table, at }: Props) {
  const calm = useReducedMotion();
  const { net } = live, them = (1 - net.seat) as 0 | 1, name = net.names[them], last = net.heard;
  const [shown, setShown] = useState<Line | null>(null), seen = useRef(last); // seen: a line from before this screen is not shown again
  const [text, setText] = useState(''), [ask, setAsk] = useState<'report' | 'block' | null>(null), [told, setTold] = useState('');
  useEffect(() => { if (last !== seen.current) { seen.current = last; setShown(last); } }, [last]);
  useEffect(() => { if (!shown || open) return; const t = setTimeout(() => setShown(null), SHOW_MS); return () => clearTimeout(t); }, [shown, open]); // held while the card is open: shown for SHOW_MS after it closes
  // The note goes as the card closes, not as it opens: a refusal the server sends after the card closed shows next time.
  useEffect(() => { if (!open) { live.feed({ t: 'hush' }); setAsk(null); setTold(''); } }, [open]);
  const send = (line: Line) => {
    live.feed({ t: 'say', ...line, at: Date.now() });
    if (!live.now().note) { setText(''); close(); } // sent: else the note says why not, and the card stays as it was
  };
  const act = async (what: 'report' | 'block') => {
    setAsk(null); setTold('Sending…');
    const r = await (what === 'report' ? reportCall : blockCall)(net.pids[them]);
    if (typeof r === 'string') return setTold(r);
    if (what === 'block' && !live.now().muted) live.feed({ t: 'mute' });
    setTold(what === 'report' ? `${name} is reported. Thanks.` : `${name} is blocked.`);
  };
  return <>
    {shown && !open && (
      <View pointerEvents="none" style={[styles.lane, table, { alignItems: them ? 'flex-end' : 'flex-start' }]}>
        <Animated.View style={[styles.banner, calm ? FADE : POP]} accessibilityLiveRegion="polite" accessible accessibilityLabel={`${name} says ${lineOf(shown)}`}>
          <Txt style={styles.bannerText}>{lineOf(shown)}</Txt>
        </Animated.View>
      </View>
    )}
    {open && !hide && ( // above the keyboard, as FirstSteps.tsx: padding on iOS, no behavior elsewhere
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={[styles.sheet, at]} pointerEvents="box-none">
        <Animated.View style={[styles.card, calm ? FADE : POP]} accessibilityViewIsModal>
          <Txt accessibilityRole="header" style={styles.title}>{`Chat with ${name}`}</Txt>
          {ask ? <>
            <Txt style={styles.note}>{ask === 'report' ? `Report ${name}? Enough reports reset their name and turn off their typed chat.`
              : `Block ${name}? You stop being friends, and neither of you sees the other's chat.`}</Txt>
            <View style={styles.row}>
              <Act paint={CREAM} label={ask === 'report' ? 'Report' : 'Block'} onPress={() => act(ask)} /><Act label="Cancel" onPress={() => setAsk(null)} />
            </View>
          </> : <>
            <View style={styles.chips}>{PRESETS.map((p, i) => <Chip key={p} style={styles.chip} onPress={() => send({ preset: i })}>{p}</Chip>)}</View>
            {net.chat === 'free' && <View style={styles.row}>
              <View style={styles.grow}><Field value={text} set={setText} done={() => send({ text })} name="Message" placeholder="Type a message" max={CHAT} /></View>
              <Act paint={CREAM} label="Send" onPress={() => send({ text })} />
            </View>}
            {!!(net.note || told) && <Txt accessibilityRole="alert" style={[styles.note, !told && net.note ? styles.warn : null]}>{told || net.note}</Txt>}
            <View style={styles.row}>
              <Act label={net.muted ? 'Unmute' : 'Mute'} onPress={() => live.feed({ t: 'mute' })} />
              <Act label="Report" onPress={() => setAsk('report')} />
              <Act label="Block" onPress={() => setAsk('block')} />
              <Act label="Close" onPress={close} />
            </View>
          </>}
        </Animated.View>
      </KeyboardAvoidingView>
    )}
  </>;
}

const styles = StyleSheet.create({
  lane: { position: 'absolute', paddingHorizontal: 8 },
  banner: { maxWidth: 260, paddingVertical: 6, paddingHorizontal: 12, borderRadius: 3, backgroundColor: CREAM[0], borderBottomWidth: 3, borderColor: CREAM[1] },
  bannerText: { color: C.ink, fontFamily: FONT.bold, fontSize: 14, lineHeight: 18 },
  sheet: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, alignItems: 'center', justifyContent: 'center', padding: 16 },
  card: { width: 520, maxWidth: '100%', padding: 14, gap: 10, borderRadius: 5, backgroundColor: DARK[0], borderBottomWidth: 5, borderColor: DARK[1] },
  title: { color: C.chalk, fontFamily: FONT.display, fontSize: 20, lineHeight: 24 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { minHeight: 44 }, // a whole 44 pt touch: on the web there is no hit slop, and the rows' slops would overlap
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  grow: { flex: 1, minWidth: 160 },
  note: { color: C.chalk, fontFamily: FONT.semi, fontSize: 14, lineHeight: 19 },
  warn: { color: C.warn },
});
