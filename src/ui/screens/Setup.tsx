// Quick match and pass and play set up, in the Cards layout: the terms on two lines, then a hand of cards (the opponents, or
// the two games) and what the picked one is; the match they make stands beside them, in portrait above them, Play at the foot.
// The opponent is the Rival, who adapts between matches, or a fixed AI tier; each mode keeps its own setup.
// Nothing moves on a tap: every part has a set size from the window (useFrame), a line that changes keeps the room of its
// longest text, and a part that does not apply keeps its place.
import * as Haptics from 'expo-haptics';
import { type ReactNode, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { type ScrollViewInstance, StyleSheet, TextInput, View } from 'react-native';
import { locked, topTier } from '../../account/unlock';
import { MASTERS, TIERS } from '../../ai/shot-ai';
import { profile, rivalReset, stash } from '../../progress';
import { matchPay } from '../../progress/pay';
import { CUT, rankCut } from '../../progress/rank';
import { between, MOODS, shown, tenth } from '../../progress/rival';
import { NAME_MAX, RACES, RIVAL, type Settings } from '../../settings/settings';
import { C, CREAM, DARK, FONT, SEAL } from '../../theme';
import { Card, Rack, Sheet } from '../Cards';
import { Glyph } from '../Glyph';
import { Mark } from '../loot/icons';
import type { DailyProps, Props, UnlockProps } from '../Menus';
import { MiniTable, rackOf } from '../MiniTable';
import { CHALK_TIP, masterLine, rivalLine, rulesLine, tierLine } from '../setupText';
import { Cta, Scroll, Shell, useFrame, usePanel } from '../shell';
import { BallArt, feel, Key, Keys, num, Slab, Txt } from '../slab';
import { KEY, setupSizes } from '../stage';

const GAMES: [string, 8 | 9][] = [['8-ball', 8], ['9-ball', 9]];
export const LABEL = 82; // a row label's width beside its keys: "BANK SHOTS" (76.3 pt) on one line
const NARROW = 430; // up to NARROW pt wide a row's label goes above its keys
const RACE_KEYS = RACES.map((r): [string, typeof r] => [String(r), r]);
const TOP = MASTERS - 1, LADDER = TIERS.slice(0, TOP), OPPS = [RIVAL, ...TIERS.map((_, i) => i)]; // TOP = the Masters' index in TIERS, off the ladder
const GAP = 8; // between two cards

// A row: its label, centred on the key face, then its keys. Up to 430 pt wide the label goes above.
// The keys' box has a set width and stretches its child: on a phone, Yoga sizes a wrapping row that shrinks to its
// keys a fraction too narrow, so the last key wraps, and gives the row one line's height, so rows overlap.
// inline = keep the label beside the keys on a narrow window too (a short phone, where the rows must give up height);
// wide = the screen's panel is the wide one.
export function Line({ label, inline, wide, children }: { label: string; inline?: boolean; wide?: boolean; children: ReactNode }) {
  const { width, side, land } = useFrame(), narrow = width <= NARROW && !inline, panel = usePanel(wide);
  return (
    <View style={[styles.line, narrow && { flexDirection: 'column', alignItems: 'stretch', gap: 4 }]}>
      <Txt style={[styles.label, !narrow && { marginBottom: 3 }]}>{label}</Txt>
      <View style={!narrow && { width: width - 2 * side - LABEL - (land ? panel + 16 : 0) }}>{children}</View>
    </View>
  );
}

// An opponent's ball: the Rival a plain cue ball, a tier its strength, the Master the 8.
const Foe = ({ t, size }: { t: number; size: number }) => t === RIVAL ? <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: C.white, boxShadow: '1px 2px 0 #0006' }} /> : <BallArt n={t === TOP ? 8 : t + 1} size={size} />;

