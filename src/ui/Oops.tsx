// The error screen. A screen that throws while it draws would close a released app; this shows a way back instead, which
// mounts the children anew (App.tsx Root: the home screen). It cannot catch a crash in native code.
// Only React Native's own parts: the game's keys and sounds may be what broke.
import { Component, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { C, CREAM, FONT } from '../theme';
import { crashed } from '../crash';

export class Oops extends Component<{ children: ReactNode }, { broke: boolean }> {
  state = { broke: false };
  static getDerivedStateFromError() { return { broke: true }; }
  componentDidCatch(e: unknown) { crashed(e); }
  render() {
    if (!this.state.broke) return this.props.children;
    return (
      <View style={styles.page}>
        <Text accessibilityRole="header" maxFontSizeMultiplier={1.3} style={styles.title}>Something went wrong</Text>
        <Text maxFontSizeMultiplier={1.3} style={styles.text}>Your saved progress is safe.</Text>
        <Pressable accessibilityRole="button" onPress={() => this.setState({ broke: false })} style={styles.key}>
          <Text maxFontSizeMultiplier={1.3} style={styles.keyText}>Back to the game</Text>
        </Pressable>
      </View>
    );
  }
}

const styles = StyleSheet.create({
  page: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16, padding: 24, backgroundColor: C.menu },
  title: { color: C.chalk, fontFamily: FONT.display, fontSize: 28, textAlign: 'center' },
  text: { color: C.chalk, fontFamily: FONT.semi, fontSize: 16, textAlign: 'center' },
  key: { minHeight: 48, marginTop: 8, paddingHorizontal: 24, justifyContent: 'center', borderRadius: 5, backgroundColor: CREAM[0] },
  keyText: { color: C.ink, fontFamily: FONT.bold, fontSize: 18 },
});
