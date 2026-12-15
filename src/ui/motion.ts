// The game's motion in one place. UI comes in on a strong ease-out, in 200 ms or less: it starts fast, so it answers at
// once. What goes out goes at once (the tip sheet fades in 120 ms). Nothing grows from nothing: a card starts at 95%.
// With reduced motion the fade stays and the travel goes. Menus, keys and tabs do not animate: they are pressed all day.
import { cubicBezier } from 'react-native-reanimated';

export const EASE_OUT = cubicBezier(0.23, 1, 0.32, 1); // entering, and a press letting go
export const EASE_IN_OUT = cubicBezier(0.77, 0, 0.175, 1); // a thing already on screen that moves or changes shape
// A card, sheet or banner comes in. FADE is its reduced-motion form (pick with `calm ? FADE : POP`), and how a ground under a card comes in.
export const POP = { animationName: { from: { opacity: 0, transform: [{ scale: 0.95 }] } }, animationDuration: '200ms', animationTimingFunction: EASE_OUT } as const;
export const FADE = { animationName: { from: { opacity: 0 } }, animationDuration: '200ms', animationTimingFunction: EASE_OUT } as const;
// A clock's last seconds: one beat a second, a small swell that settles (BEAT_CALM: a fade, with reduced motion).
export const BEAT = { animationName: { from: { transform: [{ scale: 1.18 }] } }, animationDuration: '240ms', animationTimingFunction: EASE_OUT } as const;
export const BEAT_CALM = { animationName: { from: { opacity: 0.45 } }, animationDuration: '240ms', animationTimingFunction: EASE_OUT } as const;
