import * as Haptics from 'expo-haptics';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { PENCIL_AT } from '../../learn/lessons';
import { cueStash, keep, levelUpCue, noticeSeen, profile, stash, unlockByPieces } from '../../progress';
import { cueCard, CUES, type CueId, type CueInfo, FAMILIES, cueRack, specs, type Stat, STATS } from '../../progress/cues';
import { MIGRATION } from '../../progress/economy';
import { cueLevel, cueStats, nextLevel, piecesOf, tricksOf, unlockPieces } from '../../progress/levels';
import { buy, FEATS, featCount, type FeatId, featName, type Profile, select } from '../../progress/profile';
import { C, CREAM, DARK, FONT } from '../../theme';
import { CueArt } from '../CuePicture';
import type { Props } from '../Menus';
import { Piece } from '../loot/icons';
import { Panel, Shell, Split, useFrame, usePanel } from '../shell';
import { Blocks, feel, Hatch, Slab, Txt, TYPE } from '../slab';

const H = 150, ART = 100, PIC = 48; // a card: the picture above ART, the name at ART..ART + 17, the foot on the last 24 pt of the face; PIC = the panel's picture, tall enough for what hangs off a cue
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
const SYNC = 'Syncing your cues: level-ups wait for the cloud save.';

// The cue rack: cream = owned, dark = not, each with its footer (in use, stats, or what gets it). The panel shows the
// chosen cue: its trick, its stats as blocks against the top of 10 (the points of its levels in chalk), its level and
// pieces, its trick milestones (earned or to come), and the one button. The trick text has the numbers of its level. Advanced swaps the trick text for the real numbers and fine print; upgrading never hides behind it.
// shortcut: pass and play stays on House Cue stats, so the pick only counts once a mode with own cues lands.
export function Cues({ go, done }: Pick<Props, 'go'> & { done: string[] }) {
  const [p, setP] = useState(profile), [s, setS] = useState(cueStash), [up, setUp] = useState(() => cueRack(p.owned).indexOf(p.cue)), [adv, setAdv] = useState(false), [unsaved, setUnsaved] = useState(false);
  const [said] = useState(() => stash().notice); // the move's notice (a stat came out lower), said on this visit only
  useEffect(() => { if (said) noticeSeen(); }, [said]);
  const { land, side, width, height } = useFrame(), panel = usePanel(true), left = land ? width - 2 * side - panel - 16 : width - 2 * side;
  const n = Math.max(1, Math.floor((left - 4) / (86 + 8))), cw = Math.floor((left - 8 - 8 * (n - 1)) / n); // 4 pt each side for the chosen outline
  // A change not saved is not made: the coins, the cue, the levels and the pieces stay as on disk, and the panel says so.
  const put = (next: Profile) => { if (next === p) return false; const ok = keep(next); setUnsaved(!ok); if (ok) setP(next); return ok; };
  const both = (ok: boolean) => { setUnsaved(!ok); setP(profile()); setS(cueStash()); if (ok) feel(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)); };
  const foot = (id: CueId) => {
    const c: CueInfo = CUES[id], f = c.feat as FeatId | undefined, st = cueStats(p, s, id, true);
    if (p.cue === id) return 'In use';
    if (p.owned.includes(id)) return `${st.power}·${st.spin}·${st.aim}`;
    if (c.price !== undefined) return c.price.toLocaleString('en-US');
    if (f) return `${featCount(p, f, s)}/${FEATS[f].count}`;
    if (c.level) return `Level ${c.level}`;
    return id === 'surveyor' ? `${done.length}/${PENCIL_AT} lessons` : 'Locked';
  };
  const rack = cueRack(p.owned), id = rack[up], owned = p.owned.includes(id), lv = owned ? cueLevel(s, id) : 1, c: CueInfo = cueCard(id, lv), use = p.cue === id;
  // What gets a cue not yet owned: the first of it names the locked button.
  const f = c.feat as FeatId | undefined, need = owned ? [] : [
    f && `${featName(f)} ${featCount(p, f, s)}/${FEATS[f].count}`, c.level && `Reach level ${c.level}`, c.get && (id === 'surveyor' ? `${done.length}/${PENCIL_AT} lessons` : c.get),
  ].filter((x): x is string => !!x).slice(0, 2), fits = !!need[0] && need[0].length <= 20; // a longer need would not fit the button
  // The pieces it can spend (its own and wild), and what the next level costs (null at 10) or what unlocks it.
  const have = piecesOf(p, s, id), next = owned ? nextLevel(s, id) : null, can = !!next && have >= next.pieces, opens = !owned && have >= unlockPieces(id);
  // The one button: in use, its next level once it has the pieces (Use comes first on a cue not in use); not owned, an
  // unlock by pieces once there are enough; else Use, Buy or what gets it, as before. A waiting stash (progress.ts boot)
  // holds the first two off until the cloud save meets it, and they are named by the sync line.
  const cta = use && can ? { label: `Level up · ${next!.coins.toLocaleString('en-US')}`, name: s.wait ? SYNC : p.coins < next!.coins ? `Level ${cueLevel(s, id) + 1} costs ${next!.coins} coins, ${next!.coins - p.coins} more than you have` : `Level up ${c.name} for ${next!.pieces} pieces and ${next!.coins} coins`,
      off: s.wait || p.coins < next!.coins, slim: s.wait || p.coins < next!.coins, onPress: () => both(levelUpCue(id)) }
    : opens ? { label: `Unlock ${have}/${unlockPieces(id)}`, name: s.wait ? SYNC : `Unlock ${c.name} for ${unlockPieces(id)} pieces`, off: s.wait, slim: s.wait, onPress: () => both(unlockByPieces(id)) }
    : owned ? { label: use ? 'In use' : 'Use', name: use ? `${c.name}, in use` : `Use ${c.name}`, off: use, slim: use, onPress: () => put(select(p, id)) }
    : c.price !== undefined ? { label: p.coins < c.price ? `${c.price.toLocaleString('en-US')} · ${(c.price - p.coins).toLocaleString('en-US')} short` : `Buy ${c.price.toLocaleString('en-US')}`, name: p.coins < c.price ? `${c.name} costs ${c.price} coins, ${c.price - p.coins} more than you have` : `Buy ${c.name} for ${c.price} coins`, off: p.coins < c.price, slim: p.coins < c.price, quiet: true,
      onPress: () => { if (put(buy(p, id))) feel(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)); } }
    : { label: fits ? need[0] : 'Locked', slim: true, name: `${c.name}, locked${need[0] ? `: ${need[0]}` : ''}`, off: true, onPress: () => {} };
  const rest = c.price === undefined && fits ? need.slice(1) : need; // what the button does not already say
  const family = FAMILIES.find(x => x[0] === c.family)![1], st = cueStats(p, s, id, true);
  const barW = Math.max(60, Math.min(170, panel - 24 - 44 - 23 - 16));
  // The trick milestones, never on the Advanced face (its text needs the room): in portrait the foot lists them all; in
  // landscape it has room for one, the next to come, else the last earned.
  const miles = tricksOf(id, lv), one = miles.find(m => !m.earned) ?? miles.at(-1), shown = adv ? [] : !land ? miles : one ? [one] : [];
  return (
    <Shell title="Cues" back={() => go('home')} extra={<Txt style={styles.count}>{`${p.owned.length} / ${rack.length}`}</Txt>}>
      <Split wide at={Math.floor(up / n) * (H + 13)} panel={
        <Panel key={id} head={<>
          <Txt numberOfLines={1} style={styles.head}>{c.name}</Txt>
          <Txt numberOfLines={1} style={[TYPE.small, styles.family]}>{family}</Txt>
          <View style={{ flex: 1 }} />
          <Pressable onPress={() => setAdv(!adv)} accessibilityRole="switch" accessibilityState={{ checked: adv }} accessibilityLabel="Advanced stats" hitSlop={10}
            style={[styles.adv, adv && styles.advOn]}>
            <Txt style={[styles.advText, adv && { color: C.ink }]}>Advanced</Txt>
          </Pressable>
        </>} cta={cta}
          picture={land || height < 700 ? undefined : pw => <CueArt id={id} w={Math.round(pw)} h={PIC} whole />}
          foot={<View style={{ gap: 7 }}>
            {unsaved && <Txt accessibilityRole="alert" style={[TYPE.small, styles.bold]}>Not saved, so nothing changed.</Txt>}
            {s.wait && (owned || opens) && <Txt style={[TYPE.small, styles.bold]}>{SYNC}</Txt>}
            {said && <Txt accessibilityRole="alert" style={[TYPE.small, { color: C.gold }]}>{MIGRATION.notice}</Txt>}
            {rest.length > 0 && <Txt style={[TYPE.small, styles.bold, { color: C.gold }]}>{rest.join(' · ')}</Txt>}
            <View style={{ gap: 3 }}>
              {STATS.map(k => <StatRow key={k} s={k} value={st[k]} tuned={owned ? Math.max(0, st[k] - c[k]) : 0} barW={barW} />)}
            </View>
            {(owned || have > 0) && <Level owned={owned} level={cueLevel(s, id)} have={have} need={owned ? next?.pieces : unlockPieces(id)} />}
            {shown.map(m => <Mile key={m.n} m={m} />)}
          </View>}>
          {adv ? <Advanced id={id} st={st} lv={lv} quip={c.quip} note={[c.cost, c.note].filter(Boolean).join(' ')} /> : (
            <Txt style={TYPE.small} accessibilityLabel={`${c.trick ? `Trick: ${c.trick}. ` : ''}${c.does} ${c.cost}`}>
              {!!c.trick && <Txt style={styles.bold}>{`${c.trick}. `}</Txt>}{c.does}
            </Txt>
          )}
        </Panel>}>
        <View style={styles.grid}>
          {rack.map((k, i) => {
            const own = p.owned.includes(k), inUse = p.cue === k, ink = { color: own ? C.ink : C.chalk }, s2 = cueStats(p, s, k, true);
            return (
              <Slab key={k} paint={own ? CREAM : DARK} onPress={() => setUp(i)} accessibilityState={{ selected: i === up }}
                accessibilityLabel={`${CUES[k].name}${inUse ? ', in use' : own ? ', yours' : ''}${own ? `, power ${s2.power}, spin ${s2.spin}, aim ${s2.aim}` : ''}`}
                style={{ width: cw, height: H }} face={i === up && styles.chosen}>
                <View style={styles.art}><CueArt id={k} w={cw} h={ART - 4} /></View>
                <Txt numberOfLines={1} style={[styles.name, ink]}>{CUES[k].name}</Txt>
                <View style={[styles.foot, { backgroundColor: inUse ? C.gold : own ? CREAM[1] : DARK[1] }]}>
                  <Txt numberOfLines={1} style={[TYPE.small, styles.bold, TYPE.num, ink]}>{foot(k)}</Txt>
                </View>
              </Slab>
            );
          })}
        </View>
      </Split>
    </Shell>
  );
}

