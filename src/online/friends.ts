// The Friends screen's logic (src/ui/screens/Friends.tsx): the friend code read from what the player typed or pasted, or
// from the link that opened the app, and the calls to /api/friends and /api/friend (site/worker.js). Pure, with fetch
// passed in (device.ts gives the real one). Every failure is a sentence for the player, never a throw.
import { type Api, OFFLINE, SAY } from './profile.ts';

const CODE = /^[0-9A-HJKMNP-TV-Z]{8}$/; // Crockford base32, as the Worker makes it
// A code typed in any case with spaces or dashes, or the one in a runout.win/f/<code> or /play/?f=<code> link anywhere in
// the text (a whole pasted message). O is read as 0, I and L as 1 (Crockford): the letters a code never has.
export function codeOf(text: string): string | null {
  const link = /runout\.win\/(?:f\/([0-9a-z]+)|play\/?\?(?:[^#\s]*&)?f=([0-9a-z]+))/i.exec(text);
  const c = (link ? link[1] ?? link[2] : text.replace(/[\s-]/g, '')).toUpperCase().replace(/O/g, '0').replace(/[IL]/g, '1'); // any other link has a / or : left in it: no code
  return CODE.test(c) ? c : null;
}
export const linkOf = (code: string) => `https://runout.win/f/${code}`;

// pid = the public id; name = the name shown to others; online = seen in the last 2 minutes.
export interface Friend { pid: string; name: string; online: boolean }
export type Act = { add: string } | { remove: string } | { block: string };
const WHY: Record<string, string> = { none: 'No player has that code.', self: 'That is your own code.', full: 'A list holds 200 friends.' };
const isList = (b: any): b is { friends: Friend[] } => Array.isArray(b?.friends)
  && b.friends.every((f: any) => typeof f?.pid === 'string' && typeof f.name === 'string' && typeof f.online === 'boolean');
// The list, after the change when act is given. A string = what to tell the player.
export async function friends(api: Api, id: string, act?: Act): Promise<Friend[] | string> {
  const stop = new AbortController(), late = setTimeout(() => stop.abort(), 15000); // a hung call must not hold the screen
  try {
    const r = await api.fetch(`${api.base}/api/${act ? 'friend' : 'friends'}`, { method: 'POST', headers: { 'content-type': 'application/json' }, signal: stop.signal,
      body: JSON.stringify({ id, ...act }) });
    const b = await r.json();
    if (r.status === 200) return isList(b) ? b.friends : OFFLINE;
    return Object.hasOwn(WHY, b?.error) ? WHY[b.error] : r.status === 429 ? SAY.slow : b?.error === 'terms' ? SAY.terms : OFFLINE;
  } catch { return OFFLINE; } finally { clearTimeout(late); }
}
