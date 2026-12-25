// Friend cups (#262), from the Online hub: the player's cups (open ones to join, ones on to play), a new cup (3 to 7
// friends, the format) and a cup: open, who is in, with Start for the host; on or over, the bracket the server keeps
// (src/online/cup.ts, drawn as the AI cup's: Tournament.tsx Draw) beside the card with the player's match to play. A
// match plays on the Live screen (play), paid times its round's stakes; the prize of the player's finish place is paid
// once per cup, here, as soon as that place is known. The list is asked again every 30 s while the app is in front:
// each read also moves the cups on (walkovers). Every view fits 640 x 360 and 360 x 640 without scrolling, but for the
// friends to pick and a long list of cups (Scroll).
import { useEffect, useRef, useState } from 'react';
import { AppState, StyleSheet, View } from 'react-native';
import { friendsCall, cupsCall, pushOn } from '../../online/device';
import { CUP_MAX, CUP_MIN, type CupMake, type CupView, type Me } from '../../online/protocol';
import { cupPrize, cupStakes, finish, roundAt, sideOf } from '../../online/cup';
import type { CupAct, Friend } from '../../online/friends';
import { payCup } from '../../progress';
import { roundTitle, rounds } from '../../tournament/bracket';
import { Btn } from '../Btn';
import { C, CREAM, DARK, FONT, MODE } from '../../theme';
import { Cta, Scroll, Shell, useBox, useFrame, usePanel } from '../shell';
import { Chip, num, Slab, Txt } from '../slab';
import { Draw } from './Tournament';

// The rules of a cup in words: "8-ball · best of 3 · call the 8 · turn by turn".
const told = (c: Pick<CupMake, 'game' | 'best' | 'callAll' | 'async'>) => [`${c.game}-ball`, `best of ${c.best}`, ...(c.game === 8 ? [c.callAll ? 'call every shot' : 'call the 8'] : []), ...(c.async ? ['turn by turn'] : [])].join(' · ');
const hostOf = (c: CupView) => c.entrants.find(e => e.pid === c.host)?.name ?? 'A friend';
// How far the player got in a cup on or over, and its prize once that is known.
function placeOf(c: CupView, pid: string) {
  const seat = c.entrants.findIndex(e => e.pid === pid);
  if (!c.size || !c.res || seat < 0) return null;
  const f = finish(c.size, c.res, seat), champ = f.reached === rounds(c.size), out = c.res.findIndex((r, m) => r && sideOf(c.size!, c.res!, m).indexOf(seat) === 1 - r.w);
  return { ...f, prize: cupPrize(c.size, c.best, f.won, f.reached), said: champ ? 'Champion' : out >= 0 ? `Out in the ${roundTitle(c.size, roundAt(c.size, out)).toLowerCase()}` : '' };
}

