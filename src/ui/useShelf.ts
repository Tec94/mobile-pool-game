// The Shelf on this device: src/online/shelf.ts given the real files, fetch, account and switch, for the Workshop's screens.
import { setStringAsync } from 'expo-clipboard';
import { useEffect, useReducer, useRef, useState } from 'react';
import { Platform } from 'react-native';
import { BASE, cloud, unlock } from '../account/device';
import { blockCall, loadLocal } from '../online/device';
import { type After, first, isMine, type Mine, need, postLine, SAY, shelfCalls, shelfOn, type Shown, type Tab, tabsOf } from '../online/shelf';
import { codeOf } from '../workshop/format';
import { keepMore, keptOf, type Own } from '../workshop/save';

const OS = Platform.OS, me = () => cloud.account().id;
const calls = shelfCalls({ fetch: (url, init) => fetch(url, init), base: BASE }, OS); // a wrapper: see online/device.ts
type No = Exclude<Awaited<ReturnType<typeof calls.mine>>, Mine>;

// The server's last answer on the player's own tables, with their public id and whether they are staff. undefined = not asked on this account.
let asked: { id: string; mine: Mine | No } | undefined;
export const mineOf = () => (asked?.id === me() ? asked.mine : undefined);
// A call that got no answer leaves the one before. With no profile, or the switch off, there is nobody to ask for.
export async function askMine() { if (!profiled()) return null; const id = me(), mine = await calls.mine(id); if (mine || !mineOf()) asked = { id, mine }; return mine; }
export const askAgain = () => { if (!isMine(mineOf())) asked = undefined; }; // a refusal or no answer is asked again
export const own = (pid?: string) => { const m = mineOf(); return !!pid && isMine(m) && m.pid === pid; };

export const firstOf = () => first(loadLocal(), OS);
export const profiled = () => shelfOn(OS) && !firstOf() && loadLocal().band !== 'under13'; // an online profile of 13 or older, as far as this device knows
const tabs = () => { const m = mineOf(); return tabsOf(OS, loadLocal().band, isMine(m) && m.staff); };
export const post = {
  line: () => postLine(OS, loadLocal().band, unlock.full()),
  need: (rules: number) => need({ local: loadLocal(), os: OS, mine: mineOf(), full: unlock.full(), rules }),
  send: (o: Own, rules: number) => calls.post(me(), { code: codeOf(o.t), name: o.name, rules }, !!cloud.account().login),
};
export const oneTable = (t: string) => calls.one(t, profiled() ? me() : undefined);
export const reportTable = (t: string) => calls.report(t, profiled() ? me() : undefined);
export const takeOff = (t: string) => calls.remove(me(), t);
export const block = async (pid: string) => typeof await blockCall(pid) !== 'string'; // the block of Friends
export const copyLink = (id: string, say: (text: string) => void) => { const no = () => say('The link could not be copied.'); setStringAsync(`https://runout.win/t/${id}`).then(ok => (ok ? say(SAY.copied) : no()), no); };

// What the Workshop opens with after a post: a line to say, and the own table it picks (its place in the list).
export const landing: { say: string; at: number } = { say: '', at: -1 };

// The Workshop's tabs: it opens on the one used last, after a post on the player's own. told = the server spoke on who the player
// is, so Waiting may be there now: it opens if it was the last one and the player picked no tab since.
export function useTab() {
  const last = () => tabs().find(t => t === keptOf().tab), picked = useRef(landing.at >= 0), [at, setAt] = useState<Tab>(() => (!picked.current && last()) || 'Yours'), [, draw] = useReducer((n: number) => n + 1, 0);
  return { all: tabs(), at, to: (t: Tab) => { picked.current = true; if (t !== at) letGo(); keepMore({ tab: t }); setAt(t); }, told: () => { const t = last(); if (t && !picked.current) setAt(t); draw(); } }; // the open tab keeps its list: its screen is not built again, so nothing would load it; a tab that could not be kept is no progress: Yours opens next time
}

// The tables of the Shelf or of Waiting, 12 at a time. The pages loaded are kept while a table of them is played; again() starts over.
let held: { key: string; rows: Shown[]; next?: After; at: number } | undefined; // at = the picked one, -1 = none
let up = 0; // the screens that show it
export const letGo = () => { held = undefined; };
export function useTables(tab: 'shelf' | 'waiting') {
  const key = `${me()} ${tab}`, [, draw] = useReducer((n: number) => n + 1, 0), [no, setNo] = useState<No | undefined>(undefined), on = useRef(true), busy = useRef(false), judging = useRef(false), first = tab === 'waiting' ? -1 : 0; // the staff pick every table they judge by hand
  const now = held?.key === key ? held : undefined;
  const more = async () => {
    if (busy.current || (held?.key === key && !held.next)) return;
    busy.current = true; setNo(undefined);
    const r = await calls.list(me(), tab, held?.key === key ? held.next : undefined); busy.current = false;
    if (!on.current) return;
    if (r && typeof r === 'object') { held = { key, rows: [...(held?.key === key ? held.rows : []), ...r.rows], next: r.next, at: held?.key === key ? held.at : first }; draw(); } else setNo(r);
  };
  useEffect(() => { on.current = true; up++; if (!now) more(); return () => { on.current = false; up--; }; }, []);
  // The tables to leave the list at once: a reported or a judged one, or all of a blocked maker. The picked
  // one stays picked. An answer to a screen that was left changes no list another screen shows: a card would move under a finger.
  const drop = (gone: (r: Shown) => boolean) => {
    if (held?.key !== key || !on.current && up) return;
    const rows = held.rows.filter(r => !gone(r)), at = rows.indexOf(held.rows[held.at]); held = { ...held, rows, at: at < 0 && !first ? Math.max(0, Math.min(held.at, rows.length - 1)) : at }; draw();
  };
  const pick = (at: number) => { if (held && now) held = { ...held, at: Math.max(first, held.rows.indexOf(now.rows[at])) }; draw(); }; // the table drawn there, if the list changed since
  const again = () => { letGo(); more(); draw(); };
  // The verdict of the staff on the picked table, and the words for it. The server gives 50 at the most: after the last one here it is asked again.
  const rule = async (keep: boolean) => {
    const r = now?.rows[now.at], id = r?.id; if (!id || held?.rows[held.at] !== r || judging.current) return ''; // the table on the panel
    judging.current = true; const ok = await calls.judge(me(), id, keep); judging.current = false;
    if (ok === true) drop(r => r.id === id); if (on.current && !(ok === true && held?.rows.length)) again(); // not once the staff left the tab
    return ok === 'none' ? '' : !ok ? SAY.gone : keep ? 'Kept.' : 'Removed.';
  };
  return { rows: now?.rows, next: !!now?.next, at: now?.at ?? first, pick, no, more, drop, rule, again };
}
