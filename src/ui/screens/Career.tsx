// Career (SPEC "Career screens"): the six chapters, the chosen chapter's map of ten stages, and the chosen stage's
// panel with the screen's one cream key. Landscape: three columns; portrait: a row of chapter keys, the map, the panel.
// Nothing scrolls and nothing animates: a chapter or a stage switches at once. Every size is from useFrame().
import * as Haptics from 'expo-haptics';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { locked } from '../../account/unlock';
import { fromOf } from '../../career/from';
import { calm, meter } from '../../career/mood';
import { foesOf } from '../../career/racks';
import { canSitOut, chapterOpen, chapterStars, gateStars, heroOf, idOf, loanOf, next, payable, picked, place, resumeFirst, sheetOf, stageOpen } from '../../career/progress';
import type { Sheet } from '../../career/sheet';
import { stage, STAGES } from '../../career/stages';
import { TELLS, tellLine } from '../../career/tells';
import { careerOut, stash } from '../../progress';
import { CAREER } from '../../progress/economy';
import { starCount } from '../../scenarios/scenarios';
import { C, CREAM, DARK, FONT } from '../../theme';
import { Star, StarLines, Stars, Tick, TypeMark } from '../CareerMarks';
import { Glyph } from '../Glyph';
import { CaseArt } from '../loot/icons';
import type { Props, UnlockProps } from '../Menus';
import { Cta, Shell, useCut, useFrame } from '../shell';
import { room } from '../stage';
import { BossCard, DONE, Drops, dropsSaid, FoeRow, FromTable, firstOf, LoanSlot, RunChips, RunTable, racks, SitKey, SYNC, styles as parts, thenLine } from '../StageParts';
import { Chip, feel, Slab, Txt, TYPE } from '../slab';

const SHUT = ['#142622', '#0A1513'] as const; // a node not open yet
const SPOTS = ['Full spot', 'Half spot', 'Even']; // a Getting Weight stage's spots: spot i gives i + 1 stars
const SPOT_SLOP = { top: 2, bottom: 2 }; // a 40 pt tall spot key takes a 44 pt touch (slab.tsx SLOP)
// A spot in words: the race of each side and who breaks, nothing else (SPEC D5, open call 2: no ball comes off).
const spotWords = ({ sides: [a, b], breaks }: Sheet, foe: string) =>
  `${a.race === b.race ? `${racks(a.race)} each` : `You need ${racks(a.race)}, ${foe} ${racks(b.race)}`}. ${breaks === 0 ? 'You break' : breaks === 1 ? `${foe} breaks` : 'The break alternates'}.`;