// A stat: its name, its blocks (the points of its levels in chalk) and its value.
function StatRow({ s, value, tuned, barW }: { s: Stat; value: number; tuned: number; barW: number }) {
  const name = cap(s);
  return (
    <View style={styles.stat} accessible accessibilityLabel={`${name} ${value} of 10${tuned ? `, ${tuned} from levels` : ''}`}>
      <Txt style={[TYPE.body, styles.statName]}>{name}</Txt>
      <Blocks value={value} tuned={tuned} width={barW} />
      <Txt style={[TYPE.body, TYPE.num, styles.bold, { width: 23, textAlign: 'right' }]}>{value}</Txt>
    </View>
  );
}

// The real numbers the stats make on the table, the cue's fine print (what its trick costs, the exact rule) and its line.
function Advanced({ id, st, lv, quip, note }: { id: CueId; st: ReturnType<typeof cueStats>; lv: number; quip?: string; note?: string }) {
  const sp = specs(id, st, lv);
  const facts: [string, string, string][] = [[sp.shot.toFixed(2), 'm/s', 'Top shot'], [sp.brk.toFixed(1), 'm/s', 'Break'], [sp.tipMm.toFixed(1), 'mm', 'Tip reach'], [String(sp.guideCm), 'cm', 'Guide']];
  return <>
    <View style={styles.facts}>
      {facts.map(([n, unit, what]) => (
        <View key={what} style={{ flex: 1 }} accessible accessibilityLabel={`${what}: ${n} ${unit}`}>
          <Txt style={styles.big}>{n}<Txt style={[TYPE.small, styles.bold]}>{` ${unit}`}</Txt></Txt>
          <Txt style={[TYPE.small, { opacity: 0.8 }]}>{what}</Txt>
        </View>
      ))}
    </View>
    {!!note && <Txt style={[TYPE.small, { opacity: 0.7 }]}>{note}</Txt>}
    {!!quip && <Txt style={[TYPE.small, { opacity: 0.7, fontStyle: 'italic' }]}>{quip}</Txt>}
  </>;
}

