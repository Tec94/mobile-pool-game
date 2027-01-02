// A live match on the client (#249): the match server's messages and the game screen's own steps in, the new state and
// the messages to send out. Pure, so match.test.mjs feeds it the protocol fixtures. The screen plays every step on its
// own table with the frame loop (its own shot at once, the opponent's as it is forwarded) and reports the table's hash
// after each; this keeps the official table, built from the steps the server ruled and checked against its hashes. A
// screen whose table is not the official one lays the official one (reset); a client whose official table is not the
// server's asks the server for the whole match again (its hello, answered with a sync). Chat (#252): the player's lines
// out, the opponent's in, and a mute that is this device's only.
import { AIM_SEND, type Chat, type Hello, type Line, type Msg, SAY_MS, type Setup, type Step } from './protocol.ts';
import { noted } from './earned.ts';
import { CODE } from './friends.ts';
import { checkChat } from './names.ts';
import type { Shot } from '../physics/engine.ts';
import { type Ledger, newLedger, online } from '../progress/pay.ts';
import { begin, play, stateHash, type Table } from './replay.ts';

type Said = Extract<Msg, { t: 'said' }>;

export interface Net {
  hello: Hello;              // sent on every (re)connect, and again to ask for a sync
  seat: 0 | 1 | -1;          // -1 = no sync yet: the opponent has not joined
  names: [string, string];   // by seat: 0 is the host
  pids: [string, string];    // the public ids by seat: to report or block the opponent
  chat: Chat;                // what the player may send: typed text only when free
  heard: Said | null;        // the opponent's last line
  muted: boolean;            // the player muted the opponent: their lines are dropped here
  note: string;              // why the player's last line was not sent, for the chat sheet
  sent: number;              // when the player's last line went out (ms): the next waits SAY_MS
  setup: Required<Setup> | null;
  steps: Step[];             // every step known, in order: those the server ruled, then any it has not ruled yet
  official: Table | null;    // the table after the steps the server ruled (official.n of them)
  ruled: string[];           // the server's hash after each step
  local: string[];           // the screen's hash after each step it played
  shown: number;             // the steps the screen has played
  reset: number;             // raised when the screen must lay the official table
  laid: Table | null;        // the official table at that time
  say: string;               // the server's last error, for the player
  error: string;             // and its code: 'version' = this app must be updated to play
  up: boolean;               // a sync came over the socket open now: only then is a step of the player's own taken
  stop: boolean;             // the server closed the socket for good (4400): it is not opened again
  clock: { left: number; away: [number, number] } | null; // the server's last clocks (protocol.ts), none while the socket is down: a new object each time, for the screen to count from
  end: Pick<Extract<Msg, { t: 'end' }>, 'winner' | 'why'> | null; // the match is over: no step is taken after it
  offers: [boolean, boolean]; // by seat: asked for a rematch
  next: string;               // the rematch's match code, once both asked: the screen goes to it
  pinged: number;             // when the ping not answered yet went out (0 = none)
  since: number;              // from when an opponent could come in without a break (0 = not now): the first ping since the socket was lost or the app was away
  aim: Extract<Msg, { t: 'aim' }> | null; // the opponent's aim at the step now (#251): only the screen reads it, between renders
  async: boolean;             // a turn-by-turn game (#254): a day for each turn, and the player may leave between them
  ranked: [number, number] | null; // a ranked match (#256): both season points by seat as it began
  rated: [number, number] | false | null; // and after its result (false = not counted: the two played a rated game today, as the sync or the result says); null = not yet
  left: ReturnType<typeof rejoin>; // the match as the app killed in it left it, for an app that went back to it
  won: Ledger | null;         // and the player's pay up to the last sync: the table screen counts on from the one it starts with
}
// A step of the player's own, played on the screen now (turn is numbered here); the player's cue as they aim it; the
// opponent muted or unmuted; the chat card closed (its note goes); the player's own chat line, said at `at` ms; the
// screen's hash after it played step number `turn`; the socket opened, or closed with its close code; a beat (now: every
// 15 s, at the socket's open, and back in front) or the runtime's 'pong' to a ping; or a message from the server.
export type In = { t: 'mine'; step: Step } | { t: 'aiming'; shot: Shot; at?: [number, number] } | { t: 'mute' } | { t: 'hush' } | ({ t: 'say'; at: number } & Line)
  | { t: 'shown'; turn: number; hash: string } | { t: 'open' } | { t: 'closed'; code: number } | { t: 'beat'; at: number; fresh?: true } | { t: 'pong' } | Exclude<Msg, { t: 'say' }>;
