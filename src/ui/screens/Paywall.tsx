import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { unlock } from '../../account/device';
import type { Offer } from '../../account/unlock';
import { LESSONS } from '../../learn/lessons';
import { C, FONT, MODE, type Paint } from '../../theme';
import type { Props, UnlockProps } from '../Menus';
import { Cta, Shell, useFrame, usePanel } from '../shell';
import { Slab, Txt, TYPE } from '../slab';
import { Act } from './Account';

// The paywall (crossplatform spec, section 4): what the unlock gives, the store's own price, Buy and Restore. It fits the
// screen in both orientations. No code field and no web price or link here (Apple 3.1.1, 3.1.3(b)): a purchase made on
// another device comes over by a link on Settings > Account.
const GIVES: [string, Paint][] = [
  ['Every opponent, up to the Chinese Masters', MODE.tour], ['9-ball and pass and play', MODE.pass],
  [`All ${LESSONS.length} lessons and every scenario`, MODE.scenarios], ['The Daily Table and tournaments', MODE.daily], ['The Rival', MODE.learn],
];
type Said = { at: 'buy' | 'restore'; text: string; ok?: boolean } | null;

export function Paywall({ go, leave }: Pick<Props, 'go'> & Pick<UnlockProps, 'leave'>) {
  const { land, side, pad } = useFrame(), w = usePanel(true);
  // offer: undefined = asking the store, null = it has none to sell now
  const [offer, setOffer] = useState<Offer | null>(), [busy, setBusy] = useState<'' | 'buy' | 'restore'>(''), [say, setSay] = useState<Said>(null);
  useEffect(() => { let on = true; unlock.offer().then(o => { if (on) setOffer(o); }); return () => { on = false; }; }, []);
  const buy = async (o: Offer) => {
    setBusy('buy'); setSay(null);
    const r = await unlock.buy(o); setBusy('');
    if (r === 'done') leave(true); // on to where the player was heading
    else if (r !== 'cancel') setSay({ at: 'buy', text: r === 'owned' ? 'Already bought on this store account: tap Restore purchase.' : 'The purchase failed. Try again.' });
  };
  const restore = async () => {
    setBusy('restore'); setSay(null);
    const r = await unlock.restore(); setBusy('');
    // A restore moves the purchase to this device's id, so devices still on the old one lose it.
    setSay({ at: 'restore', ok: r === 'done', text: r === 'done' ? 'Unlocked. Link your other devices again from this one.' : r === 'none' ? 'No purchase found on this account' : 'No connection. Try again.' });
  };
  const restored = say?.ok && unlock.full();
  const line = (at: 'buy' | 'restore') => say?.at === at && <Txt accessibilityRole="alert" style={[styles.say, say.ok && { color: C.chalk }]}>{say.text}</Txt>;
  const cta = restored ? { label: 'Play', onPress: () => leave(true) }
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
          <Cta {...cta} />
          {line('buy')}
          {!restored && <Act label={busy === 'restore' ? 'Restoring…' : 'Restore purchase'} off={!!busy} onPress={restore} />}
          {line('restore')}
          <Pressable onPress={() => go('account')} accessibilityRole="button" hitSlop={8} style={styles.link}>
            <Txt style={styles.linkText}>Bought on another device? <Txt style={{ color: C.gold }}>Link it ›</Txt></Txt>
          </Pressable>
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
  say: { fontFamily: FONT.bold, fontSize: 13, lineHeight: 17, color: C.warn },
  link: { paddingVertical: 6 },
  linkText: { fontFamily: FONT.bold, fontSize: 14, lineHeight: 18, color: C.chalk },
});
