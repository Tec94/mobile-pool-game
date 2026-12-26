// The Workshop's Shelf in the app (docs/workshop-release-2.md): where it shows, the calls to /api/table* (site/worker.js),
// the words for every answer, and what a tap on "Post to the Shelf" asks first. Pure, with fetch passed in (src/ui/useShelf.ts
// gives the real one). No call throws.
import { cardLine } from '../workshop/build.ts';
import { codeOf, playable, readCode, type Table } from '../workshop/format.ts';
import { isName, type Name } from '../workshop/names.ts';
import type { Own } from '../workshop/save.ts';
import type { Band } from './age.ts';
import { ageStep, type Api, type Local } from './profile.ts';
import { TERMS } from './protocol.ts';

// The one switch: the Shelf shows in the web game, and in the phone apps once PHONES is true. Jack turns it on, after the
// store forms (docs/workshop-release-2.md, "Order of going live"). os = the platform: each function here asks the switch itself.
const PHONES = false;
export const shelfOn = (os: string) => os === 'web' || PHONES;
export type Tab = 'Yours' | 'Shelf' | 'Waiting';
export const tabsOf = (os: string, band: Band | null, staff: boolean): Tab[] => (!shelfOn(os) || band === 'under13' ? ['Yours'] : staff ? ['Yours', 'Shelf', 'Waiting'] : ['Yours', 'Shelf']);
// The Share sheet's place for the Shelf: the key to post, the phone apps' line while the switch is off, or nothing.
export const postLine = (os: string, band: Band | null, full: boolean) => (band === 'under13' ? null : shelfOn(os) ? 'post' : full ? 'phone' : null);

export const SAY = {
  posted: 'Posted. We look at every table before it shows.', unsaved: 'Posted, but this device could not save that.', proof: 'Our server could not clear this table with your solution. Update the game and prove it again.',
  same: 'This table is on the Shelf already.', removed: 'This table was removed from the Shelf.', full: '12 tables on the Shelf is the most.', day: '5 tables a day is the most.',
  locked: 'Posting needs the full game on this account.', signin: 'Bought it on your phone? Sign in here with the same account.', ask: 'Questions: support@runout.win',
  young: 'The Shelf is for players of 13 and older. You can still build tables and swap codes.', banned: 'You cannot use the Shelf. To appeal, write to support@runout.win.',
  loading: 'Loading the Shelf.', gone: 'The Shelf is not here right now. Your tables and codes still work.', empty: 'No tables yet.', copied: 'Link copied.', off: 'This table is not on the Shelf.', sure: 'Tap again to take off', look: 'Tap a table to look at it.',
  told: 'Reported. Thank you.', blocked: 'Blocked. Their tables are gone for you.', failed: 'Could not post. Try again.',
  phone: 'To post this table, copy its code and open it at runout.win/play. Sign in there first.', plays: 'Our server plays your solution. Then we look at the table before it shows.',
  rules: 'Tables are public, with your player name. No rude or hateful shapes. We remove tables and makers that break this.',
};

// A table of the Shelf: by and pid = its maker (a link opened with no profile has none); state and flag = in Waiting only.
export interface Shown { id: string; code: string; table: Table; name: Name; par: number; by?: string; pid?: string; state?: number; flag?: number }
export type After = [t: number, id: string];
export interface Mine { rows: { id: string; state: number; flag: number; code: string | null }[]; pid: string; staff: boolean }
export const isMine = (m: Mine | No | undefined): m is Mine => !!m && typeof m === 'object';
type No = 'profile' | 'banned' | null; // profile = the first steps (or the sign-in after a merge) come first; null = the Shelf is not here right now

