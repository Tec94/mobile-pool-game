// A live match against a friend (#249), by its code: a card while the friend is not in yet, then the table. Leaving
// before the friend comes takes the invite back (a taken one stays: the friend can still play it). A rematch both
// players asked for is a new match: its code takes this one's place (again = it is a ranked match's, or its rematch's:
// unrated, #256).
// shortcut: a live match left once it began cannot be picked up again from the menus (a turn-by-turn one can, from the
// Games list on Friends, #254); list the live ones there too if players ask.
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { update } from '../../clip';
import { Game } from '../../game/GameScreen';
import { invitesCall, useNet } from '../../online/device';
import type { Settings } from '../../settings/settings';
import { C, FONT } from '../../theme';
import { Cta, Shell, useFrame } from '../shell';
import { Txt, TYPE } from '../slab';

type Props = { code: string; friend: boolean; set: Settings; change: (p: Partial<Settings>) => void; onQuit: () => void };
export function Live(p: Props) {
  const [[code, again], setCode] = useState<[string, boolean]>([p.code, false]);
  return <Match key={code} {...p} code={code} again={again} onNext={(c, r) => setCode([c, r])} />;
}
function Match({ code, friend, again, set, change, onQuit, onNext }: Props & { again: boolean; onNext: (code: string, again: boolean) => void }) {
  const live = useNet(code), { side, pad } = useFrame();
  useEffect(() => { if (live.net.next) onNext(live.net.next, again || !!live.net.ranked); }, [live.net.next]);
  if (live.net.seat >= 0) return <Game net={live} friend={friend} again={again} set={set} change={change} onQuit={onQuit} />;
  const leave = () => { invitesCall(code).finally(onQuit); };
  return (
    <Shell title="Live match" back={leave}>
      <View style={[styles.body, { paddingHorizontal: side, paddingBottom: Math.max(pad.bottom, 16) }]}>
        {/* An error (the invite gone, the server down) shows alone: the waiting line would contradict it. */}
        {live.net.say ? <Txt accessibilityRole="alert" style={styles.say}>{live.net.say}</Txt> : <>
          <Txt accessibilityRole="header" style={TYPE.title}>Waiting for your opponent…</Txt>
          <Txt style={styles.line}>The match starts when you are both in.</Txt>
        </>}
        {live.net.error === 'version' && <Cta label="Update Runout" onPress={update} />}
        <Cta label="Leave" name="Leave and take the invite back" onPress={leave} />
      </View>
    </Shell>
  );
}

const styles = StyleSheet.create({
  body: { flex: 1, gap: 14, justifyContent: 'center', maxWidth: 560 },
  line: { fontFamily: FONT.bold, fontSize: 15, lineHeight: 20, color: C.chalk },
  say: { fontFamily: FONT.bold, fontSize: 15, lineHeight: 20, color: C.warn },
});
