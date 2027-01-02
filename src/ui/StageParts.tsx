// The parts of a Career stage that the Career screen's panel and the Play hero (Home.tsx) both draw: what a first clear
// gives, the opponent's row, the boss card, a run's table and its chips, a match's set start, and a cue on loan. Every size comes in from the
// caller, which has it from useFrame().
import { Platform, StyleSheet, View } from 'react-native';
import type { Boss } from '../career/boss';
import { idOf } from '../career/progress';
import { golden, hazards, lay, litAt, racked, type RunPlay, start } from '../career/run';
import { type Foe, stage } from '../career/stages';
import { HOLES, P } from '../physics/engine';
import { profile, stash } from '../progress';
import { preview } from '../progress/cases';
import { type CueId, CUES } from '../progress/cues';
import { CAREER } from '../progress/economy';
import { dropSaid } from '../progress/income';
import type { Drop } from '../progress/loot';
import { RAIL } from '../render/table';
import { SET_SHOTS } from '../scenarios/sets';
import { NICK } from '../tournament/bracket';
import type { Snap } from '../tournament/snap';
import { BALLS, C, CLOTHS, FONT, MODE } from '../theme';
import { CueArt } from './CuePicture';
import { CaseArt, Mark, Piece } from './loot/icons';
import { BallArt, num, Slab, Txt, TYPE } from './slab';

export const DONE = ['#2C4F49', '#0A1513'] as const; // a cleared node, a gate and the second key
export const SYNC = 'Syncing your save: stages wait for the cloud save.'; // Play's name while the stash waits, as Cues names its keys
export const racks = (n: number) => `${n} ${n === 1 ? 'rack' : 'racks'}`;
// What a stage's first clear gives: a boss's with his cue's pieces, which his chapter reward gives.
export function firstOf(c: number, n: number) {
  const ch = CAREER.chapters[c], st = ch.stages[n], boss = stage(idOf(c, n));
  const cue = boss?.play.kind === 'match' ? boss.play.boss?.cue : undefined;
  return cue ? [...st.first, ...ch.reward.filter(d => d.kind === 'piece' && d.id === cue)] : st.first;
}
// The second key beside Play (SPEC E4): sit the stage out, no stars. No-break spaces: it wraps after the dot only.
export const SitKey = ({ onPress, small }: { onPress: () => void; small?: boolean }) => ( // small: a size down, so "Sit one out" stays whole on a 75 pt key (568x320; web has no adjustsFontSizeToFit)
  <Slab paint={DONE} lip={3} radius={4} onPress={onPress} accessibilityLabel="Sit one out, no stars" style={{ flex: 1, alignSelf: 'stretch' }} face={styles.sit}>
    <Txt numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.8} style={[styles.sitText, small && styles.sitSmall]}>{'Sit\u00a0one\u00a0out\u00a0· no\u00a0stars'}</Txt>
  </Slab>
);