// beat: send the server's runtime a 'ping' (its pong says the socket works, and the server sees it live: worker.js
// STALE_MS), or the socket is lost: dead with no close, as on a network change, and a close can take minutes. fresh = the
// app back in front: a ping out when it was suspended had no time to be answered, so it pings again rather than give up.
export interface Out { net: Net; send: Msg[]; beat?: 'ping' | 'lost' }
export const DOWN = 'No connection. Trying again…'; // said where the player waits with no table yet: here, and in the queue
export const PONG_MS = 3000; // a ping not answered by then: the socket is lost

// left = the match that the app was killed in (rejoin): its steps are the player's own that the server may not have.
export const start = (hello: Hello, left: ReturnType<typeof rejoin> = null): Net =>
  ({ hello, seat: -1, names: ['', ''], pids: ['', ''], chat: 'preset', heard: null, muted: false, note: '', sent: 0, setup: null, steps: left?.steps ?? [], official: null, ruled: [], local: [], shown: 0, reset: 0, laid: null, say: '', error: '', up: false, stop: false, clock: null, end: null, offers: [false, false], next: '', pinged: 0, since: 0, aim: null, async: false, ranked: null, rated: null, left, won: null });

// The server's errors about a chat line (site/worker.js ERR): the match goes on.
const LINE_ERRORS = ['slow', 'chat', 'muted', 'words'];

// Before the friend joins, the app says hello again now and then: the answer says if the invite was turned down or ran
// out. Not after an error: a client told to update would get, and replay, the whole match each time. Not once it is over
// (a friend cup's walkover, #262).
export const asking = (n: Net): boolean => n.seat < 0 && !n.say && !n.end;

// An opponent from the queue gets the match's code with the player, so one not in by now may never come: their phone was
// gone when they were paired. A friend may take their time. Asked at each beat, as a beat draws the screen.
export const waited = (n: Net, friend: boolean, now: number): boolean => !friend && n.seat < 0 && n.since > 0 && now - n.since >= 45_000;

// The step the screen plays next: the opponent's, forwarded before the server rules on it. undefined = none.
export const next = (n: Net): Step | undefined => n.steps[n.shown];
// The table under that step, for the screen to lay: a step and its ruling can come before the screen has laid the table, and
// the official one has that step already.
export const onScreen = (n: Net): Table => (n.official!.n > n.shown ? n.laid! : n.official!);

// The screen lays the official table: the steps past it are played on top.
const lay = (n: Net): Net => ({ ...n, shown: n.official!.n, local: n.local.slice(0, n.official!.n), reset: n.reset + 1, laid: n.official });
// The screen's table after step k against the server's: a table that differs is laid again.
const check = (n: Net, k: number): Net => (n.ruled[k] && n.local[k] && n.ruled[k] !== n.local[k] ? lay(n) : n);

// The player's own steps that the screen played on a socket already dead (a beat finds it up to 30 s late): past the
// synced log, from the same table. They go again, and the screen's table stands. Not over a live socket: the server has
// refused them. In an app killed since, they come from its file (start), and the screen plays them again.
function unheard(n: Net, m: Extract<Msg, { t: 'sync' }>, setup: Setup, t: Table): Step[] {
  const k = m.log.length;
  if (n.setup && k && (n.local[k - 1] ?? n.ruled[k - 1]) !== m.hash) return [];
  try {
    const own = n.steps.filter(s => s.turn >= k);
    if (own[0]?.turn !== k) return [];
    for (const s of own) {
      if (s.t === 'timeout' || (t.s.phase === 'over' ? 1 - t.s.breaker : t.s.turn) !== m.seat) return [];
      t = play(setup, t, s);
    }
    return own;
  } catch { return []; }
}

