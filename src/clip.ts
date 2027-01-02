// The App Clip (targets/RunoutClip) runs this same bundle from RunoutClip.app: it opens straight into one quick match and
// offers the full game. Paths.bundle is the running .app, so no native module is needed to tell the two apart.
import { Linking, Platform } from 'react-native';
import { Paths } from 'expo-file-system';

export const CLIP = (() => { try { return !!Paths.bundle?.uri?.includes('RunoutClip.app'); } catch { return false; } })();
const APP_STORE = 'https://apps.apple.com/app/id6833853680';
// On the web the site's own link sends an iPhone to the App Store, and tells it the player came from a shared table.
export const fullGame = () => Linking.openURL(Platform.OS === 'web' ? 'https://runout.win/get?ref=share' : APP_STORE).catch(() => {});
// An out-of-date copy, told so by the match server: the store page to update it; the web app updates by loading again.
export const update = () => {
  if (Platform.OS === 'web') location.reload();
  else Linking.openURL(Platform.OS === 'android' ? 'https://play.google.com/store/apps/details?id=com.tec94.pool' : APP_STORE).catch(() => {});
};
export const CLIP_TIER = 1; // the Clip's opponent: Regular (index into src/ai TIERS)