let typed: [string, string] | undefined; // the names being typed outlive a page change
// A locked opponent or game (src/account/unlock.ts) shows a lock and opens the paywall; a purchase then picks it.
export function Setup({ mode, set, change: save, go, daily, arm, full, wall }: Props & Pick<DailyProps, 'daily' | 'arm'> & Pick<UnlockProps, 'full' | 'wall'> & { mode: 'quick' | 'pass' }) {
  const quick = mode === 'quick', [sure, setSure] = useState(false), [names, setTyped] = useState(typed ?? set.names), [open, setOpen] = useState<'opp' | 'rules' | null>(null);
  const change = (p: Partial<Settings>) => { setSure(false); save(p); }; // any change disarms a reset, so one tap never resets another game
  const reset = () => { if (sure) rivalReset(set.aiGame); setSure(!sure); }; // a reset throws the rating away: a second tap (no Alert: it does nothing on web)
  const setNames = (v: [string, string]) => { typed = v; setTyped(v); };
  const game = quick ? set.aiGame : set.game, race = quick ? set.aiRace : set.race, rival = set.tier === RIVAL, level = profile().rival[set.aiGame].rating, rating = shown(level);
  const start = () => { if (quick) return go('ai'); change({ names: names.map((n, i) => n.trim() || `Player ${i + 1}`) as [string, string] }); go('match'); };
  const { charges, armed } = daily.chalk, chalk = quick && charges > 0;

  // What a win with no fouls pays against t: the rank's cut (rank.ts) off, and the match pay again with Fresh Chalk.
  // The Masters' is the most it can be: only a win that ran out every rack it took pays that, else it pays as a Legend win (the results card says why).
  const score = (t: number) => (t === RIVAL ? tenth(level) : t + 1), cut = (t: number) => rankCut(score(t), stash().rank, topTier(full), t === RIVAL);
  const pay = (t: number) => { const p = matchPay({ tier: score(t), won: true, fouls: 0, cut: cut(t) }), k = armed ? 2 : 1; return { xp: num(p.xp * k), coins: num(p.coins * k) }; };
  const isLocked = (t: number) => locked({ tier: t }, full), nameOf = (t: number) => (t === RIVAL ? 'Rival' : TIERS[t].name);
  const said = (t: number) => `${t === RIVAL ? `Rival, rating ${rating}` : TIERS[t].name}${isLocked(t) ? ', locked' : cut(t) < 1 ? `, pays ${CUT.slice(1)} less` : ''}`;
  // What stands under a name: the lock, the cut, the Rival's rating or the strength. The Masters is off the ladder: no bars.
  const mark = (t: number, color: string, top?: string) => isLocked(t) ? <Glyph id="lock" size={12} color={color} /> : cut(t) < 1 ? <Txt style={[styles.under, { color }]}>{CUT}</Txt>
    : t === RIVAL ? <Txt style={[styles.under, { color }]}>{top ? `Rating ${rating}` : rating}</Txt> : t === TOP ? !!top && <Txt style={[styles.under, { color }]}>{top}</Txt>
    : <View style={styles.bars}>{LADDER.map((_, k) => <View key={k} style={[styles.bar, { backgroundColor: color, opacity: k <= t ? 1 : 0.25 }]} />)}</View>;

  const { land, height, width, side, pad, fs } = useFrame(), panelW = usePanel(!quick);
  const { inner, left, foot, above, gap, row, text, aboutLines, detail, slim, termLines, pay2, headH, termsH, payH, pg, table, pays, small, cardW, ball, rackBall } = setupSizes({ land, width, height, side, top: pad.top, bottom: pad.bottom, fs, panelW, quick, chalk });

  // The hand opens on the picked card, before the first draw, and goes to one picked in the sheet, under it. Beside the cards stands the 26 pt strip of Scroll's own key.
  const all = OPPS.length * (cardW + GAP) - GAP, over = all > left, scroll = useRef<ScrollViewInstance>(null);
  const at = (t: number) => (over ? Math.max(0, Math.min(all - left + 26, OPPS.indexOf(t) * (cardW + GAP) - (left - 26 - cardW) / 2)) : 0);
  const first = useMemo(() => ({ x: at(set.tier), y: 0 }), [land]);
  useLayoutEffect(() => { scroll.current?.scrollTo({ ...first, animated: false }); }, [first]);
  const fromSheet = (t: number) => { setOpen(null); wall({ tier: t }, () => { change({ tier: t }); scroll.current?.scrollTo({ x: at(t), animated: false }); }); };

  const rules = rulesLine(set), bare = chalk && land && left < 108 + 280 * fs; // bare = beside the Chalk key the rules do not fit whole on two lines: the Rules key has its name only, and the panel's terms say the rules
  const terms = `${game}-ball · Race to ${race}${game === 8 ? ` · ${rules}` : ''}`, sum = pay(set.tier), best = masterLine(sum.xp, sum.coins);
  const play = <View testID="setup-play"><Cta label="Play" name={quick ? 'Play quick match' : 'Play pass and play'} onPress={start} /></View>;
  // The name fields show 10 letters or more: where they would not, the balls go first, then the space round the letters, then "vs" (568 pt wide with 1.3 text).
  const balls = inner >= 116 + 168 * fs, trim = !quick && inner < 48 + 165 * fs;
  const vs = <View testID="setup-vs">{(quick || inner >= 175 * fs) && <Txt style={styles.dim}>vs</Txt>}</View>;
  const field = (i: 0 | 1) => <TextInput value={names[i]} onChangeText={t => setNames(i ? [names[0], t] : [t, names[1]])} maxLength={NAME_MAX} autoCorrect={false} autoCapitalize="words" autoComplete="off" returnKeyType="done" maxFontSizeMultiplier={1.3}
    selectTextOnFocus accessibilityLabel={`Player ${i + 1} name`} placeholder={`Player ${i + 1}`} placeholderTextColor={C.chalk + '80'} style={[styles.input, trim && { paddingHorizontal: 4 }]} />;
  const panel = (
    <View testID="setup-panel" style={land && { width: panelW }}>
      <Slab paint={DARK} style={land && { flex: 1 }} face={[styles.panel, { gap: pg }]}>
        {/* the opponent's name is clipped in its own column, so "vs" never moves; a narrow panel has no centre left and keeps "vs" beside "You" */}
        <View style={[styles.head, { height: headH }, trim && { gap: 4 }]}>
          {quick ? <>
            <View style={[styles.who, !slim && { flex: 1 }]}>{inner >= Math.max(200, 160 * fs) && <BallArt n={1} size={26} />}<Txt numberOfLines={1} style={styles.name}>You</Txt></View>
            {vs}
            <View style={[styles.who, { flex: 1, justifyContent: 'flex-end' }]}><Txt numberOfLines={1} style={styles.name}>{rival ? `Rival ${rating}` : TIERS[set.tier].name}</Txt>{inner >= 135 * fs && <Foe t={set.tier} size={26} />}</View>
          </> : <>{balls && <BallArt n={1} size={26} />}{field(0)}{vs}{field(1)}{balls && <BallArt n={2} size={26} />}</>}
        </View>
        <View testID="setup-terms" style={{ height: termsH, justifyContent: 'center' }}><Txt numberOfLines={termLines} style={[styles.dim, { textAlign: 'center' }]}>{terms}</Txt></View>
        {(land || table > 0) && <View style={[styles.table, land && { flex: 1 }]}>{table > 0 && <View testID="setup-table"><MiniTable width={table} {...rackOf(game)} rings={game === 8 && set.callAll} lit={game === 8 && set.bank ? [0, 1] : undefined} cloth={set.cloth} /></View>}</View>}
        {quick && <View testID="setup-pay" style={[pay2 ? styles.pay2 : styles.pay, { height: payH }]}>
          <Txt numberOfLines={1} style={styles.dim}>{`${set.tier === TOP ? 'Win, up to' : 'Win, no fouls'}${armed ? ' · ×2' : ''}`}</Txt>
          {/* each number in a column as wide as its largest: the Masters' with chalk */}
          <View style={styles.sum}><Txt style={[styles.gold, { width: 60 * fs }]}>{`${sum.xp} XP`}</Txt><Txt style={[styles.gold, { width: 42 * fs }]}>{sum.coins}</Txt><Mark id="coin" size={13} /></View>
        </View>}
        {land && play}
      </Slab>
    </View>
  );
  const close = land && left < 265 * fs && { gap: 4, paddingHorizontal: 6 }; // a 568 pt wide phone with 1.3 text: "Rules ›" fits beside the Chalk key
  const rulesKey = (
    <View testID="setup-rules" style={land && { flex: 1 }}>
      <Slab paint={DARK} lip={3} radius={3} onPress={() => setOpen('rules')} disabled={game === 9} hitSlop={{ top: 4, bottom: 4 }} accessibilityLabel={`Rules: ${game === 9 ? 'None in 9-ball' : rules}`} face={[styles.wideKey, close, { height: row }]}>
        <Txt style={styles.cap}>Rules</Txt>
        <Txt numberOfLines={2} style={[styles.value, { flex: 1 }]}>{!bare && (game === 9 ? 'None in 9-ball' : rules)}</Txt>
        <Txt style={styles.dim}>›</Txt>
      </Slab>
    </View>
  );
  const chalkKey = chalk && (
    <View testID="setup-chalk" style={!land && { alignSelf: 'flex-start' }}>
      <Slab paint={DARK} lip={3} radius={3} onPress={() => { feel(Haptics.selectionAsync); arm(!armed); }} hitSlop={{ top: 4, bottom: 4 }} accessibilityRole="switch" accessibilityState={{ checked: armed }} aria-checked={armed}
        accessibilityLabel={`Chalk: a win pays double, ${charges} ${charges === 1 ? 'charge' : 'charges'} left`} accessibilityHint={CHALK_TIP} face={[styles.wideKey, close, { height: row }]}>
        <View style={[styles.track, armed && { backgroundColor: C.blue, borderColor: C.blue }]}><View style={[styles.knob, armed && { left: 15 }]} /></View>
        <View><Txt numberOfLines={1} style={styles.value}>{`Chalk · ${left < 420 * fs && land ? '' : 'win pays '}×2 · ${charges} left`}</Txt><Txt numberOfLines={1} style={styles.tip}>{CHALK_TIP}</Txt></View>
      </Slab>
    </View>
  );
  return (
    <Shell title={quick ? 'Quick match' : 'Pass and play'} back={() => go('home')}>
      <View aria-hidden={!!open} style={{ flex: 1, flexDirection: land ? 'row' : 'column', gap: land ? 16 : gap, paddingHorizontal: side, paddingTop: above, paddingBottom: foot }}>
        {!land && panel}
        <View style={{ flex: 1, minWidth: 0, minHeight: 0, gap }}>
          <View style={styles.line}>
            {quick && <View testID="setup-game" style={[styles.keys, { marginRight: 10 }]} accessibilityRole="radiogroup" accessibilityLabel="Game">
              {GAMES.map(([t, g]) => <Key key={t} label={t} name={locked({ game: g }, full) ? `${t}, locked` : t} on={game === g} icon={locked({ game: g }, full) && <Glyph id="lock" size={13} color={C.chalk} />}
                onPress={() => wall({ game: g }, () => change({ aiGame: g }))} />)}
            </View>}
            <View testID="setup-race" style={styles.race}>{(!quick || left >= 195 + 118 * fs) && <Txt style={[styles.cap, { marginBottom: 3 }]}>Race to</Txt>}<Keys label="Race to" value={race} pick={r => change(quick ? { aiRace: r } : { race: r })} options={RACE_KEYS} /></View>
          </View>
          {land ? <View style={[styles.line, { gap: 8 }]}>{rulesKey}{chalkKey}</View> : <>{rulesKey}{chalkKey}</>}
          <View testID="setup-hand" style={{ flex: 1, minHeight: 0, justifyContent: 'center' }}>
            {quick ? <Scroll key={String(land)} horizontal scrollRef={scroll} contentOffset={first} starts={!over ? undefined : all - left + 26 - first.x > 6 ? 'more' : 'end'} style={{ flex: 1, maxHeight: 190 }}>
              <View style={styles.hand} accessibilityRole="radiogroup" accessibilityLabel="Opponent">
                {OPPS.map(t => {
                  const seal = t === TOP, sub = C.chalk + (seal ? 'E6' : 'B3');
                  return <Card key={t} id={`setup-card-${nameOf(t).toLowerCase()}`} name={said(t)} on={set.tier === t} paint={seal ? SEAL : DARK} width={cardW} onPress={() => wall({ tier: t }, () => change({ tier: t }))}>
                    {ball > 0 && <Foe t={t} size={ball} />}
                    <Txt numberOfLines={1} style={styles.name}>{nameOf(t)}</Txt>
                    {!small && <View style={{ height: 14 * fs, justifyContent: 'center' }}>{mark(t, sub, 'Up to')}</View>}
                    {!pays ? null : small && isLocked(t) ? <View style={{ height: 15 * fs, justifyContent: 'center' }}>{mark(t, sub)}</View> : <Txt numberOfLines={1} style={styles.xp}>{`${pay(t).xp} XP`}</Txt>}
                  </Card>;
                })}
              </View>
            </Scroll> : <View style={[styles.hand, { flex: 1, maxHeight: 340 }]} accessibilityRole="radiogroup" accessibilityLabel="Game">
              {GAMES.map(([t, g]) => <Card key={t} id={`setup-card-${t}`} name={t} on={game === g} onPress={() => change({ game: g })}><Rack game={g} d={rackBall} /><Txt style={[styles.name, { marginTop: 4 }]}>{t}</Txt></Card>)}
            </View>}
          </View>
          {quick && <View testID="setup-detail" style={{ height: detail, justifyContent: 'space-between' }}>
            <View style={[styles.line, { height: text, gap: 10 }]}>
              <Txt numberOfLines={aboutLines} style={styles.about}>{rival ? rivalLine(rating, between(level, LADDER.map(t => t.name)))
                : set.tier === TOP ? <>{best[0]}<Txt style={{ color: C.gold }}>{best[1]}</Txt></> : tierLine(LADDER, set.tier)}</Txt>
              {over && <View testID="setup-all"><Slab paint={DARK} lip={3} radius={3} onPress={() => setOpen('opp')} hitSlop={{ top: 6, bottom: 7, left: 5, right: 5 }} accessibilityLabel={`All ${OPPS.length} opponents`} face={styles.small}><Txt style={styles.smallText}>{`All ${OPPS.length} ›`}</Txt></Slab></View>}
            </View>
            <View testID="setup-mood" style={[styles.line, { height: KEY }]}>{rival && <>
              {left >= 80 + 202 * fs && <Txt style={[styles.cap, { marginBottom: 3, marginRight: 8 }]}>Mood</Txt>}
              <Keys label="Rival mood" value={set.mood} pick={mood => change({ mood })} options={MOODS.map(m => [m[0].toUpperCase() + m.slice(1), m])} />
              <Slab paint={DARK} lip={3} radius={3} onPress={reset} hitSlop={{ top: 5, bottom: 5, left: 4, right: 4 }} accessibilityLabel={sure ? `Tap again to reset the ${set.aiGame}-ball Rival` : 'Reset Rival rating'} style={{ marginLeft: 8 }} face={[styles.small, { width: 52 * fs, paddingHorizontal: 0 }]}>
                <Txt style={styles.smallText}>{sure ? 'Sure?' : 'Reset'}</Txt>
              </Slab>
            </>}</View>
          </View>}
        </View>
        {land ? panel : play}
      </View>
      {open === 'rules' && <Sheet title="Rules" w={left} close={() => setOpen(null)}>
        <Line label="Call shots" wide={!quick}><Keys label="Call shots" value={set.callAll} pick={callAll => change({ callAll })} options={[['Every shot', true], ['Only the 8-ball', false]]} /></Line>
        <Line label="Bank shots" wide={!quick}><Keys<Settings['bank']> label="Bank shots" value={set.bank} pick={bank => change({ bank })} options={[['Off', 0], ['8-ball only', 1], ['Every ball', 2]]} /></Line>
      </Sheet>}
      {open === 'opp' && <Sheet title="Opponent" w={left} close={() => setOpen(null)}>
        <View style={styles.grid} accessibilityRole="radiogroup" accessibilityLabel="Opponent">
          {OPPS.map(t => {
            const on = set.tier === t, seal = t === TOP, ink = on ? (seal ? SEAL[1] : C.ink) : C.chalk;
            return <Slab key={t} paint={on ? CREAM : seal ? SEAL : [C.keyOff, 'transparent']} lip={on || seal ? 3 : 0} radius={3} hitSlop={{ top: 2, bottom: on || seal ? 2 : 5 }} onPress={() => fromSheet(t)} accessibilityRole="radio" accessibilityLabel={said(t)} accessibilityState={{ checked: on }} aria-checked={on}
              style={{ width: (left - GAP) / 2, marginBottom: on || seal ? 0 : 3 }} face={[styles.opp, { height: land && height < 380 ? 37 : 44 }]}>
              {(left >= 300 || fs === 1) && <Foe t={t} size={22} />}<Txt numberOfLines={1} style={[styles.value, { flex: 1, color: ink }]}>{nameOf(t)}</Txt>{mark(t, ink)}
            </Slab>;
          })}
        </View>
      </Sheet>}
    </Shell>
  );
}

