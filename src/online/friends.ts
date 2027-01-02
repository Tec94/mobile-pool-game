// The Friends screen's logic (src/ui/screens/Friends.tsx): the friend code read from what the player typed or pasted, or
// from the link that opened the app, and the calls to /api/friends and /api/friend (site/worker.js). Pure, with fetch
// passed in (device.ts gives the real one). Every failure is a sentence for the player, never a throw.
import { type Api, OFFLINE, SAY } from './profile.ts';
import { type CupMake, type CupView, isCupView, type Stats } from './protocol.ts';

export const CODE = /^[0-9A-HJKMNP-TV-Z]{8}$/; // Crockford base32, as the Worker makes it
// A code typed in any case with spaces or dashes, or the one in a runout.win/f/<code> or /play/?f=<code> link anywhere in
// the text (a whole pasted message). O is read as 0, I and L as 1 (Crockford): the letters a code never has.
export function codeOf(text: string): string | null {
  const link = /runout\.win\/(?:f\/([0-9a-z]+)|play\/?\?(?:[^#\s]*&)?f=([0-9a-z]+))/i.exec(text);
  const c = (link ? link[1] ?? link[2] : text.replace(/[\s-]/g, '')).toUpperCase().replace(/O/g, '0').replace(/[IL]/g, '1'); // any other link has a / or : left in it: no code
  return CODE.test(c) ? c : null;
}
// The web address without the code once it is taken, so a reload does not open Friends with it again.
export function dropCode(href: string) { const u = new URL(href); u.searchParams.delete('f'); return u.href; }

// pid = the public id; name = the name shown to others; online = seen in the last 2 minutes.
export interface Friend { pid: string; name: string; online: boolean }
export type Act = { add: string } | { remove: string } | { block: string };
const WHY: Record<string, string> = { none: 'No player has that code.', self: 'That is your own code.', full: 'A list holds 200 friends.' };
const isList = (b: any): b is { friends: Friend[] } => Array.isArray(b?.friends)
  && b.friends.every((f: any) => typeof f?.pid === 'string' && typeof f.name === 'string' && typeof f.online === 'boolean');
// POST body to path: the answer as `ok` reads it when it is a 200, else what to tell the player (why, by the error).
async function post<T>(api: Api, path: string, body: object, ok: (b: any) => T | null, why: Record<string, string>): Promise<T | string> {
  const stop = new AbortController(), late = setTimeout(() => stop.abort(), 15000); // a hung call must not hold the screen
  try {
    const r = await api.fetch(`${api.base}${path}`, { method: 'POST', headers: { 'content-type': 'application/json' }, signal: stop.signal, body: JSON.stringify(body) });
    const b = await r.json();
    if (r.status === 200) return ok(b) ?? OFFLINE;
    return Object.hasOwn(why, b?.error) ? why[b.error] : r.status === 429 ? SAY.slow : b?.error === 'terms' ? SAY.terms : OFFLINE;
  } catch { return OFFLINE; } finally { clearTimeout(late); }
}
// The list, after the change when act is given. A string = what to tell the player.
export const friends = (api: Api, id: string, act?: Act) => post(api, act ? '/api/friend' : '/api/friends', { id, ...act }, b => (isList(b) ? b.friends : null), WHY);

// Invites to a live match (#249). race = frames to win (best of 2 x race - 1); callAll = call every shot, not only the 8;
// stats = both on the House Cue, or each on their own cue (#253, protocol.ts statsFor); async = turn by turn (#254): each
// player has a day for each turn, and is pushed when it is theirs.
export interface Rules { game: 8 | 9; race: 1 | 2 | 3; callAll: boolean; stats: Stats; async?: boolean }
export interface Invite extends Rules { match: string; from: { pid: string; name: string } }
const isInvites = (b: any): b is { invites: Invite[] } => Array.isArray(b?.invites) && b.invites.every((i: any) => typeof i?.match === 'string' && typeof i.from?.pid === 'string'
  && typeof i.from.name === 'string' && [8, 9].includes(i.game) && [1, 2, 3].includes(i.race) && typeof i.callAll === 'boolean' && ['equal', 'own'].includes(i.stats)
  && [undefined, true, false].includes(i.async));
// banned (#260): the account was banned from online play (site/worker.js banned); the match server says the same.
const BANNED = 'This account cannot play online. To appeal, write to support@runout.win.';
const GONE: Record<string, string> = { none: 'That invite is gone.', banned: BANNED };
// The open invites to the player, after turning down (or taking back) the one with code `decline`.
export const invites = (api: Api, id: string, decline?: string) => post(api, decline ? '/api/invite' : '/api/invites', decline ? { id, decline } : { id }, b => (isInvites(b) ? b.invites : null), GONE);
// Invite a friend (pid) with these rules, or accept an invite (its code): the code of the match to join. An accept with no
// answer is sent once more: when the first one came through the server has no open invite now, and the match is on.
export const invite = async (api: Api, id: string, act: ({ to: string } & Rules) | { accept: string }) => {
  const send = () => post(api, '/api/invite', { id, ...act }, b => (typeof b?.match === 'string' && CODE.test(b.match) ? b.match as string : null),
    'to' in act ? { none: 'Only a friend can be invited.', banned: BANNED } : GONE), said = await send();
  if (said !== OFFLINE || 'to' in act) return said;
  const again = await send();
  return again === GONE.none ? act.accept : again;
};

// A running turn-by-turn game (#254, POST /api/games): the friend, the rules, mine = it is the player's turn, left = the ms
// that turn has (null: not started yet, so the host breaks).
export interface Game extends Rules { match: string; with: { pid: string; name: string }; mine: boolean; left: number | null }
const isGames = (b: any): b is { games: Game[] } => Array.isArray(b?.games) && b.games.every((g: any) => typeof g?.match === 'string' && typeof g.with?.pid === 'string'
  && typeof g.with.name === 'string' && [8, 9].includes(g.game) && [1, 2, 3].includes(g.race) && typeof g.callAll === 'boolean' && typeof g.mine === 'boolean'
  && (g.left === null || Number.isFinite(g.left)));
export const games = (api: Api, id: string) => post(api, '/api/games', { id }, b => (isGames(b) ? b.games : null), {});
// This device's Expo push token for the player: true once kept.
export const push = (api: Api, id: string, token: string, platform: 'ios' | 'android') => post(api, '/api/push', { id, token, platform }, b => (b?.ok === true ? true : null), {});
// Report a player (#252) by public id: true, a second report of the same player too, or what to tell the player.
export const report = (api: Api, id: string, pid: string) => post(api, '/api/report', { id, pid }, b => (b?.ok === true ? true : null), {});

// Friend cups (#262, POST /api/cups and /api/cup): the player's cups, after the change when act is given. make answers
// its new cup's code as made.
export type CupAct = { make: CupMake } | { accept: string } | { decline: string } | { start: string } | { leave: string };
const CUP_WHY: Record<string, string> = { banned: BANNED, none: 'That cup is gone.', few: 'A cup needs 4 players in.', retry: 'Someone just joined or left. Try again.', self: 'That is you.' };
const isCups = (b: any): b is { cups: CupView[]; cup?: string } => Array.isArray(b?.cups) && b.cups.every(isCupView) && (b.cup === undefined || CODE.test(b.cup));
export const cups = (api: Api, id: string, act?: CupAct) => post(api, act ? '/api/cup' : '/api/cups', { id, ...act }, b => (isCups(b) ? b : null),
  act && 'make' in act ? { ...CUP_WHY, none: 'Only your friends can be in your cup.' } : CUP_WHY);
