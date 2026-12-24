// The tournament (src/tournament/bracket.ts, spec /mnt/project-files/tournament/SPEC.md section 7): with no run in play
// the setup in the Cards layout (the terms, the four cups as cards, and the cup's bracket, medals and prize); with one, the bracket and the next opponent, or how
// the run ended. The run is the App's: this screen only shows it and asks for a start, a match or an abandon.
import * as Haptics from 'expo-haptics';
import { Fragment, type ReactNode, useState } from 'react';
import { AccessibilityInfo, Platform, Pressable, StyleSheet, View } from 'react-native';
import { profile } from '../../progress';
import { levelOf } from '../../progress/profile';
import { payDrops } from '../../progress/income';
import { CUPS, cupOpen, medalOf, NICK, TELL, nextMatch, type Opts, prize, raceOf, roundName, rounds, type Run, sides, STAKES, stakes } from '../../tournament/bracket';
import { C, CREAM, DARK, FONT, MODE } from '../../theme';
import { Card as CupCard, RuleRows, RulesKey, Sheet, TERM } from '../Cards';
import { Glyph, Trophy } from '../Glyph';
import type { Props } from '../Menus';
import { rulesLine } from '../setupText';
import { Cta, Gap, Shell, Split, useFrame, usePanel } from '../shell';
import { Rewards } from '../StageParts';
import { spread } from '../stage';
import { BallArt, Chip, CHOSEN, feel, Keys, Slab, Txt, TYPE } from '../slab';

export interface TourProps { run: Run | null; damaged?: boolean; startRun: (o: Opts) => boolean; abandon: () => void; playTour: () => void }

export function Tournament(p: Props & TourProps) {
  const [fresh, setFresh] = useState(false); // New cup pressed: the setup, the ended run kept until Start (its seed seeds the next)
  const [held, setHeld] = useState(false); // Start pressed, but the last run's pay could not be saved, so no new run
  if (p.run && (p.run.state === 'playing' || !fresh)) return <Bracket {...p} run={p.run} again={() => setFresh(true)} />;
  return <TourSetup {...p} held={held} start={o => { const ok = p.startRun(o); setHeld(!ok); if (ok) setFresh(false); }} />;
}

const RACKS = { 1: 1, 3: 2.5, 5: 4 }; // racks a match, on average; 6 minutes a rack
const minutes = (o: Opts) => Math.round((rounds(o.size) * RACKS[o.best] * 6) / 5) * 5;
const cupName = (cup: number) => `${CUPS[cup].name} Cup`;

// Six bars for a rating on the 1 to 6 tier scale; a part bar for a part of a tier.
function Bars({ rating, color, w = 5 }: { rating: number; color: string; w?: number }) {
  return <View style={styles.bars}>{Array.from({ length: 6 }, (_, k) => <View key={k} style={{ width: w, height: Math.max(3, w * 0.6), backgroundColor: color, opacity: rating >= k + 1 ? 1 : rating > k ? 0.6 : 0.35 }} />)}</View>;
}

// The shape of a cup, in the room it is given: a box for each player of each round, the lines between, the title at the end.
// Every part is a share of that room, so 4 and 8 players draw in the same box. The first box is the player's.
function Tree({ size, small }: { size: number; small: boolean }) {
  return (
    <View aria-hidden importantForAccessibility="no-hide-descendants" style={styles.tree}>
      {Array.from({ length: rounds(size) }, (_, r) => <Fragment key={r}>
        <View style={{ flex: 3 }}>{Array.from({ length: size >> r }, (_, k) => <View key={k} style={styles.seat}><View style={[styles.box, !r && !k && { backgroundColor: C.chalk }]} /></View>)}</View>
        <View style={{ flex: 1 }}>{Array.from({ length: size >> (r + 1) }, (_, k) => <View key={k} style={{ flex: 1 }}><View style={styles.pair} /><View style={styles.on} /></View>)}</View>
      </Fragment>)}
      <View style={{ justifyContent: 'center', marginLeft: 4 }}><Trophy medal={3} size={small ? 20 : 34} /></View>
    </View>
  );
}