export function Career({ go, full, wall, playStage }: Pick<Props, 'go'> & Pick<UnlockProps, 'full' | 'wall'> & { playStage: (id: string, spot?: number) => void }) {
  const { land, side, pad, width, height, fs } = useFrame(), bag = stash(), k = bag.career;
  // Opens on the match in play, else on the next stage to play; the Career finished (every stage passed, a replay in play or not), on its last boss.
  const done = heroOf({ ...k, live: undefined }, full, stage).kind === 'done', last = CAREER.chapters.length - 1;
  const [at, setAt] = useState(() => (k.live && place(k.live.id)) || next(k) || (done ? { c: last, n: CAREER.chapters[last].stages.length - 1 } : { c: 0, n: 0 })), [spot, setSpot] = useState(0);
  const { c, n } = at, ch = CAREER.chapters[c], id = idOf(c, n), st = ch.stages[n], def = stage(id), bits = k.stars[id] ?? 0;
  const before = gateStars(k, c);
  const paid = locked({ chapter: c }, full), open = chapterOpen(k, c) && !paid, can = open && stageOpen(k, c, n);
  // A chapter opens on its furthest open stage.
  const pick = (to: number) => { if (to !== c) feel(Haptics.selectionAsync); setAt({ c: to, n: Math.max(0, CAREER.chapters[to].stages.findLastIndex((_, i) => stageOpen(k, to, i))) }); };
  // Sizes from the panel's room: the height less the safe area (room: a notch phone in landscape keeps its bottom inset).
  // tight: under 390 pt (852x393 with a notch), or larger system text: smaller gaps. low: under 375 pt (640x360): the key,
  // star lines and padding a size down. short: under 350 pt (568x320, 667x340): the hints go too, and a stage line takes 3 lines, not 4. low and short are
  // heights alone: their fixed sizes would go the wrong way for larger text (#414).
  // Portrait: low is a short phone (under 660 pt, 700 at the largest text), where the map's nodes are smaller too; what the panel's text
  // still lacks, its lesser parts give up in turn (cut, by measure), so the key is always whole: short's hints, the say line, the opponent, the first clear, a table's picture (Getting Weight: its line, which the spot's words say again).
  // shortcut: short drops the head's stars, the rating pips, the tell line, "Pick your spot" and the boss's opponent row (the tell and the row only in new labels, the rest in labels already there; web screen readers skip role-less labels, as #412), and larger text at low heights is not measured; show them if the panel gets room (a two-column card or a smaller map).
  const h = room(height, pad.top, pad.bottom), tight = h < (land ? 390 : 720) * fs, low = h < (land ? 375 : 660 + 130 * (Math.max(1, fs) - 1));
  const { cut, room: textRoom, text } = useCut([id, width, height, fs, bits, k.live?.id].join(' '), land ? 0 : 5), slim = land && h < 350, short = slim || cut > 0;
  const over = low && !land && fs > 1; // the reward under the title: beside it three chips stack three high, and the panel has no room for its goals at 320x568
  const gap = tight ? 6 : 10, listW = land ? Math.min(136, 0.17 * width) : 0, panelW = land ? Math.min(300, 0.36 * (width - 2 * side)) : 0;
  const mapW = land ? width - 2 * side - listW - panelW - 2 * gap : width - 2 * side, node = Math.max(30, Math.min(low && !land ? 32 : 44, (mapW - 24 - 4 * 10) / 5));

  const chapters = (
    <View style={land ? { width: listW, gap: 6 } : { flexDirection: 'row', gap: 6 }} accessibilityRole="radiogroup" accessibilityLabel="Chapter">
      {CAREER.chapters.map((x, i) => {
        const on = i === c, ok = chapterOpen(k, i) && !locked({ chapter: i }, full), got = chapterStars(k, i);
        return (
          <Slab key={x.id} paint={on ? DONE : DARK} lip={4} radius={4} onPress={() => pick(i)} accessibilityRole="radio" accessibilityState={{ checked: on }} aria-checked={on}
            accessibilityLabel={`Chapter ${i + 1}, ${x.name}, ${ok ? `${got} of ${3 * x.stages.length} stars` : 'locked'}`} chosen={on} style={{ flex: 1 }} face={[styles.chapter, !land && styles.chapterTall, land && listW < 110 && styles.chapterNarrow]}>
            <Txt style={[styles.num, !ok && !on && { opacity: 0.6 }]}>{i + 1}</Txt>
            <View style={land ? { flex: 1 } : { alignItems: 'center' }}>
              {land && <Txt numberOfLines={2} style={[styles.chapterName, listW < 124 && styles.chapterNameSmall, listW < 110 && styles.chapterNameNarrow, !ok && !on && { opacity: 0.6 }]}>{x.name}</Txt>}
              {ok ? <View style={styles.count}><Star size={10} /><Txt style={styles.small}>{`${got}/${3 * x.stages.length}`}</Txt></View> : <View style={{ opacity: 0.6 }}><Glyph id="lock" size={11} color={C.chalk} /></View>}
            </View>
          </Slab>
        );
      })}
    </View>
  );

  const row = (from: number) => (
    <View style={styles.nodes}>
      {[0, 1, 2, 3, 4].map(j => {
        const i = from + j, s = ch.stages[i], b = k.stars[idOf(c, i)] ?? 0, sat = !(b & 1) && k.out.includes(idOf(c, i)), done = !!(b & 1) || sat, now = !done && open && stageOpen(k, c, i), box = s.first.find(d => d.kind === 'case');
        return (
          <View key={i} style={[styles.nodes, j > 0 && { flex: 1 }]}>
            {j > 0 && <View style={[styles.link, { marginTop: node / 2 + 2, opacity: done || now ? 0.5 : 0.15 }]} />}
            <View style={{ alignItems: 'center', gap: 3 }}>
              <View style={[styles.ring, { borderRadius: s.type === 'boss' ? 9 : node, borderColor: i === n ? C.chalk : 'transparent' }]}>
                <Slab paint={now ? CREAM : done ? DONE : SHUT} lip={3} radius={s.type === 'boss' ? 6 : node / 2} onPress={() => setAt({ c, n: i })} hitSlop={Math.max(4, (44 - node) / 2)}
                  accessibilityLabel={`Stage ${i + 1}, ${s.type}, ${sat ? 'sat out, no stars' : done ? `${starCount(b)} of 3 stars` : now ? 'open' : 'locked'}`} accessibilityState={{ selected: i === n }}
                  style={{ width: node, height: node + 3 }} face={styles.center}>
                  <View style={{ opacity: done || now ? 1 : 0.4 }}><TypeMark type={s.type} size={Math.round(node * 0.5)} color={now ? C.ink : C.chalk} /></View>
                </Slab>
              </View>
              {/* a milestone's case sits on its node: tilted, over the corner, and takes no touch. On the last node of a row it hangs on the left corner: on the right the pane's edge cuts it */}
              {box && <View pointerEvents="none" style={[styles.box, j === 4 ? styles.boxLeft : styles.boxRight, !open && { opacity: 0.4 }]}><CaseArt id={box.case!} size={30} /></View>}
              {done ? <Stars n={starCount(b)} size={9} /> : <Txt style={[styles.small, { opacity: now ? 1 : 0.5 }]}>{i + 1}</Txt>}
            </View>
          </View>
        );
      })}
    </View>
  );
  const map = (
    <Slab paint={DARK} style={land ? { flex: 1 } : undefined} face={[styles.pane, { gap: tight ? 8 : 14 }]}>
      <View style={[styles.head, (slim || over) && styles.headOver]}>{/* slim: the reward under the title, or the Penthouse's chips stack three high onto the map */}
        <View style={[{ flexShrink: 0 }, over && styles.head]}>{/* the title first: a long reward (a cue filled part way adds a coins chip) wraps, never cuts it (667x375) */}
          <Txt numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} accessibilityRole="header" style={[parts.title, tight && !land && styles.titleTight]}>{ch.name}</Txt>
          <View style={styles.count}><Star size={10} /><Txt style={styles.small}>{`${chapterStars(k, c)} / ${3 * ch.stages.length}`}</Txt></View>
        </View>
        <View style={{ alignItems: slim || over ? 'flex-start' : 'flex-end', gap: 3, flexShrink: 1, minWidth: 0 }} accessible={over} accessibilityRole={over ? 'text' : undefined} accessibilityLabel={over ? dropsSaid('Chapter reward', ch.reward) : undefined}>
          {!over && <Txt style={parts.label}>Chapter reward</Txt>}
          <Drops drops={ch.reward} end={!slim && !over} />
        </View>
      </View>
      <View style={[{ gap: tight ? 10 : 18 }, land && { flex: 1, justifyContent: 'center' }]}>
        {row(0)}{row(5)}
        {/* a chapter not open yet: its gate over the map, the stars that count so far of the stars it opens at */}
        {!open && <View pointerEvents="none" style={styles.gateAt}>
          <Slab paint={DONE} lip={4} radius={4} face={styles.gate} accessible accessibilityRole="text" accessibilityLabel={`Locked: ${before} of ${ch.gate} stars${paid ? ', and the full game' : ''}`}>
            <Star size={13} /><Txt style={styles.gateText}>{`${before} / ${ch.gate}`}</Txt><Glyph id="lock" size={14} color={C.chalk} />
          </Slab>
        </View>}
      </View>
    </Slab>
  );

  // A reactive opponent's card: its mood's tell, and its meter as a new rack starts (the HUD's token, MatchHud.tsx).
  const mp = def?.play.kind === 'match' ? def.play : undefined, rp = def?.play.kind === 'run' ? def.play : undefined; // a match's card, or a run's table
  const foes = mp && foesOf(mp), foe = foes?.[0], boss = mp?.boss, tell = foe && TELLS[foe.tell], gauge = foe?.mood && meter(foe.mood, calm(foe.mood)), live = !!mp && !!def && !!picked(k.live, def), need = ch.gate - before, label = live ? 'Resume' : bits & 1 ? 'Replay' : 'Play'; // a run left after a shot ends where it was saved (App.tsx playStage): no Resume
  // A Getting Weight stage: the spot picker is its star picker, full spot first. A match in play holds its own spot.
  const spots = mp?.spots, chosen = live ? k.live!.spot ?? 0 : spot, races = def && mp ? sheetOf(def, chosen).sides.map(x => x.race) : [def?.race, def?.race]; // the sheet's, as the Play hero's: Winner Stays and Vesper race further than they pay
  // Another stage's match in play goes on first (career/progress.ts resumeFirst); a run left after a shot does not hold the key.
  const first = resumeFirst(k.live, k.live && k.live.id !== id ? stage(k.live.id) : undefined);
  const from = fromOf(mp?.sheet); // a match's set start (Closing Time): a picture of its table beside the line
  const say = foe && (foes!.length > 1 ? thenLine(foes!) : foe.say); // the card's last line; Winner Stays: who comes after the first
  const goal = low ? 14 : tight ? 16 : 18, loan = def && loanOf(def), slotW = (land ? panelW : width - 2 * side) - 24; // goal = a star line's height; a cue on loan's slot, across the panel
  const word = bits & 1 ? 'Cleared' : 'First clear', narrow = slotW < 240 * fs; // the first clear row's label, and a panel too narrow for it (larger text: wider chips)
  // The second key beside Play (SPEC E4): sit the stage out, no stars, after its count of failed tries; only where Play is
  // the plain key (not Resume, not another stage's match first). Saved, the map moves on to the next stage.
  // shortcut: a save that fails does nothing and says nothing, as Play's; show a line if players report a dead key.
  const sit = !paid && can && !!def && payable(bag) && !first && !live && canSitOut(k, id);
  // The one key. A waiting stash (progress.ts boot) holds Play off until the cloud save meets it: no try could be paid before.
  const cta = paid ? { label: 'Unlock', sub: 'In the full game', onPress: () => wall({ chapter: c }, () => {}) }
    : !open ? { label: `${need} more ${need === 1 ? 'star' : 'stars'}`, sub: `Opens at ${ch.gate}`, onPress: () => {}, off: true, small: low || slotW < 230 } // under 230 (667x375) a size down: a two-digit count is cut
    : !def ? { label: 'Coming soon', onPress: () => {}, off: true, slim: true }
    : !can ? { label: 'Locked', sub: `Clear stage ${ch.stages.findIndex((_, i) => !stageOpen(k, c, i + 1)) + 1} first`, onPress: () => {}, off: true }
    : !payable(bag) ? { label, name: SYNC, sub: 'Syncing your save', onPress: () => {}, off: true }
    : first ? { label: `Resume stage ${first.n + 1} first`, sub: first.c === c ? undefined : CAREER.chapters[first.c].name, onPress: () => setAt({ c: first.c, n: first.n }) }
    // an uneven race beside the sit key on a row under 230 wide (667x375) is left to the spot line above: no room for both keys' text (low: the sub a size down fits an even one at 568x320)
    : { label, sub: rp ? undefined : `${mp?.game}-ball${races[0] === races[1] ? ` · Race to ${races[0]}` : sit && slotW < 230 ? '' : ` · Race to ${races.join(' – ')}`}`, onPress: () => playStage(id, chosen) };
  const sitOut = () => { if (careerOut(id)) setAt(next(stash().career) ?? at); };
  const panelGap = tight && land ? 2 : tight || land ? 6 : 8;
  const panel = (
    <Slab paint={DARK} style={land ? { width: panelW } : { flex: 1 }} face={[styles.pane, { gap: panelGap }, low && { padding: 8 }]}>{/* landscape: the smaller gaps, so a two-line stage line and the scouting card's two lines leave the key whole at 852x393; tighter on a short phone, so Dez's card does at 667x375 (#414) */}
      <View ref={textRoom} style={!land && styles.textRoom}><View ref={text} style={{ gap: panelGap }}>
      {!open ? <>
        <Txt accessibilityRole="header" style={parts.title}>Locked</Txt>
        <Txt style={TYPE.body}>{paid ? `The ${ch.name} is in the full game. It opens at ${ch.gate} stars.` : `The ${ch.name} opens at ${ch.gate} stars. You have ${before}: replay a stage for the stars you missed.`}</Txt>
      </> : <>
        <View style={styles.head}>
          <View style={styles.type}><TypeMark type={st.type} size={18} color={C.chalk} /></View>
          <View style={{ flex: 1 }}>
            {/* the stars on the label's line: the name gets the card's width (web has no adjustsFontSizeToFit: "On the Clock" clipped at 667x375) */}
            <View style={styles.head}><Txt style={parts.label}>{`Stage ${n + 1} · ${st.type}`}</Txt>{!slim && <Stars n={starCount(bits)} size={12} />}</View>{/* slim: the label on one line; the map's node shows the stars */}
            <Txt numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} accessibilityRole="header" style={[parts.name, tight && parts.nameTight]}>{def?.name ?? `Stage ${n + 1}`}</Txt>{/* tight: a size down, as the web has no adjustsFontSizeToFit (QA 326: Safety Ghost was cut at 667x375) */}
          </View>
        </View>
        {def && rp ? <>
          {/* a run: the rule line beside a small table with its marks, its lives and balls as chips, then the three goals; a drill: the line and its cue on loan (shot 27) */}
          {loan ? <>
            <Txt numberOfLines={2} style={TYPE.body}>{def.line}</Txt>
            <LoanSlot id={loan} ids={rp.cues} w={slotW} />
          </> : <>
            <View style={parts.who}>
              <Txt numberOfLines={short ? 3 : 4} style={[TYPE.body, { flex: 1 }]}>{def.line}</Txt>
              {cut < 5 && <RunTable play={rp} w={tight ? 92 : 112} />}
            </View>
            <RunChips play={rp} />
          </>}
          <StarLines goals={def.goals} bits={bits} row={goal} />
        </> : def && foe && tell && boss ? <>
          {/* the boss card: who he is, his power with its token as the HUD lights it, his bent rule (the stage's line); the cue to win is on the first clear row */}
          <BossCard foe={foe} boss={boss} line={def.line} rating={def.rating} tag={tell.tag} short={short} />
          <StarLines goals={def.goals} bits={bits} row={goal} />
        </> : def && foe && tell ? <>
          {from ? <View style={parts.who}>
            <Txt numberOfLines={short ? 3 : 4} style={[TYPE.body, { flex: 1 }]}>{def.line}</Txt>
            {cut < 5 && <FromTable t={from} w={tight ? 92 : 112} />}
          </View> : !(spots && cut > 4) && <Txt numberOfLines={2} style={TYPE.body}>{def.line}</Txt>}
          {/* the scouting card: the name, the rating, the style's or mood's tag and a mood's meter, then the tell and what to do about it (Getting Weight: the name and rating only, as the picker takes the room) */}
          {cut < 3 && <View style={parts.card}>
            <FoeRow foe={foe} rating={def.rating} tag={tell.tag} gauge={gauge || undefined} short={slim} />
            {/* shortcut: Getting Weight leaves out the say line too, as it puts the key 18 pt over the panel at 852x393, and a cue on loan (in portrait on a short phone too) or a set start (Closing Time) in landscape both lines for its slot; show them when the panel gets room */}
            {!spots && cut < 2 && !(land ? loan || from : loan && tight) && <>
              {!short && <Txt numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={parts.tell}>{tellLine(foe.tell, foe.mood)}</Txt>}
              <Txt numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={parts.tell} accessibilityLabel={short ? `${tellLine(foe.tell, foe.mood)} ${say}` : undefined}>{say}</Txt>{/* Short: the tell's line goes (the tag names the style), screen readers still say it */}
            </>}
          </View>}
          {loan && <LoanSlot id={loan} w={slotW} row={land || tight} />}
          {spots ? <View style={{ gap: 4 }}>
            {!short && <Txt style={parts.label}>Pick your spot</Txt>}
            <View style={styles.spots} accessibilityRole="radiogroup" accessibilityLabel="Spot">
              {spots.map((sh, i) => {
                const on = i === chosen, got = !!(bits >> i & 1); // got = won at this spot: its star bit (full 1, half 2, even 4)
                return (
                  <Slab key={i} paint={on ? CREAM : DONE} lip={3} radius={4} onPress={() => setSpot(i)} disabled={live && !on} hitSlop={SPOT_SLOP} accessibilityRole="radio" accessibilityState={{ checked: on }} aria-checked={on}
                    accessibilityLabel={`${SPOTS[i]}, ${i + 1} ${i ? 'stars' : 'star'}${got ? ', done' : ''}: ${spotWords(sh, foe.name)}`} style={{ flex: 1 }} face={styles.spot}>
                    <View style={styles.spotTop}><Stars n={i + 1} size={9} color={on ? C.ink : C.chalk} />{got && <Tick size={11} color={on ? C.ink : C.chalk} />}</View>
                    <Txt numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={[styles.spotName, on && { color: C.ink }]}>{SPOTS[i]}</Txt>
                  </Slab>
                );
              })}
            </View>
            <Txt numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={parts.tell}>{spotWords(spots[chosen], foe.name)}</Txt>
          </View> : <StarLines goals={def.goals} bits={bits} row={goal} />}
        </> : <Txt style={TYPE.body}>This stage is not in this build yet.</Txt>}
        {/* under 240 pt (667x375) 3 chips need the whole row and a wrap has no height (#412): the label goes, screen readers still say it */}
        {cut < 4 && <View style={styles.first} accessible={narrow} accessibilityRole={narrow ? 'text' : undefined} accessibilityLabel={narrow ? dropsSaid(word, firstOf(c, n)) : undefined}>
          {!narrow && <Txt style={parts.label}>{word}</Txt>}
          <Drops drops={firstOf(c, n)} dim={!!(bits & 1)} />{/* a boss: with his cue's pieces, which his chapter reward gives */}
        </View>}
      </>}
      </View></View>
      {/* tight: an auto margin, as the spacer costs a gap of its own when the panel is full; not tight, the spacer, so 852x393 draws as before (its fullest panels hang 7 pt into the padding) */}
      {!tight && <View style={{ flex: 1 }} />}
      <View style={[styles.keys, tight && { marginTop: 'auto' }]}>{/* one row, so the panel is no taller at 852x393 */}
        {sit && <SitKey onPress={sitOut} small={low} />}
        <View style={{ flex: 1.25 }}><Cta small={low} {...cta} /></View>
      </View>
    </Slab>
  );
  // Dev builds only: every defined stage, played at once, whatever is open.
  const dev = __DEV__ ? <View style={styles.dev}>{STAGES.map(s => <Chip key={s.id} name={`Dev: play ${s.name}`} onPress={() => playStage(s.id)}>{s.id}</Chip>)}</View> : undefined;
  return (
    <Shell title={!done ? 'Career' : land ? 'Career · finished' : 'Career · done'} back={() => go('home')} extra={dev}>
      <View style={{ flex: 1, flexDirection: land ? 'row' : 'column', gap, paddingHorizontal: side, paddingTop: tight ? 8 : 12, paddingBottom: Math.max(pad.bottom, tight ? 10 : 16) }}>
        {chapters}{map}{panel}
      </View>
    </Shell>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
  chapter: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 11 },
  chapterTall: { flexDirection: 'column', justifyContent: 'center', gap: 2, paddingHorizontal: 4, height: 50 },
  num: { fontFamily: FONT.display, fontSize: 18, lineHeight: 21, color: C.chalk, ...TYPE.num },
  chapterName: { fontFamily: FONT.bold, fontSize: 12.5, lineHeight: 14, color: C.chalk },
  // a narrow list (667x375): a step smaller, so "Tournament" breaks between words
  chapterNameSmall: { fontSize: 11.5, lineHeight: 13 },
  // narrower still (640x360, 568x320): the row's padding and gap and the name a step down again, so "Tournament" and "Penthouse" stay whole (#422)
  chapterNarrow: { paddingHorizontal: 7, gap: 5 },
  // shortcut: under about 550 pt wide (narrower than 568x320) it breaks inside the word again; fit the size to listW if such a phone is supported.
  chapterNameNarrow: { fontSize: 10.5, lineHeight: 12 },
  count: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  small: { fontFamily: FONT.bold, fontSize: 10.5, lineHeight: 13, color: C.chalk, ...TYPE.num },
  pane: { flex: 1, padding: 12 },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  headOver: { flexDirection: 'column', alignItems: 'stretch', gap: 3 },
  titleTight: { fontSize: 20 }, // 375x667: the Penthouse's three reward chips stay on one row beside it, or the panel's key hangs over its foot
  nodes: { flexDirection: 'row', alignItems: 'flex-start' },
  link: { flex: 1, height: 3, backgroundColor: C.chalk },
  ring: { padding: 2, borderWidth: 2 },
  box: { position: 'absolute', top: -7 },
  boxRight: { right: -13, transform: [{ rotate: '-12deg' }] },
  boxLeft: { left: -13, transform: [{ rotate: '12deg' }] },
  gateAt: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, alignItems: 'center', justifyContent: 'center' },
  gate: { flexDirection: 'row', alignItems: 'center', gap: 8, height: 38, paddingHorizontal: 14 },
  gateText: { fontFamily: FONT.display, fontSize: 16, lineHeight: 19, color: C.chalk, ...TYPE.num },
  textRoom: { flexShrink: 1, minHeight: 0, overflow: 'hidden' },
  type: { width: 34, height: 34, borderRadius: 17, backgroundColor: DONE[0], alignItems: 'center', justifyContent: 'center' },
  first: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 22 },
  keys: { flexDirection: 'row', gap: 8 },
  dev: { flexDirection: 'row', flexWrap: 'wrap', flexShrink: 1, gap: 6, marginLeft: 6 }, // every stage's chip, on as many rows as it takes: the coins and diamonds stay on screen
  spots: { flexDirection: 'row', gap: 5 },
  spotTop: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  spot: { height: 40, alignItems: 'center', justifyContent: 'center', gap: 3, paddingHorizontal: 3 },
  spotName: { fontFamily: FONT.bold, fontSize: 11.5, lineHeight: 14, color: C.chalk },
});
