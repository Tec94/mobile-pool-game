// The Shop (SPEC "Shop", prototype shots 05 to 10): choose a case on the left, open it on the right. Four cards: the
// Daily Case (a held Soft Case, the day's), the Soft Case (bought for coins, opened at once), the Hard and Tour Cases (a
// held one opens first, at the band it was earned in, else one is bought for diamonds). The panel shows the case's piece
// odds at the band it opens at, the next band's under them, and the one key; the info key opens the odds sheet. Every
// figure is read from the generated data (src/progress/shop.ts). The reveal is the loot kit's ChestOpen, over the tabs.
import * as Haptics from 'expo-haptics';
import { type ReactNode, useContext, useEffect, useReducer, useState } from 'react';
import { type LayoutChangeEvent, StyleSheet, View } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import { buyCase, openCase, profile, stash, unlockByPieces } from '../../progress';
import { playerBand } from '../../progress/cases';
import { CASES, CUE_LEVELS } from '../../progress/economy';
import type { CaseId, Drop, Rarity } from '../../progress/loot';
import { levelOf } from '../../progress/profile';
import { bar, daily, refusal, sheet, untilTomorrow } from '../../progress/shop';
import { C, CREAM, DARK, FONT, RARITY } from '../../theme';
import { ChestOpen } from '../loot/ChestOpen';
import { CaseArt, Mark, Piece } from '../loot/icons';
import { CASE } from '../loot/marks';
import type { Props } from '../Menus';
import { FADE, POP } from '../motion';
import { Shell, useFrame, usePanel } from '../shell';
import { BallArt, Chip, feel, Hatch, Keys, Slab, Txt, TYPE } from '../slab';
import { Cover } from '../TabNav';

type Card = 'daily' | CaseId;
const CARDS: Card[] = ['daily', 'soft', 'hard', 'tour'];
const kindOf = (c: Card): CaseId => (c === 'daily' ? 'soft' : c);
const nameOf = (c: Card) => (c === 'daily' ? 'Daily Case' : CASES[c].name);
const pct = (x: number) => `${+x.toFixed(1)}%`;
const span = ([a, b]: number[]) => (a === b ? `${a}` : `${a}–${b}`);
const ART = CASE.shut[1] / CASE.w; // a shut case's height over its width
const start = (band: number) => CASES.bands[band - 1].levels[0];