// Nothing moves on a tap, as in Setup: every part has a set size from the window, a line that changes keeps the room of its
// longest text, and the bronze a cup of 4 does not give keeps its place.
function TourSetup({ set, change, go, start, run, damaged, held }: Props & TourProps & { start: (o: Opts) => void; held: boolean }) {
  const me = profile(), level = levelOf(me.xp).level, open = (c: number) => cupOpen(c, me.trophies, level), [shut, setShut] = useState<number | null>(null), [sheet, setSheet] = useState(false); // shut = the closed cup tapped last: the line under the cards says what opens it
  const o: Opts = { ...set.tour, cup: open(set.tour.cup) ? set.tour.cup : 0 }, pick = (x: Partial<Opts>) => { setShut(null); change({ tour: { ...o, ...x } }); };
  const needs = (i: number) => `level ${CUPS[i].level}, or with a gold in the ${cupName(i - 1)}`;
  const tap = (i: number) => { if (open(i)) return pick({ cup: i }); setShut(i); AccessibilityInfo.announceForAccessibility(`${cupName(i)}. Opens at ${needs(i)}.`); };

  // The sizes. room = the body under the strip and over the foot; left = the choices' width; inner = the panel's.
  const { land, side, width, height, pad, fs } = useFrame(), panelW = usePanel(), inner = panelW - 24, left = width - 2 * side - (land ? panelW + 16 : 0);
  const above = land ? 12 : 8, foot = Math.max(pad.bottom, 16), room = height - pad.top - (land ? 42 : 40) - above - foot, tight = room < (land ? 270 : 640), gap = tight ? 6 : land ? 8 : 10, pg = tight ? 4 : 8, cta = height >= 430 ? 64 : 58;
  const over = left < 218 + 108 * fs, row = Math.max(34, 29 * fs), text = 32 * fs; // over = no room for "Players" and "Best of" beside their keys: above them; text = two lines under the cards
  const beside = inner >= 300 * fs, noteH = (beside || inner >= 150 * fs ? 30 : 45) * fs, prizeH = beside ? noteH : noteH + 26; // the prize's note beside its chips, or over them
  const wonH = Math.max(20, 15 * fs), need = 25 + 24 * fs + wonH + prizeH + (land ? cta + 3 * pg : 2 * pg), legendH = (inner >= 226 * fs ? 15 : 30) * fs + 2, said = !land || room >= need + legendH; // need = the panel without its bracket and the medals' words; said = there is room for the words (none at 568x320 in large text: the trophies' label says them)
  const base = need + (said ? legendH : 0) + pg, choices = 37 + (over ? 14 * fs + 4 : 0) + gap + row + 3 + gap + gap + text; // base = the panel less its bracket
  const free = room - choices - (land ? 0 : base + cta + 2 * gap), pic = Math.max(0, land ? room - base : Math.min(0.5 * inner, free - Math.max(120, 0.45 * free))), hand = Math.max(0, land ? free : free - pic);
  const beam = pic < 40, treeH = beam ? pic + wonH : pic, tree = treeH >= 22 + 15 * fs; // beam = a low panel: the bracket stands beside "Medals won", not over it; tree = there is room for it (none at 568x320 in large text)
  const cardW = (left - 24) / 4, cup = Math.max(0, Math.min(60, cardW - 16, hand - 21 - 34 * fs)), small = cardW < 70 * fs; // small = no room for "Level 20" beside its lock

  const alert = held ? "The last cup's pay could not be saved, so a new cup cannot start yet." : damaged && !run ? 'Your last tournament could not be read.' : '';
  const medals = me.trophies[o.cup], four = o.size === 4;
  const startKey = <View testID="tour-start"><Cta label="Start" name={`Start the ${cupName(o.cup)}`} onPress={() => { setShut(null); start(o); }} /></View>;
  const note = <Txt style={[TERM.dim, beside && { flex: 1 }]}>{`The title prize, on top of match pay ×${STAKES[0]}\u00a0to\u00a0×${STAKES[rounds(o.size) - 1]}`}</Txt>;
  const gives = `Title gold, final silver${four ? '' : ', semifinal bronze'}`;
  const words = said && <Txt style={[TERM.dim, { height: legendH - 2 }]} accessibilityLabel={gives}>Title gold, final silver<Txt style={four && { color: C.chalk + '4D' }}>, semifinal bronze</Txt></Txt>;
  const picture = tree && <View testID="tour-bracket" style={beam || land ? { flex: 1 } : { height: pic }}><Tree size={o.size} small={beam} /></View>, aside = beam && tree;
  const wins = (
    <View style={aside ? { gap: 2, justifyContent: 'center' } : [styles.row, { height: wonH }]} accessible accessibilityLabel={`Medals won in the ${cupName(o.cup)}: ${['none', 'bronze', 'silver', 'gold'][medals]}${said ? '' : `. ${gives}`}`}>
      <Txt style={[TERM.dim, !aside && { flex: 1 }]}>Medals won</Txt>
      <View style={styles.row}>{[1, 2, 3].map(k => <View key={k} style={{ opacity: four && k === 1 && !medals ? 0.4 : 1 }}><Trophy medal={medals >= k ? k : 0} size={20} /></View>)}</View>
    </View>
  );
  const panel = (
    <View testID="tour-panel" style={land && { width: panelW }}>
      <Slab paint={DARK} style={land && { flex: 1 }} face={[styles.panel, { gap: pg }, land && !tree && { justifyContent: 'space-between' }]}>
        <View testID="tour-head" style={[styles.row, { height: 24 * fs }]}>
          <Txt numberOfLines={1} accessibilityRole="header" style={[styles.cup, inner < 190 * fs && { fontSize: inner < 160 * fs ? 12.5 : 15 }]}>{cupName(o.cup)}</Txt><View style={{ flex: 1 }} />
          <View accessible accessibilityLabel={`About ${minutes(o)} minutes`} style={styles.clock}>{inner >= 160 * fs && <Glyph id="clock" size={14} color={C.chalk} />}<Txt style={styles.clockText}>{`${minutes(o)} min`}</Txt></View>
        </View>
        {aside ? <View style={{ height: treeH, flexDirection: 'row', gap: 10 }}>{picture}{wins}</View> : picture}
        <View testID="tour-medals" style={{ gap: 2 }}>{words}{!aside && wins}</View>
        <View testID="tour-prize" style={[{ height: prizeH }, beside ? styles.beside : { gap: 4 }]}>{beside ? note : <View style={{ height: noteH }}>{note}</View>}<Rewards drops={payDrops(prize(o, rounds(o.size)))} num={36 * fs} /></View>
        {land && startKey}
      </Slab>
    </View>
  );
  const rules = rulesLine(o).replaceAll(' ', '\u00a0').replace('·\u00a0', '· '); // on a narrow key it breaks after the dot only
  const group = (id: string, label: string, keys: ReactNode) => <View testID={id} style={over ? { gap: 4 } : styles.group}><Txt style={[TERM.cap, !over && { marginBottom: 3 }]}>{label}</Txt>{keys}</View>;
  return (
    <Shell title="Tournament" back={() => go('home')}>
      <View aria-hidden={sheet} style={{ flex: 1, flexDirection: land ? 'row' : 'column', gap: land ? 16 : gap, paddingHorizontal: side, paddingTop: above, paddingBottom: foot }}>
        {!land && panel}
        <View style={{ flex: 1, minWidth: 0, minHeight: 0, gap }}>
          <View style={[styles.row, { gap: 12 }]}>
            {group('tour-players', 'Players', <Keys<Opts['size']> label="Players" value={o.size} pick={size => pick({ size })} options={[['4', 4], ['8', 8]]} />)}
            {group('tour-format', 'Best of', <Keys<Opts['best']> label="Best of" value={o.best} pick={best => pick({ best })} options={[['1', 1], ['3', 3], ['5', 5]]} />)}
          </View>
          <View style={[styles.row, { gap: 8 }]}>
            <View testID="tour-game"><Keys<Opts['game']> label="Game" value={o.game} pick={game => pick({ game })} options={[['8-ball', 8], ['9-ball', 9]]} /></View>
            <View testID="tour-rules" style={{ flex: 1 }}><RulesKey game={o.game} rules={rules} height={row} show={left < 300 * fs ? 'rules' : undefined} onPress={() => setSheet(true)} /></View>
          </View>
          <View style={{ flex: 1, minHeight: 0, justifyContent: 'center' }}>
            <View testID="tour-hand" style={styles.hand} accessibilityRole="radiogroup" accessibilityLabel="Cup">
              {CUPS.map((c, i) => {
                const ok = open(i), faint = !ok && { opacity: C.lockText };
                return (
                  <CupCard key={c.name} id={`tour-card-${c.name.toLowerCase()}`} name={ok ? cupName(i) : `${cupName(i)}, opens at ${needs(i)}`} on={o.cup === i} paint={ok ? DARK : [C.keyLock, 'transparent']} onPress={() => tap(i)}>
                    <Trophy medal={ok ? 3 : 0} size={cup} />
                    <Txt numberOfLines={1} style={[styles.cardName, small && { fontSize: 12 }, faint]}>{c.name}</Txt>
                    <View style={[styles.row, { height: 14 * fs, gap: 3 }]}>{ok ? <Bars rating={c.hi} color={C.chalk} /> : <><Glyph id="lock" size={12} color={C.chalk + '99'} />{!small && <Txt style={[styles.lockText, faint]}>{`Level ${c.level}`}</Txt>}</>}</View>
                  </CupCard>
                );
              })}
            </View>
          </View>
          <View testID="tour-detail" style={{ height: text }} aria-live={Platform.OS === 'web' ? 'polite' : undefined}>{/* native says a closed cup's line by announceForAccessibility */}
            {alert && shut === null ? <Txt accessibilityRole="alert" style={styles.about}>{alert}</Txt>
              : <Txt style={styles.about}>{shut !== null ? `${cupName(shut)}. Opens at ${needs(shut)}.` : `${cupName(o.cup)}. ${o.size} players, best of ${o.best}, about ${minutes(o)} min.`}</Txt>}
          </View>
        </View>
        {land ? panel : startKey}
      </View>
      {sheet && <Sheet title="Rules" w={left} close={() => setSheet(false)}><RuleRows value={o} pick={pick} /></Sheet>}
    </Shell>
  );
}

