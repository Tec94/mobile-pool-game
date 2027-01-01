// The iPhone app's play counts (POST /api/e as name ios, site/worker.js events): how many players open the game, start a
// match against the AI, see a paywall and buy, and on which day after their first. No id goes with them: the phone keeps
// its first day and the steps it sent today (counts.json, per device), and sends each step once a day with v = the days
// since the first day. So a day's rows are players, and load with v 1 over load with v 0 is who came back the next day.
// v null = a player from before the counts: never counted as a new one.
// Asked first (src/ui/CountsCard.tsx): App Review 5.1.1(ii) wants consent for usage data, anonymous too, and a way back
// (Settings > Account). Pure, with the file, the clock and the post passed in (device.ts), so the rules have tests.
import { daysBetween, isDay } from '../daily/daily.ts';

// Off until runout.win/privacy and the App Store label describe the counts and are live (counts.test.mjs holds the texts to it).
export const LIVE: boolean = false;
export const COUNTED = ['load', 'match', 'paywall', 'bought'] as const; // bought: RevenueCat's paywall tells only the end of a purchase, so no buy
type Counted = typeof COUNTED[number];
interface Counts { ok?: boolean; first: string | null; day: string; sent: string[] } // ok absent = not asked yet
export interface Io { on: boolean; load: () => string | null | undefined; save: (o: object) => boolean; drop: () => void; post: (body: string) => Promise<boolean>; today: () => string }

const read = (t: string): Counts => {
  let o: any = null; try { o = JSON.parse(t); } catch {}
  return { ...(typeof o?.ok === 'boolean' && { ok: o.ok }), first: isDay(o?.first) ? o.first : null, day: isDay(o?.day) ? o.day : '', sent: Array.isArray(o?.sent) ? o.sent : [] };
};

export function counter(io: Io) {
  let c: Counts | undefined, q: [string, string, number | null][] = [];
  const keep = (n: Counts) => { c = n; return io.save(n); };
  // shortcut: steps with no answer from the server wait in memory only, so a player offline until the app closes is not counted that day.
  const flush = () => {
    const e = q.splice(0, 5); if (!e.length) return;
    io.post(JSON.stringify({ e })).then(ok => { if (!ok && c?.ok) q.push(...e); });
  };
  const step = (k: string) => {
    if (!c?.ok || !COUNTED.includes(k as Counted)) return;
    const day = io.today(), sent = c.day === day ? c.sent : [];
    if (!sent.includes(k)) { const d = c.first === null ? -1 : daysBetween(c.first, day); q.push(['ios', k, d < 0 ? null : d]); /* a clock set back: not a new player again */ keep({ ...c, day, sent: [...sent, k] }); }
    flush();
  };
  return {
    step,
    // At launch, before any play. fresh = this install never ran before; it matters only while there is no file.
    boot: (fresh: boolean) => {
      if (!io.on || c) return;
      const t = io.load(); if (t) c = read(t); else keep({ first: fresh && t === null ? io.today() : null, day: '', sent: [] });
    },
    asks: () => !!c && c.ok === undefined,
    sends: () => c?.ok === true,
    on: io.on,
    answer: (ok: boolean) => { if (!c) return; if (!ok) q = []; if (!keep({ ...c, ok }) && !ok) io.drop(); /* a no that cannot be saved must not leave the old yes: asked again at the next launch */ step('load'); },
  };
}
