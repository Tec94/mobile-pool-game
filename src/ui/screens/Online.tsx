// Online (v2 spec): the first run asks the terms, then the age band (the store's, else a birth year), then a name
// (never for under 13), and lands on the hub. The steps are src/online/profile.ts; every screen fits without scrolling.
import { type ReactNode, useEffect, useState } from 'react';
import { KeyboardAvoidingView, Linking, Platform, StyleSheet, View } from 'react-native';
import { bandOfYear } from '../../online/age';
import { cloud } from '../../account/device';
import { MOVED, MOVED_YOUNG } from '../../account/signin';
import { gamesCall, invitesCall, join, loadLocal, saveLocal, storeBand } from '../../online/device';
import { checkName } from '../../online/names';
import { Boards } from './Boards';
import { Cups } from './Cups';
import { Friends } from './Friends';
import { Quick } from './Quick';
import { DELETED, step, type Local } from '../../online/profile';
import { type Me, TERMS, type Week } from '../../online/protocol';
import { C, CREAM, FONT, inkOn, MODE, type Paint } from '../../theme';
import type { Props } from '../Menus';
import { Cta, type Action, Field, Scroll, Shell, useFrame } from '../shell';
import { Glyph, Trophy } from '../Glyph';
import { BallArt, Slab, Txt, TYPE } from '../slab';
import { SignIn } from './SignIn';

const RULES = [
  'No hateful, sexual or abusive names or chat. Players who break the rules lose online play.',
  'Names and chat are checked automatically. You can report and block any player.',
  'Only an age group is kept. Under 13, other players see a made-up name.',
];
const spaced = (pid: string) => pid.replace(/(.{4})(?=.)/g, '$1 ');
// A name's width in ems of the display font, by its widest glyphs (W 1.0, N 0.79, b 0.65): the size that fits it on one
// line is worked out, since adjustsFontSizeToFit does nothing on the web.
const ems = (s: string) => [...s].reduce((w, c) => w + (/[MWmw]/.test(c) ? 1 : /[A-Z0-9]/.test(c) ? 0.8 : 0.65), 0);

