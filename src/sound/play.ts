// Plays the game's sounds through react-native-audio-api (Web Audio on iOS, Android and the web). Sounds start on the
// audio clock, so a table sound lands with the frame it belongs to, not when the frame was made (src/render/pace.ts).
// iOS: the ambient session, so the silent switch mutes it and the player's own music keeps playing.
// Anything that fails (an old build without the native module, a browser without audio) leaves the game silent, never broken.
import { AppState, Image, Platform } from 'react-native';
import type { Hit, Kind } from './mix';
import { VOL } from '../settings/settings';

const FILES = {
  cue: [require('../../assets/sfx/cue-1.wav'), require('../../assets/sfx/cue-2.wav'), require('../../assets/sfx/cue-3.wav')],
  clack: [require('../../assets/sfx/clack-1.wav'), require('../../assets/sfx/clack-2.wav'), require('../../assets/sfx/clack-3.wav'), require('../../assets/sfx/clack-4.wav'), require('../../assets/sfx/clack-5.wav')],
  cluster: [require('../../assets/sfx/cluster-1.wav'), require('../../assets/sfx/cluster-2.wav'), require('../../assets/sfx/cluster-3.wav'), require('../../assets/sfx/cluster-4.wav'), require('../../assets/sfx/cluster-5.wav')],
  pocket: [require('../../assets/sfx/pocket-1.wav'), require('../../assets/sfx/pocket-2.wav'), require('../../assets/sfx/pocket-3.wav'), require('../../assets/sfx/pocket-4.wav'), require('../../assets/sfx/pocket-5.wav')],
  tap: [require('../../assets/sfx/tap-1.wav'), require('../../assets/sfx/tap-2.wav')],
  tick: [require('../../assets/sfx/tick-1.wav'), require('../../assets/sfx/tick-2.wav')],
  firm: [require('../../assets/sfx/tick-firm.wav')],
};
type Name = keyof typeof FILES;
const TABLE: Name[] = ['cue', 'clack', 'cluster', 'pocket'];

let api: any = null; try { api = require('react-native-audio-api'); } catch {}
let ctx: any = null, buses: { table: any; taps: any } | null = null;
const bufs: Partial<Record<Name, any[]>> = {};
let levels = { table: VOL, taps: VOL }, muted = false, turn = 0;

const uri = (m: any): string => (typeof m === 'string' ? m : m?.uri ?? Image.resolveAssetSource?.(m)?.uri ?? '');
function start() {
  if (ctx || !api) return ctx;
  try {
    if (Platform.OS === 'ios') api.AudioManager.setSystemOptions({ ios: { category: 'ambient', options: ['mixWithOthers'] } });
    // shortcut: Android has no silent switch and this plays whatever the ringer mode; follow it if players ask.
    ctx = new api.AudioContext();
    const bus = () => { const g = ctx.createGain(); g.connect(ctx.destination); return g; };
    buses = { table: bus(), taps: bus() }; set({});
    if (Platform.OS === 'ios') try { // without these a stopped engine is still asked, only at a worse time
      AppState.addEventListener('change', s => { if (s === 'active') over(); }); // iOS may never send the end of an interruption
      api.AudioManager.addSystemEventListener('interruption', (e: { type: string }) => { if (e.type === 'began') { asked = Date.now(); wait = HELD_MS; } else over(); });
      api.AudioManager.observeAudioInterruptions(true); // iOS: only sends that event. Android: it would take the audio focus from the player's own music
    } catch {}
    for (const name of Object.keys(FILES) as Name[]) Promise.all(FILES[name].map(m => ctx.decodeAudioData(uri(m)))).then(b => { bufs[name] = b; }, () => {});
  } catch { api = null; ctx = null; }
  return ctx;
}

// A browser starts audio only inside a touch: the first one anywhere wakes it.
if (Platform.OS === 'web' && typeof document !== 'undefined') {
  const wake = () => { start()?.resume?.().catch(() => {}); };
  for (const e of ['pointerdown', 'pointerup', 'keydown']) document.addEventListener(e, wake, { capture: true }); // a finger counts as a touch only when it lifts
}

// The Settings volumes, 0 to 10 (squared, so each step sounds about as big), and the pause card's mute.
export function set({ table = levels.table, taps = levels.taps, mute = muted }: { table?: number; taps?: number; mute?: boolean }) {
  levels = { table, taps }; muted = mute;
  if (buses) { buses.table.gain.value = mute ? 0 : (table / 10) ** 2; buses.taps.gain.value = mute ? 0 : (taps / 10) ** 2; }
}

// A paused engine is asked to start once per burst, not once a sound. By time, not until it answers: an ask can stay
// unanswered for good (a browser before the first touch), and the next sound must ask again.
// On iOS an interruption (a call, an alarm) stops the engine and leaves the state 'running'; baseLatency 0 tells.
// Nothing reads the graph's events then, and the 1024th blocks this thread for good, so a stopped engine gets no node.
// A stopped engine is asked rarely, since an ask that fails turns off the restart the library does itself at the end of an
// interruption: a minute after the begin, at the first sound once it is over, and then every 10 s, as a call can still be on.
// shortcut: the library tells no end when its restart fails or an ask came first, so the sound can be off for up to a
// minute after a call; listen for the call itself if players report it.
const ASK_MS = 500, STOPPED_MS = 10_000, HELD_MS = 60_000;
let asked = -Infinity, wait = STOPPED_MS;
const over = () => { asked = -Infinity; wait = STOPPED_MS; };

function play(name: Name, take: number, gain: number, delay = 0, rate = 1) {
  if (muted || !start() || ctx.state === 'closed') return;
  const stopped = Platform.OS === 'ios' && ctx.state === 'running' && ctx.baseLatency === 0;
  if ((stopped || ctx.state === 'suspended') && Math.abs(Date.now() - asked) > (stopped ? wait : ASK_MS)) { asked = Date.now(); ctx.resume?.().catch(() => {}); }
  const b = bufs[name]?.[take]; if (!b || stopped) return;
  try {
    const src = ctx.createBufferSource(), g = ctx.createGain();
    src.buffer = b; if (rate !== 1) src.playbackRate.value = rate; g.gain.value = gain; src.connect(g); g.connect(TABLE.includes(name) ? buses!.table : buses!.taps);
    src.start(ctx.currentTime + Math.max(0, delay) / 1000);
  } catch {}
}

// Table sounds of one frame (src/sound/mix.ts), lead = ms from now to the frame's start on screen.
export const table = (hits: Hit[], lead: number) => { for (const h of hits) play(h.k as Kind, h.take, h.gain, lead + h.at, h.rate); };
export const one = (h: Hit | null) => { if (h) play(h.k, h.take, h.gain); };
// A menu press, a control tick (power steps, dial, spin, elevation), the firm tick at full power. Takes alternate.
export const tap = () => play('tap', turn++ & 1, 1);
export const tick = () => play('tick', turn++ & 1, 1);
export const firm = () => play('firm', 0, 1);
// Settings: what a volume sounds like, as the slider is let go (before the saved setting comes back round).
export const preview = (which: 'table' | 'taps', level: number) => { set({ [which]: level, mute: false }); if (which === 'table') play('clack', 3, 1); else play('tap', 0, 1); };
