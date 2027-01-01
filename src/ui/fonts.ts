// On the phone the fonts are embedded at build time by the expo-font plugin (app.json): nothing to wait for.
import type { SkTypeface } from '@shopify/react-native-skia';

export const useFontsReady = () => true;
export const railFace: Promise<SkTypeface | null> | null = null; // the power rail's label is in the system font (ShotControls.tsx)
