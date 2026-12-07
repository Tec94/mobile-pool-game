import { useEffect, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { cloud, unlock } from '../../account/device';
import type { Bought, Offer, What } from '../../account/unlock';
import { LESSONS } from '../../learn/lessons';
import { C, FONT, MODE, type Paint } from '../../theme';
import type { Props, UnlockProps } from '../Menus';
import { Cta, Shell, useFrame, usePanel } from '../shell';
import { Slab, Txt, TYPE } from '../slab';
import { Act } from '../acts';
import { KeyRow } from './Account';

// The paywall (crossplatform spec, section 4): what the unlock gives, the store's own price, Buy and Restore. It fits the
// screen in both orientations. No code field and no web price or link here (Apple 3.1.1, 3.1.3(b)): a purchase made on
// another device comes over by a link on Settings > Account.
const GIVES: [string, Paint][] = [
  ['Every opponent, up to the Master', MODE.tour], ['9-ball and pass and play', MODE.pass],
  [`All ${LESSONS.length} lessons and every scenario`, MODE.scenarios], ['The Daily Table and tournaments', MODE.daily], ['The Rival', MODE.learn],
];
// What the player tried to open (App.tsx sets it at the gate). None: runout.win's Buy (?checkout) or a result's Full game.
export const gated: { what?: What } = {};
// What a Buy that did not unlock says in its row (cancel says nothing).
const BUY: Partial<Record<Bought, string>> = {
  owned: 'Already bought on this store account: tap Restore purchase.', fail: 'The purchase failed. Try again.',
  pending: 'Waiting for approval. The game unlocks when the payment completes.', charged: 'Bought. Tap Restore purchase if the game does not unlock.',
};
// runout.win's Buy (site/public/index.html) opens /play/?checkout: the game starts on the paywall (App.tsx) and the
// paywall opens the checkout as soon as it has the price, once a page load.
export const checkoutLink = { state: Platform.OS === 'web' && typeof location !== 'undefined' && new URLSearchParams(location.search).has('checkout') ? 'open' as const : null as 'open' | 'buy' | null };
type Said = { at: 'buy' | 'restore'; text: string; ok?: boolean; calm?: boolean } | null; // calm = news, not an error

export function Paywall({ go, leave, full }: Pick<Props, 'go'> & Pick<UnlockProps, 'leave' | 'full'>) {
  const { land, side, pad } = useFrame(), w = usePanel(true);
  // offer: undefined = asking the store, null = it has none to sell now, offline = no answer (a tap asks again)
  const [offer, setOffer] = useState<Offer | null | 'offline'>(), [busy, setBusy] = useState<'' | 'buy' | 'restore'>(''), [say, setSay] = useState<Said>(null);
  const ask = () => { setOffer(undefined); unlock.offer().then(setOffer); };
  useEffect(ask, []);
  // Unlocked (a purchase, or a pending one completing while this is open): on to where the player was heading, once. On
  // the web the recovery key shows first, as browser storage can be cleared and the key brings the game back.
  // A restore stays, to say what it means for the other devices. stay = a restore is out or has said so.
  const web = Platform.OS === 'web', left = useRef(false), stay = useRef(false), goOn = () => { if (!left.current) { left.current = true; leave(true); } };
  const [keyed, setKeyed] = useState(false);
  useEffect(() => { if (full && !stay.current) (web ? setKeyed(true) : goOn()); }, [full]);
  const buy = async (o: Offer) => {
    setBusy('buy'); setSay(null);
    const r = await unlock.buy(o); setBusy('');
    if (r === 'done') web ? setKeyed(true) : goOn();
    else if (BUY[r]) setSay({ at: 'buy', text: BUY[r]!, calm: r === 'pending' });
  };
  const restore = async () => {
    setBusy('restore'); setSay(null); stay.current = true;
    const r = await unlock.restore(); setBusy(''); stay.current = r === 'done';
    // A restore moves the purchase to this device's id, so devices still on the old one lose it.
    setSay({ at: 'restore', ok: r === 'done', text: r === 'done' ? 'Unlocked. Link your other devices again from this one.' : r === 'none' ? 'No purchase found on this account' : 'No connection. Try again.' });
  };
  useEffect(() => { if (offer && offer !== 'offline' && checkoutLink.state === 'buy' && !full) { checkoutLink.state = null; buy(offer); } }, [offer]);
  const restored = say?.ok && unlock.full();
  const line = (at: 'buy' | 'restore') => say?.at === at && <Txt accessibilityRole="alert" style={[styles.say, (say.ok || say.calm) && { color: C.chalk }]}>{say.text}</Txt>;
  // The web with no key: nothing sells yet, so the button leads to the waitlist (ref=play counts it, as the old demo did).
  const wait = web && !unlock.sells;
  const cta = restored ? { label: 'Play', onPress: goOn }
    : wait ? { label: 'Join the waitlist', onPress: () => { location.href = '/?ref=play'; } }
    : offer === 'offline' ? { label: 'No connection. Tap to retry.', onPress: ask, slim: true }
    : offer ? { label: busy === 'buy' ? 'Buying…' : `Buy · ${offer.price}`, name: `Buy the full game for ${offer.price}`, onPress: () => buy(offer), off: !!busy }
    : { label: offer === null ? 'Not on sale now. Try again later.' : 'Getting the price…', onPress: () => {}, off: true, slim: true };
  return (
    <Shell title="Unlock" back={() => leave(false)}>
      <View style={[styles.body, land ? { flexDirection: 'row', alignItems: 'center' } : { justifyContent: 'space-between' }, { paddingHorizontal: side, paddingBottom: Math.max(pad.bottom, 16) }]}>
        <View style={[styles.gives, land && { flex: 1 }]}>
          <Txt accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit style={TYPE.title}>The whole game</Txt>
          {GIVES.map(([t, p]) => <View key={t} style={styles.give}><Slab paint={p} lip={3} radius={3} style={styles.mark} /><Txt style={styles.giveText}>{t}</Txt></View>)}
        </View>
        <Slab paint={[C.panel, '#0A1513']} style={land ? { width: w } : undefined} face={styles.panel}>
          {keyed ? <>
            <Txt accessibilityRole="alert" style={styles.linkText}>Unlocked. Keep this key: it brings the game back if this browser forgets it.</Txt>
            <KeyRow id={cloud.account().id} />
            <Cta label="Play" onPress={goOn} />
          </> : <>
          <Cta {...cta} />
          {!!offer && offer !== 'offline' && !restored && <Txt style={styles.once}>One-time purchase. No subscription.</Txt>}
          {line('buy')}
          {/* the web has no store to restore from: a purchase comes back by its recovery key, on Settings > Account */}
          {!restored && !wait && (web ? <Act label="Already bought? Enter recovery key" off={!!busy} onPress={() => go('account')} />
            : <Act label={busy === 'restore' ? 'Restoring…' : 'Restore purchase'} off={!!busy} onPress={restore} />)}
          {line('restore')}
          {!wait && <Pressable onPress={() => go('account')} accessibilityRole="button" hitSlop={8} style={styles.link}>
            <Txt style={styles.linkText}>Bought on another device? <Txt style={{ color: C.gold }}>Link it ›</Txt></Txt>
          </Pressable>}
          </>}
        </Slab>
      </View>
    </Shell>
  );
}

const styles = StyleSheet.create({
  body: { flex: 1, paddingTop: 12, gap: 18 }, // portrait: the list on top, Buy at the foot under the thumb
  gives: { gap: 10, justifyContent: 'center' },
  give: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  mark: { width: 18, height: 18 },
  giveText: { fontFamily: FONT.bold, fontSize: 16, lineHeight: 20, color: C.chalk, flexShrink: 1 },
  panel: { padding: 14, gap: 12, alignItems: 'stretch' },
  once: { fontFamily: FONT.semi, fontSize: 13, lineHeight: 17, color: C.chalk, opacity: 0.75, textAlign: 'center', marginTop: -4 },
  say: { fontFamily: FONT.bold, fontSize: 13, lineHeight: 17, color: C.warn },
  link: { paddingVertical: 6 },
  linkText: { fontFamily: FONT.bold, fontSize: 14, lineHeight: 18, color: C.chalk },
});
