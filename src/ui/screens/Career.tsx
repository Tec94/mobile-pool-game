// Career (SPEC "Career screens"): the six chapters, the chosen chapter's map of ten stages, and the chosen stage's
// panel with the screen's one cream key. Landscape: three columns; portrait: a row of chapter keys, the map, the panel.
// Nothing scrolls and nothing animates: a chapter or a stage switches at once. Every size is from useFrame().
import * as Haptics from 'expo-haptics';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { locked } from '../../account/unlock';
import { token } from '../../career/boss';
import { calm, meter } from '../../career/mood';
import { canSitOut, chapterOpen, chapterStars, dropWords, gateStars, idOf, loanOf, next, payable, picked, place, resumeFirst, stageOpen } from '../../career/progress';
import type { Sheet } from '../../career/sheet';
import { stage, STAGES } from '../../career/stages';
import { TELLS, tellLine } from '../../career/tells';
import { careerOut, stash } from '../../progress';
import { type CueId, CUES } from '../../progress/cues';
import { CAREER } from '../../progress/economy';
import { golden, hazards, lay, litAt, racked, type RunPlay, start } from '../../career/run';
import { HOLES, P } from '../../physics/engine';
import { RAIL } from '../../render/table';
import type { Drop } from '../../progress/loot';
import { starCount } from '../../scenarios/scenarios';
import { SET_SHOTS } from '../../scenarios/sets';
import { BALLS, C, CLOTHS, CREAM, DARK, FONT, MODE } from '../../theme';
import { Star, StarLines, Stars, Tick, TypeMark } from '../CareerMarks';
import { CueArt } from '../CuePicture';
import { Glyph } from '../Glyph';
import { CaseArt, Mark, Piece } from '../loot/icons';
import type { Props, UnlockProps } from '../Menus';
import { Cta, Shell, useFrame } from '../shell';
import { BallArt, Chip, feel, Slab, Txt, TYPE } from '../slab';

const DONE = ['#2C4F49', '#0A1513'] as const, SHUT = ['#142622', '#0A1513'] as const; // a cleared node, and one not open yet
const SYNC = 'Syncing your save: stages wait for the cloud save.'; // as Cues names its keys while the stash waits
const SPOTS = ['Full spot', 'Half spot', 'Even']; // a Getting Weight stage's spots: spot i gives i + 1 stars
const SPOT_SLOP = { top: 2, bottom: 2 }; // a 40 pt tall spot key takes a 44 pt touch (slab.tsx SLOP)
const racks = (n: number) => `${n} ${n === 1 ? 'rack' : 'racks'}`;
// A spot in words: the race of each side and who breaks, nothing else (SPEC D5, open call 2: no ball comes off).
const spotWords = ({ sides: [a, b], breaks }: Sheet, foe: string) =>
  `${a.race === b.race ? `${racks(a.race)} each` : `You need ${racks(a.race)}, ${foe} ${racks(b.race)}`}. ${breaks === 0 ? 'You break' : breaks === 1 ? `${foe} breaks` : 'The break alternates'}.`;

// What a first clear or a chapter reward gives, as small chips: the mark, then the count.
function Drops({ drops, dim }: { drops: Drop[]; dim?: boolean }) {
  return (
    <View style={[styles.drops, dim && { opacity: 0.5 }]}>
      {drops.map((d, i) => (
        <View key={i} style={styles.drop} accessible accessibilityRole="text" accessibilityLabel={dropWords(d)}>
          {d.kind === 'case' ? <CaseArt id={d.case!} size={30} /> : d.kind === 'coins' ? <Mark id="coin" size={14} /> : d.kind === 'diamonds' ? <Mark id="diamond" size={14} /> : <Piece size={14} rarity={d.kind === 'wild' ? d.rarity : undefined} />}
          <Txt style={styles.dropText}>{d.kind === 'cue' ? CUES[d.id!].name : d.kind === 'coins' || d.kind === 'diamonds' ? d.n : `×${d.n}`}</Txt>
        </View>
      ))}
    </View>
  );
}
// Six bars for a rating on the tier scale, a part bar for a part of a tier (as the bracket's card shows one).
const Pips = ({ rating }: { rating: number }) => (
  <View style={styles.pips} accessible accessibilityRole="text" accessibilityLabel={`Rating ${rating.toFixed(1)} of 6`}>
    {Array.from({ length: 6 }, (_, i) => <View key={i} style={[styles.pip, { opacity: rating >= i + 1 ? 1 : rating > i ? 0.6 : 0.22 }]} />)}
  </View>
);