const shown = (r: any): Shown[] => {
  const table = typeof r?.code === 'string' && typeof r.id === 'string' ? readCode(r.code) : null, name = [r?.a, r?.b];
  return !table || !playable(table) || !isName(name) ? [] : [{ id: r.id, code: r.code, table, name, par: r.par, ...typeof r.by === 'string' && { by: r.by }, ...typeof r.pid === 'string' && { pid: r.pid }, ...r.state !== undefined && { state: r.state, flag: r.flag }}];
};
// Switched off, nothing here asks the server anything.
export function shelfCalls(api: Api, os: string) {
  const ask = async (path: string, body: object): Promise<{ status: number; b: any }> => {
    if (!shelfOn(os)) return { status: 0, b: null };
    const stop = new AbortController(), late = setTimeout(() => stop.abort(), 15000); // a hung call must not hold the screen
    try {
      const r = await api.fetch(`${api.base}/api/${path}`, { method: 'POST', headers: { 'content-type': 'application/json' }, signal: stop.signal, body: JSON.stringify(body) });
      return { status: r.status, b: await r.json() };
    } catch { return { status: 0, b: null }; } finally { clearTimeout(late); }
  };
  const no = ({ status, b }: { status: number; b: any }): No => (status === 410 || status === 403 && (b?.error === 'profile' || b?.error === 'age') ? 'profile' : status === 403 && b?.error === 'banned' ? 'banned' : null);
  // none = the table is not there any more, or not in that state; null = no answer.
  const yes = async (path: string, body: object) => { const { status, b } = await ask(path, body); return status === 200 && b?.ok === true ? true : b?.error === 'none' || b?.error === 'gone' ? 'none' : null; };
  return {
    // Waiting (rows with a state): what waits first, then what was reported on the Shelf.
    list: async (id: string, tab: 'shelf' | 'waiting', after?: After): Promise<{ rows: Shown[]; next?: After } | No> => { const r = await ask('tables', { id, tab, after }); return r.status === 200 && Array.isArray(r.b?.rows) ? { rows: r.b.rows.flatMap(shown).sort((x: Shown, y: Shown) => (x.state ?? 0) - (y.state ?? 0)), ...r.b.next && { next: r.b.next } } : no(r); },
    mine: async (id: string): Promise<Mine | No> => { const r = await ask('tables', { id, tab: 'mine' }); return r.status === 200 && Array.isArray(r.b?.rows) ? { rows: r.b.rows.filter((o: any) => typeof o?.id === 'string' && [0, 1, 2].includes(o.state)), pid: r.b.pid, staff: r.b.staff === true } : no(r); },
    // t = an id, or new. id = the account, only once it has a profile; one that was merged or deleted opens the link as a visitor.
    one: async (t: string, id?: string): Promise<Shown | 'none' | null> => { let r = await ask('table', { t, id }); if (r.status === 410) r = await ask('table', { t }); return r.status === 404 && r.b?.error === 'none' ? 'none' : r.status === 200 ? shown(r.b)[0] ?? null : null; },
    // rules = the server's number of the Shelf rules, not the one sent: the card shows again.
    post: async (id: string, { code, name: [a, b], rules }: { code: string; name: Name; rules: number }, signed: boolean): Promise<{ id: string } | { rules: number } | { say: string }> => {
      const { status, b: r } = await ask('table/post', { id, code, a, b, rules }), e = r?.error;
      if (status === 200 && typeof r?.id === 'string') return { id: r.id };
      if (e === 'rules' && typeof r.rules === 'number') return { rules: r.rules };
      return { say: e === 'locked' ? `${SAY.locked} ${signed ? SAY.ask : SAY.signin}` : e === 'age' ? SAY.young : ['proof', 'same', 'removed', 'full', 'day', 'banned'].includes(e) ? SAY[e as 'proof'] : SAY.failed };
    },
    report: (t: string, id?: string) => yes('table/report', { t, id }),
    remove: (id: string, t: string) => yes('table/remove', { id, t }),
    judge: (id: string, t: string, keep: boolean) => yes('table/judge', { id, t, keep }),
  };
}

// What the Shelf tab asks of this device before the list: the first steps of a profile, or its age step alone.
export const first = (local: Local, os: string) => (local.terms !== TERMS ? 'profile' : ageStep(local.band, os === 'web') ? 'age' : null);
// What a post still needs, one thing at a time. mine = the server's answer on the player's own tables (undefined: not asked
// yet), which knows of a ban, so a banned player never sees the paywall. rules = the number of the Shelf rules agreed to, 0 = none.
export function need({ local, os, mine, full, rules }: { local: Local; os: string; mine: Mine | No | undefined; full: boolean; rules: number }) {
  if (local.band === 'under13') return 'young';
  if (first(local, os) || mine === 'profile') return 'steps';
  return mine === undefined ? 'mine' : mine === null ? 'gone' : mine === 'banned' ? 'banned' : !full ? 'wall' : !rules ? 'rules' : 'send';
}

const CAP = 100; // rows of mine at the most (worker.js OWN): a full answer may leave some out
const bare = (t: Table) => codeOf({ ...t, proof: [] }); // what makes two tables the same one to the server
// The player's own cards after the server's answer, each with its state on the Shelf: one the server does not name, or that was
// changed since, is off it. A proven card whose post this device did not learn of finds its id by its table. The same list = nothing changed.
export function follow(list: Own[], rows: Mine['rows']) {
  const all = rows.map(r => { const t = typeof r.code === 'string' && readCode(r.code); return { ...r, is: t && bare(t) }; }), held = new Set(list.map(o => o.shelf));
  const now = list.map((o): Own => {
    const is = bare(o.t), r = all.find(r => (o.shelf ? r.id === o.shelf && (!r.is || r.is === is) : r.is === is && r.state < 2 && o.t.proof.length && !held.has(r.id)));
    if (!r) return o.shelf && (rows.length < CAP || rows.some(r => r.id === o.shelf)) ? { t: o.t, name: o.name } : o;
    held.add(r.id); return r.id === o.shelf && r.state === o.state ? o : { ...o, shelf: r.id, state: r.state };
  });
  return now.some((o, i) => o !== list[i]) ? now : list;
}
// An own card as the player sees it: while the switch is off, one that was posted is a plain table (the file keeps its id).
export const seen = (o: Own, os: string): Own => (o.shelf && !shelfOn(os) ? { t: o.t, name: o.name } : o);
// The line of an own card: the last state the server gave, and a wait straight after the post.
export const cardOf = (o: Own) => (o.shelf ? ['Waiting for a look', 'On the Shelf', 'Removed'][o.state ?? 0] : cardLine(o.t));

// The table a link opened the web game with (runout.win/t/<id> leads to ?t=<id>): its id, new, '' = no such link or a phone app, none = a bad id.
export const linkOf = (os: string, search?: string) => { const t = os === 'web' && new URLSearchParams(search).get('t'); return !t ? '' : t === 'new' ? t : /^[0-9A-HJKMNP-TV-Z]{12}$/i.test(t) ? t.toUpperCase() : 'none'; };
export const dropLink = (href: string) => { const u = new URL(href); u.searchParams.delete('t'); return u.href; };
