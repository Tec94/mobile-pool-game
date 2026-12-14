// The clock against the AI (career/clock.ts) on the table screen: it ticks the pure clock every TICK ms while the
// player aims (aiming(): the player's turn at rest, no card, not paused) and the app is in front, and calls out() at the
// one time out. Game saves it with the match (snap) at every strike and ruling; keep() saves it when the app goes to
// the background, so a relaunch does not refill it.
import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import { type Clock, type ClockDef, clockOf, tick } from '../career/clock';

const TICK = 100; // ms
// shortcut: a kill while the app is in front loses the aiming since the last save (a strike, a ruling, a pause or the background); save each whole second if that is abused.
// def may change between racks (a Vesper rack of Kit's or Mara's, career/racks.ts): a new def lays a whole clock, none takes it off.
export function useAimClock(def: ClockDef | undefined, saved: unknown, aiming: () => boolean, out: () => void, keep: () => void) {
  const clock = useRef<Clock | null>(def ? clockOf(def, saved) : null), now = useRef({ aiming, out, keep }); now.current = { aiming, out, keep };
  const key = def ? JSON.stringify(def) : '', was = useRef(key);
  if (was.current !== key) { was.current = key; clock.current = def ? clockOf(def, null) : null; }
  useEffect(() => {
    if (!def) return;
    let last = performance.now();
    const id = setInterval(() => {
      const t = performance.now(), ms = Math.min(t - last, 2 * TICK); last = t; // a timer held up (a suspended app) counts one tick at most
      const x = tick(clock.current!, ms, AppState.currentState === 'active' && now.current.aiming());
      clock.current = x.clock;
      if (x.out) now.current.out();
    }, TICK);
    const sub = AppState.addEventListener('change', s => { if (s !== 'active') now.current.keep(); });
    return () => { clearInterval(id); sub.remove(); };
  }, [key]);
  return clock;
}