// A reward as small chips, in the menus and on the lesson and scenario card: the mark, then the count.
// num = the width kept for each count, so the chips stay as the counts change.
interface RewardsProps { drops: Drop[]; dim?: boolean; end?: boolean; num?: number }
export function Rewards({ drops, dim, end, num: numW }: RewardsProps) {
  return (
    <View style={[styles.drops, dim && { opacity: 0.5 }, end && { justifyContent: 'flex-end' }]}>
      {drops.map((d, i) => (
        <View key={i} style={styles.drop} accessible accessibilityRole="text" role={Platform.OS === 'web' ? 'img' : undefined} accessibilityLabel={dropSaid(d)}>{/* the web drops a label from a plain box */}
          {d.kind === 'case' ? <CaseArt id={d.case!} size={30} /> : d.kind === 'xp' ? <Mark id="xp" size={14} /> : d.kind === 'coins' ? <Mark id="coin" size={14} /> : d.kind === 'diamonds' ? <Mark id="diamond" size={14} /> : <Piece size={14} rarity={d.kind === 'wild' ? d.rarity : undefined} />}
          <Txt style={[styles.dropText, !!numW && { width: numW, textAlign: 'right' }]}>{d.kind === 'cue' ? CUES[d.id!].name : d.kind === 'xp' || d.kind === 'coins' || d.kind === 'diamonds' ? num(d.n) : `×${d.n}`}</Txt>
        </View>
      ))}
    </View>
  );
}
// What a first clear or a chapter reward gives, as paid now (cases.ts preview, #408): a maxed cue's pieces as coins in
// one coins chip, so at most one chip more (a cue filled part way keeps some pieces and pays the rest as coins).
export const Drops = ({ drops, ...rest }: RewardsProps) => <Rewards drops={preview(profile(), stash(), drops)} {...rest} />;
// The drops in words, for a row whose label is hidden: "First clear: 100 coins, 1 Tour Case, 15 Banker pieces".
export const dropsSaid = (word: string, drops: Drop[]) => `${word}: ${preview(profile(), stash(), drops).map(d => dropSaid(d)).join(', ')}`;
// Six bars for a rating on the tier scale, a part bar for a part of a tier (as the bracket's card shows one).
export const Pips = ({ rating }: { rating: number }) => (
  <View style={styles.pips} accessible accessibilityRole="text" accessibilityLabel={`Rating ${rating.toFixed(1)} of 6`}>
    {Array.from({ length: 6 }, (_, i) => <View key={i} style={[styles.pip, { opacity: rating >= i + 1 ? 1 : rating > i ? 0.6 : 0.22 }]} />)}
  </View>
);
// The opponent's row of a scouting card: the ball, the name, the rating, the style's or mood's tag and a mood's meter.
// short (the Career under 350 pt): no pips, so the name shows whole beside the tag; native screen readers still get the rating.
export function FoeRow({ foe, rating, tag, gauge, short }: { foe: Foe; rating: number; tag?: string; gauge?: { label: string; text: string }; short?: boolean }) {
  return (
    <View style={styles.who}>
      <BallArt n={foe.name.charCodeAt(0) % 7 + 1} size={24} label={foe.name[0]} />
      <Txt numberOfLines={1} style={[styles.foe, { flexShrink: 1 }]} accessibilityRole={short ? 'text' : undefined} accessibilityLabel={short ? `${foe.name}, rating ${rating.toFixed(1)} of 6` : undefined}>{foe.name}</Txt>
      {!short && <Pips rating={rating} />}
      {!!tag && <Txt style={styles.label}>{tag}</Txt>}
      {gauge && <Txt accessibilityLabel={`Meter: ${gauge.label}`} style={styles.tell}>{gauge.text}</Txt>}
    </View>
  );
}
// A card's second line for a stage of more than one opponent (Winner Stays): the ones after the first, with their styles.
export const thenLine = (foes: Foe[]) => `Then ${foes.slice(1).map(f => (f.style ? `${f.name}, ${NICK[f.style].replace(/^The /, '')}` : f.name)).join('; ')}.`; // the nicknames without "The": with it the line is cut at 667x375
// The boss card: who he is, his power (its token, named by his cue's trick and lit, in the label column, so the power's
// line has the row's width to wrap in at 667x375), and his bent rule or the player's clock (the stage's line).
export function BossCard({ foe, boss, line, rating, tag, short }: { foe: Foe; boss: Boss; line: string; rating: number; tag?: string; short?: boolean }) {
  const trick = CUES[boss.cue].trick, rule = boss.bent ? 'Bent rule' : boss.clock ? 'Your clock' : 'Each rack'; // Vesper: the rule of each rack is the picked boss's
  // short (Career under 350 pt): no opponent's row, as the stage's name is his; screen readers still get his rating and style (Vesper's line names its rule)
  const said = `${foe.name}, rating ${rating.toFixed(1)} of 6${tag ? `, ${tag}` : ''}.${boss.power ? ` Power: ${trick}, ${boss.power}` : ''} ${line.startsWith(rule) ? '' : `${rule}: `}${line}`;
  return (
    <View style={styles.card} accessible={short} accessibilityRole={short ? 'text' : undefined} accessibilityLabel={short ? said : undefined}>
      {!short && <FoeRow foe={foe} rating={rating} tag={tag} />}
      {!!boss.power && <View style={styles.who}>{/* a boss with no power names none (Vesper, on the Heirloom) */}
        <View style={styles.key} accessible accessibilityLabel={`Power: ${trick}`}><View style={styles.token}><Txt numberOfLines={1} style={styles.tokenText}>{trick}</Txt></View></View>
        <Txt numberOfLines={2} style={[styles.tell, { flex: 1 }]}>{boss.power}</Txt>
      </View>}
      <View style={[styles.who, short && styles.over]}>{/* short: the label over the line, so the line has the row's width and is not cut */}
        <Txt style={[styles.label, styles.key]}>{rule}</Txt>
        <Txt numberOfLines={3} style={[styles.tell, !short && { flex: 1 }]}>{line}</Txt>
      </View>
    </View>
  );
}
// A run's lives and balls (or set shots), as chips.
export function RunChips({ play }: { play: RunPlay }) {
  return (
    <View style={styles.drops}>
      {!!play.lives && <View style={styles.drop}>{Array.from({ length: play.lives }, (_, i) => <View key={i} style={styles.life} />)}<Txt style={styles.dropText}>{`${play.lives} ${play.rule === 'high' ? 'misses' : 'lives'}`}</Txt></View>}
      <View style={styles.drop}><Txt style={styles.dropText}>{'racks' in play.table ? `${play.table.racks} racks of ${play.table.rack}` : 'rack' in play.table ? `${play.table.rack} balls` : `${play.table.layouts.length} ${play.rule === 'oneshot' ? 'tables' : 'set shots'}`}</Txt></View>
    </View>
  );
}

