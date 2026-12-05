// The Boards screen's logic (src/ui/screens/Boards.tsx): the calls to /api/board and /api/score (site/worker.js) and the
// rows that fit on screen. Pure, with fetch passed in (device.ts gives the real one). A failure is a sentence for the
// player or a verdict, never a throw.
import { type Board, isStanding, isWeek, type Row, type Score, type Standing, type View, type Week } from './protocol.ts';
import { type Api, OFFLINE, SAY } from './profile.ts';

async function post(api: Api, path: string, body: object) {
  const stop = new AbortController(), late = setTimeout(() => stop.abort(), 15000); // a hung call must not hold the screen
  try {
    const r = await api.fetch(`${api.base}${path}`, { method: 'POST', headers: { 'content-type': 'application/json' }, signal: stop.signal, body: JSON.stringify(body) });
    return { status: r.status, body: await r.json() };
  } finally { clearTimeout(late); }
}
// The server answered with an error of its own: the connection is fine.
export const DOWN = 'The boards are not answering. Try again soon.';
// An answer is T when it passes is; else a sentence.
async function ask<T>(api: Api, path: string, body: object, is: (b: unknown) => b is T): Promise<T | string> {
  try {
    const r = await post(api, path, body);
    if (r.status === 200) return is(r.body) ? r.body : OFFLINE;
    return r.status === 429 ? SAY.slow : r.body?.error === 'terms' ? SAY.terms : r.status >= 500 ? DOWN : OFFLINE;
  } catch { return OFFLINE; }
}
// last = last week's weekly board.
export const board = (api: Api, id: string, b: Board, view: View, n: number, last?: true) => ask(api, '/api/board', { id, board: b, view, n, ...(last && { last }) }, isStanding);
// The weekly table (#263): this week, its rack seed, and last week.
export const week = (api: Api, id: string) => ask(api, '/api/week', { id }, isWeek);
// What the server made of a score: ok = taken; cue = its copy of the save does not own the cue yet; lost = no answer, or a
// server error (send it again); no = refused (a replay that failed, a day that is over).
export async function report(api: Api, id: string, score: Score): Promise<'ok' | 'cue' | 'lost' | 'no'> {
  try {
    const r = await post(api, '/api/score', { id, ...score });
    return r.status === 200 ? 'ok' : r.status === 403 && r.body?.error === 'cue' ? 'cue' : r.status === 429 || r.status >= 500 ? 'lost' : 'no';
  } catch { return 'lost'; }
}

// The clears still to send (boards.json on the device, never synced): the last one of each table, by keyOf, and the best
// weekly visit of each week (pts = its score, week.ts points). again = the
// server's save did not own the cue (a save is pushed some seconds after it changes, from a menu): it is tried once more,
// once the save has been pushed (sendAll).
export type Clear = Exclude<Score, { cups: number }>;
export interface Pending { score: Clear; again?: true; pts?: number }
export const keyOf = (s: Clear) => ('daily' in s ? `daily:${s.daily}` : 'week' in s ? `week:${s.week}` : `scen:${s.scen}`);
// The file with a clear put in to wait: in place of the one of its table, or of its week when it scores more.
export function pend(file: Record<string, Pending>, score: Clear, pts?: number): Record<string, Pending> {
  const k = keyOf(score);
  return (file[k]?.pts ?? -1) >= (pts ?? 0) ? file : { ...file, [k]: { score, ...(pts !== undefined && { pts }) } };
}
export const readPending = (o: any): Record<string, Pending> => (o && typeof o === 'object' && !Array.isArray(o)
  ? Object.fromEntries(Object.entries(o).filter(([, e]: [string, any]) => e?.score && typeof e.score === 'object')) as Record<string, Pending> : {});
// Sends a pending clear while its day lasts (today = daily.ts dayKey); answers it to keep, or null when it is done with.
export async function resend(api: Api, id: string, p: Pending, today: string): Promise<Pending | null> {
  if ('daily' in p.score && p.score.daily !== today) return null;
  const r = await report(api, id, p.score);
  return r === 'lost' ? p : r === 'cue' && !p.again ? { ...p, again: true } : null;
}
// Sends every pending clear, one call at a time (device.ts gives the file). A clear made while one is out is in the file
// already, so an entry is changed only if it is still the one that was sent. No answer (resend keeps it as it was) ends
// the pass: the rest wait for the next one, so a launch with no connection costs one call. owed = this device has saves
// the server does not have yet (a push is to come): a clear waiting on its cue is not tried again until it has them.
export async function sendAll(api: Api, id: string, today: string, owed: boolean, load: () => Record<string, Pending>, save: (p: Record<string, Pending>) => void) {
  for (const [k, p] of Object.entries(load())) {
    if (p.again && owed) continue;
    const next = await resend(api, id, p, today), now = load();
    if (next === p) return;
    if (JSON.stringify(now[k]) !== JSON.stringify(p)) continue;
    if (next) now[k] = next; else delete now[k];
    save(now);
  }
}

// n rows that hold the player's row, as near the middle as the list allows; the first n when the player is not in it.
export function fit(rows: Row[], n: number) {
  const at = rows.findIndex(r => r.me), from = at < 0 ? 0 : Math.max(0, Math.min(rows.length - n, at - Math.floor((n - 1) / 2)));
  return rows.slice(from, from + n);
}
// Below the exact ranks, the share of players ahead: "Top 63%" would read well for a player tied for last.
export const place = (r: Pick<Row, 'rank' | 'pct'>) => (r.rank !== undefined ? `#${r.rank}` : `${r.pct}% ahead`);
