// The Career hero of the Play tab (SPEC "Tabs and Play", shots 01, 02, 20, 21): the next stage from the progress model
// (career/progress.ts heroOf), one layout per stage type, and Play, which starts it in one tap the way the Career screen's
// panel does (App.tsx playStage). A chapter shut shows its gate; every stage passed, the Career finished. Nothing in it
// animates or scrolls. Every size comes from the caller and useFrame().
import { type ReactNode, type Ref, useLayoutEffect, useRef, useState } from 'react';
import { type HostInstance, StyleSheet, View } from 'react-native';
import { fromOf } from '../../career/from';
import { calm, meter } from '../../career/mood';
import { chapterStars, heroOf, idOf, loanOf, payable, sheetOf } from '../../career/progress';
import { foesOf } from '../../career/racks';
import { chapterOf, stage } from '../../career/stages';
import { TELLS, tellLine } from '../../career/tells';
import { careerOut, stash } from '../../progress';
import { CAREER } from '../../progress/economy';
import type { Career } from '../../progress/stash';
import { starCount } from '../../scenarios/scenarios';
import { C, CREAM, DARK, FONT } from '../../theme';
import { Star, StarLines, Stars } from '../CareerMarks';
import { Glyph } from '../Glyph';
import { CaseArt } from '../loot/icons';
import type { Props, UnlockProps } from '../Menus';
import { MiniTable, rackOf } from '../MiniTable';
import { type Action, Cta, useFrame } from '../shell';
import { room as roomOf } from '../stage'; // roomOf: the local room is the middle's
import { BossCard, DONE, Drops, dropsSaid, FoeRow, firstOf, FromTable, LoanSlot, RunChips, RunTable, racks, SitKey, SYNC, styles as parts, thenLine } from '../StageParts';
import { Chip, Slab, Txt } from '../slab';