// A run stage's table, small: its balls and its marks as a try lays them (seed 1; a racked stage its rack; set shots the
// first, with its cue ball, its marked pocket and its gate). w = its width in points.
export function RunTable({ play, w }: { play: RunPlay; w: number }) {
  const set = 'layouts' in play.table ? SET_SHOTS[play.table.layouts[0]] : undefined, tb = play.table as { rack: number; racked?: true };
  const balls = set ? set.balls.map(([, x, y]) => [x, y]) : tb.racked ? racked(tb.rack, P.L, P.W, P.R) : lay(tb.rack, 1, P.L, P.W, P.R);
  const grey = hazards(play.marks), gold = golden(play.marks), g = set?.gate, call = play.rule === 'high' ? 2 : -1; // Hazard Balls; Golden Ball; High Run: a pocket called, in the call ring's red
  return <TableArt w={w} cue={set?.cue} balls={balls.map(([x, y], i) => [x, y, grey.includes(i + 1) ? C.hazard : gold.includes(i + 1) ? C.gold : BALLS[i % 8]])} ring={set ? set.goal.pocket ?? -1 : litAt(start(play, 1).marks)} gate={g}
    rings={play.marks.flatMap(m => (m.t === 'ring' ? [m] : []))} call={call} pockets={play.rule === 'six'} ringed={gold.map(id => id - 1)}
    label={set?.count ? `A set table of ${set.balls.length} balls` : set ? `A set shot${g ? ' with a gate' : ''} and its pocket marked` : `A table of ${tb.rack} balls${tb.racked ? ', racked' : play.rule === 'lit' ? ' with one pocket lit' : play.rule === 'felt' ? ' with a gold ring and a red ring' : call >= 0 ? ', a pocket called' : play.rule === 'six' ? ', one for each pocket' : gold.length ? ', one of them gold' : play.rule === 'runup' ? ', the lowest pays double' : play.rule === 'fuse' ? ', each on a fuse' : grey.length ? `, ${grey.length} of them grey` : ''}`} />;
}
// A match's set start (career/from.ts), small: the cue ball and the balls left, each in its colour, for the panel.
export function FromTable({ t, w }: { t: Snap; w: number }) {
  const on = t.ids.flatMap((id, i) => (id && t.B[i].on ? [id] : [])), c = t.B[t.ids.indexOf(0)];
  return <TableArt w={w} cue={[c.x, c.y]} balls={on.map(id => { const b = t.B[t.ids.indexOf(id)]; return [b.x, b.y, BALLS[(id - 1) % 8]]; })} ring={-1}
    label={`The table you start from: the cue ball, the ${on.filter(id => id !== 8).join(', ')} and the 8`} />;
}
// A table, small, landscape as the table screen draws it (y up): its pockets, rings on the cloth (Hot Felt's), a ring
// round pocket ring (-1 none), a red one round pocket call (High Run's called pocket), a chalk ring in every pocket
// (pockets: Six for Six's), a gate, the cue ball and the balls [x, y, colour], those at ringed with a gold ring (Golden
// Ball's gold). w = its width in points.
function TableArt({ w, cue, balls, ring, call = -1, pockets = false, ringed = [], gate: g, rings = [], label }: { w: number; cue?: readonly number[]; balls: [number, number, string][]; ring: number; call?: number; pockets?: boolean; ringed?: number[]; gate?: [[number, number], [number, number]]; rings?: { at: number[]; tone: string }[]; label: string }) {
  const s = w / (P.L + 2 * RAIL), h = (P.W + 2 * RAIL) * s, at = (x: number, y: number) => ({ left: (x + RAIL) * s, top: (P.W + RAIL - y) * s });
  const dot = (x: number, y: number, d: number) => ({ ...at(x, y), position: 'absolute' as const, width: d, height: d, borderRadius: d / 2, marginLeft: -d / 2, marginTop: -d / 2 });
  const pocket = 2 * HOLES[0][2] * s, d = Math.max(5, 2 * P.R * s * 1.6);
  const gate = g && { ...at((g[0][0] + g[1][0]) / 2, (g[0][1] + g[1][1]) / 2), width: Math.hypot(g[1][0] - g[0][0], g[1][1] - g[0][1]) * s, ang: Math.atan2(g[0][1] - g[1][1], g[1][0] - g[0][0]) }; // the gate's middle, length and slope on screen (y down)
  return (
    <View style={{ width: w, height: h, borderRadius: 4, backgroundColor: C.frame }} accessible accessibilityRole="image" accessibilityLabel={label}>
      <View style={{ position: 'absolute', left: RAIL * s, top: RAIL * s, width: P.L * s, height: P.W * s, backgroundColor: CLOTHS[0].felt }} />
      {HOLES.map(([x, y], k) => <View key={k} style={[dot(x, y, pocket), { backgroundColor: C.pocket }]} />)}
      {rings.map((m, k) => <View key={k} style={[dot(m.at[0], m.at[1], 2 * m.at[2] * s), { borderWidth: 1.5, borderColor: m.tone === 'gold' ? C.gold : C.warn }]} />)}
      {pockets && HOLES.map(([x, y], k) => <View key={k} style={[dot(x, y, pocket - 1), { borderWidth: 1.5, borderColor: C.chalk }]} />)}{/* Six for Six: each pocket asks for its ball */}
      {HOLES.map(([x, y], k) => (k === ring || k === call) && <View key={k} style={[dot(x, y, pocket + 6), { borderWidth: 2, borderColor: k === call ? C.call : C.gold }]} />)}{/* the lit (or marked) pocket: a gold ring round it */}
      {gate && <View style={{ position: 'absolute', left: gate.left - gate.width / 2, top: gate.top - 1, width: gate.width, height: 2, backgroundColor: C.gold, transform: [{ rotate: `${gate.ang}rad` }] }} />}
      {cue && <View style={[dot(cue[0], cue[1], d), { backgroundColor: C.white }]} />}
      {balls.map(([x, y, hex], i) => <View key={i} style={[dot(x, y, d), { backgroundColor: hex }]} />)}
      {balls.map(([x, y], i) => ringed.includes(i) && <View key={i} style={[dot(x, y, d + 5), { borderWidth: 1.5, borderColor: C.gold }]} />)}{/* Golden Ball: the gold's ring, as on the table */}
    </View>
  );
}
// A cue on loan (prototype shot 27): the whole cue on a dark slot, and under it a bar with its name and trick, tonight
// only. w = its width in points. row = one row, a short cue beside the bar in smaller type (landscape: the slot takes the
// height of one line, so the key stays in the panel at 852x393); a narrower phone fits or cuts the name and trick, never
// tonight only. ids = a cue for each set shot (Wall of Cues, run.ts cues): their butts side by side, as the Cues cards show
// them (whole, five are too thin to tell apart), the bar their count.
export function LoanSlot({ id, ids = [id], w, row = false }: { id: CueId; ids?: CueId[]; w: number; row?: boolean }) {
  const cue = CUES[id], n = ids.length, small = row || w < 300, span = row ? Math.round((n > 1 ? 0.38 : 0.22) * w) : w - 16, art = Math.floor((span - 4 * (n - 1)) / n);
  return (
    <View style={[styles.loan, row && styles.loanRow]} accessible accessibilityRole="text" accessibilityLabel={n > 1 ? `On loan, tonight only, one shot each: the ${ids.map(i => CUES[i].name).join(', the ')}.` : `On loan, tonight only: the ${cue.name}. ${cue.trick}: ${cue.does}`}>
      <View style={[styles.loanArt, { flexDirection: 'row', gap: 4 }, row && { height: 22, width: span + 12 }]}>{ids.map(i => <CueArt key={i} id={i} w={art} h={n > 1 ? (row ? 22 : 26) : row ? 12 : 18} whole={n === 1} />)}</View>
      <View style={[styles.loanBar, row && { flex: 1, height: 22 }]}>
        <Txt numberOfLines={1} adjustsFontSizeToFit={small} minimumFontScale={0.7} style={[styles.loanText, small && styles.loanTextRow, { flexShrink: 1 }]}>{n > 1 ? `${n} boss cues` : `${cue.name} · ${cue.trick}`}</Txt>
        <Txt numberOfLines={1} style={[styles.loanText, small && styles.loanTextRow, { flexShrink: 0 }]}>Tonight only</Txt>
      </View>
    </View>
  );
}

