// The iPhone app asks once, over Home, before it sends its play counts (src/account/counts.ts). The two answers look alike:
// neither is the easy one. Settings > Account opens it again, to change the answer.
import { Linking, StyleSheet, View } from 'react-native';
import { counts } from '../account/device';
import { C, FONT } from '../theme';
import { Act } from './MatchHud';
import { OverCard } from './NewsCard';
import { Txt } from './slab';

const Privacy = () => <Txt accessibilityRole="link" style={styles.link} onPress={() => { Linking.openURL('https://runout.win/privacy').catch(() => {}); }}>Privacy policy</Txt>;

export function CountsCard({ done }: { done: () => void }) {
  const answer = (ok: boolean) => { counts.answer(ok); done(); };
  return (
    <OverCard title="Share play counts?" keys={<><Act label="Share counts" onPress={() => answer(true)} /><Act label="Don't share" onPress={() => answer(false)} /></>}>
      <Txt style={styles.text}>They show us where players stop, so we can make the game better. At most once a day, we count that you opened the game, started a match, saw the full game offer or made a purchase. Sharing also sends the counts your phone has kept until now.</Txt>
      <Txt style={styles.text}>Each count carries the time and your country, never your name or account. You can change this in Settings, under Account.</Txt>
      <View style={{ alignItems: 'flex-start' }}><Privacy /></View>
    </OverCard>
  );
}

const styles = StyleSheet.create({
  text: { color: C.chalk + 'CC', fontFamily: FONT.semi, fontSize: 15, lineHeight: 21 },
  link: { color: C.chalk, fontFamily: FONT.bold, fontSize: 14, lineHeight: 20, paddingVertical: 12, marginVertical: -8, textDecorationLine: 'underline' }, // a 44 pt touch
});
