// The quick queue on the client (#255): the queue server's messages, the socket's events, a clock tick and the player's
// tap on the AI match in; the new state and the messages to send out. Pure, so queue.test.mjs feeds it the protocol
// fixtures. AI_OFFER_MS into the search the AI match is offered while the search goes on. A tap on it leaves the queue
// first: the AI match starts only once the server says left (or the socket is gone), so a player the server found
// before that always takes over; one with no answer in LEAVE_MS starts anyway (the app then closes the socket). The AI
// match is never the queue's: it is the local game, against a named AI tier.
import { DOWN } from './match.ts';
import { AI_OFFER_MS, type Hello, type Msg } from './protocol.ts';

export const LEAVE_MS = 5000;

export interface Search {
  hello: Hello;    // sent on every (re)connect: the server takes the player into the queue
  since: number;   // when the search began (ms)
  phase: 'search' | 'leaving' | 'ai' | 'match'; // leaving = the player took the AI match: the queue is told
  asked: number;   // when the player took it (ms)
  offer: boolean;  // the AI match is offered
  up: boolean;     // the socket is open
  stop: boolean;   // the server closed the socket for good (4400): it is not opened again
  match: string;   // the live match's code, once found
  say: string;     // the server's last error, for the player
  error: string;   // and its code: 'version' = this app must be updated to play online
}
// The socket opened or closed with its close code, a clock tick (now), the player's tap on the AI match (when), or a
// message from the queue server.
export type In = { t: 'open' } | { t: 'closed'; code: number } | { t: 'tick'; at: number } | { t: 'ai'; at: number } | Msg;
export interface Out { q: Search; send: Msg[] }

export const start = (hello: Hello, now: number): Search =>
  ({ hello, since: now, phase: 'search', asked: 0, offer: false, up: false, stop: false, match: '', say: '', error: '' });

export function step(q: Search, m: In): Out {
  const keep = (next: Search, send: Msg[] = []): Out => ({ q: next, send });
  if (q.phase === 'ai' || q.phase === 'match') return keep(q); // the search is over
  if (m.t === 'match') return keep({ ...q, phase: 'match', match: m.match }); // a human found: over the AI match too
  if (m.t === 'open') return keep({ ...q, up: true, say: '', error: '' }, [q.hello]);
  if (m.t === 'closed') return keep({ ...q, up: false, stop: m.code === 4400, phase: q.phase === 'leaving' ? 'ai' : q.phase, say: q.say || DOWN });
  if (m.t === 'tick') return keep({ ...q, offer: m.at - q.since >= AI_OFFER_MS, phase: q.phase === 'leaving' && m.at - q.asked >= LEAVE_MS ? 'ai' : q.phase });
  if (m.t === 'error') return keep({ ...q, say: m.message, error: m.error });
  if (m.t === 'left') return keep(q.phase === 'leaving' ? { ...q, phase: 'ai' } : q);
  if (m.t === 'ai' && q.phase === 'search' && (q.offer || q.stop)) return q.up ? keep({ ...q, phase: 'leaving', asked: m.at }, [{ t: 'leave' }]) : keep({ ...q, phase: 'ai' });
  return keep(q);
}