// Match m of round r, k-th in its round.
const matchOf = (size: number, r: number, k: number) => { let m = 0; for (let i = 0; i < r; i++) m += size >> (i + 1); return m + k; };
const won = (run: Run, m: number) => { const r = run.res[m]; return r ? sides(run, m)[r.w] : null; };
const ROW = 34, GAP = 2, LINE = 2;

function Bracket({ run, go, abandon, playTour, again }: Props & TourProps & { run: Run; again: () => void }) {
  const { land, side, width, height, pad } = useFrame(), panelW = usePanel(), next = nextMatch(run), [total, setTotal] = useState(0); // total = portrait: the bracket's room and what the card took of the spare, measured
  // A tap on a computer player shows how it plays on the card; the card starts on the next opponent.
  const nextFoe = next < 0 ? -1 : sides(run, next).find(i => i !== null && !run.field[i].human) ?? -1, [pick, setPick] = useState<number | null>(null), peek = pick ?? nextFoe;
  // The matches of the first round share the room (landscape: the column under the strip, 54 pt with its gutter; portrait: what the card
  // leaves, measured): a slot grows from 28 pt to 34 (portrait: 46), then the card takes up to 40 pt (portrait), then the spare spreads
  // over, between and under the matches (../stage spread).
  const blocks = run.opts.size / 2, hi = 2 * (land ? ROW : 46) + GAP, room = land ? height - pad.top - 54 - Math.max(pad.bottom, 16) : total;
  const more = !land && next >= 0 && total ? Math.max(0, Math.min(40, total - 24 - blocks * hi - (blocks - 1) * 6)) : 0;
  const fit = room ? spread(room - more - 24, blocks, 2 * 28 + GAP, 6, hi) : { th: 2 * ROW + GAP, gap: 8 }, row = (fit.th - GAP) / 2;
  const areaW = land ? width - 2 * side - panelW - 16 : width - 2 * side;
  const slot = (m: number, s: number, i: number) => {
    // A forfeit ends short of the race: the winner's box says W/O (walkover), the loser's is blank.
    const res = run.res[m], walk = !!res && Math.max(...res.score) < raceOf(run.opts.best), mark = res ? (walk ? (res.w === s ? 'W/O' : '–') : String(res.score[s])) : '';
    const e = run.field[i], you = !!e.human, foe = m === next && !you, lost = !!res && res.w !== s, gold = run.state === 'champion' && m === run.res.length - 1 && you;
    const paint = you ? CREAM[0] : foe ? MODE.tour[0] : '#EEF2EA14', ink = you ? C.ink : C.chalk;
    return (
      <Pressable onPress={you || next < 0 ? undefined : () => { feel(() => Haptics.selectionAsync()); setPick(i); AccessibilityInfo.announceForAccessibility(`${e.name}${e.style ? `, ${NICK[e.style]}: ${TELL[e.style]}` : ''}`); }}
        accessibilityRole={you || next < 0 ? 'text' : 'button'} accessibilityState={you || next < 0 ? undefined : { selected: peek === i }}
        accessibilityLabel={`${e.name}${e.style ? `, ${NICK[e.style]}` : ''}${you ? '' : `, rating ${e.rating.toFixed(1)}`}${res ? `, ${walk ? (res.w === s ? 'won by forfeit' : 'forfeited') : res.score[s]}` : ''}${foe ? ', your next opponent' : ''}`}
        accessibilityHint={you || next < 0 ? undefined : 'Shows how they play'}
        style={({ pressed }) => [styles.slot, { height: row, backgroundColor: paint, opacity: (lost ? 0.6 : 1) * (pressed && !you && next >= 0 ? 0.8 : 1) }]}>
        {next >= 0 && peek === i && <View style={[StyleSheet.absoluteFill, styles.peek]} />}
        <View style={{ flex: 1, gap: 2 }}>
          <View style={styles.row}><Txt numberOfLines={1} style={[styles.slotName, { color: ink }]}>{e.name}</Txt>{e.style && <Glyph id={e.style} size={11} color={ink} />}</View>
          {!you && <Bars rating={e.rating} color={ink} w={8} />}
        </View>
        {res && <View style={[styles.score, { backgroundColor: gold ? C.gold : you ? '#16191A1F' : '#0004' }]}><Txt style={[styles.scoreText, { color: gold || you ? C.ink : C.chalk }]}>{mark}</Txt></View>}
        {!you && next >= 0 && <Txt style={[styles.chev, { color: ink }]}>›</Txt>}{/* a computer player opens on the card */}
      </Pressable>
    );
  };
  return (
    <Shell title={cupName(run.opts.cup)} back={() => go('home')} extra={<Trophy medal={medalOf(run)} size={24} />}>
      <Split onRoom={h => setTotal(Math.floor(h) + more)} panel={<Card run={run} next={next} peek={peek} more={more} abandon={abandon} play={playTour} again={again} />}>
        <View style={styles.mid}>{/* the spare height above and below the bracket alike */}
          <Draw size={run.opts.size} w={areaW} row={row} gap={fit.gap} of={m => sides(run, m)} slot={slot} lit={m => { const w = won(run, m); return w !== null && !!run.field[w].human; }} />
        </View>
      </Split>
    </Shell>
  );
}

