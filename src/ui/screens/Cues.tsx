import * as Haptics from 'expo-haptics';
import { useContext, useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { PENCIL_AT } from '../../learn/lessons';
import { cueStash, keep, levelUpCue, noticeSeen, profile, stash, unlockByPieces } from '../../progress';
import { CUE_IDS, cueCard, CUES, type CueId, type CueInfo, FAMILIES, levelText, specs, type Stat, STATS } from '../../progress/cues';
import { CUE_LEVELS, MIGRATION } from '../../progress/economy';
import { cueKey, cueLevel, cueStats, tricksOf } from '../../progress/levels';
import { buy, FEATS, featCount, type FeatId, featName, type Profile, select } from '../../progress/profile';
import { C, FONT, RARITY } from '../../theme';
import { CueArt } from '../CuePicture';
import type { Props } from '../Menus';
import { Piece } from '../loot/icons';
import { RaritySlot, slotArt } from '../loot/RaritySlot';
import { type Action, Panel, PIC, Shell, Split, useCut, useFrame, usePanel } from '../shell';
import { Blocks, feel, Hatch, Txt, TYPE } from '../slab';
import { room } from '../stage';
import { Recheck } from '../TabNav';

const SLOT = 78, ART_H = 48; // SLOT = a rarity slot's least width, for its name and foot; ART_H = the panel's picture, tall enough for what hangs off a cue
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
const SYNC = 'Your cues wait for the cloud save.'; // one line: the key's sub line says Syncing your cues
const n = (v: number) => v.toLocaleString('en-US');

// The cue rack: each cue in its rarity slot (loot/RaritySlot.tsx), with its level and pieces, or its pieces to unlock. The
// panel shows the chosen cue: its rarity, trick, stats as blocks against the top of 10 (the points of its levels in chalk),
// its level and pieces, its play meter (owned, under level 10), its next level's gain, in portrait its trick milestones
// where room is left, and its keys. The trick text has the numbers of its level and shows whole: the panel never scrolls,
// it gives up its lesser parts where it is short (gives, below). Advanced swaps the stat bars for the real numbers and the
// trick text for its fine print; upgrading never hides behind it.
// shortcut: pass and play stays on House Cue stats, so the pick only counts once a mode with own cues lands.
export function Cues({ go, done }: Pick<Props, 'go'> & { done: string[] }) {
  const [p, setP] = useState(profile), [s, setS] = useState(cueStash), [up, setUp] = useState(() => CUE_IDS.indexOf(p.cue)), [adv, setAdv] = useState(false), [unsaved, setUnsaved] = useState(false);
  const [said] = useState(() => stash().notice); // the move's notice (a stat came out lower), said on this visit only
  useEffect(() => { if (said) noticeSeen(); }, [said]);
  const recheck = useContext(Recheck);
  useEffect(recheck, [p, s, recheck]); // the tab's Up mark
  const { land, side, width, height, pad, fs } = useFrame(), panel = usePanel(true), left = land ? width - 2 * side - panel - 16 : width - 2 * side;
  const cols = Math.max(1, Math.floor(left / (SLOT + 8))), cw = Math.floor((left - 8 - 8 * (cols - 1)) / cols); // 4 pt each side for the chosen outline
  // A change not saved is not made: the coins, the cue, the levels and the pieces stay as on disk, and the panel says so.
  const put = (next: Profile) => { if (next === p) return false; const ok = keep(next); setUnsaved(!ok); if (ok) setP(next); return ok; };
  const both = (ok: boolean) => { setUnsaved(!ok); setP(profile()); setS(cueStash()); if (ok) feel(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)); };
  const id = CUE_IDS[up], owned = p.owned.includes(id), lv = owned ? cueLevel(s, id) : 1, c: CueInfo = cueCard(id, lv), use = p.cue === id;
  // What gets a cue not yet owned besides its pieces: named in gold over the stats.
  const f = c.feat as FeatId | undefined, rest = owned ? [] : [
    f && `${featName(f)} ${featCount(p, f, s)}/${FEATS[f].count}`, c.level && `Reach level ${c.level}`, c.get && (id === 'surveyor' ? `${done.length}/${PENCIL_AT} lessons` : c.get),
  ].filter((x): x is string => !!x).slice(0, 2);
  // The keys, in order of need: Use (owned, not in use) beside Level up; Unlock once it has the pieces; Buy; else the
  // unlock, off, with what is missing. An off key's sub line names it. A waiting stash (progress.ts boot) holds level-ups
  // and unlocks off until the cloud save meets it.
  const k = cueKey(p, s, id), why = k.wait ? 'Syncing your cues' : id === 'heirloom' && !owned ? 'Boss prize' /* no case or pot gives its pieces */ : k.short.pieces ? `${n(k.short.pieces)} more piece${k.short.pieces > 1 ? 's' : ''}` : `${n(k.short.coins)} more coin${k.short.coins > 1 ? 's' : ''}`;
  const wild = k.wild ? `, using ${k.wild} wild piece${k.wild > 1 ? 's' : ''}` : '', wilds = k.wild ? ` · ${k.wild} wild` : '';
  const off = (label: string): Action => ({ label, sub: why, name: `${label} ${c.name}: ${why}`, off: true, onPress: () => {} }); // a forced tap takes nothing
  const level: Action = k.up ? { label: 'Level up', sub: `${n(k.coins)}${wilds}`, coin: true, name: `Level up ${c.name} for ${k.need} pieces and ${k.coins} coins${wild}`, quiet: true, onPress: () => both(levelUpCue(id)) } : off('Level up');
  const useKey: Action = { label: 'Use', name: `Use ${c.name}`, onPress: () => put(select(p, id)) };
  const cta: Action | Action[] = owned ? (k.top ? (use ? { label: 'In use', name: `${c.name}, in use`, off: true, slim: true, onPress: () => {} } : useKey) : use ? level : [useKey, level])
    : !k.short.pieces ? (k.up ? { label: 'Unlock', sub: `${k.need} pieces${wilds}`, name: `Unlock ${c.name} for ${k.need} pieces${wild}`, quiet: true, onPress: () => both(unlockByPieces(id)) } : off('Unlock'))
    : c.price !== undefined ? { label: p.coins < c.price ? `${n(c.price)} · ${n(c.price - p.coins)} short` : `Buy ${n(c.price)}`, name: p.coins < c.price ? `${c.name} costs ${c.price} coins, ${c.price - p.coins} more than you have` : `Buy ${c.name} for ${c.price} coins`, off: p.coins < c.price, slim: p.coins < c.price, quiet: true,
      onPress: () => { if (put(buy(p, id))) feel(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)); } }
    : off('Unlock');
  const none = !s.wild.some(Boolean) && !Object.values(s.pieces).some(Boolean);
  const family = FAMILIES.find(x => x[0] === c.family)![1], st = cueStats(p, s, id, true), R = c.rarity;
  // A grid row: RaritySlot's art + 54 + 18 for its steps, and the grid's rowGap. The grid's 10 pt paddingTop stays over the row opened to, as over the first.
  const roomy = panel - 24 >= 300 * fs; // a panel under 300 pt inside (667x375, 568x320): a shorter label and bare counts, or the wild pieces run past its edge
  const barW = Math.max(60, Math.min(170, panel - 24 - 44 * fs - 23 - 16)), rowH = slotArt(cw).h + 54 + 18 + 13;
  // The play meter: the cue XP toward its next piece (levels.ts playPieces). The next level's gain, worded from its step.
  const per = MIGRATION.xpPerPiece[R], xp = s.meter[id] ?? 0, step = owned && !k.top ? CUE_LEVELS[id].levels[lv - 1] : undefined;
  const gain = !step ? '' : step.type === 'stat' ? `${cap(step.stat)} +${step.value}` : step.type === 'trick' ? levelText(id, step.text) : `+${step.value}% ${step.type === 'xp' ? 'XP' : 'coins'}`;
  // The trick milestones, in portrait only and where no route or next level line takes their room; never on the Advanced
  // face (its text needs the room).
  const miles = adv || land || rest.length || step ? [] : tricksOf(id, lv);
  // What the panel gives up, one more at each measure that comes up short: the picture, the milestones, the gaps, the play
  // meter, (portrait) the grid's room, the sync line (the off key says it too), the rarity row, the notice. The rest stays.
  const synced = s.wait && (owned || !k.short.pieces); // the sync line; the off Level up or Unlock key says it too under level 10
  const gives = [!land && room(height, pad.top, pad.bottom) >= PIC && 'pic', miles.length > 0 && 'miles', 'tight', owned && !k.top && 'meter', !land && 'tall',
    synced && !k.top && 'sync', 'head2', said && 'notice'].filter(Boolean);
  // Climbed from none for each cue, face, size and state.
  const { cut, room: mid, text } = useCut([id, owned, use, adv, width, height, fs, pad.top, pad.bottom, unsaved, lv, s.wait, rest].join(' '), gives.length);
  const gone = (g: string) => { const i = gives.indexOf(g); return i >= 0 && i < cut; }, on = (g: string) => gives.includes(g) && !gone(g), tight = gone('tight');
  return (
    <Shell settings={() => go('settings')} shop={() => go('shop')}>{/* a tab (TabNav.tsx): the strip every tab has */}
      <Split wide tall={gone('tall')} at={Math.floor(up / cols) * rowH} panel={
        <Panel key={id} head={<View style={{ flex: 1, gap: 2 }}>
          <View style={styles.line}>
            <Txt numberOfLines={1} accessibilityRole="header" style={styles.head}>{c.name}</Txt>
            <View style={{ flex: 1 }} />
            <Pressable onPress={() => setAdv(!adv)} accessibilityRole="switch" accessibilityState={{ checked: adv }} accessibilityLabel="Advanced stats" hitSlop={10}
              style={[styles.adv, adv && styles.advOn]}>
              <Txt style={[styles.advText, adv && { color: C.ink }]}>Advanced</Txt>
            </Pressable>
          </View>
          {!gone('head2') && <View style={styles.line}>
            {/* the family gives way, never the rarity */}
            <Txt style={[TYPE.small, styles.family, { flexShrink: 0 }]}>{RARITY[R].name}</Txt>
            <Txt numberOfLines={1} style={[TYPE.small, styles.family, { marginLeft: -3 }]}>{`· ${family}`}</Txt>
            <View style={{ flex: 1 }} />
            {/* no piece yet: where they come from, in the room of four zeros */}
            {none ? <Txt style={[TYPE.small, styles.bold]}>{roomy ? 'Play and cases give pieces' : 'Play gives pieces'}</Txt> : <View style={styles.line} accessible accessibilityLabel={`Wild pieces: ${s.wild.map((w, r) => `${n(w)} ${RARITY[r].name}`).join(', ')}`}>
              <Txt style={[TYPE.small, { opacity: 0.6 }]}>{roomy ? 'Wild pieces' : 'Wild'}</Txt>
              {s.wild.map((w, r) => <View key={r} style={styles.wild}><Piece size={14} rarity={r as typeof R} ring /><Txt style={[TYPE.small, TYPE.num, styles.bold]}>{roomy ? `×${n(w)}` : n(w)}</Txt></View>)}
            </View>}
          </View>}
        </View>} cta={cta} midRef={mid}
          picture={!on('pic') ? undefined : pw => <CueArt id={id} w={Math.round(pw)} h={ART_H} whole />}
          foot={<View style={{ gap: tight ? 3 : land ? 5 : 7 }}>
            {unsaved && <Txt accessibilityRole="alert" style={[TYPE.small, styles.bold]}>Not saved, so nothing changed.</Txt>}
            {synced && !gone('sync') && <Txt style={[TYPE.small, styles.bold]}>{SYNC}</Txt>}
            {on('notice') && <Txt accessibilityRole="alert" style={[TYPE.small, { color: C.gold }]}>{MIGRATION.notice}</Txt>}
            {rest.length > 0 && <Txt style={[TYPE.small, styles.bold, { color: C.gold }]}>{rest.join(' · ')}</Txt>}
            {adv ? <Facts id={id} st={st} lv={lv} /> : <View style={{ gap: tight ? 1 : 3 }}>
              {STATS.map(k => <StatRow key={k} s={k} value={st[k]} tuned={owned ? Math.max(0, st[k] - c[k]) : 0} barW={barW} tight={land || tight} />)}
            </View>}
            {(owned || k.have > 0) && <Level owned={owned} level={lv} have={k.have} need={k.top ? undefined : k.need} />}
            {on('meter') && <View style={styles.level} accessible accessibilityLabel={`Play meter: ${per - xp} XP to the next piece`}>
              <View style={styles.meter}><View style={[styles.fill, { transform: [{ scaleX: xp / per }] }]} /></View>
              <Txt style={[TYPE.small, TYPE.num]}>{`${n(per - xp)} XP to next piece`}</Txt>
            </View>}
            {!!step && <Txt numberOfLines={1} style={TYPE.small}><Txt style={[styles.bold, TYPE.num]}>{`Next, Lv ${lv + 1}: `}</Txt>{gain}</Txt>}
            {on('miles') && miles.map(m => <Mile key={m.n} m={m} />)}
          </View>}>
          <View ref={text}>
            {adv ? <>
              <Txt style={[TYPE.small, { opacity: 0.7 }]}>{[c.cost, c.note].filter(Boolean).join(' ')}</Txt>
              {!!c.quip && <Txt style={[TYPE.small, { opacity: 0.7, fontStyle: 'italic' }]}>{c.quip}</Txt>}
            </> : (
              <Txt style={TYPE.small} accessibilityLabel={`${c.trick ? `Trick: ${c.trick}. ` : ''}${c.does} ${c.cost}`}>
                {!!c.trick && <Txt style={styles.bold}>{`${c.trick}. `}</Txt>}{c.does}
              </Txt>
            )}
          </View>
        </Panel>}>
        <View style={styles.grid}>
          {CUE_IDS.map((id, i) => {
            const own = p.owned.includes(id), q = cueKey(p, s, id), a = slotArt(cw);
            return (
              <RaritySlot key={id} rarity={CUES[id].rarity} owned={own} selected={p.cue === id} chosen={i === up} name={CUES[id].name} level={cueLevel(s, id)} have={q.have} need={q.need} up={q.up} max={q.top}
                onPress={() => setUp(i)} width={cw}><CueArt id={id} w={a.w} h={a.h} /></RaritySlot>
            );
          })}
        </View>
      </Split>
    </Shell>
  );
}