// link = the friend code a runout.win/f/ link opened the app with ('' = none): the Friends screen opens with it once the
// first run is done; took = it is in the add field, so a later visit does not open Friends again. playWeek = the Boards
// screen opens the weekly table; weekly = open on the Weekly board, where the weekly table returns. quickAi = play a
// queue's unrated AI match, in that queue's game (8-ball when none is given). cupped = open on Cups, where a friend cup's match returns (#262).
export function Online({ go, link, took, live, playWeek, weekly, cupped, quickAi }: Pick<Props, 'go'> & { link: string; took: () => void; live: (code: string, friend?: boolean, stakes?: number) => void; playWeek: (w: Week) => void; weekly: boolean; cupped: boolean; quickAi: (game?: 8 | 9) => void }) {
  const { land, side, pad, width, height } = useFrame();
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
  const moved = !!cloud.account().merged;
  useEffect(() => { if (at === 'join' && !moved) call(); }, [at, moved]);
  const [friends, setFriends] = useState(!!link), [boards, setBoards] = useState(weekly), [quick, setQuick] = useState(false), [ranked, setRanked] = useState<0 | 8 | 9>(0), [cups, setCups] = useState(cupped);
  useEffect(() => { if (link) setFriends(true); }, [link]);
  useEffect(() => { if (link && friends && at === 'hub') took(); }, [link, friends, at]);
  // Something waits on Friends: an invite, or the player's turn in a turn-by-turn game. Asked at each return to the hub.
  const [waiting, setWaiting] = useState<'' | 'Your turn' | 'Invite'>(''), hub = at === 'hub' && !(friends || quick || ranked || cups || boards);
  useEffect(() => {
    if (!hub) return;
    let on = true;
    Promise.all([gamesCall(), invitesCall()]).then(([g, i]) => { if (on) setWaiting(typeof g !== 'string' && g.some(x => x.mine) ? 'Your turn' : typeof i !== 'string' && i.length ? 'Invite' : ''); });
    return () => { on = false; };
  }, [hub]);
  // The store's band is read once; its unknown is kept too, so the year is asked next and the store never again.
  useEffect(() => { if (at === 'age' && !moved) storeBand().then(band => keep({ ...local, band })); }, [at, moved]); // moved: SignIn asks

  // Under 13 (no sign-in): the sentence alone, pointing to Account's code and key rows.
  if (moved) return <SignIn back={() => go('home')} title="Online" lead={local.band === 'under13' ? MOVED_YOUNG : MOVED} done={() => setLocal(loadLocal())} />; // the band SignIn may have kept
  const body = { flex: 1, paddingHorizontal: side, paddingTop: 12, paddingBottom: Math.max(pad.bottom, 16) };
  // A question: its title and lines on the left (on top in portrait), the field and the one button on the right. Above
  // the keyboard (an iPhone in landscape has room for little else): padding on iOS, no behavior elsewhere, as RN advises.
  // A window too short for the lines scrolls them (Scroll, with its More key), and under 340 pt the title is 24 pt, not 34.
  const ask = (title: string, lines: ReactNode, cta: Action, field?: ReactNode) => (
    <Shell title="Online" back={() => go('home')}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <Scroll style={{ flex: 1, marginBottom: Math.max(pad.bottom, 16) }} keyboardShouldPersistTaps="handled" contentContainerStyle={[{ flexGrow: 1, paddingHorizontal: side, paddingTop: 12 }, styles.ask, land && { flexDirection: 'row', alignItems: 'center' }]}>
          <View style={[styles.lines, land && { flex: 1 }]}>
            <Txt accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit style={[TYPE.title, height < 340 && { fontSize: 24, lineHeight: 28 }]}>{title}</Txt>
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

  if (at === 'terms') return ask('Play online',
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

  if (at === 'join') return ask('Online', <Txt style={styles.line}>{busy || !say ? 'Connecting…' : 'Your profile could not load.'}</Txt>,
    busy || !say ? { label: 'Connecting…', onPress: () => {}, off: true, slim: true } : { label: 'Try again', onPress: () => call() });

  if (at === 'name' && me) {
    const named = checkName(typed), why = typed.trim() && 'reason' in named ? named.reason : '';
    const use = () => { if (!busy && 'name' in named) call(named.name); };
    return ask('Pick your name', <><Txt style={styles.line}>Other players see it. Until you pick one they see {me.name}.</Txt>{!!why && <Txt accessibilityRole="alert" style={styles.say}>{why}</Txt>}</>,
      { label: busy ? 'Saving…' : 'Use this name', off: busy || !('name' in named), onPress: use },
      <Field value={typed} set={t => { setTyped(t); setSay(''); }} done={use} name="Your name" placeholder="Name" max={16} />);
  }

  if (friends && me) return <Friends me={me} code={link} back={() => setFriends(false)} play={live} />;
  if (quick && me) return <Quick back={() => setQuick(false)} live={c => live(c, false)} ai={quickAi} />;
  if (ranked && me) return <Quick key={ranked} ranked={ranked} pick={setRanked} back={() => setRanked(0)} live={c => live(c, false)} ai={() => quickAi(ranked)} />; // a new game: a new search
  if (cups && me) return <Cups me={me} back={() => setCups(false)} play={(c, stakes) => live(c, true, stakes)} />;
  if (boards && me) return <Boards back={() => setBoards(false)} play={playWeek} start={weekly ? 'week' : 'daily'} />;

  // The hub: the name others see and the public id, each whole on its own line, then the modes: a player to find on
  // top, friends (their turn-by-turn games too, #254), their cups (#262) and the leaderboards under it.
  const size = Math.min(TYPE.title.fontSize, Math.floor((width - 2 * side) / ems(me?.name ?? '')));
  const ball = (n: number, label: string) => <BallArt n={n} size={26} label={label} />;
  const tile = (name: string, p: Paint, open: () => void, pic: ReactNode, badge = '') => (
    <Slab key={name} paint={p} onPress={open} accessibilityLabel={badge ? `${name}, ${badge === 'Invite' ? 'an invite waits' : 'your turn in a game'}` : name} style={{ flex: 1 }} face={styles.tile}>
      <View style={styles.pic}>{pic}{!!badge && <View style={styles.badge}><Txt maxFontSizeMultiplier={1} style={styles.badgeText}>{badge}</Txt></View>}</View>
      <Txt numberOfLines={1} adjustsFontSizeToFit style={[styles.tileTitle, width < (land ? 600 : 380) && { fontSize: land ? 19 : 18 }, { color: inkOn(p) }]}>{name}</Txt>
    </Slab>
  );
  const you = (me?.name ?? 'You').slice(0, 2);
  const find = [
    tile('Find a match', MODE.online, () => setQuick(true), <>{ball(9, you)}<Txt style={[styles.vs, { color: inkOn(MODE.online) }]}>vs</Txt>{ball(3, '?')}</>),
    tile('Ranked', MODE.tour, () => setRanked(8), <Glyph id="rank" size={28} color={inkOn(MODE.tour)} />),
  ], friend = tile('Friends', MODE.cues, () => setFriends(true), <>{ball(1, you)}{(land || width >= 380 || !waiting) && ball(2, '')}</>, waiting), cup = tile('Friend cups', MODE.scenarios, () => setCups(true), <Trophy medal={3} size={30} />),
    board = tile('Leaderboards', MODE.daily, () => setBoards(true), <Glyph id="board" size={28} color={inkOn(MODE.daily)} />);
  return (
    <Shell title="Online" back={() => go('home')}>
      <View style={[body, { gap: 10 }]}>
        <View accessible accessibilityLabel={`${me?.name}, player id ${me?.pid.split('').join(' ')}`} style={styles.who}>
          <Txt numberOfLines={1} adjustsFontSizeToFit style={[TYPE.title, { fontSize: size, lineHeight: size + 4 }]}>{me?.name}</Txt>
          <Txt style={styles.pid}>{`Player ID ${spaced(me?.pid ?? '')}`}</Txt>
        </View>
        {(land ? [find, [friend, cup, board]] : [find, [friend, cup], [board]]).map((r, i) => <View key={i} style={[styles.row, { flex: r.length > 1 ? 1 : 0.5 }]}>{r}</View>)}
      </View>
    </Shell>
  );
}

const styles = StyleSheet.create({
  ask: { gap: 18, justifyContent: 'center' },
  lines: { gap: 10 },
  side: { gap: 10, alignItems: 'stretch' },
  line: { fontFamily: FONT.bold, fontSize: 15, lineHeight: 20, color: C.chalk, maxWidth: 520 },
  say: { fontFamily: FONT.bold, fontSize: 13, lineHeight: 17, color: C.warn },
  who: { gap: 2 },
  pid: { fontFamily: FONT.bold, fontSize: 13, lineHeight: 17, color: C.chalk, opacity: 0.7, fontVariant: ['tabular-nums'] },
  row: { flexDirection: 'row', gap: 8 },
  tile: { paddingVertical: 12, paddingHorizontal: 12, justifyContent: 'space-between' },
  tileTitle: { fontFamily: FONT.display, fontSize: 22, lineHeight: 26 },
  pic: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 30 },
  vs: { fontFamily: FONT.bold, fontSize: 12, lineHeight: 15, opacity: 0.7 },
  badge: { marginLeft: 'auto', backgroundColor: CREAM[0], borderRadius: 3, paddingVertical: 4, paddingHorizontal: 7 },
  badgeText: { fontFamily: FONT.bold, fontSize: 12, lineHeight: 15, color: C.ink },
});