const cap = { fontFamily: FONT.bold, fontSize: 11, lineHeight: 14, letterSpacing: 0.6, textTransform: 'uppercase', color: C.chalk, opacity: 0.6 } as const;
const styles = StyleSheet.create({
  line: { flexDirection: 'row', alignItems: 'center' },
  cap,
  label: { ...cap, width: LABEL },
  keys: { flexDirection: 'row', alignItems: 'center', columnGap: 4 },
  race: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  wideKey: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 10 },
  value: { fontFamily: FONT.bold, fontSize: 12.5, lineHeight: 14.5, color: C.chalk, fontVariant: ['tabular-nums'] },
  tip: { fontFamily: FONT.semi, fontSize: 11, lineHeight: 13, color: C.chalk + 'B3' },
  track: { width: 34, height: 20, borderRadius: 10, borderWidth: 2, borderColor: C.chalk + '73' },
  knob: { position: 'absolute', left: 1, top: 1, width: 14, height: 14, borderRadius: 7, backgroundColor: C.chalk },
  hand: { flexDirection: 'row', gap: GAP },
  name: { fontFamily: FONT.display, fontSize: 15, lineHeight: 18, color: C.chalk, flexShrink: 1, fontVariant: ['tabular-nums'] },
  under: { fontFamily: FONT.semi, fontSize: 11, lineHeight: 14, fontVariant: ['tabular-nums'] },
  bars: { flexDirection: 'row', gap: 2 },
  bar: { width: 5, height: 4 },
  xp: { fontFamily: FONT.bold, fontSize: 12, lineHeight: 15, color: C.gold, fontVariant: ['tabular-nums'] },
  about: { flex: 1, fontFamily: FONT.semi, fontSize: 12.5, lineHeight: 16, color: C.chalk, fontVariant: ['tabular-nums'] },
  small: { height: 28, paddingHorizontal: 9, alignItems: 'center', justifyContent: 'center' },
  smallText: { fontFamily: FONT.bold, fontSize: 12, lineHeight: 16, color: C.chalk },
  panel: { paddingHorizontal: 12, paddingVertical: 10 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  who: { flexDirection: 'row', alignItems: 'center', gap: 6, minWidth: 0 },
  dim: { fontFamily: FONT.semi, fontSize: 12, lineHeight: 15, color: C.chalk + 'B3', fontVariant: ['tabular-nums'] },
  table: { alignItems: 'center', justifyContent: 'center' },
  pay: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  pay2: { justifyContent: 'center' },
  sum: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 4 },
  gold: { fontFamily: FONT.bold, fontSize: 12.5, lineHeight: 16, color: C.gold, textAlign: 'right', fontVariant: ['tabular-nums'] },
  grid: { flexDirection: 'row', flexWrap: 'wrap', columnGap: GAP, rowGap: 4 },
  opp: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 8 },
  input: { flex: 1, minWidth: 0, height: 34, paddingHorizontal: 8, paddingVertical: 0, borderRadius: 3, backgroundColor: C.chalk + '12', borderBottomWidth: 2, borderBottomColor: C.chalk, color: C.chalk, fontFamily: FONT.bold, fontSize: 13.5 },
});
