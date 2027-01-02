// The iPhone app's play counts (POST /api/e as name ios, site/worker.js events): how many players open the game, start a
// match against the AI, see a paywall and buy, and on which day after their first. No id goes with them: the phone keeps
// its first day and the steps it sent today (counts.json, per device), and sends each step once a day with v = the days
// since the first day. So the rows of one k and v are players, and load with v 1 over load with v 0 is who came back the next day.
// Count by v, not by the row's date: steps held until the answer all get the date they were sent.
// v null = a player from before the counts: never counted as a new one.
// Asked first (src/ui/CountsCard.tsx): App Review 5.1.1(ii) wants consent for usage data, anonymous too, and a way back
// (Settings > Account). A new player's first match starts before Home asks: until the answer the steps are held on the phone
// (held), then a yes sends them and a no deletes them. Pure, with the file, the clock and the post passed in (device.ts), so the rules have tests.
import { daysBetween, isDay } from '../daily/daily.ts';

// Off until runout.win/privacy and the App Store label describe the counts, the held steps too, and are live (counts.test.mjs holds the texts to it).
export const LIVE: boolean = false;
export const COUNTED = ['load', 'match', 'paywall', 'bought'] as const; // bought: RevenueCat's paywall tells only the end of a purchase, so no buy
type Counted = typeof COUNTED[number];
type Row = [string, string, number | null];
interface Counts { ok?: boolean; first: string | null; day: string; sent: string[]; held: Row[] } // ok absent = not asked yet; sent = today's steps, sent or held
export interface Io { on: boolean; load: () => string | null | undefined; save: (o: object) => boolean; drop: () => void; post: (body: string) => Promise<boolean>; today: () => string }

const read = (t: string): Counts => {
  let o: any = null; try { o = JSON.parse(t); } catch {}
  return { ...(typeof o?.ok === 'boolean' && { ok: o.ok }), first: isDay(o?.first) ? o.first : null, day: isDay(o?.day) ? o.day : '', sent: Array.isArray(o?.sent) ? o.sent : [], held: Array.isArray(o?.held) ? o.held.slice(0, 20) : [] };
};

export function counter(io: Io) {
  let c: Counts | undefined, q: Row[] = [];
  const keep = (n: Counts) => { c = n; return io.save(n); };
  // shortcut: steps with no answer from the server wait in memory only, so a player offline until the app closes is not counted that day.
  const flush = () => {
    const to = q; // a no starts a new list: a post that fails after it has nowhere to come back to
    while (q.length) { const e = q.splice(0, 5); io.post(JSON.stringify({ e })).then(ok => { if (!ok) to.push(...e); }); }
  };
  const step = (k: string) => {
    if (!c || c.ok === false || !COUNTED.includes(k as Counted)) return;
    const day = io.today(), sent = c.day === day ? c.sent : [];
    if (!sent.includes(k)) {
      const d = c.first === null ? -1 : daysBetween(c.first, day), row: Row = ['ios', k, d < 0 || c.day > day ? null : d]; // a clock set back: not a new player again
      if (c.ok) q.push(row);
      keep({ ...c, day, sent: [...sent, k], held: c.ok ? [] : [...c.held, row].slice(0, 20) }); // the first 20: the first days say the most
    }
    flush();
  };
  return {
    step,
    // At launch, before any play. fresh = this install never ran before; it matters only while there is no file.
    boot: (fresh: boolean) => {
      if (!io.on || c) return;
      const t = io.load(); if (t) c = read(t); else keep({ first: fresh && t === null ? io.today() : null, day: '', sent: [], held: [] });
    },
    asks: () => !!c && c.ok === undefined,
    sends: () => c?.ok === true,
    on: io.on,
    answer: (ok: boolean) => {
      if (!c) return;
      if (ok) q.push(...c.held); else q = [];
      io.drop(); // first: a save keeps the file before it as a backup, with the held steps and the old answer. Not saved after it = asked again at the next launch
      keep({ ...c, ok, held: [], sent: c.ok === undefined && !ok ? [] : c.sent });
      step('load');
    },
  };
}