type HeroProps = Pick<Props, 'go'> & Pick<UnlockProps, 'full' | 'wall'> & { playStage: (id: string, spot?: number) => void };
export function PlayHero({ go, full, wall, playStage }: HeroProps) {
  const { height, pad, fs, scale } = useFrame(), midBox = useRef<HostInstance>(null), inBox = useRef<HostInstance>(null), [mid, setMid] = useState({ w: 0, h: 0 }), [used, setUsed] = useState(0), [, redo] = useState(0); // used = the middle's content, measured
  const bag = stash(), k = bag.career, h = heroOf(k, full, stage);
  const c = h.kind === 'done' ? CAREER.chapters.length - 1 : h.c, ch = CAREER.chapters[c], short = height < 430; // a short landscape phone: the tighter gaps
  // The Career's height steps (#414), from the room under the safe area. low: under 375 pt (640x360): the key and the
  // padding a size down, and the first clear's label goes, so Juno's card shows whole. flat = the Career's `short`: under
  // 350 pt (568x320): the gaps too, and a boss's track, so his card shows whole (#422).
  // shortcut: low and flat are heights alone, and larger system text at them is not measured; fold fs in if players with larger text report cuts.
  const r = roomOf(height, pad.top, pad.bottom), low = r < 375, flat = r < 350;
  // The middle's room and its content hang on how text and chips wrap, which only the renderer knows: measured before the frame is drawn, so the first one is right.
  useLayoutEffect(() => {
    const m = midBox.current?.getBoundingClientRect(), w = (m?.width ?? 0) / scale, hh = (m?.height ?? 0) / scale, u = (inBox.current?.getBoundingClientRect().height ?? 0) / scale; // on the web the stage is scaled
    if (w !== mid.w || hh !== mid.h) setMid({ w, h: hh });
    if (u !== used) setUsed(u);
  });
  const head = (eye: string, title: string) => (
    <View style={styles.head}>
      <View style={{ flexShrink: 1 }}>
        <Txt numberOfLines={1} style={parts.label}>{eye}</Txt>
        <Txt numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} accessibilityRole="header" style={parts.title}>{title}</Txt>
      </View>
      <Chip onPress={() => go('career')} name="Career: all stages">Career ›</Chip>
    </View>
  );

  // The stage: its def (undefined = not in this build yet) and the parts its type draws.
  const id = h.kind === 'stage' ? h.id : '', def = stage(id), st = h.kind === 'stage' ? ch.stages[h.n] : undefined, bits = k.stars[id] ?? 0;
  const mp = def?.play.kind === 'match' ? def.play : undefined, rp = def?.play.kind === 'run' ? def.play : undefined, foes = mp ? foesOf(mp) : [], foe = foes[0], tell = foe && TELLS[foe.tell]; // Winner Stays: its first opponent
  const loan = def && loanOf(def), spot = h.kind === 'stage' && h.live ? k.live!.spot ?? 0 : 0; // the hero plays the full spot; the Career screen picks another
  const races = def && mp ? sheetOf(def, spot).sides.map(x => x.race) : [], bare = flat && !!mp?.boss; // bare: a boss at 568x320, no track
  // The middle's room, measured: a run's table beside its line (0.56 of its width tall); with room to spare (a tall
  // phone, a big window) the three star lines under it, and over a match's card a table racked for it.
  // A match's card is 86 pt tall with its tell line, 70 without (FoeRow, two lines of rule, the tell); what does not fit is left out.
  // Text heights in points at 1.0x, times fs: larger system text needs more room.
  const sit = h.kind === 'stage' && h.sit && payable(bag), sitOut = () => { if (careerOut(id)) redo(n => n + 1); };
  // Sit one out takes the foot's first-clear slot, so its chips go under the middle's content (30 pt, 38 with a case): the
  // table and the star lines leave them their row, the card's lines do not, and they show where the measured content
  // leaves the row free. shortcut: at 667x375 and 375x667 (and a cue on loan at 942x558 and 852x393) the content leaves no row, so no
  // chips there; give the foot more room if players miss them.
  const chipH = sit ? (firstOf(c, h.n).some(d => d.kind === 'case') ? 38 : 30) * fs : 0, room = mid.h - chipH, chips = sit && used > 0 && mid.h - used >= chipH;
  const lines = room >= (rp ? 150 : 170) * fs, card = rp ? 0 : 86 * fs, spare = room - (lines ? 62 * fs : 0);
  const pic = rp ? Math.max(0, Math.min(0.45 * mid.w, (spare - (loan ? 32 : 2)) / 0.56, 180)) : Math.min(0.8 * mid.w, 260, (spare - card - 8) / 0.56);
  const tellOn = (!rp && pic >= 90 ? spare - pic * 0.56 - 8 : spare) + chipH >= card, ruleN = rp ? Math.max(1, Math.min(4, Math.floor((mid.h - 28) / (17 * fs)))) : mid.h >= 70 * fs ? 2 : 1;
  // A run's rule line comes first: where it would be cut (about 6.6 pt a letter at 13 pt), its chips give it their row.
  const cpl = (mid.w - (pic >= 70 ? pic + 8 : 0)) / (6.6 * fs), runChips = !!rp && !loan && (def?.line.length ?? 0) <= ruleN * cpl, runN = runChips || loan ? ruleN : Math.max(ruleN + 1, Math.floor(0.56 * pic / (17 * fs))); // as many lines as the table beside it is tall
  const stars = def && lines && <StarLines goals={def.goals} bits={bits} row={18} />;
  const from = fromOf(mp?.sheet); // a match's set start (First Rack): its table, as the Career screen shows it
  const table = !rp && pic >= 90 && <View style={{ alignItems: 'center' }}>{from ? <FromTable t={from} w={pic} /> : <MiniTable width={pic} {...rackOf(mp?.game ?? 8)} />}</View>;
  // Nothing in the middle until its room is measured: a cue on loan's art needs a width (Skia makes no surface of 0 pt).
  const middle = !mid.w ? null : !def ? <Txt style={styles.body}>This stage is not in this build yet.</Txt>
    : rp ? <>
      <View style={styles.row}>
        {pic >= 70 && <RunTable play={rp} w={pic} />}
        <View style={{ flex: 1, gap: 6 }}>
          <Txt numberOfLines={runN} style={styles.body}>{def.line}</Txt>
          {runChips && <RunChips play={rp} />}
        </View>
      </View>
      {loan && <LoanSlot id={loan} ids={rp?.cues} w={mid.w} row />}{/* a drill's cue on loan, across the hero, so its name and trick read whole */}
      {stars}
    </> : foe && tell && mp?.boss ? <>{table}<BossCard foe={foe} boss={mp.boss} line={def.line} rating={def.rating} tag={tell.tag} />{stars}</>
    : foe && tell ? <>
      {table}
      <View style={{ gap: 4 }}>
        <FoeRow foe={foe} rating={def.rating} tag={tell.tag} gauge={foe.mood && meter(foe.mood, calm(foe.mood))} />
        <Txt numberOfLines={ruleN} style={styles.body}>{def.line}</Txt>
        {/* the scouting card's tell, or the spot the hero plays; a cue on loan its slot, as the Career panel shows them */}
        {!tellOn ? null : mp?.spots ? <Txt numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={parts.tell}>{`Full spot: ${racks(races[0])} to ${foe.name}'s ${races[1]}. More in Career.`}</Txt>
          : loan ? <LoanSlot id={loan} w={mid.w} row /> : <Txt numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={parts.tell}>{foes.length > 1 ? thenLine(foes) : tellLine(foe.tell, foe.mood)}</Txt>}{/* Winner Stays: who comes after the first */}
      </View>
      {stars}
    </> : null;

  // The one key: Play (Resume for the match in play), else what the chapter waits for.
  const cta: Action = h.kind === 'done' ? { label: 'Career', name: 'Career: all stages', sub: total(k) < ALL ? 'Replay for stars' : 'Replay a stage', onPress: () => go('career') }
    : h.kind === 'gate' ? (h.paid ? { label: 'Unlock', sub: 'In the full game', onPress: () => wall({ chapter: c }, () => {}) }
      : { label: 'Replay', name: `Replay in Career: ${h.need - h.have} more ${h.need - h.have === 1 ? 'star opens' : 'stars open'} the ${ch.name}`, sub: `${h.need - h.have} more ${h.need - h.have === 1 ? 'star' : 'stars'} to open`, onPress: () => go('career') })
    : !def ? { label: 'Coming soon', onPress: () => {}, off: true, slim: true }
    : !payable(bag) ? { label: 'Play', name: SYNC, sub: 'Syncing your save', onPress: () => {}, off: true }
    : { label: h.live ? 'Resume' : 'Play', name: `${h.live ? 'Resume' : 'Play'} stage ${h.n + 1}, ${def.name}`, sub: `Stage ${h.n + 1}${mp ? ` · Race to ${races[0] === races[1] ? races[0] : races.join(' – ')}` : ''}`, // the stage, so it does not read as Quick match's "8-ball · Race to 1"
      onPress: () => playStage(id, spot) };
  const key = <View style={{ width: sit ? undefined : '46%', flex: sit ? 1.2 : undefined }}><Cta {...cta} small={low} /></View>;

  const body = h.kind === 'stage' ? <>
    <View style={[styles.row, flat && { minHeight: 22 }]}>{/* flat: a taller middle would grow a run's table and cut the rule beside it */}
      <Txt numberOfLines={1} style={[parts.label, { flex: 1 }]} accessibilityRole={bare ? 'text' : undefined} accessibilityLabel={bare ? `Stage ${h.n + 1} of ${ch.stages.length}, ${st!.type}. ${passed(k, c)}` : undefined}>{`Stage ${h.n + 1} of ${ch.stages.length} · ${st!.type}`}</Txt>{/* bare: the track's words */}
      {/* the failed tries since the last pass: after enough, Sit one out beside Play */}
      {h.fails > 0 && <Txt style={[parts.label, styles.fails]}>{`${h.fails} ${h.fails === 1 ? 'try' : 'tries'} so far`}</Txt>}
      {!!bits && <Stars n={starCount(bits)} size={11} />}
    </View>
    {/* the stage's name; a boss's is his own, on his card */}
    {def?.name !== foe?.name && <Txt numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={[parts.name, { marginTop: -4 }]}>{def?.name ?? `Stage ${h.n + 1}`}</Txt>}
    <Mid box={midBox}><View ref={inBox} style={styles.midIn}>{middle}</View>{chips && <View style={styles.row}><Txt style={parts.label}>{bits & 1 ? 'Cleared' : 'First clear'}</Txt><Drops drops={firstOf(c, h.n)} dim={!!(bits & 1)} /></View>}</Mid>
    {/* shortcut: a boss's track is hidden at 568x320 (its words are on the stage line, for native screen readers); show it if the hero gets room there */}
    {!bare && <Track k={k} c={c} at={h.n} />}
    <View style={styles.foot}>
      {/* low: the label goes, so drops on two rows are no taller than the key; native screen readers still say it, as the Career's narrow row (#412) */}
      {sit ? <SitKey onPress={sitOut} small={low} /> : <View style={{ flex: 1, gap: 4 }} accessible={low} accessibilityRole={low ? 'text' : undefined} accessibilityLabel={low ? dropsSaid(bits & 1 ? 'Cleared' : 'First clear', firstOf(c, h.n)) : undefined}>
        {!low && <Txt style={parts.label}>{bits & 1 ? 'Cleared' : 'First clear'}</Txt>}<Drops drops={firstOf(c, h.n)} dim={!!(bits & 1)} />
      </View>}
      {key}
    </View>
  </> : h.kind === 'gate' ? <>
    {/* the chapter shut: its gate, the stars that count so far of the stars it opens at, and the lock */}
    <Mid center>
      <Slab paint={DONE} lip={4} radius={4} face={styles.gate} accessible accessibilityRole="text" accessibilityLabel={`Locked: ${h.have} of ${h.need} stars${h.paid ? ', and the full game' : ''}`}>
        <Star size={13} /><Txt style={styles.gateText}>{`${h.have} / ${h.need}`}</Txt><Glyph id="lock" size={14} color={C.chalk} />
      </Slab>
      <Txt numberOfLines={3} style={[styles.body, { textAlign: 'center' }]}>{h.paid ? (h.have >= h.need ? `The ${ch.name} is in the full game.` : `The ${ch.name} opens at ${h.need} stars, in the full game.`) : `The ${ch.name} opens at ${h.need} stars. Replay a stage for the stars you missed.`}</Txt>
    </Mid>
    <Track k={k} c={c} at={-1} />
    <View style={styles.foot}>
      <View style={{ flex: 1, gap: 4 }}><Txt style={parts.label}>Chapter reward</Txt><Drops drops={ch.reward} dim /></View>
      {key}
    </View>
  </> : <>
    <Mid center>
      <Slab paint={DONE} lip={4} radius={4} face={styles.gate} accessible accessibilityRole="text" accessibilityLabel={`${total(k)} of ${ALL} stars`}>
        <Star size={13} /><Txt style={styles.gateText}>{`${total(k)} / ${ALL}`}</Txt>
      </Slab>
      <Txt numberOfLines={3} style={[styles.body, { textAlign: 'center' }]}>{total(k) < ALL ? 'Every stage is passed. Replay any for the stars you missed.' : 'Every stage is passed, with every star. Replay any you like.'}</Txt>
    </Mid>
    <View style={styles.foot}><View style={{ flex: 1 }} />{key}</View>
  </>;
  return (
    <Slab paint={DARK} style={{ flex: 1, minHeight: 0 }} face={[styles.hero, { gap: flat ? 4 : short ? 6 : 8 }, low && { padding: 8 }]}>
      {h.kind === 'done' ? head('Career · finished', `All ${CAREER.chapters.length} chapters`) : head(chapterOf(c), ch.name)}
      {body}
    </Slab>
  );
}

