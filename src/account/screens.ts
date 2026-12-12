// The web (and any platform without RevenueCat's native paywalls): none, so the app's own paywall sells (walls.ts).
// iOS and Android load screens.native.ts instead.
import type { Screens } from './walls';

export const screens: Screens<unknown> | null = null;
