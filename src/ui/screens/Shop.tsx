// The Shop (SPEC "Shop", prototype shots 05 to 10): choose a case on the left, open it on the right. Four cards: the
// Daily Case (a held Soft Case, the day's), the Soft Case (bought for coins, opened at once), the Hard and Tour Cases (a
// held one opens first, at the band it was earned in, else one is bought for diamonds). The panel shows the case's piece
// odds at the band it opens at, the next band's under them, and the one key; the info key opens the odds sheet. Every
// figure is read from the generated data (src/progress/shop.ts). The case is saved, with any cue its pieces complete,
// before the reveal plays (the loot kit's ChestOpen, over the tabs): closing the app in it loses nothing.
import * as Haptics from 'expo-haptics';
import { type ReactNode, useContext, useEffect, useReducer, useRef, useState } from 'react';
import { BackHandler, Platform, StyleSheet, View } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import { dayKey } from '../../daily/daily';
import { buyCase, newCues, openCase, profile, stash } from '../../progress';
import { playerBand } from '../../progress/cases';
import { CASES } from '../../progress/economy';
import type { CaseId, Drop, Rarity } from '../../progress/loot';
import { levelOf } from '../../progress/profile';
import { bar, type Card, daily, nextBand, offer, pct, pityLeft, sheet, sheetText, span, untilTomorrow } from '../../progress/shop';
import { C, CREAM, DARK, FONT, RARITY } from '../../theme';
import { ChestOpen } from '../loot/ChestOpen';
import { CaseArt, Mark, Piece } from '../loot/icons';
import { CASE } from '../loot/marks';
import type { Props } from '../Menus';
import { FADE, POP } from '../motion';
import { Scroll, Shell, useBox, useFrame, usePanel } from '../shell';
import { BallArt, Chip, feel, Hatch, Keys, num, Slab, Txt, TYPE } from '../slab';
import { Cover } from '../TabNav';

const CARDS: Card[] = ['daily', 'soft', 'hard', 'tour'];
const nameOf = (c: Card) => (c === 'daily' ? 'Daily Case' : CASES[c].name);
const ART = CASE.shut[1] / CASE.w; // a shut case's height over its width
const start = (band: number) => CASES.bands[band - 1].levels[0];
const art = (size: number) => Math.max(24, Math.floor(size / 8) * 8); // a case picture's width, in steps: every size is an image kept for good (icons.tsx)
const SYNC = 'Syncing your cases: they open after the cloud save.';

