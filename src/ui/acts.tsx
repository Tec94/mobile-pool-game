// The account screens' shared pieces: Settings > Account (src/ui/screens/Account.tsx), Sign in (SignIn.tsx) and the paywall
// use them. Here so those screens import one way (Account opens SignIn; neither imports the other's insides).
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import type { Fail } from '../account/account';
import { C, DARK, FONT, type Paint } from '../theme';
import { Shell, useFrame } from './shell';
import { num, Slab, Txt, TYPE } from './slab';

// What each failed call tells the player.
export const SAY: Record<Fail, string> = {
  offline: 'No connection. Try again.', code: 'Wrong or expired code.', key: 'No cloud save for that key.', slow: 'Too many tries. Wait a minute.',
  full: 'This device has the unlock: make the code here and enter it on the other device.', damaged: 'Your saves could not be read. Start again on Home first.',
  size: 'Your save is too large to sync.', bad: 'The server did not take this save.',
  merged: 'That progress moved to a signed-in account. Sign in with that account to get it.', age: 'Sign-in is for players 13 and over.',
  token: 'Sign-in did not finish. Try again.', email: 'Enter your email address.', online: 'Sign-in needs your age group. Go back and try again.',
  retry: 'Something changed. Try again.', later: 'Too many codes for this email. Try again later.', gift: 'Wrong or already used code.',
};
export const WARN: Paint = [C.warn, '#A33A30']; // the choice that drops progress

export function Act({ label, name, onPress, off, paint = DARK }: { label: string; name?: string; onPress: () => void; off?: boolean; paint?: Paint }) {
  return (
    <Slab paint={paint} lip={3} radius={3} onPress={onPress} disabled={off} accessibilityLabel={name ?? label} face={styles.act}>
      <Txt style={[styles.actText, paint !== DARK && { color: C.ink }]}>{label}</Txt>
    </Slab>
  );
}

// Two XP totals side by side and the choice between them: replacing this device's progress with a linked save's, or
// which progress a sign-in keeps.
export function Versus({ title, back, sides, children }: { title: string; back: () => void; sides: [string, number][]; children: ReactNode }) {
  const { side, pad } = useFrame();
  return (
    <Shell title="Account" back={back}>
      <View style={[styles.body, { paddingHorizontal: side, paddingBottom: Math.max(pad.bottom, 16) }]}>
        <Txt accessibilityRole="header" style={[TYPE.title, { textAlign: 'center' }]}>{title}</Txt>
        <View style={styles.vs}>
          {sides.map(([who, xp]) => (
            <View key={who} style={styles.side}><Txt style={styles.label}>{who}</Txt><Txt style={[styles.xp, TYPE.num]}>{`${num(xp)} XP`}</Txt></View>
          ))}
        </View>
        <View style={styles.row}>{children}</View>
      </View>
    </Shell>
  );
}

const styles = StyleSheet.create({
  body: { flex: 1, paddingTop: 10, gap: 14, justifyContent: 'center', alignItems: 'center' },
  act: { height: 44, paddingHorizontal: 14, alignItems: 'center', justifyContent: 'center' },
  actText: { fontFamily: FONT.bold, fontSize: 14, lineHeight: 18, color: C.chalk },
  label: { fontFamily: FONT.display, fontSize: 16, lineHeight: 19, color: C.chalk },
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: 24 },
  vs: { flexDirection: 'row', gap: 40, marginVertical: 18 },
  side: { alignItems: 'center', gap: 4 },
  xp: { fontFamily: FONT.display, fontSize: 28, lineHeight: 32, color: C.gold },
});
