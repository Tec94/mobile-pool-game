// The Boards screen's logic (src/ui/screens/Boards.tsx): the calls to /api/board and /api/score (site/worker.js) and the
// rows that fit on screen. Pure, with fetch passed in (device.ts gives the real one). A failure is a sentence for the
// player or false, never a throw.
import type { Shot } from '../physics/engine.ts';
import { type Api, OFFLINE, SAY } from './profile.ts';

export type Board = 'daily' | 'streak' | 'scen' | 'cups' | 'unbeaten';
export type View = 'top' | 'me' | 'friends';
// rank = exact, near the top; pct = the share of the board at or above the player, below it. me = the player's own row.
export interface Row { pid: string; name: string; score: number; rank?: number; pct?: number; me?: true }
// What a score body may be: a clear with its one shot, or the self-reported counts.
export type Score = { daily: string; cue: string; shot: Shot } | { scen: string; cue: string; shot: Shot } | { cups: number; unbeaten: number };

async function post(api: Api, path: string, body: object) {
  const stop = new AbortController(), late = setTimeout(() => stop.abort(), 15000); // a hung call must not hold the screen
  try {
    const r = await api.fetch(`${api.base}${path}`, { method: 'POST', headers: { 'content-type': 'application/json' }, signal: stop.signal, body: JSON.stringify(body) });
    return { status: r.status, body: await r.json() };
  } finally { clearTimeout(late); }
}
const isRows = (b: any): b is { self: boolean; rows: Row[] } => typeof b?.self === 'boolean' && Array.isArray(b.rows)
  && b.rows.every((r: any) => typeof r?.pid === 'string' && typeof r.name === 'string' && typeof r.score === 'number');

export async function board(api: Api, id: string, b: Board, view: View): Promise<{ self: boolean; rows: Row[] } | string> {
  try {
    const r = await post(api, '/api/board', { id, board: b, view });
    if (r.status === 200) return isRows(r.body) ? { self: r.body.self, rows: r.body.rows } : OFFLINE;
    return r.status === 429 ? SAY.slow : r.body?.error === 'terms' ? SAY.terms : OFFLINE;
  } catch { return OFFLINE; }
}
// Whether the server took it. A clear it refused (a replay that failed, a day that is over) is not tried again.
export async function report(api: Api, id: string, score: Score) {
  try { return (await post(api, '/api/score', { id, ...score })).status === 200; } catch { return false; }
}

// n rows that hold the player's row, as near the middle as the list allows; the first n when the player is not in it.
export function fit(rows: Row[], n: number) {
  const at = rows.findIndex(r => r.me), from = at < 0 ? 0 : Math.max(0, Math.min(rows.length - n, at - Math.floor((n - 1) / 2)));
  return rows.slice(from, from + n);
}
export const place = (r: Pick<Row, 'rank' | 'pct'>) => (r.rank !== undefined ? `#${r.rank}` : `Top ${r.pct}%`);