// A trick milestone: its level in gold once earned, the line dimmed while to come.
function Mile({ m }: { m: ReturnType<typeof tricksOf>[number] }) {
  return (
    <Txt style={[TYPE.small, !m.earned && { opacity: 0.6 }]} accessibilityLabel={`Level ${m.n}, ${m.earned ? 'earned' : 'to come'}: ${m.text}`}>
      <Txt style={[styles.bold, TYPE.num, m.earned && { color: C.gold }]}>{`Lv ${m.n} `}</Txt>{m.text}
    </Txt>
  );
}

// A cue's level and pieces in one line: its level, and its pieces (own and wild) against the next level's need or, not
// owned, against its unlock count. need undefined = level 10.
function Level({ owned, level, have, need }: { owned: boolean; level: number; have: number; need?: number }) {
  const what = need === undefined ? 'Top level' : `${have}/${need} pieces${owned ? '' : ' to unlock'}`;
  return (
    <View style={styles.level} accessible accessibilityLabel={`${owned ? `Level ${level}. ` : ''}${what}`}>
      {owned && <Txt style={[TYPE.small, styles.bold, TYPE.num]}>{`Lv ${level}`}</Txt>}
      <View style={{ flex: 1 }}><Hatch share={need ? Math.min(1, have / need) : 1} /></View>
      {need !== undefined && <Piece size={14} />}
      <Txt style={[TYPE.small, TYPE.num, need !== undefined && have >= need && { color: C.gold, fontFamily: FONT.bold }]}>{what}</Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  bold: { fontFamily: FONT.bold },
  art: { position: 'absolute', left: 0, top: 0 },
  name: { ...TYPE.name, fontSize: 13, textAlign: 'center', position: 'absolute', left: 3, right: 3, top: ART },
  foot: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 24, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 8, rowGap: 13, paddingTop: 4, paddingLeft: 4 },
  chosen: { outlineColor: C.chalk, outlineWidth: 3, outlineOffset: 2, outlineStyle: 'solid' },
  head: { fontFamily: FONT.display, fontSize: 22, lineHeight: 26, color: C.chalk, flexShrink: 1 },
  family: { opacity: 0.6, marginTop: 4, flexShrink: 1 },
  count: { fontFamily: FONT.semi, fontSize: 12, color: C.chalk, opacity: 0.8, fontVariant: ['tabular-nums'] },
  adv: { height: 24, paddingHorizontal: 8, borderRadius: 3, borderWidth: 1, borderColor: C.chalk + '66', justifyContent: 'center' },
  advOn: { backgroundColor: C.chalk, borderColor: C.chalk },
  advText: { fontFamily: FONT.bold, fontSize: 11, lineHeight: 14, color: C.chalk },
  stat: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 27 },
  statName: { width: 44, opacity: 0.8 },
  facts: { flexDirection: 'row', gap: 8, marginBottom: 6 },
  big: { fontFamily: FONT.display, fontSize: 16, lineHeight: 19, color: C.chalk, fontVariant: ['tabular-nums'] },
  level: { flexDirection: 'row', alignItems: 'center', gap: 8 },
});
