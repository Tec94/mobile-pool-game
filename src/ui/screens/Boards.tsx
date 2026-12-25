// Boards (#257), from the Online hub: one board at a time, as its top, the players around me, or my friends. Daily,
// Streak and Scenarios hold only clears the server replayed; Cup wins and Unbeaten are self-reported, so only friends
// see them, and the screen says so. Fits without scrolling: as many rows as the space holds, kept around the player's
// own (src/online/boards.ts fit). A row shows the name others see and the public id, never the secret id. Weekly is
// this week's table (src/online/week.ts) or last week's, and opens the table to play. Ranked 8 (#256) and Ranked 9
// (#264) are ranked 8-ball and 9-ball, each ordered by season points that stay hidden: each row shows its tier over how
// far through it (src/online/rating.ts), a cell narrower than a score in the display face, so the public id keeps its
// width at 375 pt; and the player's badge from last season.
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { boardCall, reportSelf, sendClears, weekCall } from '../../online/device';
import { fit, place } from '../../online/boards';
import { type Board, BOARDS as SELF, ROWS, type Row as Entry, type Standing, type View as Show, type Week } from '../../online/protocol';
import { split } from '../../online/week';
import { inTier, seasonOf, shownPts, tierOf } from '../../online/rating';
import { Btn } from '../Btn';
import { C, FONT } from '../../theme';
import { Row, Shell, useBox, useFrame } from '../shell';
import { num, Txt } from '../slab';

const BOARDS: [Board, string, string][] = [
  ['daily', 'Daily', 'Daily Tables cleared on their day'], ['ranked8', 'Ranked 8', 'Ranked 8-ball this season: each tier, and how far through it'],
  ['ranked9', 'Ranked 9', 'Ranked 9-ball this season: each tier, and how far through it'], ['streak', 'Streak', 'Longest run of Daily Tables, each cleared on its day'],
  ['week', 'Weekly', 'One rack a week for all, on the House Cue: most balls in one visit, then fewest shots'],
  ['scen', 'Scenarios', 'Scenarios cleared'], ['cups', 'Cup wins', 'AI cups won'], ['unbeaten', 'Unbeaten', 'Wins in a row against Hustler or harder, as the Unbeaten feat counts them (to 5)'],
];
const VIEWS: [Show, string][] = [['top', 'Top'], ['me', 'Around me'], ['friends', 'Friends']];
const ROW_H = 44;
const spaced = (pid: string) => pid.replace(/(.{4})(?=.)/g, '$1 ');

