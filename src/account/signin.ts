// Optional sign-in (#258, v2 online spec "Accounts"): Apple, Google or an emailed 6-digit code, checked by the server
// (site/worker.js /api/code, /api/signin), which answers the id the login belongs to. Pure like account.ts, with the files,
// the server and the adopt passed in (src/account/sync.ts gives the real ones), so signin.test.mjs runs it.
import { clean, fail, type Fail, type Found, type Io, load, readBundle, xpOf } from './account.ts';
import type { Band } from '../online/age.ts';

// band = this device's age group (online.json, asked on the sign-in screen when Online never asked it): the server checks
// 13 and over with it when the id has no Online band of its own.
// code (Apple only) = its authorization code, which the server swaps for a token to revoke at deletion (#259).
export type Proof = ({ provider: 'apple'; token: string; code?: string } | { provider: 'google'; token: string } | { provider: 'email'; email: string; code: string }) & { band?: Band | null };
export interface Choose { mine: number; theirs: number } // both XP totals: this device's and the login's
export const MOVED = 'This progress moved to your signed-in account. Sign in to keep it.';
// The same for a device under 13, which cannot sign in: a code or the recovery key in Settings > Account links it back.
export const MOVED_YOUNG = 'This progress moved to another account. To get it here, enter a code from your other device in Settings > Account.';

export async function sendCode(email: string, io: Pick<Io, 'api'>): Promise<true | Fail> {
  const r = await io.api('/api/code', { email: email.trim() });
  return r?.status === 200 ? true : r?.status === 400 ? 'email' : r?.status === 429 ? (r.body?.error === 'later' ? 'later' : 'slow') : 'offline';
}

// The proof to the server. The login's id another id holds (this device's dropped id too) asks which progress to keep (409):
// unasked when this device has no XP (the login's), else Choose for the screen, which calls again with keep. On this id:
// signed in, nothing moves, and sync goes on (src/account/sync.ts pushes next), so the login's id holds this save when a new
// device signs in. On the login's id, this device takes it whole (adopt through take, as a link does). true = signed in.
export async function signIn(proof: Proof, io: Io, take: (f: Found) => boolean, keep?: 'login' | 'device'): Promise<true | Choose | Fail> {
  const a = io.acc(), r = await io.api('/api/signin', { id: a.id, ...proof, keep });
  if (r?.status === 409 && r.body?.error === 'choose' && !keep) {
    const mine = xpOf(readBundle(io.load).data.profile), theirs = xpOf(JSON.stringify({ xp: r.body.theirs }));
    return mine > 0 ? { mine, theirs } : signIn(proof, io, take, 'login');
  }
  const id = clean(r?.body?.id, 26);
  if (r?.status !== 200 || !id) return r?.status === 401 ? (r.body?.error === 'code' ? 'code' : 'token') : r?.status === 403 ? (r.body?.error === 'online' ? 'online' : 'age')
    : r?.status === 409 && r.body?.error === 'retry' ? 'retry' : fail(r); // retry: another sign-in changed the logins first
  if (id === a.id) { // dirty when sync was off: the whole save goes up, not only what changes next
    const { merged, ...rest } = io.acc();
    return io.keep({ ...rest, login: proof.provider, sync: true, dirty: rest.dirty || !rest.sync }) || 'offline';
  }
  // Another id: the server has dropped this one (now, or at a sign-in elsewhere). Kept as merged first, so until the take
  // below succeeds the screens ask to sign in again rather than say "Signed in" on a dropped id (take's adopt clears it).
  if (!io.acc().merged && !io.keep({ ...io.acc(), merged: true, sync: false })) return 'offline';
  // The server moved the unlock to the kept id if only this one had it (theirs = true). A login whose id never stored a
  // save: an empty one, so nothing of this device is paid into it.
  const f = await load(id, io, 'key', true), here = readBundle(io.load).data;
  if (typeof f === 'string' && f !== 'key') return f;
  const there = f === 'key' ? { id, rev: 0, data: { profile: null, scenarios: null, daily: null, learn: null, tournament: null, stash: null }, mine: xpOf(here.profile), theirs: 0 } : f;
  // Keep this device's: the login's id with this device's files (adopt writes nothing), dirty, so its push replaces that save.
  const own = keep === 'device';
  if (!take(own ? { ...there, data: here } : there)) return 'offline';
  const { merged, ...rest } = io.acc();
  return io.keep({ ...rest, login: proof.provider, ...(own && { dirty: true }) }) || 'offline';
}
