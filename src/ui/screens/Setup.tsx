// Quick match and pass and play set up: one option per row on the left, the table they make and Play on the right.
// The opponent is the Rival, who adapts between matches, or a fixed AI tier; each mode keeps its own setup.
import { type ReactNode, useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { locked, topTier } from '../../account/unlock';
import { MASTERS, TIERS } from '../../ai/shot-ai';
import { profile, rivalReset, stash } from '../../progress';
import { matchPay } from '../../progress/pay';
import { CUT, rankCut } from '../../progress/rank';
import { between, MOODS, shown, tenth } from '../../progress/rival';
import { NAME_MAX, RACES, RIVAL, type Settings } from '../../settings/settings';
import { C, CREAM, DARK, FONT, SEAL } from '../../theme';
import { Glyph } from '../Glyph';
import { Mark } from '../loot/icons';
import type { DailyProps, Props, UnlockProps } from '../Menus';
import { MiniTable, rackOf } from '../MiniTable';
import { Panel, Shell, Split, useFrame, usePanel } from '../shell';
import { room, tableFit } from '../stage';
import { BallArt, Key, Keys, num, Slab, Txt } from '../slab';

const GAMES: [string, 8 | 9][] = [['8-ball', 8], ['9-ball', 9]];
export const LABEL = 82; // a row label's width beside its keys: "BANK SHOTS" (76.3 pt) on one line
const NARROW = 430; // up to NARROW pt wide a row's label goes above its keys
const ROOMY = 772; // the portrait room under the safe area (../stage room) the rows with their labels above and a 280 pt table need: 771 pt measured
const RACE_KEYS = RACES.map((r): [string, typeof r] => [String(r), r]);
const TOP = MASTERS - 1, WIN = matchPay({ tier: MASTERS, won: true, fouls: 0 }); // the Chinese Masters' index in TIERS; what a clean win (every rack finished on the player's own shot) pays at most (no fouls)

// A row: its label, centred on the key face, then its keys. Up to 430 pt wide the label goes above, and note at its right.
// The keys' box has a set width and stretches its child: on a phone, Yoga sizes a wrapping row that shrinks to its
// keys a fraction too narrow, so the last key wraps, and gives the row one line's height, so rows overlap.
// inline = keep the label beside the keys on a narrow window too (a short phone, where the rows must give up height);
// wide = the screen's panel is the wide one.
export function Line({ label, inline, note, wide, children }: { label: string; inline?: boolean; note?: ReactNode; wide?: boolean; children: ReactNode }) {
  const { width, side, land } = useFrame(), narrow = width <= NARROW && !inline, panel = usePanel(wide);
  return (
    <View style={[styles.line, narrow && { flexDirection: 'column', alignItems: 'stretch', gap: 4 }]}>
      {narrow && note ? <View style={styles.line}><Txt numberOfLines={1} style={[styles.label, { width: 'auto', marginRight: 8 }]}>{label}</Txt>{note}</View>
        : <Txt style={[styles.label, !narrow && { marginBottom: 3 }]}>{label}</Txt>}
      <View style={!narrow && { width: width - 2 * side - LABEL - (land ? panel + 16 : 0) }}>{children}</View>
    </View>
  );
}

let typed: [string, string] | undefined; // the names being typed outlive a page change
// A locked opponent or game (src/account/unlock.ts) shows a lock and opens the paywall; a purchase then picks it.
export function Setup({ mode, set, change: save, go, daily, arm, full, wall }: Props & Pick<DailyProps, 'daily' | 'arm'> & Pick<UnlockProps, 'full' | 'wall'> & { mode: 'quick' | 'pass' }) {
  const quick = mode === 'quick', [sure, setSure] = useState(false), [names, setTyped] = useState(typed ?? set.names), [least, setLeast] = useState(0); // least = the rows' height with their spaces at the least, measured where the spaces do not flex
  const change = (p: Partial<Settings>) => { setSure(false); save(p); }; // any change disarms a reset, so one tap never resets another game
  const reset = () => { if (sure) rivalReset(set.aiGame); setSure(!sure); }; // a reset throws the rating away: a second tap (no Alert: it does nothing on web)
  const setNames = (v: [string, string]) => { typed = v; setTyped(v); };
  const game = quick ? set.aiGame : set.game, rival = set.tier === RIVAL, rating = shown(profile().rival[set.aiGame].rating);
  const opp = quick ? (rival ? `Rival ${rating}` : TIERS[set.tier].name) : names[1].trim() || 'Player 2', me = quick ? 'You' : names[0].trim() || 'Player 1';
  const start = () => { if (quick) return go('ai'); change({ names: names.map((n, i) => n.trim() || `Player ${i + 1}`) as [string, string] }); go('match'); };
  const { charges, armed } = daily.chalk, { land, height, width, pad, fs } = useFrame(), wide = !quick, inner = usePanel(wide) - 24, tight = land ? height < 380 : room(height, pad.top, pad.bottom) < ROOMY, il = tight && !land; // a short phone: labels beside the keys and a small table, so nothing scrolls
  const narrow = width <= NARROW, text = 74 * fs; // the sum's text (head, pay line, the strip's title past its 32 pt row) grows with the system text size, capped at 1.3
  // What the picked opponent is, where the name alone does not say it: the Rival's rating among the tiers and how it moves
  // (progress/rival.ts rate), and what a Masters win pays. Nothing scrolls: beside the Opponent label on a phone, else at the panel's foot, the table
  // giving up the height in landscape (strip, gutters, panel padding, head on two lines, the line and gaps: 179 pt at text size 1, and the button).
  // Only a win that ran out every rack it took pays that; else it pays as a Legend win (the results card says why).
  const like = between(profile().rival[set.aiGame].rating, TIERS.slice(0, TOP).map(t => t.name)); // "plays like Rookie"; on a phone the tip has one line (two would scroll at 390x844)
  const slim = land && inner < 230; // the panel of a short phone, 667 pt wide: "Rival 3.5: between Hustler and Shark." would fill both lines. At 568 the Master's pay needs its line too
  const tip = quick && (rival || set.tier === TOP) && <Txt numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.8} style={[styles.note, { textAlign: narrow ? 'right' : 'center' }, narrow && { flex: 1 }]}>{rival ? (narrow || slim ? `${like[0].toUpperCase()}${like.slice(1)}.${narrow ? ' ' : '\n'}Adapts to you.` : `Rival ${rating}: ${like}.\nA win raises it, a loss lowers it.`)
    : <>{inner >= 200 && 'Above Legend. '}{narrow ? 'Up to ' : 'Clean win pays up to\n'}<Txt style={{ color: C.gold }}>{`${num(WIN.xp)} XP · ${num(WIN.coins)} coins`}</Txt></>}</Txt>;
  const chalkTip = 'One a day. Only a win uses it.', beside = !narrow || il; // the tip stands in the row, beside the keys, on as many lines as the room asks (three at 360 pt: no taller than a key), or whole under them where the room is less; else beside the label
  // Portrait: the body (the stage under the strip and over the foot gap: 52 pt) less the rows at their least, the gap to the panel and the
  // panel round a table of the least width (padding, head, gaps and lip: 71 pt, the pay line, the button) is spare: ../stage tableFit shares it out.
  const spMin = tight ? 6 : land ? 10 : 14, spaces = 1 + +(game === 8) + +(quick && charges > 0), cap = tight ? 150 : 280, cta = height >= 430 ? 64 : 58;
  const fit = tableFit(least ? height - pad.top - 52 - Math.max(pad.bottom, 16) - least - 16 - 71 - (!narrow && tip ? 8 + 28 * fs : 0) - cta - 0.56 * cap : 0, spaces, spMin, tight ? 12 : 18, inner, cap);
  // Landscape pass and play: its few rows span the panel, first row on its top and last on its bottom. The panel is its content with
  // two full Gaps (padding, head, Gaps and lip: 135 pt, the table, the button), or the column where that is less (strip and gutter: 54 pt over it).
  const span = Math.min(height - pad.top - 54 - Math.max(pad.bottom, 16), 135 + 0.56 * inner + cta);
  const flex = land && quick, spH = !land ? fit.sp : least ? spMin + Math.max(0, (span - least) / spaces) : spMin;
  const sp = <View style={flex ? { flexGrow: 1, minHeight: spMin, maxHeight: 32 } : { height: spH }} />; // between groups: a landscape quick match, it grows to 32 pt, then the rows centre in their column
  return (
    <Shell title={quick ? 'Quick match' : 'Pass and play'} back={() => go('home')}>
      <Split wide={wide} panel={
        <Panel always wide={wide} head={<>
          {/* two typed names share the head on one line each: a phone shrinks the text to 80% first, then both are cut alike */}
          <BallArt n={1} size={26} label={quick ? undefined : me.slice(0, 2)} /><Txt numberOfLines={1} adjustsFontSizeToFit={!quick} minimumFontScale={0.8} style={[styles.name, quick && { flexShrink: 0 }]}>{me}</Txt>
          <View style={{ flex: 1 }} />
          <Txt numberOfLines={quick ? 2 : 1} adjustsFontSizeToFit={!quick} minimumFontScale={0.8} style={[styles.name, { textAlign: 'right' }]}>{opp}</Txt><BallArt n={8} size={26} label={opp[0]} />
        </>} picture={w => <MiniTable width={!land ? fit.table : tip ? Math.min(w, (height - pad.top - Math.max(pad.bottom, 16) - 105 - text - cta) / 0.56) : w} {...rackOf(game)} rings={game === 8 && set.callAll} lit={game === 8 && set.bank ? [0, 1] : undefined} cloth={set.cloth} />}
          cta={{ label: 'Play', name: quick ? 'Play quick match' : 'Play pass and play', onPress: start }} foot={!narrow && tip} />}>
        <View style={styles.rows}>
          {/* a landscape quick match: the spaces flex in the column; else the rows at their own height, measured less what the spaces grew */}
          <View style={flex && styles.rows} onLayout={flex ? undefined : e => setLeast(Math.ceil(e.nativeEvent.layout.height - spaces * (spH - spMin)))}>
          <View style={[styles.group, tight && { gap: 6 }]}>
            <Line label="Game" inline={il} wide={wide}>
              <View style={styles.keys} accessibilityRole="radiogroup" accessibilityLabel="Game">
                {GAMES.map(([t, g]) => <Key key={t} label={t} name={quick && locked({ game: g }, full) ? `${t}, locked` : t} on={game === g} icon={quick && locked({ game: g }, full) && <Glyph id="lock" size={13} color={C.chalk} />}
                  onPress={() => (quick ? wall({ game: g }, () => change({ aiGame: g })) : change({ game: g }))} />)}
              </View>
            </Line>
            <Line label="Race to" inline={il} wide={wide}><Keys label="Race to" value={quick ? set.aiRace : set.race} pick={r => change(quick ? { aiRace: r } : { race: r })} options={RACE_KEYS} /></Line>
          </View>
          {sp}
          {quick ? <View style={[styles.group, tight && { gap: 6 }]}>
            <Line label="Opponent" note={narrow && tip}>
              <View style={styles.opps} accessibilityRole="radiogroup" accessibilityLabel="Opponent">
                {[RIVAL, ...TIERS.map((_, i) => i)].map(t => {
                  // A tier the rank cuts (rank.ts) says so in place of its bars or rating, which the panel's head still shows.
                  const less = rankCut(t === RIVAL ? tenth(profile().rival[set.aiGame].rating) : t + 1, stash().rank, topTier(full), t === RIVAL) < 1;
                  // The Masters chip is off the ladder: seal red (cream on its red lip when picked), set apart, its name on two lines and no bars.
                  const on = set.tier === t, top = t === TOP, ink = { color: on ? (top ? SEAL[1] : C.ink) : C.chalk }, lock = locked({ tier: t }, full);
                  return (
                    <Slab key={t} paint={on ? (top ? [CREAM[0], SEAL[1]] : CREAM) : top ? SEAL : [C.keyOff, 'transparent']} lip={on ? 3 : 0} radius={3} onPress={() => wall({ tier: t }, () => change({ tier: t }))} hitSlop={{ top: 4, bottom: 4 }}
                      accessibilityRole="radio" accessibilityLabel={`${t === RIVAL ? `Rival, rating ${rating}` : TIERS[t].name}${lock ? ', locked' : less ? `, pays ${CUT.slice(1)} less` : ''}`} accessibilityState={{ checked: on }} aria-checked={on}
                      style={{ flexGrow: 1, flexShrink: 1, minWidth: 0, marginBottom: on ? 0 : 3, marginLeft: top ? 4 : 0 }} face={styles.opp}>
                      <Txt numberOfLines={top ? 2 : 1} adjustsFontSizeToFit minimumFontScale={0.8} style={[styles.oppName, ink, top && styles.two]}>{t === RIVAL ? 'Rival' : top ? TIERS[t].name.replace(' ', '\n') : TIERS[t].name}</Txt>
                      {lock ? <Glyph id="lock" size={11} color={ink.color} /> : less ? <Txt style={[styles.rating, ink]}>{CUT}</Txt> : t === RIVAL ? <Txt style={[styles.rating, ink]}>{rating}</Txt>
                        : !top && <View style={styles.bars}>{TIERS.slice(0, TOP).map((_, k) => <View key={k} style={[styles.bar, { backgroundColor: ink.color, opacity: k <= t ? 1 : 0.22 }]} />)}</View>}
                    </Slab>
                  );
                })}
              </View>
            </Line>
            {rival && <Line label="Mood" inline={il}><View style={styles.line}>
              <View style={{ flex: 1 }}><Keys label="Rival mood" value={set.mood} pick={mood => change({ mood })} options={MOODS.map(m => [m[0].toUpperCase() + m.slice(1), m])} /></View>
              <Slab paint={DARK} lip={3} radius={3} onPress={reset} hitSlop={{ top: 5, bottom: 5, left: 4, right: 4 }} accessibilityLabel={sure ? `Tap again to reset the ${set.aiGame}-ball Rival` : 'Reset Rival rating'} style={{ marginLeft: 8 }} face={styles.reset}>
                <Txt style={styles.resetText}>{sure ? 'Sure?' : 'Reset'}</Txt>
              </Slab>
            </View></Line>}
          </View> : <View style={[styles.group, tight && { gap: 6 }]}>
            {names.map((n, i) => (
              <Line key={i} label={`Player ${i + 1}`} inline={il} wide>
                <TextInput value={n} onChangeText={t => setNames(i ? [names[0], t] : [t, names[1]])} maxLength={NAME_MAX} autoCorrect={false} autoCapitalize="words" autoComplete="off" returnKeyType="done" maxFontSizeMultiplier={1.3}
                  selectTextOnFocus accessibilityLabel={`Player ${i + 1} name`} placeholder={`Player ${i + 1}`} placeholderTextColor={C.chalk + '80'} style={[styles.input, land && { width: 280 }]} />
              </Line>
            ))}
          </View>}
          {game === 8 && sp}
          {game === 8 && <View style={[styles.group, tight && { gap: 6 }]}>
            <Line label="Call shots" inline={il} wide={wide}><Keys label="Call shots" value={set.callAll} pick={callAll => change({ callAll })} options={[['Every shot', true], ['Only the 8-ball', false]]} /></Line>
            <Line label="Bank shots" inline={il} wide={wide}><Keys<Settings['bank']> label="Bank shots" value={set.bank} pick={bank => change({ bank })} options={[['Off', 0], ['8-ball only', 1], ['Every ball', 2]]} /></Line>
          </View>}
          {quick && charges > 0 && sp}
          {quick && charges > 0 && <Line label="Chalk" inline={il} note={<Txt numberOfLines={1} style={[styles.note, { flex: 1, textAlign: 'right' }]}>{chalkTip}</Txt>}>
            <View style={styles.keys} accessibilityRole="radiogroup" accessibilityLabel="Fresh Chalk">
              <Key label="Off" name="Chalk off" on={!armed} onPress={() => arm(false)} />
              <Key label={`Win pays ×2 · ${charges} left`} name={`Chalk on: win pays double, ${charges} ${charges === 1 ? 'charge' : 'charges'} left`} on={armed} onPress={() => arm(true)} icon={<Mark id="chalk" size={13} ring={armed} />} />
              {beside && <Txt numberOfLines={3} style={[styles.note, { flex: 1, minWidth: 90, lineHeight: 12, marginLeft: 8, marginBottom: 3 }, il && { minWidth: 56, fontSize: 11, marginLeft: 0 }]}>{chalkTip}</Txt>}
            </View>
          </Line>}
          </View>
        </View>
      </Split>
    </Shell>
  );
}