export function Career({ go, full, wall, playStage }: Pick<Props, 'go'> & Pick<UnlockProps, 'full' | 'wall'> & { playStage: (id: string, spot?: number) => void }) {
  const { land, side, pad, width, height, fs } = useFrame(), bag = stash(), k = bag.career;
  // Opens on the match in play, else on the next stage to play.
  const [at, setAt] = useState(() => (k.live && place(k.live.id)) || next(k) || { c: 0, n: 0 }), [spot, setSpot] = useState(0);
  const { c, n } = at, ch = CAREER.chapters[c], id = idOf(c, n), st = ch.stages[n], def = stage(id), bits = k.stars[id] ?? 0;
  const before = gateStars(k, c);
  const paid = locked({ chapter: c }, full), open = chapterOpen(k, c) && !paid, can = open && stageOpen(k, c, n);
  // A chapter opens on its furthest open stage.
  const pick = (to: number) => { if (to !== c) feel(Haptics.selectionAsync); setAt({ c: to, n: Math.max(0, CAREER.chapters[to].stages.findLastIndex((_, i) => stageOpen(k, to, i))) }); };
  const tight = height < (land ? 390 : 720) * fs; // a short phone (375x667 in portrait), or larger system text: smaller gaps, so the panel fits
  const gap = tight ? 6 : 10, listW = land ? Math.min(136, 0.17 * width) : 0, panelW = land ? Math.min(300, 0.36 * (width - 2 * side)) : 0;
  const mapW = land ? width - 2 * side - listW - panelW - 2 * gap : width - 2 * side, node = Math.max(30, Math.min(44, (mapW - 24 - 4 * 10) / 5));

  const chapters = (
    <View style={land ? { width: listW, gap: 6 } : { flexDirection: 'row', gap: 6 }} accessibilityRole="radiogroup" accessibilityLabel="Chapter">
      {CAREER.chapters.map((x, i) => {
        const on = i === c, ok = chapterOpen(k, i) && !locked({ chapter: i }, full), got = chapterStars(k, i);
        return (
          <Slab key={x.id} paint={on ? DONE : DARK} lip={4} radius={4} onPress={() => pick(i)} accessibilityRole="radio" accessibilityState={{ checked: on }} aria-checked={on}
            accessibilityLabel={`Chapter ${i + 1}, ${x.name}, ${ok ? `${got} of ${3 * x.stages.length} stars` : 'locked'}`} style={{ flex: 1 }} face={[styles.chapter, !land && styles.chapterTall, on && styles.chosen]}>
            <Txt style={[styles.num, !ok && !on && { opacity: 0.6 }]}>{i + 1}</Txt>
            <View style={land ? { flex: 1 } : { alignItems: 'center' }}>
              {land && <Txt numberOfLines={2} style={[styles.chapterName, listW < 124 && styles.chapterNameSmall, !ok && !on && { opacity: 0.6 }]}>{x.name}</Txt>}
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
                <Slab paint={now ? CREAM : done ? DONE : SHUT} lip={3} radius={s.type === 'boss' ? 6 : node / 2} onPress={() => setAt({ c, n: i })} hitSlop={4}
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
      <View style={styles.head}>
        <View style={{ flexShrink: 1 }}>
          <Txt numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} accessibilityRole="header" style={styles.title}>{ch.name}</Txt>
          <View style={styles.count}><Star size={10} /><Txt style={styles.small}>{`${chapterStars(k, c)} / ${3 * ch.stages.length}`}</Txt></View>
        </View>
        <View style={{ alignItems: 'flex-end', gap: 3 }}>
          <Txt style={styles.label}>Chapter reward</Txt>
          <Drops drops={ch.reward} />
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
  const foe = mp?.foe, boss = mp?.boss, tell = foe && TELLS[foe.tell], gauge = foe?.mood && meter(foe.mood, calm(foe.mood)), live = !!mp && !!def && !!picked(k.live, def), need = ch.gate - before, label = live ? 'Resume' : bits & 1 ? 'Replay' : 'Play'; // a run left after a shot ends where it was saved (App.tsx playStage): no Resume
  // A Getting Weight stage: the spot picker is its star picker, full spot first. A match in play holds its own spot.
  const spots = mp?.spots, chosen = live ? k.live!.spot ?? 0 : spot, races = spots?.[chosen].sides.map(x => x.race) ?? [def?.race, def?.race];
  // Another stage's match in play goes on first (career/progress.ts resumeFirst); a run left after a shot does not hold the key.
  const first = resumeFirst(k.live, k.live && k.live.id !== id ? stage(k.live.id) : undefined);
  const loan = def && loanOf(def), slotW = (land ? panelW : width - 2 * side) - 24; // a cue on loan's slot, across the panel
  // The second key beside Play (SPEC E4): sit the stage out, no stars, after its count of failed tries; only where Play is
  // the plain key (not Resume, not another stage's match first). Saved, the map moves on to the next stage.
  // shortcut: a save that fails does nothing and says nothing, as Play's; show a line if players report a dead key.
  const sit = !paid && can && !!def && payable(bag) && !first && !live && canSitOut(k, id);
  // The one key. A waiting stash (progress.ts boot) holds Play off until the cloud save meets it: no try could be paid before.
  const cta = paid ? { label: 'Unlock', sub: 'In the full game', onPress: () => wall({ chapter: c }, () => {}) }
    : !open ? { label: `${need} more ${need === 1 ? 'star' : 'stars'}`, sub: `Opens at ${ch.gate}`, onPress: () => {}, off: true }
    : !def ? { label: 'Coming soon', onPress: () => {}, off: true, slim: true }
    : !can ? { label: 'Locked', sub: `Clear stage ${ch.stages.findIndex((_, i) => !stageOpen(k, c, i + 1)) + 1} first`, onPress: () => {}, off: true }
    : !payable(bag) ? { label, name: SYNC, sub: 'Syncing your save', onPress: () => {}, off: true }
    : first ? { label: `Resume stage ${first.n + 1} first`, sub: first.c === c ? undefined : CAREER.chapters[first.c].name, onPress: () => setAt({ c: first.c, n: first.n }) }
    // an uneven race beside the sit key on a row under 230 wide (667x375) is left to the spot line above: no room for both keys' text
    : { label, sub: rp ? undefined : `${mp?.game}-ball${races[0] === races[1] ? ` · Race to ${races[0]}` : sit && slotW < 230 ? '' : ` · Race to ${races.join(' – ')}`}`, onPress: () => playStage(id, chosen) };
  const sitOut = () => { if (careerOut(id)) setAt(next(stash().career) ?? at); };
  const panel = (
    <Slab paint={DARK} style={land ? { width: panelW } : { flex: 1 }} face={[styles.pane, { gap: tight || land ? 6 : 8 }]}>{/* landscape: the smaller gaps, so a two-line stage line and the scouting card's two lines leave the key whole at 852x393 */}
      {!open ? <>
        <Txt accessibilityRole="header" style={styles.title}>Locked</Txt>
        <Txt style={TYPE.body}>{paid ? `The ${ch.name} is in the full game. It opens at ${ch.gate} stars.` : `The ${ch.name} opens at ${ch.gate} stars. You have ${before}: replay a stage for the stars you missed.`}</Txt>
      </> : <>
        <View style={styles.head}>
          <View style={styles.type}><TypeMark type={st.type} size={18} color={C.chalk} /></View>
          <View style={{ flex: 1 }}>
            <Txt style={styles.label}>{`Stage ${n + 1} · ${st.type}`}</Txt>
            <Txt numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} accessibilityRole="header" style={[styles.name, tight && styles.nameTight]}>{def?.name ?? `Stage ${n + 1}`}</Txt>{/* tight: a size down, as the web has no adjustsFontSizeToFit (QA 326: Safety Ghost was cut at 667x375) */}
          </View>
          <Stars n={starCount(bits)} size={12} />
        </View>
        {def && rp ? <>
          {/* a run: the rule line beside a small table with its marks, its lives and balls as chips, then the three goals; a drill: the line and its cue on loan (shot 27) */}
          {loan ? <>
            <Txt numberOfLines={2} style={TYPE.body}>{def.line}</Txt>
            <LoanSlot id={loan} w={slotW} row={land} />
          </> : <>
            <View style={styles.who}>
              <Txt numberOfLines={4} style={[TYPE.body, { flex: 1 }]}>{def.line}</Txt>
              <RunTable play={rp} w={tight ? 92 : 112} />
            </View>
            <View style={styles.drops}>
              {!!rp.lives && <View style={styles.drop}>{Array.from({ length: rp.lives }, (_, i) => <View key={i} style={styles.life} />)}<Txt style={styles.dropText}>{`${rp.lives} ${rp.rule === 'high' ? 'misses' : 'lives'}`}</Txt></View>}
              <View style={styles.drop}><Txt style={styles.dropText}>{'racks' in rp.table ? `${rp.table.racks} racks of ${rp.table.rack}` : 'rack' in rp.table ? `${rp.table.rack} balls` : `${rp.table.layouts.length} ${rp.rule === 'oneshot' ? 'tables' : 'set shots'}`}</Txt></View>
            </View>
          </>}
          <StarLines goals={def.goals} bits={bits} row={tight ? 16 : 18} />
        </> : def && foe && tell && boss ? <>
          {/* the boss card: who he is, his power with its token as the HUD lights it, his bent rule (the stage's line); the cue to win is on the first clear row */}
          <View style={styles.card}>
            <View style={styles.who}>
              <BallArt n={foe.name.charCodeAt(0) % 7 + 1} size={24} label={foe.name[0]} />
              <Txt numberOfLines={1} style={[styles.foe, { flexShrink: 1 }]}>{foe.name}</Txt>
              <Pips rating={def.rating} />
              {!!tell.tag && <Txt style={styles.label}>{tell.tag}</Txt>}
            </View>
            <View style={styles.who}>
              <Txt style={[styles.label, styles.key]}>Power</Txt>
              <View style={styles.token}><Txt style={styles.tokenText}>{token(boss).text}</Txt></View>
              <Txt numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={[styles.tell, { flex: 1 }]}>{boss.power}</Txt>
            </View>
            <View style={styles.who}>
              <Txt style={[styles.label, styles.key]}>Bent rule</Txt>
              <Txt numberOfLines={2} style={[styles.tell, { flex: 1 }]}>{def.line}</Txt>
            </View>
          </View>
          <StarLines goals={def.goals} bits={bits} row={tight ? 16 : 18} />
        </> : def && foe && tell ? <>
          <Txt numberOfLines={2} style={TYPE.body}>{def.line}</Txt>
          {/* the scouting card: the name, the rating, the style's or mood's tag and a mood's meter, then the tell and what to do about it (Getting Weight: the name and rating only, as the picker takes the room) */}
          <View style={styles.card}>
            <View style={styles.who}>
              <BallArt n={foe.name.charCodeAt(0) % 7 + 1} size={24} label={foe.name[0]} />
              <Txt numberOfLines={1} style={[styles.foe, { flexShrink: 1 }]}>{foe.name}</Txt>
              <Pips rating={def.rating} />
              {!!tell.tag && <Txt style={styles.label}>{tell.tag}</Txt>}
              {gauge && <Txt accessibilityLabel={`Meter: ${gauge.label}`} style={styles.tell}>{gauge.text}</Txt>}
            </View>
            {/* shortcut: Getting Weight leaves out the say line too, as it puts the key 18 pt over the panel at 852x393, and a cue on loan in landscape both lines for its slot; show them when the panel gets room */}
            {!spots && !(loan && land) && <>
              <Txt numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={styles.tell}>{tellLine(foe.tell, foe.mood)}</Txt>
              <Txt numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={styles.tell}>{foe.say}</Txt>
            </>}
          </View>
          {loan && <LoanSlot id={loan} w={slotW} row={land} />}
          {spots ? <View style={{ gap: 4 }}>
            <Txt style={styles.label}>Pick your spot</Txt>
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
            <Txt numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={styles.tell}>{spotWords(spots[chosen], foe.name)}</Txt>
          </View> : <StarLines goals={def.goals} bits={bits} row={tight ? 16 : 18} />}
        </> : <Txt style={TYPE.body}>This stage is not in this build yet.</Txt>}
        <View style={styles.first}>
          <Txt style={styles.label}>{bits & 1 ? 'Cleared' : 'First clear'}</Txt>
          <Drops drops={boss ? [...st.first, ...ch.reward.filter(d => d.kind === 'piece' && d.id === boss.cue)] : st.first} dim={!!(bits & 1)} />{/* a boss: with his cue's pieces, which his chapter reward gives */}
        </View>
      </>}
      <View style={{ flex: 1 }} />
      <View style={styles.keys}>{/* one row, so the panel is no taller at 852x393 */}
        {sit && <Slab paint={DONE} lip={3} radius={4} onPress={sitOut} accessibilityLabel="Sit one out, no stars" style={{ flex: 1 }} face={styles.sit}>
          <Txt numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.8} style={styles.sitText}>{'Sit\u00a0one\u00a0out\u00a0· no\u00a0stars'}</Txt>{/* no-break spaces: it wraps after the dot only */}
        </Slab>}
        <View style={{ flex: 1.25 }}><Cta {...cta} /></View>
      </View>
    </Slab>
  );
  // Dev builds only: every defined stage, played at once, whatever is open.
  const dev = __DEV__ ? <View style={styles.dev}>{STAGES.map(s => <Chip key={s.id} name={`Dev: play ${s.name}`} onPress={() => playStage(s.id)}>{s.id}</Chip>)}</View> : undefined;
  return (
    <Shell title="Career" back={() => go('home')} extra={dev}>
      <View style={{ flex: 1, flexDirection: land ? 'row' : 'column', gap, paddingHorizontal: side, paddingTop: tight ? 8 : 12, paddingBottom: Math.max(pad.bottom, tight ? 10 : 16) }}>
        {chapters}{map}{panel}
      </View>
    </Shell>
  );
}

// A run stage's table, small: its balls and its marks as a try lays them (seed 1; a racked stage its rack; set shots the
// first, with its cue ball, its marked pocket and its gate), for the panel. w = its width in points.
function RunTable({ play, w }: { play: RunPlay; w: number }) {
  const s = w / (P.L + 2 * RAIL), h = (P.W + 2 * RAIL) * s, at = (x: number, y: number) => ({ left: (x + RAIL) * s, top: (P.W + RAIL - y) * s }); // landscape, as the table screen draws it: y up
  const dot = (x: number, y: number, d: number) => ({ ...at(x, y), position: 'absolute' as const, width: d, height: d, borderRadius: d / 2, marginLeft: -d / 2, marginTop: -d / 2 });
  const set = 'layouts' in play.table ? SET_SHOTS[play.table.layouts[0]] : undefined, tb = play.table as { rack: number; racked?: true };
  const balls = set ? set.balls.map(([, x, y]) => [x, y]) : tb.racked ? racked(tb.rack, P.L, P.W, P.R) : lay(tb.rack, 1, P.L, P.W, P.R);
  const ring = set ? set.goal.pocket ?? -1 : litAt(start(play, 1).marks), pocket = 2 * HOLES[0][2] * s, d = Math.max(5, 2 * P.R * s * 1.6), g = set?.gate;
  const grey = hazards(play.marks), gold = golden(play.marks), low = play.rule === 'runup', fuse = play.rule === 'fuse', call = play.rule === 'high' ? 2 : -1; // Hazard Balls; High Run: a pocket called, in the call ring's red
  const gate = g && { ...at((g[0][0] + g[1][0]) / 2, (g[0][1] + g[1][1]) / 2), width: Math.hypot(g[1][0] - g[0][0], g[1][1] - g[0][1]) * s, ang: Math.atan2(g[0][1] - g[1][1], g[1][0] - g[0][0]) }; // the gate's middle, length and slope on screen (y down)
  return (
    <View style={{ width: w, height: h, borderRadius: 4, backgroundColor: C.frame }} accessible accessibilityRole="image" accessibilityLabel={set?.count ? `A set table of ${set.balls.length} balls` : set ? `A set shot${g ? ' with a gate' : ''} and its pocket marked` : `A table of ${tb.rack} balls${tb.racked ? ', racked' : play.rule === 'lit' ? ' with one pocket lit' : play.rule === 'felt' ? ' with a gold ring and a red ring' : call >= 0 ? ', a pocket called' : play.rule === 'six' ? ', one for each pocket' : gold.length ? ', one of them gold' : low ? ', the lowest pays double' : fuse ? ', each on a fuse' : grey.length ? `, ${grey.length} of them grey` : ''}`}>
      <View style={{ position: 'absolute', left: RAIL * s, top: RAIL * s, width: P.L * s, height: P.W * s, backgroundColor: CLOTHS[0].felt }} />
      {HOLES.map(([x, y], k) => <View key={k} style={[dot(x, y, pocket), { backgroundColor: C.pocket }]} />)}
      {play.marks.map((m, k) => m.t === 'ring' && <View key={k} style={[dot(m.at[0], m.at[1], 2 * m.at[2] * s), { borderWidth: 1.5, borderColor: m.tone === 'gold' ? C.gold : C.warn }]} />)}{/* Hot Felt's rings */}
      {play.rule === 'six' && HOLES.map(([x, y], k) => <View key={k} style={[dot(x, y, pocket - 1), { borderWidth: 1.5, borderColor: C.chalk }]} />)}{/* Six for Six: each pocket asks for its ball */}
      {HOLES.map(([x, y], k) => (k === ring || k === call) && <View key={k} style={[dot(x, y, pocket + 6), { borderWidth: 2, borderColor: k === call ? C.call : C.gold }]} />)}{/* the lit (or marked) pocket: a gold ring round it */}
      {gate && <View style={{ position: 'absolute', left: gate.left - gate.width / 2, top: gate.top - 1, width: gate.width, height: 2, backgroundColor: C.gold, transform: [{ rotate: `${gate.ang}rad` }] }} />}
      {set && <View style={[dot(...set.cue, d), { backgroundColor: C.white }]} />}
      {balls.map(([x, y], i) => <View key={i} style={[dot(x, y, d), { backgroundColor: grey.includes(i + 1) ? C.hazard : gold.includes(i + 1) ? C.gold : BALLS[i % 8] }]} />)}
      {balls.map(([x, y], i) => gold.includes(i + 1) && <View key={i} style={[dot(x, y, d + 5), { borderWidth: 1.5, borderColor: C.gold }]} />)}{/* Golden Ball: the gold's ring, as on the table (only the rings play draws) */}
    </View>
  );
}
// A cue on loan (prototype shot 27): the whole cue on a dark slot, and under it a bar with its name and trick, tonight
// only. w = its width in points. row = one row, a short cue beside the bar in smaller type (landscape: the slot takes the
// height of one line, so the key stays in the panel at 852x393); a narrower phone fits or cuts the name and trick, never
// tonight only.
function LoanSlot({ id, w, row = false }: { id: CueId; w: number; row?: boolean }) {
  const cue = CUES[id], art = row ? Math.round(0.22 * w) : w - 16;
  return (
    <View style={[styles.loan, row && styles.loanRow]} accessible accessibilityRole="text" accessibilityLabel={`On loan, tonight only: the ${cue.name}. ${cue.trick}: ${cue.does}`}>
      <View style={[styles.loanArt, row && { height: 22, width: art + 12 }]}><CueArt id={id} w={art} h={row ? 12 : 18} whole /></View>
      <View style={[styles.loanBar, row && { flex: 1, height: 22 }]}>
        <Txt numberOfLines={1} adjustsFontSizeToFit={row} minimumFontScale={0.7} style={[styles.loanText, row && styles.loanTextRow, { flexShrink: 1 }]}>{`${cue.name} · ${cue.trick}`}</Txt>
        <Txt numberOfLines={1} style={[styles.loanText, row && styles.loanTextRow, { flexShrink: 0 }]}>Tonight only</Txt>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
  chapter: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 9, borderWidth: 2, borderColor: 'transparent' },
  chapterTall: { flexDirection: 'column', justifyContent: 'center', gap: 2, paddingHorizontal: 2, height: 50 },
  chosen: { borderColor: C.chalk },
  num: { fontFamily: FONT.display, fontSize: 18, lineHeight: 21, color: C.chalk, ...TYPE.num },
  chapterName: { fontFamily: FONT.bold, fontSize: 12.5, lineHeight: 14, color: C.chalk },
  // a narrow list (667x375): a step smaller, so "Tournament" breaks between words. shortcut: under about 640 pt wide it breaks inside the word again; fit the size to listW if such a phone is supported.
  chapterNameSmall: { fontSize: 11.5, lineHeight: 13 },
  count: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  small: { fontFamily: FONT.bold, fontSize: 10.5, lineHeight: 13, color: C.chalk, ...TYPE.num },
  pane: { flex: 1, padding: 12 },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  title: { fontFamily: FONT.display, fontSize: 22, lineHeight: 25, color: C.chalk, letterSpacing: -0.3 },
  name: { fontFamily: FONT.display, fontSize: 19, lineHeight: 22, color: C.chalk },
  nameTight: { fontSize: 17, lineHeight: 20 },
  label: { fontFamily: FONT.bold, fontSize: 10, lineHeight: 13, color: C.chalk, opacity: 0.6, textTransform: 'uppercase', letterSpacing: 0.6 },
  drops: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  drop: { flexDirection: 'row', alignItems: 'center', gap: 4, height: 22, paddingHorizontal: 6, borderRadius: 3, backgroundColor: '#0A151366' },
  life: { width: 8, height: 8, borderRadius: 4, backgroundColor: C.chalk },
  dropText: { fontFamily: FONT.bold, fontSize: 12, lineHeight: 15, color: C.chalk, ...TYPE.num },
  nodes: { flexDirection: 'row', alignItems: 'flex-start' },
  link: { flex: 1, height: 3, backgroundColor: C.chalk },
  ring: { padding: 2, borderWidth: 2 },
  box: { position: 'absolute', top: -7 },
  boxRight: { right: -13, transform: [{ rotate: '-12deg' }] },
  boxLeft: { left: -13, transform: [{ rotate: '12deg' }] },
  gateAt: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, alignItems: 'center', justifyContent: 'center' },
  gate: { flexDirection: 'row', alignItems: 'center', gap: 8, height: 38, paddingHorizontal: 14 },
  gateText: { fontFamily: FONT.display, fontSize: 16, lineHeight: 19, color: C.chalk, ...TYPE.num },
  type: { width: 34, height: 34, borderRadius: 17, backgroundColor: DONE[0], alignItems: 'center', justifyContent: 'center' },
  card: { gap: 2 },
  who: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 2 },
  foe: { fontFamily: FONT.display, fontSize: 15, lineHeight: 18, color: C.chalk },
  pips: { flexDirection: 'row', gap: 2 },
  pip: { width: 6, height: 11, borderRadius: 1, backgroundColor: C.chalk },
  tell: { fontFamily: FONT.semi, fontSize: 12.5, lineHeight: 16, color: C.chalk, opacity: 0.85 },
  first: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 22 },
  keys: { flexDirection: 'row', gap: 8 },
  sit: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
  sitText: { fontFamily: FONT.bold, fontSize: 13, lineHeight: 16, color: C.chalk, textAlign: 'center' },
  key: { width: 62 }, // the boss card's row labels, in a column
  token: { paddingHorizontal: 6, height: 20, borderRadius: 3, backgroundColor: C.chalk, justifyContent: 'center' }, // lit, as the HUD shows it when he lines up a bank
  tokenText: { fontFamily: FONT.bold, fontSize: 11.5, lineHeight: 14, color: C.ink },
  dev: { flexDirection: 'row', flexWrap: 'wrap', flexShrink: 1, gap: 6, marginLeft: 6 }, // every stage's chip, on as many rows as it takes: the coins and diamonds stay on screen
  spots: { flexDirection: 'row', gap: 5 },
  spotTop: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  spot: { height: 40, alignItems: 'center', justifyContent: 'center', gap: 3, paddingHorizontal: 3 },
  spotName: { fontFamily: FONT.bold, fontSize: 11.5, lineHeight: 14, color: C.chalk },
  loan: { borderRadius: 4, overflow: 'hidden', backgroundColor: '#0A1513' },
  loanRow: { flexDirection: 'row' },
  loanArt: { height: 26, alignItems: 'center', justifyContent: 'center' },
  loanBar: { flexDirection: 'row', justifyContent: 'space-between', gap: 8, paddingHorizontal: 8, height: 18, alignItems: 'center', backgroundColor: MODE.cues[0] },
  loanText: { fontFamily: FONT.bold, fontSize: 10.5, lineHeight: 13, color: C.ink, textTransform: 'uppercase', letterSpacing: 0.5 },
  loanTextRow: { fontSize: 9, lineHeight: 11, letterSpacing: 0.3 },
});
