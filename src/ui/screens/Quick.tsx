// Find a match (#255; the quick queue): the search for another player (src/online/queue.ts) with its clock. From AI_OFFER_MS an unrated
// match against the AI is offered while the search goes on; a player found before it starts takes its place.
// ranked = the ranked queue of that game (8 #256, 9 #264): the same search, by rating, and the season it counts in; pick
// = search the other game's ranked queue.
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { update } from '../../clip';
import { useQueue } from '../../online/device';
import { seasonOf } from '../../online/rating';
import { C, FONT } from '../../theme';
import { Act } from '../acts';
import { Btn } from '../Btn';
import { Cta, Row, Shell, useFrame } from '../shell';
import { Txt, TYPE } from '../slab';

// live = play the live match found, by its code; ai = play the unrated AI match.
export function Quick({ back, live, ai, ranked = 0, pick }: { back: () => void; live: (code: string) => void; ai: () => void; ranked?: 0 | 8 | 9; pick?: (game: 8 | 9) => void }) {
  const { q, ai: take } = useQueue(ranked), { side, pad } = useFrame();
  useEffect(() => { if (q.phase === 'match') live(q.match); else if (q.phase === 'ai') ai(); }, [q.phase]);
  const s = Math.floor((Date.now() - q.since) / 1000), clock = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  return (
    <Shell title={ranked ? 'Ranked' : 'Find a match'} back={back}>
      <View style={[styles.body, { paddingHorizontal: side, paddingBottom: Math.max(pad.bottom, 16) }]}>
        {!!ranked && pick && <Row gap={6}>{([8, 9] as const).map(g => <Btn key={g} label={`${g}-ball`} on={ranked === g} onPress={() => pick(g)} />)}</Row>}
        {/* A refusal (out of date, no unlock) shows alone: the searching line would contradict it. */}
        {q.say ? <Txt accessibilityRole="alert" style={styles.say}>{q.say}</Txt> : <>
          <Txt accessibilityRole="header" style={TYPE.title}>Finding a player…</Txt>
          <Txt style={styles.line}>{`${clock} · ${ranked || 8}-ball, race to 1. Players near your ${ranked ? 'rating' : 'level'} first, then anyone.`}</Txt>
          {!!ranked && <Txt style={styles.line}>{`Season ${seasonOf(Date.now())} · rated, equal cues. A pair is rated once a day in each game.`}</Txt>}
        </>}
        {/* Out of date: the update is the way back online, so it leads and the AI match is the lesser choice. */}
        {q.error === 'version' ? <>
          <Cta label="Update Runout" onPress={update} />
          <Act label="Play AI now · unrated" name="Play the AI now, unrated" onPress={take} />
        </> : (q.offer || q.stop) && <>
          {!q.stop && <Txt style={styles.line}>The search goes on until the AI match starts.</Txt>}
          <Cta label={q.phase === 'leaving' ? 'Starting…' : 'Play AI now · unrated'} name="Play the AI now, unrated" off={q.phase === 'leaving'} onPress={take} />
        </>}
      </View>
    </Shell>
  );
}

const styles = StyleSheet.create({
  body: { flex: 1, gap: 14, justifyContent: 'center', maxWidth: 560 },
  line: { fontFamily: FONT.bold, fontSize: 15, lineHeight: 20, color: C.chalk },
  say: { fontFamily: FONT.bold, fontSize: 15, lineHeight: 20, color: C.warn },
});
