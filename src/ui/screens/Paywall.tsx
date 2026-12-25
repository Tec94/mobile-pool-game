import * as Haptics from 'expo-haptics';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { type HostInstance, Platform, Pressable, StyleSheet, View } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import { cloud, unlock } from '../../account/device';
import type { Bought, Offer, What } from '../../account/unlock';
import { addDays, dayKey, weekday } from '../../daily/daily';
import { SCENARIOS } from '../../scenarios/scenarios';
import { C, CREAM, DARK, FONT, inkOn, MODE, type Paint } from '../../theme';
import { DAYS } from '../days';
import { MEDALS, Trophy } from '../Glyph';
import type { Props, UnlockProps } from '../Menus';
import { MiniTable, rackOf, tableOf } from '../MiniTable';
import { EASE_OUT } from '../motion';
import { Shell, useFrame, usePanel } from '../shell';
import { BallArt, feel, Slab, Txt } from '../slab';
import { KeyRow } from './Account';
import { type Give, headline, named, order } from './gate';

// The paywall (crossplatform spec, section 4): what the unlock gives, as the pictures Home draws, the store's own price
// on the one gold button, and Restore. It fits the screen in both orientations. No code field and no web price or link
// here (Apple 3.1.1, 3.1.3(b)): a purchase made on another device comes over by a link on Settings > Account.
// Each tile: its one short label and its mode's paint (the order is gate.ts GIVE).
const TILE: Record<Give, [string, Paint]> = {
  tour: ['Tournaments', MODE.tour], daily: ['Daily Table', MODE.daily], nine: ['9-ball', MODE.cues],
  tiers: ['Every opponent', MODE.learn], pass: ['Pass and play', MODE.pass], learn: ['Scenarios and lessons', MODE.scenarios],
};
// What a Buy that did not unlock says in its row (cancel says nothing).
const BUY: Partial<Record<Bought, string>> = {
  owned: 'Already bought on this store account: tap Restore.', fail: 'The purchase failed. Try again.',
  pending: 'Waiting for approval. The game unlocks when the payment completes.', charged: 'Bought. Tap Restore if the game does not unlock.',
};
const NONE = 'No purchase found on this account';
// runout.win's Buy (site/public/index.html) opens /play/?checkout: the game starts on the paywall (App.tsx) and the
// paywall opens the checkout as soon as it has the price, once a page load.
export const checkoutLink = { state: Platform.OS === 'web' && typeof location !== 'undefined' && new URLSearchParams(location.search).has('checkout') ? 'open' as const : null as 'open' | 'buy' | null };
type Said = { text: string; ok?: boolean; calm?: boolean } | null; // calm = news, not an error
const GOLD = MEDALS[3], TALL = 26, SLIM = 16; // TALL, SLIM: the button's label sizes before it shrinks to fit
// A label with the store's price; a store that sent none gets no dangling dot.
const priced = (label: string, price: string, by = ' · ') => (price ? `${label}${by}${price}` : label);