export function Shop({ go, today }: Pick<Props, 'go'> & { today: string }) {
  const { land, side, pad, height } = useFrame(), panelW = usePanel(), cover = useContext(Cover), [, redraw] = useReducer((n: number) => n + 1, 0);
  const p = profile(), s = stash(), you = playerBand(p), level = levelOf(p.xp).level, day = daily(s, today);
  const [card, setCard] = useState<Card>(() => (day === 'ready' ? 'daily' : 'soft')), [odds, setOdds] = useState(false), [failed, setFailed] = useState(false);
  const [now, setNow] = useState(() => new Date());
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 30000); return () => clearInterval(t); }, []); // the Daily Case's countdown, by the minute
  const kind = kindOf(card), held = card === 'soft' ? [] : s.cases.held[kind], band = held[0] ?? you, price = CASES[kind].price;
  // What the key does, or why it cannot: a held case opens free; a bought one is refused for coins, the day's cap or diamonds.
  const no = refusal(p, s, kind, today), why = s.wait ? 'Syncing: cases wait for the cloud save'
    : held.length ? null
    : card === 'daily' ? (day === 'play' ? 'Finish a match against the AI to get it' : `The next one in ${untilTomorrow(now)}`)
    : no === 'cap' ? `${CASES.soft.perDay} a day bought: more tomorrow` : no === 'coins' ? `${(price.coins! - p.coins).toLocaleString('en-US')} coins short` : no === 'diamonds' ? `${price.diamonds! - s.diamonds} diamonds short` : null;
  const open = () => {
    const was = profile().owned, r = held.length ? openCase(kind) : buyCase(kind, today);
    setFailed(!r);
    if (!r) return;
    // Pieces that finish a cue unlock it in the reveal (slice 2's piece unlock), after the case is saved.
    const cues = [...new Set(r.drops.filter(d => d.kind === 'piece' && !was.includes(d.id!)).map(d => d.id!))].filter(unlockByPieces);
    const drops: Drop[] = [...r.drops, ...cues.map(id => ({ kind: 'cue' as const, id, n: 1, rarity: CUE_LEVELS[id].rarity }))];
    const got = (k: Drop['kind']) => r.drops.reduce((n, d) => n + (d.kind === k ? d.n : 0), 0);
    redraw();
    cover(<ChestOpen case={kind} drops={drops} wallet={{ coins: profile().coins - got('coins'), diamonds: stash().diamonds - got('diamonds') }} onDone={() => { cover(null); redraw(); }} />);
  };
  const pick = (c: Card) => { if (c !== card) { feel(Haptics.selectionAsync); setCard(c); setFailed(false); } };

  const chip = (c: Card) => {
    if (c === 'daily') return day === 'ready' ? <Txt style={styles.chipText}>Free</Txt> : <Txt style={styles.chipText}>{day === 'play' ? '1 match' : untilTomorrow(now)}</Txt>;
    const pr = CASES[c].price, k = pr.coins ?? pr.diamonds!;
    return <><Mark id={pr.coins ? 'coin' : 'diamond'} size={14} /><Txt style={styles.chipText}>{k.toLocaleString('en-US')}</Txt></>;
  };
  const say = (c: Card) => c === 'daily' ? (day === 'ready' ? 'free' : day === 'play' ? 'a finished match gives it' : `the next one in ${untilTomorrow(now)}`)
    : `${(CASES[c].price.coins ?? CASES[c].price.diamonds)!} ${CASES[c].price.coins ? 'coins' : 'diamonds'}${c !== 'soft' && s.cases.held[c].length ? `, ${s.cases.held[c].length} held` : ''}`;
  const cards = CARDS.map(c => {
    const on = c === card, n = c === 'daily' || c === 'soft' ? 0 : s.cases.held[c].length;
    return (
      <Slab key={c} paint={on ? ['#24433D', DARK[1]] : DARK} onPress={() => pick(c)} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={`${nameOf(c)}, ${say(c)}`}
        style={[styles.card, on && styles.on]} face={styles.cardFace}>
        <Fit>{(w, h) => { const k = Math.min(h, w / ART, 150) * 0.9; return <View style={{ width: k * ART, height: k, alignItems: 'center', justifyContent: 'center' }}><View style={{ transform: [{ rotate: '-90deg' }] }}><CaseArt id={kindOf(c)} size={k} /></View></View>; }}</Fit>
        <Txt numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.8} style={styles.cardName}>{nameOf(c).replace(' ', '\n')}</Txt>
        {c === 'tour' && <Txt numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={styles.pity}>{`Legendary in ${CASES.pity - s.cases.dry}`}</Txt>}
        <View style={styles.chip}>{chip(c)}</View>
        {n > 0 && <View style={styles.badge}><Txt style={styles.badgeText}>{`×${n}`}</Txt></View>}
      </Slab>
    );
  });
  const top = you < CASES.bands.length ? you + 1 : 0; // the next band, 0 at the top one
  const strip = (
    <Slab paint={DARK} style={{ height: 44 }} face={styles.strip} accessible accessibilityLabel={top ? `Level ${level}. Better cases at level ${start(top)}` : `Level ${level}. The best cases`}>
      <BallArt n={level} size={26} label={level} />
      <Hatch share={top ? (level - start(you)) / (start(top) - start(you)) : 1} style={{ flex: 1 }} />
      {!!top && <BallArt n={start(top)} size={26} label={start(top)} />}
      <Txt numberOfLines={1} style={styles.stripText}>{top ? 'Better cases' : 'Best cases'}</Txt>
    </Slab>
  );
  const rows = sheet(kind, band), odd = bar(kind, band);
  const panel = (
    <Slab paint={DARK} style={land ? { width: panelW } : { flex: 1, minHeight: 0 }} face={styles.panel}>
      <View style={styles.head}>
        <Txt numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} accessibilityRole="header" style={styles.title}>{nameOf(card)}</Txt>
        <View style={styles.tag}><Txt style={styles.tagText}>{`${rows.drops} drops`}</Txt></View>
      </View>
      <Fit>{(w, h) => <CaseArt id={kind} size={Math.min(w * 0.8, h / ART, 220)} />}</Fit>
      <View style={styles.oddsRow}>
        <View style={{ flex: 1, gap: 4 }} accessible accessibilityLabel={`Piece odds at level ${start(band)} and up: ${odd.map((x, r) => `${RARITY[r].name} ${pct(x)}`).join(', ')}`}>
          <Bar odds={odd} h={14} />
          <View style={styles.figures}>{odd.map((x, r) => <View key={r} style={styles.figure}><View style={[styles.swatch, { backgroundColor: RARITY[r].face }]} /><Txt style={styles.figText}>{pct(x)}</Txt></View>)}</View>
        </View>
        <Chip onPress={() => setOdds(true)} name={`Drop chances of the ${nameOf(card)}`} style={{ marginTop: -2 }}><Txt style={styles.info}>i</Txt></Chip>
      </View>
      {!!top && <View style={styles.next} accessible accessibilityLabel={`At level ${start(top)}: ${bar(kind, top).map((x, r) => `${RARITY[r].name} ${pct(x)}`).join(', ')}`}>
        <BallArt n={start(top)} size={18} label={start(top)} /><View style={{ flex: 1 }}><Bar odds={bar(kind, top)} h={6} /></View>
      </View>}
      {failed && <Txt accessibilityRole="alert" style={styles.fail}>Not saved, so nothing changed.</Txt>}
      <Slab paint={why ? DARK : CREAM} onPress={open} disabled={!!why} accessibilityLabel={why ? `${nameOf(card)}: ${why}` : held.length ? `Open the ${nameOf(card)}, free` : `Open the ${nameOf(card)} for ${(price.coins ?? price.diamonds)!} ${price.coins ? 'coins' : 'diamonds'}`}
        style={{ height: height >= 430 ? 64 : 58, opacity: 1 }} face={styles.key}>
        {why ? <Txt numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.8} style={styles.why}>{why}</Txt> : <>
          <Txt style={styles.keyText}>Open</Txt>
          {held.length ? <Txt style={styles.keyPrice}>Free</Txt> : <><Mark id={price.coins ? 'coin' : 'diamond'} size={18} /><Txt style={styles.keyPrice}>{(price.coins ?? price.diamonds)!.toLocaleString('en-US')}</Txt></>}
        </>}
      </Slab>
    </Slab>
  );
  return (
    <Shell settings={() => go('settings')}>
      <View style={[styles.body, { flexDirection: land ? 'row' : 'column', paddingHorizontal: side, paddingBottom: Math.max(pad.bottom, 16) }]}>
        <View style={land ? { flex: 1, gap: 8 } : { gap: 8 }}>
          {strip}
          <View style={[styles.cards, land ? { flex: 1 } : { height: Math.max(120, Math.min(220, 0.3 * height)) }]}>{cards}</View>
        </View>
        {panel}
        {odds && <Odds id={kind} name={nameOf(card)} you={you} close={() => setOdds(false)} />}
      </View>
    </Shell>
  );
}

