// The Online screen's logic (src/ui/screens/Online.tsx): the first-run steps, what the device keeps, and the calls to
// /api/profile (site/worker.js). Pure, with fetch passed in (src/online/device.ts gives the real one), so profile.test.mjs
// runs it. Every failure is a sentence for the player and a retry, never a throw.
import { TERMS, type Me } from './protocol.ts';
import { BANDS, type Band } from './age.ts';
import { MOVED } from '../account/signin.ts';

// On the device (online.json, never synced): the terms version accepted and the age band: the store's, read once, or
// the birth year's when the store says unknown (declined, failed, an iOS before 26, Play signals not shared).
export interface Local { terms: number; band: Band | null }
// terms: asked on the device; age: the store asked (a phone); year: the birth year asked (the web, or the store could not
// say); join: the server makes or reads the profile; name: the name pick; hub: done.
type Step = 'terms' | 'age' | 'year' | 'join' | 'name' | 'hub';
// The server's band wins (another device may have read a younger one): under 13 never picks a name. web = no store.
export const step = (local: Local, me: Me | null, web = false): Step =>
  local.terms !== TERMS ? 'terms' : ageStep(local.band, web) ?? (!me ? 'join' : !me.named && me.band !== 'under13' ? 'name' : 'hub');
// The age steps alone (sign-in asks them too, src/ui/screens/SignIn.tsx): the store once, then the year; null = known.
export const ageStep = (band: Band | null, web = false): 'age' | 'year' | null => (!band ? (web ? 'year' : 'age') : band === 'unknown' ? 'year' : null);
// loadJson's answer: a damaged or missing file asks again (nothing in it is progress).
export const readLocal = (o: any): Local => ({ terms: Number.isInteger(o?.terms) ? o.terms : 0, band: BANDS.includes(o?.band) ? o.band : null });

export interface Api { fetch: (url: string, init: { method: string; headers: Record<string, string>; body: string; signal: AbortSignal }) => Promise<{ status: number; json(): Promise<any> }>; base: string }
export const OFFLINE = 'No connection. Try again.';
export const DELETED = 'Your online account was deleted.'; // 410 deleted (#259): the screen asks the terms again
export const SAY: Record<string, string> = { slow: 'Too many tries. Wait a minute.', terms: 'The terms changed. Update Runout to play online.', age: 'Names are off for players under 13.' };
const isMe = (b: any): b is Me => typeof b?.pid === 'string' && typeof b.code === 'string' && typeof b.name === 'string' && BANDS.includes(b.band) && typeof b.named === 'boolean';
// The profile, made on the first call (it accepts the terms) and read after; name = the picked name to store. A string
// = what to tell the player: the filter's reason for a name, else why to wait or try again. again = the player just agreed
// to the terms on a deleted account (#259): it is made again.
export async function join(api: Api, id: string, local: Local, name?: string, again = false): Promise<Me | string> {
  const stop = new AbortController(), late = setTimeout(() => stop.abort(), 15000); // a hung call must not hold the screen
  try {
    const r = await api.fetch(`${api.base}/api/profile`, { method: 'POST', headers: { 'content-type': 'application/json' }, signal: stop.signal,
      body: JSON.stringify({ id, terms: local.terms, band: local.band, name, ...(again && { again }) }) }); // an undefined name is left out
    const b = await r.json();
    if (r.status === 200) return isMe(b) ? b : OFFLINE;
    if (b?.error === 'name' && typeof b.reason === 'string') return b.reason;
    return r.status === 410 ? (b?.error === 'deleted' ? DELETED : MOVED) : r.status === 429 ? SAY.slow : b?.error === 'terms' || b?.error === 'age' ? SAY[b.error] : OFFLINE;
  } catch { return OFFLINE; } finally { clearTimeout(late); }
}