// what = what the player tried to open (the route's, src/route.ts). None: runout.win's Buy (?checkout) or a result's Full game.
export function Paywall({ go, leave, full, what }: Pick<Props, 'go'> & Pick<UnlockProps, 'leave' | 'full'> & { what?: What }) {
  const { land, side, pad, width, height, scale, fs } = useFrame(), w = usePanel(width >= 1000), still = useReducedMotion();
  // offer: undefined = asking the store, null = it has none to sell now, offline = no answer (a tap asks again)
  const [offer, setOffer] = useState<Offer | null | 'offline'>(), [busy, setBusy] = useState<'' | 'buy' | 'restore'>(''), [say, setSay] = useState<Said>(null);
  // A player who bought a week pass gets the upgrade (Jack 2026-12-12): the "upgrade" placement's lifetime package, its
  // price lower than the full one; never a second pass. No upgrade on sale here (Play has none yet): the full unlock.
  // was = the full price beside the upgrade's, both from the store; '' = not known.
  const [up] = useState(unlock.pass), [was, setWas] = useState('');
  const ask = () => {
    setOffer(undefined);
    if (!up) { unlock.offer().then(setOffer); return; }
    Promise.all([unlock.offer('upgrade'), unlock.offer()]).then(([u, f]) => {
      const sold = (o: typeof u): o is Offer => !!o && o !== 'offline';
      setWas(sold(u) && sold(f) && u.price && f.price && u.price !== f.price ? f.price : ''); setOffer(sold(u) ? u : f);
    });
  };
  useEffect(ask, []);
  // Unlocked (a purchase, or a pending one completing while this is open): on to where the player was heading, once. On
  // the web the recovery key shows first, as browser storage can be cleared and the key brings the game back.
  // A restore stays, to say what it means for the other devices. stay = a restore is out or has said so.
  const web = Platform.OS === 'web', left = useRef(false), stay = useRef(false), goOn = () => { if (!left.current) { left.current = true; leave(true); } };
  const [keyed, setKeyed] = useState(false);
  // A running week pass is open but not owned: its upgrade screen stays until a purchase (buy) or a restore says so.
  useEffect(() => { if (full && !unlock.pass() && !stay.current) (web ? setKeyed(true) : goOn()); }, [full]);
  const buy = async (o: Offer) => {
    setBusy('buy'); setSay(null);
    const r = await unlock.buy(o); setBusy('');
    if (r === 'done') { feel(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)); web ? setKeyed(true) : goOn(); } // the one delight: a purchase is rare
    else if (BUY[r]) setSay({ text: BUY[r]!, calm: r === 'pending' });
  };
  const restore = async () => {
    setBusy('restore'); setSay(null); stay.current = true;
    const r = await unlock.restore(); setBusy(''); stay.current = r === 'done';
    // A running week pass came back: the game is open, on to it (Home's pass tag leads to the upgrade).
    if (r === 'pass') return goOn();
    // A restore moves the purchase to this device's id, so devices still on the old one lose it.
    setSay({ ok: r === 'done', text: r === 'done' ? 'Unlocked. Link your other devices again from this one.' : r === 'none' ? NONE : 'No connection. Try again.' });
  };
  useEffect(() => { if (offer && offer !== 'offline' && checkoutLink.state === 'buy' && !full) { checkoutLink.state = null; buy(offer); } }, [offer]);
  const restored = say?.ok && unlock.full();
  // A restore that found nothing leads to the link from another device, the native way to the account screen here.
  const line = say && <View style={[styles.said, !say.ok && styles.over]}>
    <Txt accessibilityRole="alert" style={[styles.say, (say.ok || say.calm) && { color: C.chalk }]}>{say.text}</Txt>
    {say.text === NONE && <Pressable onPress={() => go('account')} accessibilityRole="button" hitSlop={12} style={({ pressed }) => pressed && { opacity: 0.5 }}><Txt style={styles.sayGo}>Link another device ›</Txt></Pressable>}
  </View>;
  // The web with no key: nothing sells yet, so the button leads to the waitlist (ref=play counts it, as the old demo did).
  const wait = web && !unlock.sells;
  const cta = keyed || restored ? { label: 'Play', onPress: goOn }
    : wait ? { label: 'Join the waitlist', onPress: () => { location.href = '/?ref=play'; } }
    : offer === 'offline' ? { label: 'No connection. Tap to retry.', onPress: ask, slim: true }
    : offer ? { label: busy === 'buy' ? 'Buying…' : priced(up ? 'Keep it forever' : 'Unlock everything', offer.price), name: priced('Unlock the full game', offer.price, ' for '), onPress: () => buy(offer), off: !!busy }
    : { label: offer === null ? 'Not on sale now. Try again later.' : 'Getting the price…', onPress: () => {}, off: true, slim: true };

  // The headline names what the player tapped, and its tile leads the grid.
  const [it] = useState(() => named(what));
  const head = keyed || restored ? `The whole game${land ? ' ' : '\n'}is yours`
    : up ? (up.on ? `${up.days} ${up.days === 1 ? 'day' : 'days'} left.\nKeep it for good.` : `Your week is up.\nKeep the whole game.`)
    : headline(it, land && w < 300), gives = order(it?.[1]);
  // Each picture fits the room its tile leaves under the title, and the button's label its button. How a title wraps and how long the
  // store's price is only the renderer knows: both are measured before the frame is drawn (an onLayout comes a frame late on the web).
  const [room, setRoom] = useState<Partial<Record<Give, { w: number; h: number }>>>({});
  const boxes = useRef<Record<string, HostInstance | null>>({}), box = (k: string) => (e: HostInstance | null) => { boxes.current[k] = e; };
  const [wide, setWide] = useState(0); // the label's width at its full size
  useLayoutEffect(() => {
    const [row, label] = ['row', 'label'].map(k => boxes.current[k]!.getBoundingClientRect()), next = { ...room };
    for (const g of gives) { // a tile is a little small as it comes in: beside its row it tells by how much
      const k = row.height / boxes.current[`tile ${g}`]!.getBoundingClientRect().height / scale, r = boxes.current[g]!.getBoundingClientRect(), now = { w: r.width * k, h: r.height * k }, was = next[g];
      if (!was || Math.abs(was.w - now.w) + Math.abs(was.h - now.h) > 0.05) next[g] = now;
    }
    if (gives.some(g => next[g] !== room[g])) setRoom(next);
    if (Math.abs(label.width / scale - wide) > 0.05) setWide(label.width / scale);
  });
  const today = dayKey(new Date());
  const pic = (g: Give, { w: x, h: y }: { w: number; h: number }) => {
    if (g === 'tour') return <Trophy medal={3} size={Math.min(x, 0.8 * y, 130)} />;
    if (g === 'nine' || g === 'learn') return <MiniTable width={Math.min(x, y / 0.56, 300)} {...(g === 'nine' ? rackOf(9) : tableOf(SCENARIOS[12]))} />; // [12]: a cut shot, its called pocket ringed
    if (g === 'daily') { // a week played in full, as Home draws a run of days
      const d = Math.min(36, (x - 18) / 7, y / 1.5);
      return <View style={styles.row}>{Array.from({ length: 7 }, (_, i) => addDays(today, i - 6)).map(k => (
        <View key={k} style={[styles.day, { width: d, height: d * 1.5, backgroundColor: k === today ? CREAM[0] : C.ink }]}>
          <Txt style={[styles.dayText, { fontSize: d * 0.5, color: k === today ? C.ink : MODE.daily[0] }]}>{DAYS[weekday(k)][0]}</Txt>
        </View>))}</View>;
    }
    if (g === 'tiers') { const s = Math.min(y, (x - 12) / 3.1, 80); return <View style={[styles.row, { alignItems: 'flex-end' }]}>{[1, 3, 5, 8].map((n, i) => <BallArt key={n} n={n} size={s * (0.55 + 0.15 * i)} />)}</View>; }
    const s = Math.min(0.8 * y, 0.3 * x, 72);
    return <View style={[styles.row, { gap: 8 }]}><BallArt n={1} size={s} /><Txt style={[styles.vs, { color: inkOn(MODE.pass) }]}>vs</Txt><BallArt n={2} size={s} /></View>;
  };
  const cols = land ? 3 : 2, inner = Math.min(...Object.values(room).map(r => r.w)), tt = inner < Infinity ? Math.max(14, Math.min(24, inner / 7.5)) : 19;
  const tile = (g: Give, i: number) => { const [label, paint] = TILE[g]; return (
    // Entry: the tiles settle in reading order, once, while the button already takes a press; nothing moves after.
    // Reduced motion: all fade in together, with no scale.
    <Animated.View key={g} ref={box(`tile ${g}`)} style={[styles.fill, { animationName: still ? FADE : SETTLE, animationDuration: '200ms', animationDelay: `${still ? 0 : i * 35}ms`, animationTimingFunction: EASE_OUT, animationFillMode: 'backwards' }]}>
      <Slab paint={paint} style={styles.fill} face={styles.tile}>
        <Txt numberOfLines={3} style={[styles.tileTitle, { fontSize: tt, lineHeight: tt * 1.1, color: inkOn(paint) }]}>{label}</Txt>
        <View ref={box(g)} style={styles.art}>{room[g] && room[g]!.h >= 4 && pic(g, room[g]!)}</View>{/* a picture of no size cannot be drawn: on a short phone the first measure, before the title has its size, can leave none */}
      </Slab>
    </Animated.View>
  ); };
  const grid = [0, 1, 2].slice(0, 6 / cols).map(r => <View key={r} ref={r ? undefined : box('row')} style={styles.line}>{gives.slice(r * cols, r * cols + cols).map((t, i) => tile(t, r * cols + i))}</View>);

  // The one gold button. A state that is not a call to act (slim) is a dark slab of the same height, so nothing jumps.
  // Its label shrinks to fit on one line, the store's long price strings too (the web has no adjustsFontSizeToFit);
  // 6 pt spare, as a scaled label is not exactly proportional and the web would cut it with an ellipsis.
  const base = cta.slim ? SLIM : TALL;
  const size = base * Math.min(1, wide ? (w - 30) / wide : 1), plain = cta.off || cta.slim;
  const button = (
    <Slab paint={plain ? DARK : GOLD} onPress={() => { feel(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)); cta.onPress(); }} disabled={cta.off} accessibilityLabel={cta.name ?? cta.label}
      style={{ height: height >= 430 ? 64 : 58, opacity: 1 }} face={styles.cta}>
      <View pointerEvents="none" style={styles.ghost} aria-hidden>
        <View ref={box('label')}><Txt style={[styles.ctaText, { fontSize: base }]}>{cta.label}</Txt></View>
      </View>
      <Txt numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6} style={[styles.ctaText, { fontSize: size, lineHeight: size * 1.2 }, plain && { color: C.chalk, opacity: 0.6 }, cta.slim && !cta.off && { opacity: 1 }]}>{cta.label}</Txt>
    </Slab>
  );
  const offerBlock = (
    <View style={styles.offer}>
      {keyed && <>
        <Txt accessibilityRole="alert" style={styles.note}>Unlocked. Keep this key: it brings the game back if this browser forgets it.</Txt>
        <KeyRow id={cloud.account().id} />
      </>}
      {/* its room is kept from the start, so the price's arrival moves nothing; two lines under 285 pt
          shortcut: only iOS has an upgrade on sale (the web never has), so only there the room is kept, for Android too once Play sells one
          shortcut: the room is for prices as long as "$2.99": a longer price that wraps once more moves the tiles by one line, measure it when a store sends one */}
      {!keyed && !restored && !wait && !!up && (Platform.OS === 'ios' || !!was) && <View style={{ minHeight: 17 * fs * ((land ? w : width - 2 * side) < 285 * fs ? 2 : 1) - 2 }}>
        {!!was && offer && offer !== 'offline' && <Txt style={styles.once}>{`Your week pass counts: ${offer.price} instead of ${was}.`}</Txt>}
      </View>}
      {button}
      {/* true of the game whatever the store says, so it holds its place while the price comes */}
      {!keyed && !restored && !wait && <Txt style={styles.once}>Pay once. No ads. Nothing renews.</Txt>}
      {/* the soft paywall after a win (App.tsx) says plainly that the free game goes on */}
      {!keyed && it === named('won') && <Quiet label="" go="Keep playing free" name="Keep playing free" off={!!busy} onPress={() => leave(false)} />}
      {/* one quiet way back for a buyer; the web has no store to restore from: its purchase comes back by the recovery key */}
      {!keyed && !restored && !wait && (web
        ? <Quiet label="Already bought? " go="Enter your key" name="Already bought? Enter your recovery key" off={!!busy} onPress={() => go('account')} />
        : <Quiet label={busy === 'restore' ? '' : 'Already bought? '} go={busy === 'restore' ? 'Restoring…' : 'Restore'} name="Restore purchase" off={!!busy} onPress={restore} />)}
      {!keyed && say?.ok && line}
    </View>
  );
  const title = <Txt accessibilityRole="header" numberOfLines={3} style={[styles.head, land && w < 300 && styles.headLand]}>{head}</Txt>;
  return (
    <Shell title="Unlock" back={() => leave(false)}>
      <View style={[styles.body, land && { flexDirection: 'row', justifyContent: 'center' }, { paddingHorizontal: side, paddingBottom: Math.max(pad.bottom, 16) }]}>
        {!land && title}
        {/* what a Buy or a Restore came to lies over the tiles' foot, so no key moves under a finger */}
        <View style={[styles.grid, land && styles.gridLand]}>{grid}{!keyed && !say?.ok && line}</View>
        {land ? <View style={[styles.side, { width: w }]}>{title}{offerBlock}</View> : offerBlock}
      </View>
    </Shell>
  );
}