// A bracket's boxes and the lines between rounds, in width w: the round names on top (short in portrait), then each match's two sides,
// slot(m, s, i) drawing side s of match m (i = its entrant; one not known yet is a dashed box), of(m) giving them.
// lit(m) = the line on from match m is the player's (cream). The AI cup's and a friend cup's (Cups.tsx) both draw here.
// gap = the space between two matches of the first round.
export function Draw({ size, w, row, gap = 8, of, slot, lit }: { size: number; w: number; row: number; gap?: number; of: (m: number) => (number | null)[]; slot: (m: number, s: number, i: number) => ReactNode; lit: (m: number) => boolean }) {
  const { land } = useFrame(), R = rounds(size), gapX = land ? 20 : 12, BLOCK = 2 * row + GAP, UNIT = BLOCK + gap, colW = (w - (R - 1) * gapX) / R;
  const names = R === 3 ? (land ? ['Quarterfinal', 'Semifinal', 'Final'] : ['Quarters', 'Semis', 'Final']) : ['Semifinal', 'Final'];
  const x = (r: number) => r * (colW + gapX), mid = (r: number, k: number) => (k + 0.5) * (1 << r) * UNIT - gap / 2; // the first match starts at the top, the last ends at the foot
  const line = (on: boolean) => ({ backgroundColor: on ? CREAM[0] : C.chalk + '33' });
  const parts = [];
  for (let r = 0; r < R; r++) for (let k = 0; k < size >> (r + 1); k++) {
    const m = matchOf(size, r, k), y = mid(r, k) - BLOCK / 2;
    parts.push(<View key={`m${m}`} style={{ position: 'absolute', left: x(r), top: y, width: colW, gap: GAP }}>
      {of(m).map((i, s) => i === null ? <View key={s} style={[styles.slot, styles.unknown, { height: row }]} accessible accessibilityLabel="Not decided yet" /> : <Fragment key={s}>{slot(m, s, i)}</Fragment>)}
    </View>);
    if (r < R - 1) { // the line from this match to the next round's
      const on = lit(m), bx = x(r) + colW, half = gapX / 2, ny = mid(r + 1, k >> 1);
      parts.push(<View key={`h${m}`} style={[styles.abs, line(on), { left: bx, top: mid(r, k) - LINE / 2, width: half, height: LINE }]} />);
      parts.push(<View key={`v${m}`} style={[styles.abs, line(on), { left: bx + half - LINE / 2, top: Math.min(mid(r, k), ny), width: LINE, height: Math.abs(ny - mid(r, k)) }]} />);
      if (k % 2 === 0) parts.push(<View key={`n${m}`} style={[styles.abs, line(on || lit(m + 1)), { left: bx + half, top: ny - LINE / 2, width: half, height: LINE }]} />);
    }
  }
  return <>
    <View style={{ height: 14, marginBottom: 10 }}>{names.map((t, r) => <Txt key={t} style={[styles.head, styles.abs, { left: x(r) }]}>{t}</Txt>)}</View>
    <View style={{ height: (size / 2) * UNIT - gap }}>{parts}</View>
  </>;
}