// A box that fills what is left and hands its size to what it holds, once measured.
function Fit({ children }: { children: (w: number, h: number) => ReactNode }) {
  const [box, setBox] = useState({ w: 0, h: 0 });
  const measure = (e: LayoutChangeEvent) => { const { width: w, height: h } = e.nativeEvent.layout; if (w !== box.w || h !== box.h) setBox({ w, h }); };
  return <View style={styles.fit} onLayout={measure}>{box.w > 0 && box.h > 0 && children(box.w, box.h)}</View>;
}
// The piece odds of a band as one bar, a part per rarity.
const Bar = ({ odds, h }: { odds: number[]; h: number }) =>
  <View style={[styles.bar, { height: h }]}>{odds.map((x, r) => x > 0 && <View key={r} style={{ flex: x, backgroundColor: RARITY[r].face }} />)}</View>;

// The odds sheet over the Shop: the case's chances and amounts at a band (the player's first, marked "you"): the piece
// drops per rarity, the coin drop, the bonus table, and the Tour Case's pity line.
function Odds({ id, name, you, close }: { id: CaseId; name: string; you: number; close: () => void }) {
  const { land, height } = useFrame(), calm = useReducedMotion(), [band, setBand] = useState(you), r = sheet(id, band), tight = land ? height < 380 : height < 700;
  const row = tight ? styles.rowTight : styles.row;
  const cols = [r.sure && ['Sure drop', r.sure] as const, r.each && [r.sure ? `${r.rest} more, each` : r.rest > 1 ? `${r.rest} drops, each` : 'Chance', r.each] as const].filter(x => !!x);
  const cell = (c: { p: number; n: number[] } | null, k: number) => <View key={k} style={styles.cell}>
    <Txt style={[styles.num, TYPE.num]}>{c ? pct(c.p) : '–'}</Txt><Txt style={[styles.amount, TYPE.num]}>{c ? `×${span(c.n)}` : ''}</Txt>
  </View>;
  const pieces = <View style={{ gap: 2 }}>
    <View style={row}><Txt style={styles.label}>{`Cue pieces · ${r.pieces} ${r.pieces === 1 ? 'drop' : 'drops'}`}</Txt>
      {cols.map(([t], k) => <Txt key={k} numberOfLines={1} style={[styles.label, styles.cell, { textAlign: 'right' }]}>{t}</Txt>)}</View>
    {RARITY.map((R, i) => <View key={R.name} style={row} accessible accessibilityLabel={`${R.name}: ${cols.map(([t, c]) => `${t}, ${c[i] ? `${pct(c[i]!.p)}, ${span(c[i]!.n)} pieces` : 'none'}`).join('; ')}`}>
      <View style={[styles.swatchBig, { backgroundColor: R.face }]} /><Txt style={styles.rarity}>{R.name}</Txt>{cols.map(([, c], k) => cell(c[i], k))}
    </View>)}
    {r.pity !== null && <Txt style={styles.note}>{`After ${r.pity} Tour Cases with no Legendary, the next sure drop is Legendary.`}</Txt>}
  </View>;
  const give = (b: (typeof r.bonus)[number]) => b.give === 'pieces' ? `${RARITY[b.rarity!].name} pieces ×${span(b.n)}` : b.give === 'wild' ? `${RARITY[b.rarity!].name} wild ×${span(b.n)}`
    : b.give === 'chalk' ? `Fresh Chalk ×${span(b.n)}` : `Diamonds ×${span(b.n)}`;
  const icon = (b: (typeof r.bonus)[number]) => b.give === 'pieces' ? <Piece size={16} /> : b.give === 'wild' ? <Piece size={16} rarity={b.rarity as Rarity} /> : <Mark id={b.give === 'chalk' ? 'chalk' : 'diamond'} size={16} />;
  const rest = <View style={{ gap: 2 }}>
    {r.coins && <><Txt style={styles.label}>Coins · 1 drop</Txt>
      <View style={row}><Mark id="coin" size={16} /><Txt style={[styles.rarity, TYPE.num]}>{span(r.coins)}</Txt><Txt style={[styles.num, TYPE.num]}>100%</Txt></View></>}
    {r.bonus.length > 0 && <><Txt style={styles.label}>Bonus · 1 drop</Txt>
      {r.bonus.map((b, i) => <View key={i} style={row}>{icon(b)}<Txt numberOfLines={1} style={styles.rarity}>{give(b)}</Txt><Txt style={[styles.num, TYPE.num]}>{pct(b.p)}</Txt></View>)}</>}
  </View>;
  return (
    <View style={styles.cover}>
      <Animated.View style={[styles.sheet, calm ? FADE : POP]} accessibilityViewIsModal>
        <View style={styles.head}>
          <View style={{ flex: 1 }}>
            <Txt accessibilityRole="header" style={styles.title}>{name}</Txt>
            <Txt style={styles.label}>{`Drop chances · ${r.drops} drops a case`}</Txt>
          </View>
          <Chip onPress={close} name="Close the drop chances"><Txt style={styles.info}>×</Txt></Chip>
        </View>
        <Keys label="Level band" show="Level" value={band} pick={setBand}
          options={CASES.bands.map((_, i) => [`${start(i + 1)}+${i + 1 === you ? ' · you' : ''}`, i + 1, `Level ${start(i + 1)} and up${i + 1 === you ? ', your band' : ''}`] as [string, number, string])} />
        {land ? <View style={styles.two}><View style={{ flex: 1.25 }}>{pieces}</View><View style={{ flex: 1 }}>{rest}</View></View> : <>{pieces}{rest}</>}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  body: { flex: 1, gap: 12, paddingTop: 12 },
  strip: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 10 },
  stripText: { fontFamily: FONT.display, fontSize: 16, lineHeight: 20, color: C.chalk },
  cards: { flexDirection: 'row', gap: 8 },
  card: { flex: 1, minWidth: 0 },
  on: { outlineWidth: 2, outlineColor: C.chalk, outlineStyle: 'solid', borderRadius: 6 },
  cardFace: { alignItems: 'center', paddingVertical: 8, paddingHorizontal: 4, gap: 6 },
  cardName: { fontFamily: FONT.display, fontSize: 17, lineHeight: 19, color: C.chalk, textAlign: 'center' },
  pity: { fontFamily: FONT.bold, fontSize: 11, lineHeight: 13, color: C.chalk, opacity: 0.8 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: '#0006', borderRadius: 3, paddingHorizontal: 8, height: 28, maxWidth: '100%' },
  chipText: { fontFamily: FONT.bold, fontSize: 14, lineHeight: 18, color: C.chalk, fontVariant: ['tabular-nums'] },
  badge: { position: 'absolute', top: 6, right: 6, backgroundColor: CREAM[0], borderRadius: 3, paddingHorizontal: 5, paddingVertical: 1 },
  badgeText: { fontFamily: FONT.bold, fontSize: 12, lineHeight: 16, color: C.ink },
  fit: { flex: 1, minHeight: 0, minWidth: 0, alignItems: 'center', justifyContent: 'center' },
  panel: { padding: 12, gap: 8, flex: 1 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { flex: 1, fontFamily: FONT.display, fontSize: 22, lineHeight: 26, color: C.chalk },
  tag: { backgroundColor: '#FFFFFF14', borderRadius: 3, paddingHorizontal: 8, paddingVertical: 4 },
  tagText: { fontFamily: FONT.bold, fontSize: 12, lineHeight: 16, color: C.chalk },
  oddsRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  bar: { flexDirection: 'row', borderRadius: 2, overflow: 'hidden', gap: 2, backgroundColor: '#0004' },
  figures: { flexDirection: 'row', justifyContent: 'space-between' },
  figure: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  swatch: { width: 8, height: 8, borderRadius: 1 },
  figText: { fontFamily: FONT.bold, fontSize: 12, lineHeight: 16, color: C.chalk, fontVariant: ['tabular-nums'] },
  info: { fontFamily: FONT.display, fontSize: 15, lineHeight: 18, color: C.chalk, width: 14, textAlign: 'center' },
  next: { flexDirection: 'row', alignItems: 'center', gap: 8, opacity: 0.75 },
  fail: { fontFamily: FONT.bold, fontSize: 12, lineHeight: 16, color: C.warn },
  key: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 10 },
  keyText: { fontFamily: FONT.display, fontSize: 28, lineHeight: 32, color: C.ink },
  keyPrice: { fontFamily: FONT.bold, fontSize: 18, lineHeight: 22, color: C.ink, fontVariant: ['tabular-nums'] },
  why: { fontFamily: FONT.bold, fontSize: 14, lineHeight: 18, color: C.chalk, opacity: 0.75, textAlign: 'center' },
  cover: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: '#0E1B19B3', padding: 8, justifyContent: 'center' },
  sheet: { backgroundColor: C.panel, borderRadius: 6, padding: 14, gap: 8, flexShrink: 1, minHeight: 0 },
  two: { flexDirection: 'row', gap: 20 },
  label: { fontFamily: FONT.bold, fontSize: 11, lineHeight: 14, letterSpacing: 0.6, textTransform: 'uppercase', color: C.chalk, opacity: 0.7 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 24 },
  rowTight: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 20 },
  swatchBig: { width: 14, height: 14, borderRadius: 2 },
  rarity: { flex: 1, fontFamily: FONT.bold, fontSize: 15, lineHeight: 18, color: C.chalk },
  cell: { width: 96, flexDirection: 'row', justifyContent: 'flex-end', gap: 8 },
  num: { fontFamily: FONT.bold, fontSize: 14, lineHeight: 18, color: C.chalk },
  amount: { fontFamily: FONT.bold, fontSize: 13, lineHeight: 18, color: C.chalk, opacity: 0.7, width: 46, textAlign: 'right' },
  note: { fontFamily: FONT.semi, fontSize: 12, lineHeight: 15, color: C.chalk, opacity: 0.8, marginTop: 2 },
});