export function step(n: Net, m: In): Out {
  const keep = (net: Net, send: Msg[] = []): Out => ({ net, send });
  const resync = keep(n, [n.hello]); // ask for the whole match: the server answers a hello with a sync
  if (m.t === 'sync') {
    const setup: Required<Setup> = { game: m.game, race: m.race, callAll: m.callAll, seed: m.seed, cues: m.cues }, ruled: string[] = [];
    let official = begin(setup);
    const update = keep({ ...n, say: 'This match cannot be played on this copy of Runout. Update it.', error: 'version', up: false }); // and no more steps from it
    const ranked = m.ranked ?? null, rated = m.unrated ? false : n.rated, { left } = n, won = left && newLedger(); // noted in the one pass: a long match takes seconds to replay
    const vs = left && online(left.friend, foePts({ ...n, seat: m.seat, ranked, rated }), left.stakes);
    try { for (const s of m.log) { official = won ? noted(won, setup, official, s, m.seat, vs!) : play(setup, official, s); ruled.push(stateHash(official.B, official.s)); } }
    catch { return update; }
    if (stateHash(official.B, official.s) !== m.hash) return update; // this engine ends elsewhere: asking again would not help
    const now: Net = { ...n, seat: m.seat, names: m.names, pids: m.pids, chat: m.chat, setup, steps: m.log, official, ruled, say: '', error: '', note: '', up: true, aim: null, async: !!m.async, ranked, rated, won, offers: [false, false] };
    const sent = n.up ? [] : unheard(n, m, setup, official), all = { ...now, steps: [...m.log, ...sent] };
    return keep(n.setup && sent.length ? all : lay({ ...all, local: [] }), sent);
  }
  if (m.t === 'open') return keep({ ...n, say: '', error: '', pinged: 0 }); // the error was about the socket before: a waiting host gets no message to clear it
  if (m.t === 'closed') return keep({ ...n, up: false, stop: m.code === 4400, clock: null, since: 0, say: n.say || (n.seat < 0 ? DOWN : '') }); // a step now would not reach the server; the clocks come again with the sync. The table has its own words for it (Reconnecting)
  if (m.t === 'pong') return keep({ ...n, pinged: 0 });
  if (m.t === 'beat') return !n.pinged || m.fresh ? { net: { ...n, pinged: m.at, since: (!m.fresh && n.since) || m.at }, send: [], beat: 'ping' } : m.at - n.pinged >= PONG_MS ? { net: n, send: [], beat: 'lost' } : keep(n);
  if (m.t === 'error') {
    if (LINE_ERRORS.includes(m.error)) return keep({ ...n, note: m.message }); // a refused line leaves the match as it was
    // a rematch D1 could not make: the player's ask is off, so the button asks again
    const offers = n.end && m.error === 'down' && n.seat >= 0 ? Object.assign([...n.offers], { [n.seat]: false }) as [boolean, boolean] : n.offers;
    return keep({ ...n, say: m.message, error: m.error, offers });
  }
  if (m.t === 'clock') return keep({ ...n, clock: { left: m.left, away: m.away } });
  if (m.t === 'end') {
    const end: Net = { ...n, end: { winner: m.winner, why: m.why }, clock: null }, k = n.official?.n ?? 0;
    return keep(n.steps.length > k ? lay({ ...end, steps: n.steps.slice(0, k) }) : end); // the player's own step came too late to count: off the table
  }
  if (m.t === 'rated') return keep({ ...n, rated: m.pts ?? false });
  if (m.t === 'said') return keep(n.muted || (m.text !== undefined && n.chat === 'preset') ? n : { ...n, heard: m }); // typed text only in a free match (muted is one: only the player's own typing is off)
  if (m.t === 'mute') return keep({ ...n, muted: !n.muted, heard: null });
  if (m.t === 'hush') return keep({ ...n, note: '' });
  if (m.t === 'say') { // refused here as the server would, so a line is never dropped without a word; no typing in a preset match
    if (!n.up) return keep({ ...n, note: 'Reconnecting. Not sent.' });
    if (m.at - n.sent < SAY_MS) return keep({ ...n, note: 'Wait a moment before the next message.' });
    const line = m.text === undefined ? { preset: m.preset } : n.chat === 'free' ? checkChat(m.text) : { reason: '' };
    return 'reason' in line ? keep({ ...n, note: line.reason }) : keep({ ...n, note: '', sent: m.at }, [{ t: 'say', ...line } as Msg]);
  }
  if (!n.setup || !n.official) return keep(n); // nothing is played before the sync
  if (m.t === 'rematch') { // with no seat and no code: the player's own ask, sent again until the new match is made
    if (m.code) return keep({ ...n, next: m.code });
    const seat = m.seat ?? n.seat, own = m.seat === undefined;
    if (own && (!n.end || n.next || !n.up)) return keep(n); // not up: it would be lost
    return keep({ ...n, offers: Object.assign([...n.offers], { [seat]: true }) as [boolean, boolean] }, own ? [m] : []);
  }
  if (m.t === 'concede') return keep(n, n.up && !n.end ? [m] : []); // the player's own, from the pause card
  if (m.t === 'mine') {
    if (!n.up || n.end) return keep(n); // the screen is locked: GameScreen bot()
    const s = { ...m.step, turn: n.steps.length };
    return keep({ ...n, steps: [...n.steps, s], aim: null }, [s]);
  }
  if (m.t === 'aiming') return keep(n, n.up ? [{ t: 'aim', turn: n.steps.length, shot: m.shot, ...(m.at && { at: m.at }) }] : []);
  if (m.t === 'shown') return m.turn !== n.shown ? keep(n) : keep(check({ ...n, shown: m.turn + 1, local: Object.assign([...n.local], { [m.turn]: m.hash }) }, m.turn));
  if (m.t === 'shot' || m.t === 'pick' || m.t === 'timeout') { // the opponent's, forwarded, or the server's own: the next step, or a sign this client missed one
    if (m.turn === n.steps.length) return keep({ ...n, steps: [...n.steps, m], aim: null });
    return m.turn > n.steps.length ? resync : keep(n);
  }
  if (m.t === 'aim') return m.turn === n.steps.length ? keep({ ...n, aim: m }) : keep(n); // a late one, or one past a step not here yet
  if (m.t === 'turn') {
    const k = m.turn, s = n.steps[k];
    if (k < n.official.n) return keep(n); // ruled already
    if (!s) return resync; // a ruling past a step it skips fails the hash below
    let official: Table;
    try { official = play(n.setup, n.official, s); } catch { return resync; }
    if (stateHash(official.B, official.s) !== m.stateHash) return resync;
    return keep(check({ ...n, official, ruled: Object.assign([...n.ruled], { [k]: m.stateHash }) }, k));
  }
  return keep(n); // a hello is the client's own kind
}