// The panel by the bracket: the next opponent with Play and Abandon, or how the run ended with New cup.
// more = pt of spare height the opponent's card takes (portrait): half in its two gaps, half round the opponent, whose ball grows to 72 pt.
function Card({ run, next, peek, more, abandon, play, again }: { run: Run; next: number; peek: number; more: number; abandon: () => void; play: () => void; again: () => void }) {
  const [sure, setSure] = useState(false), { land, height } = useFrame(), panelW = usePanel(); // read before the early return: a hook runs on every render
  if (next < 0) {
    const champ = run.state === 'champion', lostAt = run.res.findIndex((r, m) => r && sides(run, m).some((i, s) => i !== null && run.field[i].human && r.w !== s));
    const cup = land ? Math.min(110, height - 300) : 80; // gives way on a short window (none at 320 pt), so the pay's chips stay clear of the key; the strip has the trophy too
    return (
      <Slab paint={DARK} style={land && { flex: 1 }} face={[styles.card, land && { flex: 1 }]}>
        <View style={styles.center}>
          {cup > 40 && <Trophy medal={medalOf(run)} size={cup} />}
          <Txt accessibilityRole="header" accessibilityLabel={`${champ ? 'Champion' : `Out in the ${roundName(run, lostAt).toLowerCase()}`}${medalOf(run) ? `, ${['', 'bronze', 'silver', 'gold'][medalOf(run)]} medal` : ''}`} style={styles.end}>{champ ? 'Champion' : `Out in the ${roundName(run, lostAt).toLowerCase()}`}</Txt>
          <Txt style={styles.prizeNote}>Earned this run</Txt>
          <Rewards drops={payDrops(run.earned)} />
        </View>
        <Cta label="New cup" onPress={again} />
      </Slab>
    );
  }
  const [a, b] = sides(run, next), foe = run.field[a!].human ? b! : a!, e = run.field[peek >= 0 ? peek : foe];
  // a scouted player: still in the cup, or out of it
  const tag = peek === foe || peek < 0 ? 'Next opponent' : run.res.some((r, m) => r && sides(run, m).some((i, s) => i === peek && r.w !== s)) ? 'Knocked out' : 'Still in';
  const sc = run.live?.score, gap = 12 + more / 4; // a match left part way: its frames so far, yours first; the space between the card's parts
  return (
    <Slab paint={DARK} style={land && styles.shrink} face={[styles.card, { gap }, land && styles.shrink]}>{/* a short column squeezes the Gaps, not Play off the foot */}
      <View style={styles.row}>
        {panelW >= 270 && <Txt style={styles.head}>{roundName(run, next)}</Txt>}<View style={{ flex: 1 }} />{/* a narrow card: the bracket heads already name the round */}
        <Chip name={`This round pays times ${stakes(run, next)}`}>{`Pays ×${stakes(run, next)}`}</Chip>
        <Chip>{`Best of ${run.opts.best}`}</Chip>
      </View>
      <Gap gap={gap} />
      <View style={[styles.row, { gap: 14, paddingVertical: land ? 0 : 6 + more / 4 }]} accessible accessibilityLiveRegion="polite" accessibilityLabel={`${tag}: ${e.name}${e.style ? `, ${NICK[e.style]}: ${TELL[e.style]}` : ''}, rating ${e.rating.toFixed(1)}, race to ${raceOf(run.opts.best)}`}>
        <BallArt n={7} size={land ? 64 : 60 + 0.3 * more} label={e.name[0]} />
        <View style={{ flex: 1, gap: 3 }}>
          <Txt style={[styles.head, tag !== 'Next opponent' && { color: C.gold, opacity: 1 }]}>{tag}</Txt>
          <View style={styles.row}><Txt numberOfLines={1} style={styles.foe}>{e.name}</Txt>{e.style && <Glyph id={e.style} size={20} color={C.chalk} />}</View>
          <Txt style={styles.nick}>{e.style ? NICK[e.style] : 'All-rounder'}</Txt>
          {e.style && <Txt numberOfLines={3} style={styles.tell}>{TELL[e.style]}</Txt>}
          <View style={{ marginTop: height < 350 ? 0 : 5 }}><Bars rating={e.rating} color={C.chalk} w={12} /></View>{/* clear of the tell line; a 320 pt tall window has no room to give */}
        </View>
      </View>
      <Gap gap={gap} />
      <View style={[styles.row, { gap: 8 }]}>
        <Slab paint={sure ? [C.warn, '#A33A30'] : DARK} lip={4} radius={4} onPress={() => { if (sure) abandon(); setSure(!sure); }} accessibilityLabel={sure ? 'Tap again to abandon: a loss' : 'Abandon the tournament'}
          style={{ height: 58 }} face={styles.abandon}><Txt style={[styles.abandonText, sure && { color: C.ink }]}>{sure ? 'Tap again:\na loss' : 'Abandon'}</Txt></Slab>
        <View style={{ flex: 1 }}><Cta label={sc ? `Resume ${sc[0]}–${sc[1]}` : 'Play'} sub={`vs ${run.field[foe].name}`} name={`${sc ? `Resume at ${sc[0]} to ${sc[1]}` : 'Play'} the ${roundName(run, next).toLowerCase()} against ${run.field[foe].name}`} onPress={play} /></View>
      </View>
    </Slab>
  );
}