// The quiet second way: chalk text, its verb in full chalk; a press dims it.
function Quiet({ label, go, name, off, onPress }: { label: string; go: string; name: string; off: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} disabled={off} accessibilityRole="button" accessibilityLabel={name} accessibilityState={{ disabled: off }} hitSlop={8} style={({ pressed }) => [styles.quiet, (pressed || off) && { opacity: 0.5 }]}>
      <Txt numberOfLines={1} style={styles.quietText}>{label}<Txt style={styles.quietGo}>{go}</Txt></Txt>
    </Pressable>
  );
}

const SETTLE = { from: { opacity: 0, transform: [{ scale: 0.97 }] } }, FADE = { from: { opacity: 0 } };
const styles = StyleSheet.create({
  body: { flex: 1, paddingTop: 10, gap: 14 },
  head: { fontFamily: FONT.display, fontSize: 30, lineHeight: 33, color: C.chalk, letterSpacing: -0.5 },
  headLand: { fontSize: 26, lineHeight: 29 },
  grid: { flex: 1, gap: 8, minHeight: 0 },
  gridLand: { height: '100%', maxHeight: 480, maxWidth: 820, alignSelf: 'center' }, // a desktop or tablet: tiles stay tile-sized
  line: { flex: 1, flexDirection: 'row', gap: 8, minHeight: 0 },
  fill: { flex: 1, minWidth: 0, minHeight: 0 }, // a web flex item would not shrink below its picture otherwise
  tile: { paddingVertical: 10, paddingHorizontal: 12, gap: 6, flexShrink: 1, minHeight: 0 },
  tileTitle: { fontFamily: FONT.display, fontSize: 19, lineHeight: 21 },
  art: { flex: 1, minHeight: 0, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  day: { borderRadius: 2, alignItems: 'center', justifyContent: 'center' },
  dayText: { fontFamily: FONT.bold },
  vs: { fontFamily: FONT.display, fontSize: 15, lineHeight: 18 },
  side: { gap: 16, justifyContent: 'center' },
  offer: { gap: 10 },
  cta: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12 },
  ctaText: { fontFamily: FONT.display, color: C.ink, textAlign: 'center' },
  ghost: { position: 'absolute', left: 0, top: 0, width: 2000, flexDirection: 'row', opacity: 0 },
  once: { fontFamily: FONT.semi, fontSize: 13, lineHeight: 17, color: C.chalk, opacity: 0.75, textAlign: 'center', marginTop: -2 },
  said: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'baseline', columnGap: 8, rowGap: 2 },
  over: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: 8, backgroundColor: C.menu },
  say: { fontFamily: FONT.bold, fontSize: 13, lineHeight: 17, color: C.warn, textAlign: 'center' },
  sayGo: { fontFamily: FONT.bold, fontSize: 13, lineHeight: 17, color: C.chalk, textDecorationLine: 'underline' },
  quiet: { minHeight: 40, alignItems: 'center', justifyContent: 'center' },
  quietText: { fontFamily: FONT.semi, fontSize: 14, lineHeight: 18, color: C.chalk, opacity: 0.7 },
  quietGo: { fontFamily: FONT.bold, color: C.chalk, textDecorationLine: 'underline' },
  note: { fontFamily: FONT.bold, fontSize: 14, lineHeight: 18, color: C.chalk },
});
