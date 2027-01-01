// A live match against a friend (#249), by its code: a card while the friend is not in yet, then the table. Leaving
// before the friend comes takes the invite back (a taken one stays: the friend can still play it). A rematch both
// players asked for is a new match: its code takes this one's place (again = it is a ranked match's, or its rematch's:
// unrated, #256).
// shortcut: a live match left once it began cannot be picked up again from the menus (a turn-by-turn one can, from the
// Games list on Friends, #254); list the live ones there too if players ask. An app killed in one goes back to it (App.tsx).
// stakes = a friend cup's match (#262): its round's pay, and no rematch (the cup screen leads on).
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { update } from '../../clip';
import { Game } from '../../game/GameScreen';
import { invitesCall, useNet } from '../../online/device';
import { waited } from '../../online/match';
import type { Settings } from '../../settings/settings';
import { C, FONT } from '../../theme';
import { Cta, Shell, useFrame } from '../shell';
import { Txt, TYPE } from '../slab';

type Props = { code: string; friend: boolean; again?: boolean; stakes?: number; set: Settings; change: (p: Partial<Settings>) => void; onQuit: () => void };
export function Live(p: Props) {
  const [[code, again], setCode] = useState<[string, boolean]>([p.code, !!p.again]);
  return <Match key={code} {...p} code={code} again={again} onNext={(c, r) => setCode([c, r])} />;
}
function Match({ code, friend, again, stakes, set, change, onQuit, onNext }: Props & { again: boolean; onNext: (code: string, again: boolean) => void }) {
  const live = useNet(code, { friend, again, stakes }), { side, pad } = useFrame();
  useEffect(() => { if (live.net.next) onNext(live.net.next, again || !!live.net.ranked); }, [live.net.next]);
  if (live.net.seat >= 0) return <Game net={live} friend={friend} again={again} stakes={stakes} set={set} change={change} onQuit={onQuit} />;
  const leave = stakes === undefined ? () => { invitesCall(code); onQuit(); } : onQuit; // not after the answer: on a dead network it takes 15 s. A cup match has no invite to take back
  return (
    <Shell title="Live match" back={leave}>
      <View style={[styles.body, { paddingHorizontal: side, paddingBottom: Math.max(pad.bottom, 16) }]}>
        {/* A friend cup's walkover (#262): the opponent never came, so the one waiting won. Else an error (the invite gone,
            the server down) shows alone: the waiting line would contradict it. */}
        {live.net.end?.why === 'walkover' ? <>
          <Txt accessibilityRole="header" style={TYPE.title}>You won</Txt>
          <Txt style={styles.line}>Your opponent did not come within 15 minutes. The cup moves on.</Txt>
        </> : live.net.say ? <Txt accessibilityRole="alert" style={styles.say}>{live.net.say}</Txt> : <>
          <Txt accessibilityRole="header" style={TYPE.title}>Waiting for your opponent…</Txt>
          <Txt style={styles.line}>{waited(live.net, friend, Date.now()) ? 'They may not come. Leave and find another player.' : 'The match starts when you are both in.'}</Txt>
        </>}
        {live.net.error === 'version' && <Cta label="Update Runout" onPress={update} />}
        {live.net.end ? <Cta label="Back" onPress={onQuit} /> : <Cta label="Leave" name={stakes === undefined ? 'Leave and take the invite back' : undefined} onPress={leave} />}
      </View>
    </Shell>
  );
}

const styles = StyleSheet.create({
  body: { flex: 1, gap: 14, justifyContent: 'center', maxWidth: 560 },
  line: { fontFamily: FONT.bold, fontSize: 15, lineHeight: 20, color: C.chalk },
  say: { fontFamily: FONT.bold, fontSize: 15, lineHeight: 20, color: C.warn },
});
