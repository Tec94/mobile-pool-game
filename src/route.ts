// Where the player is, for the root (App.tsx): one value with what its screen needs, so no table is up without its match.
// Pure: where each table is left to, what the gate is asked, where the paywall leads back to, and the settings a match gets.
import { locked, type What } from './account/unlock.ts';
import { wallOf } from './career/progress.ts';
import type { TourMatch } from './game/GameScreen.tsx';
import type { CareerMatch } from './game/useCareerMatch.ts';
import type { Bench } from './game/useSandbox.ts';
import type { Week } from './online/protocol.ts';
import { RIVAL, type Settings } from './settings/settings.ts';
import type { Screen } from './ui/Menus.tsx';

// The tables. tries = a new table for each start of a stage; stakes = a friend cup's round stakes; sandbox = a Workshop table (src/game/useSandbox.ts Bench).
export type Table = { at: 'match' } | { at: 'ai' } | { at: 'lesson'; lesson: number } | { at: 'scenario'; scen: number } | { at: 'daily' }
  | { at: 'tourMatch'; tour: TourMatch } | { at: 'stage'; career: CareerMatch; tries: number } | { at: 'week'; week: Week }
  | { at: 'live'; code: string; friend: boolean; again?: boolean; stakes?: number } | { at: 'quickAi'; game: 8 | 9 } | { at: 'sandbox'; bench: Bench };
// open = the board Online opens on, after the weekly table or a friend cup's match; it goes as Online is left.
export type Menu = { at: Exclude<Screen, 'online' | 'paywall'> } | { at: 'online'; open?: 'week' | 'cups' };
// back = where closing it leads; what = the locked thing it names (none: the whole game).
export type Paywall = { at: 'paywall'; back: Route; what?: What };
export type Route = Menu | Paywall | Table;

// The menu each table is left to: also the list of what is a table. A friend cup's live match goes to Cups (quit).
export const QUIT: Record<Table['at'], Menu> = {
  match: { at: 'home' }, ai: { at: 'home' }, lesson: { at: 'learn' }, scenario: { at: 'scenarios' }, daily: { at: 'calendar' }, tourMatch: { at: 'tour' },
  stage: { at: 'career' }, week: { at: 'online', open: 'week' }, live: { at: 'online' }, quickAi: { at: 'online' }, sandbox: { at: 'workshop' },
};
export const playing = (r: Route): r is Table => r.at in QUIT;
export const quit = (r: Table): Menu => (r.at === 'live' && r.stakes ? { at: 'online', open: 'cups' } : onLink(r) ? { at: 'home' } : QUIT[r.at]);
// The table of a link (runout.win/t/<id>) is loading or up: the address keeps the link, so a reload opens it again.
export const onLink = (r: Route) => r.at === 'linked' || (r.at === 'sandbox' && typeof r.bench === 'object' && !!r.bench.link);

// What the gate is asked before a place opens. A stage and a cup match are asked by less than their route: the gate comes before the match is made.
type To = Exclude<Route, { at: 'stage' | 'tourMatch' }> | { at: 'tourMatch' } | { at: 'stage'; career: { stage: { c: number } } };
export const whatOf = (to: To, set: Pick<Settings, 'tier' | 'aiGame'>): What => to.at === 'ai' ? { tier: set.tier, game: set.aiGame } : to.at === 'lesson' ? { lesson: to.lesson }
  : to.at === 'stage' ? wallOf(to.career.stage) : to.at === 'live' || to.at === 'quickAi' ? 'online' : to.at;
// Where the paywall of a locked place leads back to: the menu it was tapped on, Learn from a lesson's Next, else Home.
export const gateBack = (r: Route): Menu => r.at === 'lesson' ? { at: 'learn' } : playing(r) || r.at === 'paywall' ? { at: 'home' } : r;
// The paywall opened from r: by a locked thing (what), or by its own name (none), which leads back to r itself.
export const paywall = (r: Route, what?: What): Paywall => ({ at: 'paywall', back: what === undefined ? r : gateBack(r), what });
// The screen a paywall is sold over: a store's own one opens over the screen, so a table under it goes first.
export const sellFrom = (r: Route, native: boolean): Route => (native && playing(r) ? { at: 'home' } : r);
// A paywall's answer can come late: it lands only while the player is still on the screen it was sold from.
export const still = (from: Route, now: Route) => now.at === from.at;
// After a refund a locked menu goes home, never a table in play.
export const refunded = (r: Route, full: boolean): Route => (!playing(r) && locked(r.at, full) ? { at: 'home' } : r);
// Android back at the root: any menu to Home; null = not taken (Home closes the app, a table has its own).
export const back = (r: Route): Menu | null => (r.at === 'home' || playing(r) ? null : { at: 'home' });

// The settings and the AI's seat (-1 = none) of a match set up here. intro = a fresh web player's first match. The queue's
// AI match plays the queue's game and rules; not the Rival, as its rating moves with each match.
export const tableSet = (r: Extract<Table, { at: 'match' | 'ai' | 'quickAi' }>, set: Settings, intro: Partial<Settings> | null): { set: Settings; ai: number; unrated?: boolean } =>
  r.at === 'quickAi' ? { set: { ...set, aiGame: r.game, aiRace: 1, callAll: true }, ai: set.tier === RIVAL ? 2 : set.tier, unrated: true }
    : { set: { ...set, ...intro }, ai: r.at === 'ai' ? intro?.tier ?? set.tier : -1 };
