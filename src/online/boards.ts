// The boards' calls: /api/score (site/worker.js). Pure, with fetch passed in (device.ts gives the real one). A failure is
// false, never a throw.
import type { Shot } from '../physics/engine.ts';
import type { Api } from './profile.ts';

// What a score body may be: a clear with its one shot, or the self-reported counts.
export type Score = { daily: string; cue: string; shot: Shot } | { scen: string; cue: string; shot: Shot } | { cups: number; unbeaten: number };

async function post(api: Api, path: string, body: object) {
  const stop = new AbortController(), late = setTimeout(() => stop.abort(), 15000); // a hung call must not hold the screen
  try {
    const r = await api.fetch(`${api.base}${path}`, { method: 'POST', headers: { 'content-type': 'application/json' }, signal: stop.signal, body: JSON.stringify(body) });
    return { status: r.status, body: await r.json() };
  } finally { clearTimeout(late); }
}
// Whether the server took it. A clear it refused (a replay that failed, a day that is over) is not tried again.
export async function report(api: Api, id: string, score: Score) {
  try { return (await post(api, '/api/score', { id, ...score })).status === 200; } catch { return false; }
}