// A stat: its name, its blocks (the points of its levels in chalk) and its value.
function StatRow({ s, value, tuned, barW, tight }: { s: Stat; value: number; tuned: number; barW: number; tight: boolean }) {
  const name = cap(s), { fs } = useFrame();
  return (
    <View style={[styles.stat, tight && { minHeight: 17 }]} accessible accessibilityLabel={`${name} ${value} of 10${tuned ? `, ${tuned} from levels` : ''}`}>
      <Txt style={[TYPE.body, styles.statName, { width: 44 * fs }]}>{name}</Txt>
      <Blocks value={value} tuned={tuned} width={barW} />
      <Txt style={[TYPE.body, TYPE.num, styles.bold, { width: 23, textAlign: 'right' }]}>{value}</Txt>
    </View>
  );
}

// The real numbers the stats make on the table, in place of the stat bars.
function Facts({ id, st, lv }: { id: CueId; st: ReturnType<typeof cueStats>; lv: number }) {
  const sp = specs(id, st, lv);
  const facts: [string, string, string][] = [[sp.shot.toFixed(2), 'm/s', 'Top shot'], [sp.brk.toFixed(1), 'm/s', 'Break'], [sp.tipMm.toFixed(1), 'mm', 'Tip reach'], [String(sp.guideCm), 'cm', 'Guide']];
  return (
    <View style={styles.facts}>
      {facts.map(([n, unit, what]) => (
        <View key={what} style={{ flex: 1 }} accessible accessibilityLabel={`${what}: ${n} ${unit}`}>
          <Txt style={styles.big}>{n}<Txt style={[TYPE.small, styles.bold]}>{` ${unit}`}</Txt></Txt>
          <Txt style={[TYPE.small, { opacity: 0.8 }]}>{what}</Txt>
        </View>
      ))}
    </View>
  );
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
  grid: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 8, rowGap: 13, paddingTop: 10, paddingLeft: 4 }, // 10 on top: the slot in use stands 6 pt up, its outline 4 more
  line: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  wild: { flexDirection: 'row', alignItems: 'center', gap: 1 },
  meter: { flex: 1, height: 6, borderRadius: 1, overflow: 'hidden', backgroundColor: C.chalk + '26' },
  fill: { height: '100%', backgroundColor: C.chalk, transformOrigin: 'left' }, // filled by scaleX from the left (motion rules: transform only)
  head: { fontFamily: FONT.display, fontSize: 22, lineHeight: 26, color: C.chalk, flexShrink: 1 },
  family: { opacity: 0.6, marginTop: 4, flexShrink: 1 },
  adv: { height: 24, paddingHorizontal: 8, borderRadius: 3, borderWidth: 1, borderColor: C.chalk + '66', justifyContent: 'center' },
  advOn: { backgroundColor: C.chalk, borderColor: C.chalk },
  advText: { fontFamily: FONT.bold, fontSize: 11, lineHeight: 14, color: C.chalk },
  stat: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 22 },
  statName: { opacity: 0.8 },
  facts: { flexDirection: 'row', gap: 8 },
  big: { fontFamily: FONT.display, fontSize: 16, lineHeight: 19, color: C.chalk, fontVariant: ['tabular-nums'] },
  level: { flexDirection: 'row', alignItems: 'center', gap: 8 },
});