// The hero's middle: it takes the room the rest leaves and draws in it, so what it holds never makes the hero taller
// (its content is laid out over it, and what is too tall for it is left out above, by its measured room).
const Mid = ({ center, box, children }: { center?: boolean; box?: Ref<HostInstance>; children: ReactNode }) => (
  <View ref={box} style={styles.mid}><View style={[StyleSheet.absoluteFill, styles.midIn, center && styles.center]}>{children}</View></View>
);
const total = (k: Career) => CAREER.chapters.reduce((a, _, c) => a + chapterStars(k, c), 0), ALL = CAREER.chapters.reduce((a, x) => a + 3 * x.stages.length, 0); // ALL = the stars of every stage
const passedAt = (k: Career, c: number, i: number) => !!((k.stars[idOf(c, i)] ?? 0) & 1) || k.out.includes(idOf(c, i));
// The track's words for a screen reader: the stages passed and where the cases are.
function passed(k: Career, c: number) {
  const ss = CAREER.chapters[c].stages, cases = ss.map((s, i) => (s.first.some(d => d.kind === 'case') ? i + 1 : 0)).filter(Boolean);
  return `${ss.filter((_, i) => passedAt(k, c, i)).length} passed.${cases.length ? ` Cases at stages ${cases.join(', ')}.` : ''}`;
}
// The chapter's ten stages in a line: passed ones lit, the hero's stage ringed, the rest dim; a stage whose first clear
// gives a case wears the case (4, 7 and 10). at = the hero's stage (-1 = none). One element for a screen reader.
function Track({ k, c, at }: { k: Career; c: number; at: number }) {
  const ss = CAREER.chapters[c].stages, name = `${at >= 0 ? `Stage ${at + 1} of ${ss.length}. ` : ''}${passed(k, c)}`;
  return (
    <View style={styles.track} accessible accessibilityRole="text" accessibilityLabel={name}>
      <View style={styles.rail} />
      {ss.map((s, i) => {
        const box = s.first.find(d => d.kind === 'case'), on = i === at, lit = passedAt(k, c, i);
        return (
          <View key={i} style={styles.cell}>
            {box ? <View style={[styles.caseAt, on && styles.ring, !lit && !on && { opacity: 0.5 }]}><CaseArt id={box.case!} size={24} open={lit} /></View>
              : <View style={[styles.dot, lit && styles.lit, on && styles.now]} />}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { padding: 12, minHeight: 0 },
  head: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 },
  body: { fontFamily: FONT.semi, fontSize: 13, lineHeight: 17, color: C.chalk },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  fails: { opacity: 1, color: CREAM[0] },
  mid: { flex: 1, minHeight: 0, overflow: 'hidden' },
  midIn: { justifyContent: 'center', gap: 8 },
  center: { alignItems: 'center', gap: 10 },
  foot: { flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  gate: { flexDirection: 'row', alignItems: 'center', gap: 8, height: 38, paddingHorizontal: 14 },
  gateText: { fontFamily: FONT.display, fontSize: 16, lineHeight: 19, color: C.chalk },
  track: { flexDirection: 'row', alignItems: 'center', height: 26 },
  rail: { position: 'absolute', left: 8, right: 8, top: 12, height: 2, backgroundColor: C.chalk, opacity: 0.18 },
  cell: { flex: 1, alignItems: 'center' },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#3A5752' },
  lit: { backgroundColor: C.chalk },
  now: { width: 16, height: 16, borderRadius: 8, borderWidth: 4, borderColor: CREAM[0], backgroundColor: C.ink },
  caseAt: { padding: 1, borderRadius: 4, borderWidth: 2, borderColor: 'transparent' },
  ring: { borderColor: CREAM[0] },
});