// stowChalk = the Fresh Chalk a case gave moves to the daily save (App.tsx).
export function Shop({ go, stowChalk }: Pick<Props, 'go'> & { stowChalk: () => void }) {
  const { land, side, pad, height } = useFrame(), panelW = usePanel(), cover = useContext(Cover), [, redraw] = useReducer((n: number) => n + 1, 0);
  const [now, setNow] = useState(() => new Date()), today = dayKey(now);
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 30000); return () => clearInterval(t); }, []); // the Daily Case's countdown, and the day it runs to
  const p = profile(), s = stash(), you = playerBand(p), level = levelOf(p.xp).level, day = daily(s, today);
  const [card, setCard] = useState<Card>(() => (day === 'ready' || p.coins < CASES.soft.price.coins! ? 'daily' : 'soft')), [odds, setOdds] = useState(false), [failed, setFailed] = useState(false);
  const priceOf = (c: Card) => { const pr = CASES[c === 'daily' ? 'soft' : c].price; return pr.coins !== undefined ? { n: pr.coins, unit: 'coins' as const, have: p.coins } : { n: pr.diamonds!, unit: 'diamonds' as const, have: s.diamonds }; };
  const left = untilTomorrow(now), [dayChip, daySaid] = day === 'ready' ? ['Free', 'free'] : day === 'play' ? ['1 match', 'a finished match gives it'] : [left, `the next one in ${left}`]; // the Daily card's chip, and as said
  // The one key: what it does, or why it cannot be pressed (shop.ts offer).
  const k = offer(p, s, card, today), price = priceOf(card);
  const why = k.why === null ? null : k.why === 'wait' ? SYNC : k.why === 'play' ? 'Finish a match against the AI to get it' : k.why === 'taken' ? `Next Daily Case in ${left}`
    : k.why === 'cap' ? `${CASES.soft.perDay} bought today. More tomorrow.` : `${num(price.n - price.have)} ${price.n - price.have === 1 ? price.unit.slice(0, -1) : price.unit} short`;
  const shown = useRef(false); // a reveal is up: a second press before it is drawn must not open a case nobody sees
  const open = () => {
    if (shown.current) return;
    // The saves and the day as they are at the press, not as last drawn: the day turns, and a save can change, between the two.
    const at = new Date(), day = dayKey(at), live = offer(profile(), stash(), card, day);
    setNow(at); // draw from the same moment: a key that cannot be pressed any more shows its reason
    if (live.why) return;
    const r = live.held ? openCase(live.id) : buyCase(live.id, day);
    setFailed(!r);
    if (!r) return;
    shown.current = true;
    // shortcut: a Fresh Chalk drop over the cap shows as chalk, and its coins (progress.ts moveChalk) are in the wallet before the reveal counts; show them as a coin drop if players ask.
    stowChalk();
    const drops = newCues(r.drops), got = (kind: Drop['kind']) => drops.reduce((n, d) => n + (d.kind === kind ? d.n : 0), 0);
    // The wallet as it was before these drops: the reveal's claim counts them in.
    cover(<ChestOpen case={live.id} drops={drops} wallet={{ coins: profile().coins - got('coins'), diamonds: stash().diamonds - got('diamonds') }} onDone={() => { shown.current = false; cover(null); redraw(); }} />);
    redraw();
  };
  const pick = (c: Card) => { if (c === card) return; feel(Haptics.selectionAsync); setCard(c); setFailed(false); };

  // The top band has no next one: its line stays while a held case of a lower band is on show, so a tap on a card moves nothing.
  const next = CARDS.some(c => nextBand(offer(p, s, c, today).band));
  const cards = CARDS.map(c => {
    const on = c === card, id: CaseId = c === 'daily' ? 'soft' : c, n = c === 'soft' ? 0 : s.cases.held[id].length, pr = priceOf(c), badge = c === 'daily' ? n > 1 : n > 0;
    const said = [nameOf(c), c === 'daily' ? daySaid : `${pr.n} ${pr.unit}`, c !== 'daily' && n > 0 && `${n} held`, c === 'tour' && `a sure Legendary within ${pityLeft(s)}`].filter(Boolean).join(', ');
    return (
      <Slab key={c} paint={on ? ['#24433D', DARK[1]] : DARK} onPress={() => pick(c)} accessibilityRole="radio" accessibilityState={{ checked: on }} aria-checked={on} accessibilityLabel={said}
        chosen={on} style={styles.card} face={styles.cardFace}>
        <Fit>{(w, h) => { const size = art(Math.min(h, w / ART, 150) * 0.9); return <View style={{ width: size * ART, height: size, alignItems: 'center', justifyContent: 'center' }}><View style={{ transform: [{ rotate: '-90deg' }] }}><CaseArt id={id} size={size} /></View></View>; }}</Fit>
        <Txt numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.8} style={styles.cardName}>{nameOf(c).replace(' ', '\n')}</Txt>
        {/* a line every card keeps, so the names stand level: the Tour Case's pity count */}
        <Txt numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={styles.pity}>{c === 'tour' ? `Legendary in ${pityLeft(s)}` : ''}</Txt>
        <View style={styles.chip}>{c === 'daily' ? <Txt style={styles.chipText}>{dayChip}</Txt> : <><Mark id={pr.unit === 'coins' ? 'coin' : 'diamond'} size={14} /><Txt style={styles.chipText}>{num(pr.n)}</Txt></>}</View>
        {badge && <View style={styles.badge}><Txt style={styles.badgeText}>{`×${n}`}</Txt></View>}
      </Slab>
    );
  });
  const top = nextBand(you); // the player's next band, 0 at the top one
  const strip = (
    <Slab paint={DARK} style={{ height: 44 }} face={styles.strip} accessible accessibilityLabel={top ? `Level ${level}. Better cases at level ${start(top)}` : `Level ${level}. The best cases`}>
      <BallArt n={level} size={26} label={level} />
      <Hatch share={top ? (level - start(you)) / (start(top) - start(you)) : 1} style={{ flex: 1 }} />
      {!!top && <BallArt n={start(top)} size={26} label={start(top)} />}
      <Txt numberOfLines={1} style={styles.stripText}>{top ? 'Better cases' : 'Best cases'}</Txt>
    </Slab>
  );
  const rows = sheet(k.id, k.band), odd = bar(k.id, k.band), name = nameOf(card), after = nextBand(k.band); // after: the band past the one this case opens at, not the player's
  const panel = (
    <Slab paint={DARK} style={land ? { width: panelW } : { flex: 1, minHeight: 0 }} face={styles.panel} aria-hidden={odds}>
      <View style={styles.head}>
        <Txt numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} accessibilityRole="header" style={styles.title}>{name}</Txt>
        <View style={styles.tag}><Txt style={styles.tagText}>{`${rows.drops} drops`}</Txt></View>
      </View>
      {/* the alert lies over the picture's foot, so the keys stay where they are under a finger
          shortcut: at 320 x 568 and 568 x 320 there is no picture and it covers the case's name, give it a place of its own if a phone that small matters */}
      <Fit over={failed && <Txt accessibilityRole="alert" style={styles.fail}>Not saved, so nothing changed.</Txt>}>{(w, h) => <CaseArt id={k.id} size={art(Math.min(w * 0.8, h / ART, 220))} />}</Fit>
      <View style={{ gap: 4 }}>
        <View style={styles.oddsRow}>
          <View style={{ flex: 1 }}><Bar odds={odd} h={14} /></View>
          <Chip onPress={() => setOdds(true)} name={`Drop chances of the ${name}`} style={styles.small}><Txt style={styles.info}>i</Txt></Chip>
        </View>
        <View style={styles.figures} accessible accessibilityLabel={`Piece chances at level ${start(k.band)} and up: ${odd.map((x, r) => `${RARITY[r].name} ${pct(x)}`).join(', ')}`}>
          {odd.map((x, r) => <View key={r} style={styles.figure}><View style={[styles.swatch, { backgroundColor: RARITY[r].face }]} /><Txt style={styles.figText}>{pct(x)}</Txt></View>)}
        </View>
      </View>
      {after ? <View style={styles.next} accessible accessibilityLabel={`At level ${start(after)}: ${bar(k.id, after).map((x, r) => `${RARITY[r].name} ${pct(x)}`).join(', ')}`}>
        <BallArt n={start(after)} size={18} label={start(after)} /><View style={{ flex: 1 }}><Bar odds={bar(k.id, after)} h={6} /></View>
      </View> : next && <View style={{ height: 18 }} />}
      <Slab paint={why ? DARK : CREAM} onPress={open} disabled={!!why} accessibilityLabel={why ? `${name}: ${why}` : k.held ? `Open the ${name}, free` : `Open the ${name} for ${price.n} ${price.unit}`}
        style={{ height: height >= 430 ? 64 : 58, opacity: 1 }} face={styles.key}>
        {why ? <Txt numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.8} style={styles.why}>{why}</Txt> : <>
          <Txt style={styles.keyText}>Open</Txt>
          {k.held ? <Txt style={styles.keyPrice}>Free</Txt> : <><Mark id={price.unit === 'coins' ? 'coin' : 'diamond'} size={18} ring /><Txt style={styles.keyPrice}>{num(price.n)}</Txt></>}
        </>}
      </Slab>
    </Slab>
  );
  return (
    <Shell settings={() => go('settings')}>
      <View style={[styles.body, { flexDirection: land ? 'row' : 'column', paddingHorizontal: side, paddingBottom: Math.max(pad.bottom, 16) }]}>
        {/* under the odds sheet, hidden from a screen reader: TalkBack and the web do not read the sheet's modal flag */}
        <View style={land ? { flex: 1, minWidth: 0, gap: 8 } : { gap: 8 }} aria-hidden={odds}>
          {strip}
          <View accessibilityRole="radiogroup" accessibilityLabel="Cases" style={[styles.cards, land ? { flex: 1, minHeight: 0 } : { height: Math.max(120, Math.min(220, 0.3 * height)) }]}>{cards}</View>
        </View>
        {panel}
        {odds && <Odds id={k.id} name={name} you={you} at={k.band} close={() => setOdds(false)} />}
      </View>
    </Shell>
  );
}