export function Cups({ me, back, play }: { me: Me; back: () => void; play: (match: string, stakes: number) => void }) {
  const [list, setList] = useState<CupView[] | null>(null), [say, setSay] = useState(''), [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(''), [making, setMaking] = useState(false), [paid, setPaid] = useState<Record<string, string>>({});
  const acting = useRef(false), had = useRef(false); // had: a list came (the poll's own closure keeps the first render's list)
  const call = async (act?: CupAct) => {
    if (act) { if (acting.current) return; acting.current = true; setBusy(true); setSay(''); } else if (acting.current) return; // a poll never overlaps an action
    const r = await cupsCall(act);
    if (act) { acting.current = false; setBusy(false); }
    // A failed poll says so only while there is no list; a refused action reads the list again (a cup gone goes now).
    if (typeof r === 'string') { if (act || !had.current) setSay(r); if (act) call(); return; }
    if (!act && !had.current) setSay(''); // the first list after a failed one
    had.current = true;
    setList(r.cups);
    if (r.cup) { setMaking(false); setOpen(r.cup); }
    if (act && 'leave' in act) setOpen('');
  };
  useEffect(() => {
    let t: ReturnType<typeof setInterval> | undefined;
    const poll = (a?: string | null) => { clearInterval(t); t = undefined; if (a === 'active') { call(); t = setInterval(call, 30000); } };
    poll(AppState.currentState);
    const sub = AppState.addEventListener('change', poll);
    return () => { clearInterval(t); sub.remove(); };
  }, []);
  // A place known is paid once (progress.ts payCup marks the cup in the same save); a failed save is tried at the next list.
  useEffect(() => {
    for (const c of list ?? []) {
      const p = placeOf(c, me.pid);
      if (!p?.done || !p.prize.xp) continue;
      const g = payCup(c.cup, p.prize);
      if (g?.saved) setPaid(was => ({ ...was, [c.cup]: `Prize: ${num(p.prize.xp)} XP, ${num(p.prize.coins)} coins.` }));
    }
  }, [list]);

  if (making) return <Make busy={busy} say={say} back={() => { setMaking(false); setSay(''); }} send={make => { pushOn(); call({ make }); }} />;
  const cup = list?.find(c => c.cup === open);
  if (cup) return <One c={cup} me={me} busy={busy} say={say} paid={paid[cup.cup]} back={() => { setOpen(''); setSay(''); }} act={call} play={play} />;
  return <All list={list} me={me} busy={busy} say={say} back={back} pick={c => { setOpen(c); setSay(''); }} make={() => { setMaking(true); setSay(''); }} act={call} />;
}

// The player's cups, the newest first: each one's host, rules and state, Open, or Join and No for an invite.
function All({ list, me, busy, say, back, pick, make, act }: { list: CupView[] | null; me: Me; busy: boolean; say: string; back: () => void; pick: (c: string) => void; make: () => void; act: (a: CupAct) => void }) {
  const { land, side, pad } = useFrame(), panelW = usePanel();
  const state = (c: CupView) => {
    const p = placeOf(c, me.pid), mine = c.entrants.find(e => e.pid === me.pid);
    return c.state === 'open' ? `${c.entrants.filter(e => e.in).length} of ${c.entrants.length} in${mine?.in ? '' : ' · you are invited'}` : c.play ? 'Your match is ready' : p?.said || (c.state === 'over' ? 'Over' : 'On');
  };
  return (
    <Shell title="Friend cups" back={back}>
      <View style={[styles.body, { flexDirection: land ? 'row' : 'column', paddingHorizontal: side, paddingBottom: Math.max(pad.bottom, 16) }]}>
        <Scroll style={{ flex: 1 }}>
          {list === null ? <Txt style={styles.line}>{say || 'Loading…'}</Txt> : !list.length ? <Txt style={styles.line}>No cups yet. Start one with 3 to 7 friends.</Txt>
            : <View style={{ gap: 6 }}>{list.map(c => {
              const invited = c.state === 'open' && !c.entrants.find(e => e.pid === me.pid)?.in;
              return (
                <View key={c.cup} style={styles.row}>
                  <View accessible style={styles.grow}>
                    <Txt numberOfLines={2} style={styles.name}>{`${c.host === me.pid ? 'Your' : `${hostOf(c)}'s`} cup · ${state(c)}`}</Txt>
                    <Txt numberOfLines={2} style={styles.label}>{told(c)}</Txt>
                  </View>
                  {invited ? <>
                    <Btn label="Join" name={`Join ${hostOf(c)}'s cup: ${told(c)}`} off={busy} onPress={() => { if (c.async) pushOn(); act({ accept: c.cup }); }} />
                    <Btn label="No" name={`Turn down ${hostOf(c)}'s cup`} off={busy} onPress={() => act({ decline: c.cup })} />
                  </> : <Btn label="Open" name={`Open ${c.host === me.pid ? 'your' : `${hostOf(c)}'s`} cup`} onPress={() => pick(c.cup)} />}
                </View>
              );
            })}</View>}
        </Scroll>
        <View style={[{ gap: 8, justifyContent: 'flex-end' }, land && { width: panelW }]}>
          {!!say && list !== null && <Txt accessibilityRole="alert" style={styles.say}>{say}</Txt>}
          <Txt style={styles.label}>A bracket of 4 or 8 with your friends, everyone on equal cues. The rounds pay more, and the top places win a prize.</Txt>
          <Cta label="New cup" onPress={make} />
        </View>
      </View>
    </Shell>
  );
}

// A new cup: the format on one side, the friends to ask (3 to 7) on the other, and Send.
function Make({ busy, say, back, send }: { busy: boolean; say: string; back: () => void; send: (m: CupMake) => void }) {
  const { land, side, pad, width, fs } = useFrame();
  const [friends, setFriends] = useState<Friend[] | null>(null), [why, setWhy] = useState(''), [to, setTo] = useState<string[]>([]);
  const [rules, setRules] = useState<Omit<CupMake, 'to'>>({ game: 8, best: 3, callAll: false, async: false });
  useEffect(() => { friendsCall().then(r => { if (typeof r === 'string') setWhy(r); else setFriends(r); }); }, []);
  const pick = (opts: [string, Partial<CupMake>][], off = false) => (
    <View accessibilityRole="radiogroup" style={styles.row}>
      {opts.map(([label, r]) => <Btn key={label} label={label} on={!off && Object.entries(r).every(([k, v]) => rules[k as keyof typeof rules] === v)} off={busy || off} onPress={() => setRules({ ...rules, ...r })} />)}
    </View>
  );
  const ok = to.length >= CUP_MIN - 1 && to.length <= CUP_MAX - 1;
  return (
    <Shell title="New cup" back={back}>
      <View style={[styles.body, { flexDirection: land ? 'row' : 'column', paddingHorizontal: side, paddingBottom: Math.max(pad.bottom, 16) }]}>
        <View style={[{ gap: 6 }, land && { width: 300 }]}>
          <View style={land ? styles.row : { gap: 6 }}>
            {pick([['8-ball', { game: 8 }], ['9-ball', { game: 9 }]])}
            {pick([['Live', { async: false }], ['Turn by turn', { async: true }]])}
          </View>
          {pick([['Best of 1', { best: 1 }], ['3', { best: 3 }], ['5', { best: 5 }]])}
          {pick([['Call every shot', { callAll: true }], ['The 8', { callAll: false }]], rules.game === 9)}{/* 9-ball has no called shots: the row stays, dimmed, so its tap moves no key */}
          {/* one line's room, or two where the longer needs them; a refusal takes its place
              shortcut: 365 is where the web build wraps it, a phone's text may wrap elsewhere: measure on a device when the Invite key moves there */}
          <View style={{ minHeight: 16 * fs * ((land ? 300 : width - 2 * side) < 365 * fs ? 2 : 1) }}>{say ? <Txt accessibilityRole="alert" style={styles.say}>{say}</Txt> : <Txt style={styles.label}>{rules.async ? 'A day for each turn.' : 'A match is lost by a player who does not come within 15 minutes.'}</Txt>}</View>
          <Cta label={busy ? 'Sending…' : `Invite ${to.length || ''} friends`.replace('  ', ' ')} name={`Invite ${to.length} friends to a cup: ${told(rules)}`} off={busy || !ok} onPress={() => send({ ...rules, to })} />
        </View>
        <Scroll style={{ flex: 1 }}>
          <Txt accessibilityRole="header" style={styles.label}>{`Pick 3 to 7 friends · ${to.length} picked`}</Txt>
          {friends === null ? <Txt accessibilityRole={why ? 'alert' : undefined} style={why ? styles.say : styles.line}>{why || 'Loading…'}</Txt> : friends.length < CUP_MIN - 1 ? <Txt style={styles.line}>A cup needs 3 friends. Add them on Friends.</Txt>
            : <View style={{ gap: 6 }}>{friends.map(f => {
              const on = to.includes(f.pid);
              return (
                <View key={f.pid} style={styles.row}>
                  <Txt numberOfLines={1} style={[styles.name, styles.grow]}>{f.name}</Txt>
                  <Btn label={on ? 'In' : 'Add'} name={`${f.name}${on ? ', invited' : ''}`} on={on} off={busy || (!on && to.length >= CUP_MAX - 1)} onPress={() => setTo(on ? to.filter(p => p !== f.pid) : [...to, f.pid])} />
                </View>
              );
            })}</View>}
        </Scroll>
      </View>
    </Shell>
  );
}

// One cup. Open: who is in, Start for the host (4 in or more), Join for an invite, Leave. On or over: the bracket, and the
// card with the player's match (Play, times its round's stakes), the wait for it, or the place and prize.
function One({ c, me, busy, say, paid, back, act, play }: { c: CupView; me: Me; busy: boolean; say: string; paid?: string; back: () => void; act: (a: CupAct) => void; play: (match: string, stakes: number) => void }) {
  const { land, side, pad, width, fs } = useFrame(), panelW = usePanel(), [h, setH] = useState(0), box = useBox(setH), [sure, setSure] = useState(false);
  const mine = c.entrants.find(e => e.pid === me.pid), host = c.host === me.pid, title = host ? 'Your cup' : `${hostOf(c)}'s cup`;
  // a box as wide as its longest label, so the first tap does not resize the key beside it
  // shortcut: 70 and 43 are the labels' widths in the web build, measure on a device when a phone's key still changes size
  const leave = <View style={{ minWidth: 20 + (host && c.state === 'open' ? 70 : 43) * fs }}><Btn label={sure ? 'Leave?' : host && c.state === 'open' ? 'Cancel cup' : 'Leave'} name={sure ? 'Press again to leave' : 'Leave the cup'} off={busy} onPress={() => { if (!sure) return setSure(true); setSure(false); act({ leave: c.cup }); }} /></View>;
  const body = [styles.body, { flexDirection: land ? 'row' as const : 'column' as const, paddingHorizontal: side, paddingBottom: Math.max(pad.bottom, 16) }];
  if (c.state === 'open' || !c.size || !c.res) {
    const n = c.entrants.filter(e => e.in).length;
    return (
      <Shell title={title} back={back}>
        <View style={body}>
          <View style={[styles.grow, { gap: 2 }]}>
            <Txt style={styles.label}>{`${told(c)} · ${n} of ${c.entrants.length} in`}</Txt>
            {c.entrants.map(e => <View key={e.pid} style={styles.who} accessible accessibilityLabel={`${e.name}, ${e.in ? 'in' : 'invited'}`}>
              <View style={[styles.dot, { backgroundColor: e.in ? MODE.cues[0] : C.chalk + '40' }]} /><Txt numberOfLines={1} style={styles.name}>{e.name}</Txt>
            </View>)}
          </View>
          <View style={[{ gap: 8, justifyContent: 'flex-end' }, land && { width: panelW }]}>
            {!!say && <Txt accessibilityRole="alert" style={styles.say}>{say}</Txt>}
            <Txt style={styles.label}>{host ? 'Start with 4 or more in: those not in by then are left out. Invites last a day.' : mine?.in ? 'The host starts the cup.' : 'Join to play.'}</Txt>
            <View style={styles.row}>
              {mine?.in && leave}
              <View style={styles.grow}>{host ? <Cta label={busy ? 'Starting…' : 'Start'} off={busy || n < CUP_MIN} onPress={() => act({ start: c.cup })} />
                : !mine?.in && <Cta label="Join" off={busy} onPress={() => { if (c.async) pushOn(); act({ accept: c.cup }); }} />}</View>
            </View>
          </View>
        </View>
      </Shell>
    );
  }
  const { size, res } = c, seat = c.entrants.indexOf(mine!), place = placeOf(c, me.pid);
  // the rows as tall as the box lets eight (or four) players stand, round names and gaps counted
  const row = Math.max(20, Math.min(34, Math.floor(((h - 24) / (size / 2) - 10) / 2)));
  const areaW = land ? width - 2 * side - panelW - 16 : width - 2 * side, now = c.play;
  const slot = (m: number, s: number, i: number) => {
    const e = c.entrants[i], r = res[m], you = i === seat, lost = !!r && r.w !== s, next = now?.slot === m;
    if (!e) return <View style={[styles.slot, styles.bye, { height: row }]} accessible accessibilityLabel="Bye"><Txt style={[styles.slotName, { opacity: 0.6 }]}>Bye</Txt></View>;
    return (
      <View accessible accessibilityLabel={`${e.name}${r && !r.bye ? (lost ? ', lost' : r.wo ? ', won by walkover' : ', won') : ''}${next && !you ? ', your next opponent' : ''}`}
        style={[styles.slot, { height: row, backgroundColor: you ? CREAM[0] : next ? MODE.tour[0] : '#EEF2EA14', opacity: lost ? 0.6 : 1 }]}>
        <Txt numberOfLines={1} style={[styles.slotName, { color: you ? C.ink : C.chalk, flex: 1 }]}>{e.name}</Txt>
        {r && !r.bye && !lost && <Txt style={[styles.slotName, { color: you ? C.ink : C.chalk }]}>{r.wo ? 'W/O' : 'W'}</Txt>}
      </View>
    );
  };
  const foe = now && c.entrants[sideOf(size, res, now.slot).find(i => i !== seat)!];
  return (
    <Shell title={title} back={back}>
      <View style={body}>
        <View ref={box} style={styles.grow}>
          {h > 0 && <Draw size={size} w={areaW} row={row} of={m => sideOf(size, res, m)} slot={slot}
            lit={m => { const r = res[m]; return !!r && sideOf(size, res, m)[r.w] === seat; }} />}
        </View>
        <Slab paint={DARK} style={land ? { width: panelW } : undefined} face={styles.card}>
          <View style={styles.row}>
            <Txt numberOfLines={2} style={[styles.label, styles.grow]}>{told(c)}</Txt>
            {now && <Chip name={`This round pays times ${cupStakes(size, now.slot)}`}>{`Pays ×${cupStakes(size, now.slot)}`}</Chip>}
          </View>
          {now && foe ? <>
            <Txt accessibilityRole="header" numberOfLines={1} style={styles.big}>{`vs ${foe.name}`}</Txt>
            <Txt style={styles.label}>{`${roundTitle(size, roundAt(size, now.slot))}. ${c.async ? 'A day for each turn.' : 'Come within 15 minutes, or it is lost.'}`}</Txt>
          </> : <>
            <Txt accessibilityRole="header" numberOfLines={2} style={styles.big}>{place?.said || (c.state === 'over' ? 'Over' : 'Waiting')}</Txt>
            <Txt style={styles.label}>{place?.done ? paid ?? (place.prize.xp ? `Prize: ${num(place.prize.xp)} XP, ${num(place.prize.coins)} coins.` : 'No prize: a match must be won.') : 'Your next match starts once its other player is known.'}</Txt>
          </>}
          {!!say && <Txt accessibilityRole="alert" style={styles.say}>{say}</Txt>}
          <View style={styles.row}>
            {c.state === 'on' && !place?.done && leave}
            {now && <View style={styles.grow}><Cta label="Play" name={`Play ${foe?.name}`} onPress={() => play(now.match, cupStakes(size, now.slot))} /></View>}
          </View>
        </Slab>
      </View>
    </Shell>
  );
}

const styles = StyleSheet.create({
  body: { flex: 1, gap: 16, paddingTop: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 40 },
  grow: { flex: 1, minWidth: 0 },
  who: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 22 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  name: { flexShrink: 1, fontFamily: FONT.bold, fontSize: 15, lineHeight: 19, color: C.chalk },
  label: { fontFamily: FONT.bold, fontSize: 12, lineHeight: 16, color: C.chalk, opacity: 0.7 },
  line: { fontFamily: FONT.bold, fontSize: 15, lineHeight: 20, color: C.chalk },
  say: { fontFamily: FONT.bold, fontSize: 13, lineHeight: 17, color: C.warn },
  big: { fontFamily: FONT.display, fontSize: 22, lineHeight: 26, color: C.chalk },
  card: { padding: 12, gap: 6 },
  slot: { borderRadius: 3, paddingHorizontal: 7, flexDirection: 'row', alignItems: 'center', gap: 4 },
  bye: { backgroundColor: '#EEF2EA0A', borderWidth: 1, borderStyle: 'dashed', borderColor: '#EEF2EA26' },
  slotName: { fontFamily: FONT.bold, fontSize: 13, lineHeight: 15, color: C.chalk },
});