const styles = StyleSheet.create({
  rows: { flexGrow: 1, justifyContent: 'center' },
  group: { gap: 9 },
  line: { flexDirection: 'row', alignItems: 'center' },
  label: { width: LABEL, fontFamily: FONT.bold, fontSize: 11, lineHeight: 14, letterSpacing: 0.6, textTransform: 'uppercase', color: C.chalk, opacity: 0.6 },
  keys: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 4, rowGap: 8 },
  opps: { flexDirection: 'row', gap: 4, maxWidth: 452 }, // eight keys on one line, each as wide as its name and the room left shared: 306 pt in all, so they fit 309 on a 667 pt landscape phone
  opp: { height: 40, alignItems: 'center', justifyContent: 'center', gap: 3, paddingHorizontal: 1 },
  oppName: { fontFamily: FONT.bold, fontSize: 10, lineHeight: 13 },
  two: { lineHeight: 12, textAlign: 'center' },
  note: { fontFamily: FONT.bold, fontSize: 12, lineHeight: 14, color: C.chalk + 'B3' },
  rating: { fontFamily: FONT.bold, fontSize: 10, lineHeight: 12, opacity: 0.7, fontVariant: ['tabular-nums'] },
  bars: { flexDirection: 'row', gap: 2 },
  bar: { width: 3, height: 3 }, // six to a key: 28 pt, no wider than the names
  reset: { height: 28, paddingHorizontal: 9, alignItems: 'center', justifyContent: 'center' },
  resetText: { fontFamily: FONT.bold, fontSize: 12, lineHeight: 16, color: C.chalk },
  name: { fontFamily: FONT.display, fontSize: 15, lineHeight: 18, color: C.chalk, flexShrink: 1 },
  input: { width: 190, maxWidth: '100%', height: 34, paddingHorizontal: 10, borderRadius: 3, backgroundColor: C.chalk + '12', borderBottomWidth: 2, borderBottomColor: C.chalk, color: C.chalk, fontFamily: FONT.bold, fontSize: 13.5 },
});