export const styles = StyleSheet.create({
  title: { fontFamily: FONT.display, fontSize: 22, lineHeight: 25, color: C.chalk, letterSpacing: -0.3 },
  name: { fontFamily: FONT.display, fontSize: 19, lineHeight: 22, color: C.chalk },
  nameTight: { fontSize: 17, lineHeight: 20 },
  sit: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
  sitText: { fontFamily: FONT.bold, fontSize: 13, lineHeight: 16, color: C.chalk, textAlign: 'center' },
  sitSmall: { fontSize: 11, lineHeight: 14 },
  label: { fontFamily: FONT.bold, fontSize: 10, lineHeight: 13, color: C.chalk, opacity: 0.6, textTransform: 'uppercase', letterSpacing: 0.6 },
  drops: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 4 }, // wraps where its row is narrow (the Play hero at 667x375)
  drop: { flexDirection: 'row', alignItems: 'center', gap: 4, height: 22, paddingHorizontal: 6, borderRadius: 3, backgroundColor: '#0A151366' },
  life: { width: 8, height: 8, borderRadius: 4, backgroundColor: C.chalk },
  dropText: { fontFamily: FONT.bold, fontSize: 12, lineHeight: 15, color: C.chalk, ...TYPE.num },
  card: { gap: 2 },
  who: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 2 },
  foe: { fontFamily: FONT.display, fontSize: 15, lineHeight: 18, color: C.chalk },
  pips: { flexDirection: 'row', gap: 2 },
  pip: { width: 6, height: 11, borderRadius: 1, backgroundColor: C.chalk },
  tell: { fontFamily: FONT.semi, fontSize: 12.5, lineHeight: 16, color: C.chalk, opacity: 0.85 },
  over: { flexDirection: 'column', alignItems: 'stretch', gap: 0 },
  key: { width: 72 }, // the boss card's row labels and power token, in a column
  token: { alignSelf: 'flex-start', paddingHorizontal: 6, height: 20, borderRadius: 3, backgroundColor: C.chalk, justifyContent: 'center' }, // lit, as the HUD shows it when he lines up a bank
  tokenText: { fontFamily: FONT.bold, fontSize: 11.5, lineHeight: 14, color: C.ink },
  loan: { borderRadius: 4, overflow: 'hidden', backgroundColor: '#0A1513' },
  loanRow: { flexDirection: 'row' },
  loanArt: { height: 26, alignItems: 'center', justifyContent: 'center' },
  loanBar: { flexDirection: 'row', justifyContent: 'space-between', gap: 8, paddingHorizontal: 8, height: 18, alignItems: 'center', backgroundColor: MODE.cues[0] },
  loanText: { fontFamily: FONT.bold, fontSize: 10.5, lineHeight: 13, color: C.ink, textTransform: 'uppercase', letterSpacing: 0.5 },
  loanTextRow: { fontSize: 9, lineHeight: 11, letterSpacing: 0.3 },
});