// play = open the weekly table; start = the board shown first (Daily, the first tab, unless the weekly table opened it).
export function Boards({ back, play, start }: { back: () => void; play: (w: Week) => void; start: Board }) {
  const { land, side, pad } = useFrame();
  const [b, setB] = useState(start), [chosen, setView] = useState<Show>('top'), [h, setH] = useState(0), box = useBox(setH);
  const [got, setGot] = useState<Standing | string | null>(null), [tries, retry] = useState(0);
  const [last, setLast] = useState(false), [wk, setWk] = useState<Week | string | null>(null); // the weekly board: last week's or this; the week the server gave
  const view = SELF[b] ? 'friends' : chosen, n = Math.min(ROWS, Math.floor((h + 4) / (ROW_H + 4))); // the rows that fit, asked for once laid out
  useEffect(() => { reportSelf(); sendClears(); }, []); // the cup wins and the Unbeaten streak as this device's save has them, and the clears not yet taken
  useEffect(() => {
    if (n < 1) return;
    let live = true; setGot(null);
    boardCall(b, view, n, b === 'week' && last ? true : undefined).then(r => { if (live) setGot(r); });
    return () => { live = false; };
  }, [b, view, n, tries, last]);
  useEffect(() => { if (b === 'week') { setWk(null); weekCall().then(setWk); } }, [b, tries]); // each time, so a new week after Monday 00:00 UTC is played

  const [, , about] = BOARDS.find(x => x[0] === b)!, rank = b === 'ranked8' || b === 'ranked9';
  const off = b === 'week' && typeof wk === 'string' && typeof got !== 'string' && wk; // no weekly table to play: why
  const empty = view === 'me' ? (rank ? 'Play a ranked match to get on this board.' : b === 'week' ? (last ? 'You did not play last week\'s table.' : 'Play the weekly table to get on this board.') : 'Clear a table online to get on this board.') : view === 'friends' ? 'No friends on this board yet.' : 'Nobody on this board yet.';
  // A weekly score is balls and shots (week.ts split): "9 in 4".
  const said = (score: number) => { if (rank) return ['', shownPts(score)]; if (b !== 'week') return [num(score), `${score}`]; const v = split(score); return v ? [`${v[0]} in ${v[1]}`, `${v[0]} balls in ${v[1]} shots`] : ['Lost', 'rack lost']; };
  const line = (r: Entry) => (
    <View key={r.pid} accessible accessibilityLabel={`${place(r)}, ${r.name}${r.me ? ', you' : ''}, player id ${r.pid.split('').join(' ')}, ${said(r.score)[1]}`} style={[styles.row, r.me && styles.me]}>
      <Txt numberOfLines={1} adjustsFontSizeToFit style={[styles.place, r.me && styles.ink]}>{place(r)}</Txt>
      <View style={styles.who}>
        <Txt numberOfLines={1} style={[styles.name, r.me && styles.ink]}>{r.name}</Txt>
        <Txt numberOfLines={1} style={[styles.pid, r.me && styles.ink]}>{`#${spaced(r.pid)}`}</Txt>
      </View>
      {rank ? <View style={styles.tier}>
        <Txt numberOfLines={1} style={[styles.name, r.me && styles.ink]}>{tierOf(r.score)}</Txt>
        {inTier(r.score) !== null && <Txt numberOfLines={1} style={[styles.pid, r.me && styles.ink]}>{`${inTier(r.score)}%`}</Txt>}
      </View> : <Txt style={[styles.score, r.me && styles.ink]}>{said(r.score)[0]}</Txt>}
    </View>
  );
  return (
    <Shell title="Leaderboards" back={back}>
      <View style={{ flex: 1, flexDirection: land ? 'row' : 'column', gap: 12, paddingHorizontal: side, paddingTop: 12, paddingBottom: Math.max(pad.bottom, 16) }}>
        <View style={[{ gap: 8 }, land && { width: 280 }]}>
          <Row gap={6}>{BOARDS.map(([id, label]) => <Btn key={id} label={label} on={b === id} onPress={() => setB(id)} />)}</Row>
          <Row gap={6}>{(SELF[b] ? VIEWS.slice(2) : VIEWS).map(([id, label]) => <Btn key={id} label={label} on={view === id} onPress={() => setView(id)} />)}</Row>
          {/* the weekly table's error takes the place of the rule, a longer text in larger letters, so the list stays where it is */}
          <View>
            <View aria-hidden={!!off} style={!!off && { opacity: 0 }}><Txt style={styles.about}>{about}</Txt></View>
            {!!off && <Txt accessibilityRole="alert" style={[styles.say, { position: 'absolute', left: 0, right: 0 }]}>{off}</Txt>}
          </View>
          {SELF[b] && <Txt style={styles.self}>Self-reported: not checked by the server, so only friends see it.</Txt>}
          {rank && <Txt style={styles.about}>{`Season ${seasonOf(Date.now())}${got && typeof got === 'object' && got.badge !== undefined ? ` · last season ${tierOf(got.badge)}` : ''}`}</Txt>}
          {b === 'week' && <>
            <Row gap={6}>
              <Btn label="This week" on={!last} onPress={() => setLast(false)} /><Btn label="Last week" on={last} onPress={() => setLast(true)} />
              {!last && wk && typeof wk === 'object' && <Btn label="Play" name="Play this week's table" onPress={() => play(wk)} />}
            </Row>
          </>}
        </View>
        <View ref={box} style={{ flex: 1, gap: 4 }}>
          {got === null ? <Txt style={styles.about}>Loading…</Txt>
            : typeof got === 'string' ? <><Txt accessibilityRole="alert" style={styles.say}>{got}</Txt><Row><Btn label="Try again" onPress={() => retry(t => t + 1)} /></Row></>
            : !got.rows.length ? <Txt style={styles.about}>{empty}</Txt>
            : fit(got.rows, n).map(line)}
        </View>
      </View>
    </Shell>
  );
}

const styles = StyleSheet.create({
  row: { height: ROW_H, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 8, borderRadius: 4 },
  me: { backgroundColor: C.chalk },
  ink: { color: C.ink },
  place: { width: 88, fontFamily: FONT.bold, fontSize: 14, lineHeight: 18, color: C.chalk, fontVariant: ['tabular-nums'] },
  who: { flex: 1, minWidth: 0 },
  name: { fontFamily: FONT.bold, fontSize: 15, lineHeight: 19, color: C.chalk },
  pid: { fontFamily: FONT.bold, fontSize: 11, lineHeight: 14, color: C.chalk, opacity: 0.7, fontVariant: ['tabular-nums'] },
  tier: { alignItems: 'flex-end' },
  score: { fontFamily: FONT.display, fontSize: 20, lineHeight: 24, color: C.chalk, fontVariant: ['tabular-nums'] },
  about: { fontFamily: FONT.bold, fontSize: 14, lineHeight: 18, color: C.chalk },
  self: { fontFamily: FONT.bold, fontSize: 13, lineHeight: 17, color: C.gold },
  say: { fontFamily: FONT.bold, fontSize: 13, lineHeight: 17, color: C.warn },
});
