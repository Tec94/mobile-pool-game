// Online (v2 spec): the first run (../FirstSteps.tsx) lands on the hub. Every screen fits without scrolling.
import { type ReactNode, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { cloud } from '../../account/device';
import { gamesCall, invitesCall } from '../../online/device';
import { Boards } from './Boards';
import { Cups } from './Cups';
import { Friends } from './Friends';
import { Quick } from './Quick';
import type { Me, Week } from '../../online/protocol';
import { C, CREAM, FONT, inkOn, MODE, type Paint } from '../../theme';
import { FirstSteps } from '../FirstSteps';
import type { Props } from '../Menus';
import { Shell, useFrame } from '../shell';
import { Glyph, Trophy } from '../Glyph';
import { BallArt, Slab, Txt, TYPE } from '../slab';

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
  const [me, setMe] = useState<Me | null>(null), moved = !!cloud.account().merged, ready = !!me && !moved; // moved: this id was dropped at a sign-in elsewhere
  const [friends, setFriends] = useState(!!link), [boards, setBoards] = useState(weekly), [quick, setQuick] = useState(false), [ranked, setRanked] = useState<0 | 8 | 9>(0), [cups, setCups] = useState(cupped);
  useEffect(() => { if (link) setFriends(true); }, [link]);
  useEffect(() => { if (link && friends && ready) took(); }, [link, friends, ready]);
  // Something waits on Friends: an invite, or the player's turn in a turn-by-turn game. Asked at each return to the hub.
  const [waiting, setWaiting] = useState<'' | 'Your turn' | 'Invite'>(''), hub = ready && !(friends || quick || ranked || cups || boards);
  useEffect(() => {
    if (!hub) return;
    let on = true;
    Promise.all([gamesCall(), invitesCall()]).then(([g, i]) => { if (on) setWaiting(typeof g !== 'string' && g.some(x => x.mine) ? 'Your turn' : typeof i !== 'string' && i.length ? 'Invite' : ''); });
    return () => { on = false; };
  }, [hub]);

  if (!ready) return <FirstSteps title="Online" back={() => go('home')} done={setMe} />;
  const body = { flex: 1, paddingHorizontal: side, paddingTop: 12, paddingBottom: Math.max(pad.bottom, 16) };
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