const styles = StyleSheet.create({
  mid: { flexGrow: 1, justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  abs: { position: 'absolute' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10, paddingVertical: 8 },
  cup: { fontFamily: FONT.display, fontSize: 20, lineHeight: 24, color: C.chalk, flexShrink: 1 },
  panel: { paddingHorizontal: 12, paddingVertical: 10 },
  tree: { flex: 1, flexDirection: 'row' },
  seat: { flex: 1, justifyContent: 'center' },
  box: { height: '62%', maxHeight: 12, borderRadius: 2, backgroundColor: C.chalk + '40' },
  pair: { position: 'absolute', left: 0, width: '50%', top: '25%', bottom: '25%', borderWidth: 1, borderLeftWidth: 0, borderColor: C.chalk + '4D' }, // the two boxes' lines, joined
  on: { position: 'absolute', left: '50%', right: 0, top: '50%', height: 1, marginTop: -0.5, backgroundColor: C.chalk + '4D' }, // on to the next round
  beside: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  group: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  hand: { flex: 1, maxHeight: 260, flexDirection: 'row', gap: 8 },
  cardName: { fontFamily: FONT.display, fontSize: 15, lineHeight: 18, color: C.chalk },
  about: { fontFamily: FONT.semi, fontSize: 12.5, lineHeight: 16, color: C.chalk, ...TYPE.num },
  clock: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  clockText: { fontFamily: FONT.bold, fontSize: 13, lineHeight: 16, color: C.chalk, opacity: 0.8, ...TYPE.num },
  bars: { flexDirection: 'row', gap: 2 },
  lockText: { fontFamily: FONT.bold, fontSize: 11, lineHeight: 13, color: C.chalk },
  head: { fontFamily: FONT.bold, fontSize: 11, lineHeight: 14, letterSpacing: 0.6, textTransform: 'uppercase', color: C.chalk, opacity: 0.75 },
  prizeNote: { fontFamily: FONT.semi, fontSize: 11.5, lineHeight: 15, color: C.chalk, opacity: 0.75, textAlign: 'center' },
  chev: { fontFamily: FONT.bold, fontSize: 15, lineHeight: 16, opacity: 0.55 },
  peek: { ...CHOSEN, outlineOffset: -2, borderRadius: 3 }, // inside the slot: the first column sits on the scroll view's edge
  slot: { borderRadius: 3, paddingHorizontal: 7, flexDirection: 'row', alignItems: 'center', gap: 4 },
  unknown: { backgroundColor: '#EEF2EA0A', borderWidth: 1, borderStyle: 'dashed', borderColor: '#EEF2EA26' },
  slotName: { fontFamily: FONT.bold, fontSize: 13, lineHeight: 15, flexShrink: 1 },
  score: { minWidth: 18, height: 18, borderRadius: 2, alignItems: 'center', justifyContent: 'center' },
  scoreText: { fontFamily: FONT.bold, fontSize: 12, lineHeight: 14, ...TYPE.num },
  card: { padding: 12, gap: 12 },
  shrink: { flexShrink: 1, minHeight: 0 },
  end: { fontFamily: FONT.display, fontSize: 26, lineHeight: 30, color: C.chalk, textAlign: 'center' },
  foe: { fontFamily: FONT.display, fontSize: 26, lineHeight: 30, color: C.chalk, flexShrink: 1 },
  nick: { fontFamily: FONT.bold, fontSize: 14, lineHeight: 18, color: C.chalk, opacity: 0.7 },
  tell: { fontFamily: FONT.semi, fontSize: 12, lineHeight: 15, color: C.chalk, opacity: 0.7 },
  abandon: { width: 92, alignItems: 'center', justifyContent: 'center' },
  abandonText: { fontFamily: FONT.bold, fontSize: 13, lineHeight: 16, color: C.chalk, opacity: 0.85, textAlign: 'center' },
});
