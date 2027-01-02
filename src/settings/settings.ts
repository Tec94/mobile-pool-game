// The player's settings and the last pass and play and quick match setups. They are saved between launches (src/settings/save.ts).
import type { Mood } from '../progress/rival.ts';
import { CLOTHS } from '../theme.ts';

export interface Settings {
  callAll: boolean;          // 8-ball: true = call every shot, false = call only the 8-ball
  callUp: boolean;           // the player has not picked callAll: it goes to every shot at CALL_LEVEL (callsAt)
  cloth: number;             // index into CLOTHS
  menus: 0 | 1;              // which way up the menus are: landscape, portrait
  orient: 0 | 1 | 2;         // in a match: auto (follows the phone, even mid-match), portrait, landscape
  names: [string, string];   // pass and play: the last two names
  game: 8 | 9;               // pass and play: the last game
  race: 1 | 3 | 5;           // pass and play: frames to win the match
  tier: number;              // quick match: the AI tier, index into TIERS (src/ai/shot-ai.ts), or RIVAL
  aiGame: 8 | 9;             // quick match: the last game
  aiRace: 1 | 3 | 5;         // quick match: frames to win the match
  mood: Mood;                // the Rival's target win rate for the player (src/progress/rival.ts)
  zones: boolean;            // the cue angle ring: true = each zone in its own colour, blended; false = one colour
  bank: 0 | 1 | 2;           // 8-ball bank shots in a match: 0 off, 1 the 8-ball, 2 every ball
  tour: TourOpts;            // the last tournament setup (src/tournament/bracket.ts Opts)
  table: number;             // volume of the table sounds, 0 to 10
  taps: number;              // volume of the menu taps and control ticks, 0 to 10
  mute: boolean;             // every sound off (the pause card's key)
  v: 3;                      // the save's version. Before 2 there were six tiers and the Rival was tier 6; before 3 sound was 10/10 by default
}
export interface TourOpts { cup: number; size: 4 | 8; best: 1 | 3 | 5; game: 8 | 9; callAll: boolean; bank: 0 | 1 | 2 }
const TOUR: TourOpts = { cup: 0, size: 8, best: 3, game: 8, callAll: true, bank: 0 };
export const VOL = 6; // default volume, 40% under full (Jack 2026-12-12)
export const DEFAULTS: Settings = { callAll: false, callUp: true, cloth: 0, menus: 0, orient: 0, names: ['Player 1', 'Player 2'], game: 8, race: 1, tier: 0, aiGame: 8, aiRace: 1, mood: 'even', zones: true, bank: 0, tour: TOUR, table: VOL, taps: VOL, mute: false, v: 3 };
export const RACES = [1, 3, 5] as const, NAME_MAX = 14, TIER_COUNT = 7; // TIER_COUNT = TIERS.length, kept here so settings need no AI code
export const RIVAL = TIER_COUNT; // the quick match opponent that adapts, after the tiers

// A new player calls only the 8 (Jack 2027-01-02); at this level the official rule comes in, every shot, unless they picked one.
export const CALL_LEVEL = 5;
export const callsAt = (s: Settings, level: number): Settings => (s.callUp && level >= CALL_LEVEL ? { ...s, callAll: true, callUp: false } : s);

// Settings from the saved text. A value that is missing, of the wrong type or out of range takes its default, so a
// save from an older or newer version of the app, or a damaged one, still loads.
export function readSettings(text: string | null): Settings {
  let o: any = null;
  try { o = JSON.parse(text ?? 'null'); } catch {}
  if (!o || typeof o !== 'object') return { ...DEFAULTS, names: [...DEFAULTS.names], tour: { ...TOUR } };
  const vol = (v: unknown) => (Number.isInteger(v) && (v as number) >= 0 && (v as number) <= 10 ? v as number : VOL);
  // The old default was 10/10 and every save stores it, so a pre-3 save still there is moved; any other volume is the player's.
  const old = !(o.v >= 3) && o.table === 10 && o.taps === 10;
  const name = (v: unknown, i: number) => typeof v === 'string' && v.trim() ? v.trim().slice(0, NAME_MAX) : DEFAULTS.names[i];
  return {
    callAll: typeof o.callAll === 'boolean' ? o.callAll : DEFAULTS.callAll,
    callUp: typeof o.callAll !== 'boolean' || o.callUp === true,
    cloth: Number.isInteger(o.cloth) && o.cloth >= 0 && o.cloth < CLOTHS.length ? o.cloth : DEFAULTS.cloth,
    menus: o.menus === 1 ? 1 : 0,
    orient: [0, 1, 2].includes(o.orient) ? o.orient : DEFAULTS.orient,
    names: [name(o.names?.[0], 0), name(o.names?.[1], 1)],
    game: o.game === 9 ? 9 : 8,
    race: RACES.includes(o.race) ? o.race : DEFAULTS.race,
    tier: !(o.v >= 2) && o.tier === 6 ? RIVAL : Number.isInteger(o.tier) && o.tier >= 0 && o.tier <= RIVAL ? o.tier : DEFAULTS.tier,
    aiGame: o.aiGame === 9 ? 9 : 8,
    aiRace: RACES.includes(o.aiRace) ? o.aiRace : DEFAULTS.aiRace,
    mood: ['relaxed', 'even', 'tough'].includes(o.mood) ? o.mood : DEFAULTS.mood,
    zones: typeof o.zones === 'boolean' ? o.zones : DEFAULTS.zones,
    bank: [0, 1, 2].includes(o.bank) ? o.bank : DEFAULTS.bank,
    tour: { cup: [0, 1, 2, 3].includes(o.tour?.cup) ? o.tour.cup : 0, size: o.tour?.size === 4 ? 4 : 8, best: [1, 3, 5].includes(o.tour?.best) ? o.tour.best : 3,
      game: o.tour?.game === 9 ? 9 : 8, callAll: typeof o.tour?.callAll === 'boolean' ? o.tour.callAll : true, bank: [0, 1, 2].includes(o.tour?.bank) ? o.tour.bank : 0 },
    table: old ? VOL : vol(o.table), taps: old ? VOL : vol(o.taps), mute: o.mute === true,
    v: 3,
  };
}