// A box that fills what is left and hands its size to what it holds; over = what lies on it.
function Fit({ children, over }: { children: (w: number, h: number) => ReactNode; over?: ReactNode }) {
  const [box, setBox] = useState({ w: 0, h: 0 }), ref = useBox((h, w) => { if (Math.abs(w - box.w) + Math.abs(h - box.h) > 0.05) setBox({ w, h }); });
  return <View ref={ref} style={styles.fit}>{box.w > 0 && box.h > 0 && children(box.w, box.h)}{over}</View>;
}
// The piece odds of a band as one bar, a part per rarity.
const Bar = ({ odds, h }: { odds: number[]; h: number }) =>
  <View style={[styles.bar, { height: h }]}>{odds.map((x, r) => x > 0 && <View key={r} style={{ flex: x, backgroundColor: RARITY[r].face }} />)}</View>;

// The odds sheet over the Shop: the case's chances and amounts at a band (at = the one it opens at first; the player's
// is marked "you"): the piece drops per rarity, the coin drop, the bonus table, and the Tour Case's pity line. It fits a
// phone at the default text size; where it cannot, its rows scroll (shell.tsx Scroll) and never end cut off.
function Odds({ id, name, you, at, close }: { id: CaseId; name: string; you: number; at: number; close: () => void }) {
  const { land, height } = useFrame(), calm = useReducedMotion(), [band, setBand] = useState(at), r = sheet(id, band), tight = land ? height < 430 : height < 700;
  const row = tight ? styles.rowTight : styles.row;
  // Android back and, on the web, Escape close the sheet, as its close key does (back is added after App.tsx's, so it runs first).
  useEffect(() => {
    if (Platform.OS !== 'web') { const sub = BackHandler.addEventListener('hardwareBackPress', () => { close(); return true; }); return () => sub.remove(); }
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', key);
    return () => document.removeEventListener('keydown', key);
  }, [close]);
  // The web: the focus leaves the key under the sheet, as Chrome drops aria-hidden (the Shop under the sheet) over a focused key.
  // shortcut: the focus is not moved into the sheet, so Tab still reaches the Shop; move and hold it there when the web game has keyboard players.
  useEffect(() => { if (Platform.OS === 'web') (document.activeElement as HTMLElement | null)?.blur(); }, []);
  const t = sheetText(id, band); // the piece table's text (shop.ts, where its tests are)
  const pieces = <View style={{ gap: 2 }}>
    <View style={row}><Txt numberOfLines={1} style={[styles.label, { flex: 1 }]}>{t.title}</Txt>
      {t.heads.map((h, i) => <Txt key={i} numberOfLines={1} style={[styles.label, styles.cellHead]}>{h}</Txt>)}</View>
    {t.rows.map((x, i) => <View key={x.name} style={row} accessible accessibilityLabel={x.said}>
      <View style={[styles.swatchBig, { backgroundColor: RARITY[i].face }]} /><Txt numberOfLines={1} style={styles.rarity}>{x.name}</Txt>
      {x.cells.map(([chance, amount], j) => <View key={j} style={styles.cell}>
        <Txt numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={[styles.num, TYPE.num]}>{chance}</Txt><Txt numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={[styles.amount, TYPE.num]}>{amount}</Txt>
      </View>)}
    </View>)}
    {t.pity !== null && <Txt style={styles.note}>{t.pity}</Txt>}
  </View>;
  const give = (b: (typeof r.bonus)[number]) => b.give === 'pieces' ? `${RARITY[b.rarity!].name} pieces ×${span(b.n)}` : b.give === 'wild' ? `${RARITY[b.rarity!].name} wild ×${span(b.n)}`
    : b.give === 'chalk' ? `Fresh Chalk ×${span(b.n)}` : `Diamonds ×${span(b.n)}`;
  const icon = (b: (typeof r.bonus)[number]) => b.give === 'pieces' ? <Piece size={16} /> : b.give === 'wild' ? <Piece size={16} rarity={b.rarity as Rarity} /> : <Mark id={b.give === 'chalk' ? 'chalk' : 'diamond'} size={16} />;
  const rest = <View style={{ gap: 2 }}>
    {r.coins && <><Txt style={styles.label}>Coins · 1 drop</Txt>
      <View style={row}><Mark id="coin" size={16} /><Txt style={[styles.rarity, TYPE.num]}>{span(r.coins.map(num))}</Txt><Txt style={[styles.num, TYPE.num]}>100%</Txt></View></>}
    {r.bonus.length > 0 && <><Txt style={styles.label}>Bonus · 1 drop</Txt>
      {r.bonus.map((b, i) => <View key={i} style={row}>{icon(b)}<Txt numberOfLines={1} style={styles.rarity}>{give(b)}</Txt><Txt style={[styles.num, TYPE.num]}>{pct(b.p)}</Txt></View>)}</>}
  </View>;
  return (
    // modal on the cover, which has siblings to hide from a screen reader: the cards and the panel under the sheet
    <View style={styles.cover} accessibilityViewIsModal>
      <Animated.View style={[styles.sheet, tight && { padding: 10 }, calm ? FADE : POP]}>
        <View style={styles.head}>
          <View style={{ flex: 1 }}>
            <Txt numberOfLines={1} accessibilityRole="header" style={styles.title}>{name}</Txt>
            <Txt numberOfLines={1} style={styles.label}>{`Drop chances · ${r.drops} drops a case`}</Txt>
          </View>
          <Chip onPress={close} name="Close the drop chances" style={styles.small}><Txt style={styles.info}>×</Txt></Chip>
        </View>
        <View>{/* its own box: the keys may shrink, and with the rows' More strip they did in turn, at every frame, on a short screen */}
          <Keys label="Level band" show="Level" value={band} pick={setBand}
            options={CASES.bands.map((_, i) => [`${start(i + 1)}+${i + 1 === you ? ' · you' : ''}`, i + 1, `Level ${start(i + 1)} and up${i + 1 === you ? ', your band' : ''}`] as [string, number, string])} />
        </View>
        {/* the rows take their own height; where that is more than the screen has (a small phone, large system text) they scroll, with the More key */}
        <Scroll bg={C.panel} style={{ flexShrink: 1 }} contentContainerStyle={land ? styles.two : { gap: 8 }}>
          {land ? <><View style={{ flex: 1.25 }}>{pieces}</View><View style={{ flex: 1 }}>{rest}</View></> : <>{pieces}{rest}</>}
        </Scroll>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  body: { flex: 1, gap: 12, paddingTop: 12, minHeight: 0 },
  strip: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 10 },
  stripText: { fontFamily: FONT.display, fontSize: 16, lineHeight: 20, color: C.chalk },
  cards: { flexDirection: 'row', gap: 8 },
  card: { flex: 1, minWidth: 0 },
  cardFace: { alignItems: 'center', paddingVertical: 8, paddingHorizontal: 4, gap: 6 },
  cardName: { fontFamily: FONT.display, fontSize: 17, lineHeight: 19, color: C.chalk, textAlign: 'center' },
  pity: { fontFamily: FONT.bold, fontSize: 10, lineHeight: 13, height: 13, color: C.chalk, opacity: 0.8, marginTop: -4, marginHorizontal: -3 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: '#0006', borderRadius: 3, paddingHorizontal: 8, height: 28, maxWidth: '100%' },
  chipText: { fontFamily: FONT.bold, fontSize: 14, lineHeight: 18, color: C.chalk, fontVariant: ['tabular-nums'] },
  badge: { position: 'absolute', top: 6, right: 6, backgroundColor: CREAM[0], borderRadius: 3, paddingHorizontal: 5, paddingVertical: 1 },
  badgeText: { fontFamily: FONT.bold, fontSize: 12, lineHeight: 16, color: C.ink },
  fit: { flex: 1, minHeight: 0, minWidth: 0, alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center' },
  panel: { padding: 12, gap: 8, flex: 1 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { flex: 1, fontFamily: FONT.display, fontSize: 22, lineHeight: 26, color: C.chalk },
  tag: { backgroundColor: '#FFFFFF14', borderRadius: 3, paddingHorizontal: 8, paddingVertical: 4 },
  tagText: { fontFamily: FONT.bold, fontSize: 12, lineHeight: 16, color: C.chalk },
  oddsRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  small: { minWidth: 44, height: 47 }, // the info and close keys: a 44 pt face on its lip, as the web takes no hit slop (slab.tsx Chip)
  bar: { flexDirection: 'row', borderRadius: 2, overflow: 'hidden', gap: 2, backgroundColor: '#0004' },
  figures: { flexDirection: 'row', justifyContent: 'space-between' },
  figure: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  swatch: { width: 8, height: 8, borderRadius: 1 },
  figText: { fontFamily: FONT.bold, fontSize: 12, lineHeight: 16, color: C.chalk, fontVariant: ['tabular-nums'] },
  info: { fontFamily: FONT.display, fontSize: 15, lineHeight: 18, color: C.chalk, width: 14, textAlign: 'center' },
  next: { flexDirection: 'row', alignItems: 'center', gap: 8, opacity: 0.75 },
  fail: { position: 'absolute', left: 0, bottom: 0, backgroundColor: C.menu, borderRadius: 3, paddingHorizontal: 6, fontFamily: FONT.bold, fontSize: 12, lineHeight: 16, color: C.warn },
  key: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 10 },
  keyText: { fontFamily: FONT.display, fontSize: 28, lineHeight: 32, color: C.ink },
  keyPrice: { fontFamily: FONT.bold, fontSize: 18, lineHeight: 22, color: C.ink, fontVariant: ['tabular-nums'] },
  why: { fontFamily: FONT.bold, fontSize: 14, lineHeight: 18, color: C.chalk, opacity: 0.75, textAlign: 'center' },
  cover: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: C.menu + 'B3', padding: 8, justifyContent: 'center' },
  sheet: { backgroundColor: C.panel, borderRadius: 6, padding: 14, gap: 8, flexShrink: 1, minHeight: 0, overflow: 'hidden' },
  two: { flexDirection: 'row', gap: 20 },
  label: { fontFamily: FONT.bold, fontSize: 11, lineHeight: 14, letterSpacing: 0.6, textTransform: 'uppercase', color: C.chalk, opacity: 0.7 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 24 },
  rowTight: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 20 },
  swatchBig: { width: 14, height: 14, borderRadius: 2 },
  rarity: { flex: 1, fontFamily: FONT.bold, fontSize: 15, lineHeight: 18, color: C.chalk },
  // a cell: the chance (14.5%, 38 pt) and the amount (×12–20 at bands 4 and 5, 47 pt), in 96 pt, so a Tour row keeps 78 pt
  // for "Legendary" (77 pt) at 667 x 375; at a larger text size the chance and the amount shrink (native) or end in "…" (web), never on a second line
  cell: { width: 96, flexDirection: 'row', justifyContent: 'flex-end', gap: 6 },
  cellHead: { width: 96, textAlign: 'right' },
  num: { fontFamily: FONT.bold, fontSize: 14, lineHeight: 18, color: C.chalk },
  amount: { fontFamily: FONT.bold, fontSize: 13, lineHeight: 18, color: C.chalk, opacity: 0.7, width: 50, textAlign: 'right' },
  note: { fontFamily: FONT.semi, fontSize: 12, lineHeight: 15, color: C.chalk, opacity: 0.8, marginTop: 2 },
});