// The opponent's cue as drawn ms after their aim `to` came in, from where it was drawn then (`from`): a straight glide over
// AIM_SEND, the time to the next aim, so the aims draw as one smooth move. The angle turns the short way round.
export function glide(from: Shot, to: Shot, ms: number): Shot {
  const k = ms / AIM_SEND, at = (x: number, y: number) => x + (y - x) * k;
  if (k >= 1) return to;
  const turn = ((to.ang - from.ang) % (2 * Math.PI) + 3 * Math.PI) % (2 * Math.PI) - Math.PI;
  return { ang: from.ang + turn * k, speed: at(from.speed, to.speed), a: at(from.a, to.a), b: at(from.b, to.b), elev: at(from.elev ?? 0, to.elev ?? 0) };
}

// The opponent's season points for the ranked pay (#256, pay.ts online): none in a match that is not ranked or not counted.
// shortcut: read as the match ends (GameScreen payLive), so a result the server rates otherwise later pays as the sync said;
// pay from the 'rated' message if players notice.
export const foePts = (n: Net) => (n.rated === false ? undefined : n.ranked?.[1 - n.seat]);

// The live match the app was in, from its file (device.ts useNet keeps it), for an app killed in it: null = none, or too
// old. steps = those the server had not ruled as it was written. The file is written once a minute at the most but for
// those, a step and its clock take up to 75 s, and a player away for 60 s in all has lost: after REJOIN_MS there is only
// a lost match to see.
const REJOIN_MS = 5 * 60_000;
export function rejoin(o: any, now: number): { code: string; friend: boolean; again?: boolean; stakes?: number; steps: Step[] } | null {
  const ok = o && CODE.test(o.code) && typeof o.friend === 'boolean' && (o.stakes === undefined || typeof o.stakes === 'number') && Array.isArray(o.steps) && o.at <= now && now - o.at < REJOIN_MS;
  return ok ? { code: o.code, friend: o.friend, ...(o.again === true && { again: true }), stakes: o.stakes, steps: o.steps } : null;
}
