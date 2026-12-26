// The online contract: every message between the app and the match server, and the version gate. The Worker in site/
// imports this file, so the app repo owns the contract; fixtures.ts holds the cases both sides' tests run.
import { CUE, type Game, P, type Shot } from '../physics/engine.ts';
import { type CueId, CUES } from '../progress/cues.ts';

// Bump on any change to replay.ts's hash input (RULED, the ball bytes), to the rules, or to a message's shape: two builds
// that differ in any of these must not meet.
export const PROTOCOL = 12;
// The golden shots' hashes (src/physics/exact.test.mjs). Two builds with the same list move the balls the same, bit for
// bit: with PROTOCOL it is the "same version" gate for online play. A new hash means every device must update together.
export const GOLDEN = ['882fbf8d81ae26b1', 'd7e2b7ab7ecb54f7', '52014e697c8303ec', '25080c56067516c8'];

// One shot as played: the stroke, where the cue ball in hand was put (m), the called pocket (HOLES index), and a push out
// declared (9-ball).
export interface Play { shot: Shot; at?: [number, number]; call?: number; push?: true }
// A step of a live match, numbered from 0: a shot, the pick of a rules choice (an option of State.choice), or the shot
// clock run out (the server's own step: rules.ts timeUp).
export type Step = ({ t: 'shot'; turn: number } & Play) | { t: 'pick'; turn: number; i: number } | { t: 'timeout'; turn: number };
// A seat's cue (#253): its id and its stats at its cue level, as the match server read them from the player's save.
export interface Held { cue: CueId; power: number; spin: number; aim: number }
const { power, spin, aim } = CUES.house;
export const EQUAL: Held = { cue: 'house', power, spin, aim }; // equal stats: both players on the House Cue
// A match's rules: frames to win (race), every shot called or only the 8, the seed its racks come from (replay.ts), and
// each seat's cue (no cues = the stock cue: replay(), and the weekly table, which holds its plays to the House Cue itself).
export interface Setup { game: Game; race: number; callAll: boolean; seed?: number; cues?: [Held, Held] }
// A match's kind, and the stats its cues play with (#253): equal = both players on the House Cue; own = each on their own
// cue with its stats and no trick (the server cannot replay a trick that acts during or after a shot). Only a friend
// game's host may pick own: quick, ranked, cups and the weekly table are always equal.
export type Kind = 'friend' | 'quick' | 'ranked' | 'cup' | 'week';
export type Stats = 'equal' | 'own';
export const statsFor = (kind: Kind, host: Stats = 'equal'): Stats => (kind === 'friend' ? host : 'equal');
// id = the player's secret id (the saves id): sent to the match server in the socket's first message, never in a URL.
export interface Hello { t: 'hello'; v: number; golden: string[]; id?: string }
// Quick chat (#252): the lines every match may send, by index, so a change to the list is a change to a message's shape
// (bump PROTOCOL). Typed text (at most CHAT characters, names.ts checkChat) only in a 'free' match: friends, both 13 or
// over (site/worker.js Match decides). One line a player every SAY_MS: the server refuses a sooner one, the app waits.
export const PRESETS = ['Nice shot!', 'Good game', 'Unlucky', 'Thanks', 'Oops', 'Good luck', 'Well played', 'Your turn'];
export const CHAT = 80, SAY_MS = 1500;
// muted = a free match whose player is muted by reports (site/worker.js report): presets out, the opponent's typed lines in.
export type Chat = 'free' | 'preset' | 'muted';
// One line: a preset or typed text, never both.
export type Line = { preset: number; text?: never } | { text: string; preset?: never };
export type Msg = Hello | Step
  | ({ t: 'say' } & Line) // the player's line to the opponent
  | ({ t: 'said'; seat: 0 | 1 } & Line) // the opponent's line, forwarded by the server
  // The shooter's cue as they aim, for step turn (#251), and the cue ball's spot while it is in hand: relayed to the
  // opponent at most every AIM_MS, never stored.
  | { t: 'aim'; turn: number; shot: Shot; at?: [number, number] }
  | { t: 'turn'; turn: number; stateHash: string; nextPlayer: 0 | 1; fouls: [number, number] } // the server's ruling of step turn; fouls = the rules' fouls in a row
  // The official match from the server: the setup, the player's seat (0 hosts and breaks first), both names, every step so
  // far, and the hash of the table after them (replay.ts stateHash). Sent once both players are in, on every join after,
  // and when a client's table is not the server's. pids = both public ids by seat (to report or block); chat = what the
  // match may send (Chat). async = a turn-by-turn game (#254). ranked = a ranked match (#256): both players' season
  // points (rating.ts) by seat, as the match began; unrated = the two were rated against each other already this UTC day
  // as it began, so it will not count ('rated' says for sure at the end).
  | ({ t: 'sync'; seat: 0 | 1; names: [string, string]; pids: [string, string]; chat: Chat; log: Step[]; hash: string; async?: true; ranked?: [number, number]; unrated?: true } & Required<Setup>)
  | { t: 'error'; error: string; message: string }
  // The clocks, sent on every change: left = ms on the shot clock of the player to play, from when the last shot's balls
  // rest (so up to 30 s more while they roll: replay.ts MAX_STEPS) (0 = stopped: that player is away, or the match is
  // over); away = ms until each seat's player, gone, loses the match (0 = here). Times, not moments: the
  // two devices' clocks differ. Turn by turn (#254), left is the day the turn has (TURN_MS) and away is never set.
  | { t: 'clock'; left: number; away: [number, number] }
  // The match is over: played out, conceded, or forfeit by a player gone past the grace; walkover = a friend cup's match
  // (#262) the other player never came to, sent to the one waiting for them before it began.
  | { t: 'end'; winner: 0 | 1; why: 'played' | 'concede' | 'forfeit' | 'walkover' }
  // A ranked match's result rated (#256), once the server has it in D1: both players' season points after it by seat;
  // none = not counted (the two were rated against each other already this UTC day).
  | { t: 'rated'; pts?: [number, number] }
  | { t: 'concede' }
  // From a client: a rematch asked for. From the server: the seat that asked, or the code of the new match once both have.
  | { t: 'rematch'; seat?: 0 | 1; code?: string }
  // The quick queue (#255, site/worker.js Queue): after its hello a client waits; leave takes it out (left answers), and
  // match hands it the code of a new live match (as an invite's), which the Match server then plays.
  | { t: 'leave' } | { t: 'left' } | { t: 'match'; match: string };
// The shot clock (WPA: a standard foul when it runs out) and the grace a dropped player has to come back.
export const SHOT_MS = 45_000, GRACE_MS = 60_000;
// A turn-by-turn friend game's (#254) clock: each player's turn, run out, loses the game.
export const TURN_MS = 24 * 3600_000;

export const AIM_MS = 100; // ms: the match server relays a socket's aims at most this often (10 Hz)
export const AIM_SEND = AIM_MS * 1.25; // ms: the app sends its aims this far apart, over the cap so none is dropped; the opponent's cue glides as long
// The quick queue: the AI match is offered this long into a search (the search goes on), and from this long a player is
// matched with anyone (before it, the level gap allowed grows with the wait: site/worker.js Queue).
export const AI_OFFER_MS = 20_000, WIDE_MS = 40_000;
export const current = (h: Hello) => h.v === PROTOCOL && h.golden.join() === GOLDEN.join();

// Field checks. A comparison is false for NaN, so a range check also refuses NaN and the infinities.
type Check = (v: unknown) => boolean;
const num = (lo: number, hi: number): Check => v => typeof v === 'number' && v >= lo && v <= hi;
const int = (lo: number, hi: number): Check => v => Number.isInteger(v) && num(lo, hi)(v);
const opt = (f: Check): Check => v => v === undefined || f(v);
const text = (max: number): Check => v => typeof v === 'string' && v.length <= max;
const hash: Check = v => typeof v === 'string' && /^[0-9a-f]{16}$/.test(v);
const list = (f: (v: unknown, i: number) => boolean, max: number): Check => v => Array.isArray(v) && v.length <= max && v.every(f);
const tuple = (...f: Check[]): Check => v => Array.isArray(v) && v.length === f.length && f.every((g, i) => g(v[i]));
const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object'; // an array fails on its keys
// The first key that is not in the schema or fails its check, or null.
const bad = (v: Record<string, unknown>, schema: Record<string, Check>, skip = '') =>
  Object.keys(v).find(k => k !== skip && !Object.hasOwn(schema, k)) ?? Object.keys(schema).find(k => !schema[k](v[k])) ?? null;
const obj = (schema: Record<string, Check>): Check => v => isObj(v) && !bad(v, schema);

// The stock cue's limits, the widest of any cue; replay.ts holds each shot to the shooter's cue (cueAt).
const SHOT = obj({ ang: num(-7, 7), speed: num(0, CUE.breakSpeed), a: num(-CUE.tipLimit, CUE.tipLimit), b: num(-CUE.tipLimit, CUE.tipLimit), elev: opt(num(0, CUE.maxElev)) });
const TURN = int(0, 10000);
const bool: Check = v => typeof v === 'boolean';
const code: Check = v => typeof v === 'string' && /^[0-9A-HJKMNP-TV-Z]{8}$/.test(v);
const pid: Check = v => typeof v === 'string' && /^[0-9A-HJKMNP-TV-Z]{12}$/.test(v);
const LINE = { preset: opt(int(0, PRESETS.length - 1)), text: opt(text(CHAT)) };
const SPOT = opt(tuple(num(0, P.L), num(0, P.W)));
const PTS = int(-10000, 10000); // season points, rounded
const HELD = obj({ cue: v => typeof v === 'string' && Object.hasOwn(CUES, v), power: int(1, 10), spin: int(1, 10), aim: int(0, 10) }); // the Nonchalant has 0 Aim
const KINDS: Record<string, Record<string, Check>> = {
  hello: { v: int(0, 1e6), golden: list(hash, 16), id: opt(v => typeof v === 'string' && /^[0-9A-HJKMNP-TV-Z]{26}$/.test(v)) },
  shot: { turn: TURN, shot: SHOT, at: SPOT, call: opt(int(0, 5)), push: opt(v => v === true) },
  pick: { turn: TURN, i: int(0, 3) },
  aim: { turn: TURN, shot: SHOT, at: SPOT },
  turn: { turn: TURN, stateHash: hash, nextPlayer: int(0, 1), fouls: tuple(int(0, 3), int(0, 3)) },
  say: LINE,
  said: { seat: int(0, 1), ...LINE },
  sync: { seat: int(0, 1), names: tuple(text(40), text(40)), pids: tuple(pid, pid), chat: v => v === 'free' || v === 'preset' || v === 'muted', log: list(isStep, 10000), hash, game: v => v === 8 || v === 9, race: int(1, 5), callAll: bool, seed: int(-2147483648, 2147483647), cues: tuple(HELD, HELD), async: opt(v => v === true), ranked: opt(tuple(PTS, PTS)), unrated: opt(v => v === true) },
  error: { error: text(40), message: text(300) },
  timeout: { turn: TURN },
  clock: { left: int(0, TURN_MS + 30_000), away: tuple(int(0, GRACE_MS), int(0, GRACE_MS)) }, // a turn-by-turn game's clock is a day
  end: { winner: int(0, 1), why: v => v === 'played' || v === 'concede' || v === 'forfeit' || v === 'walkover' },
  rated: { pts: opt(tuple(PTS, PTS)) },
  concede: {},
  rematch: { seat: opt(int(0, 1)), code: opt(code) },
  leave: {}, left: {}, match: { match: code },
};
// A logged step is a shot, a pick or a timeout that parses, numbered in order: the n-th entry is step n.
function isStep(v: unknown, n: number) { const m = parse(v); return typeof m !== 'string' && (m.t === 'shot' || m.t === 'pick' || m.t === 'timeout') && m.turn === n; }

// The kinds a client may send. parse() knows the server's too (the app reads them), so a server takes only these: a turn
// or an error from a client would be a forgery.
export const FROM_CLIENT: ReadonlySet<string> = new Set<Msg['t']>(['hello', 'shot', 'pick', 'aim', 'concede', 'rematch', 'say']);
// And the kinds the queue server takes.
export const TO_QUEUE: ReadonlySet<string> = new Set<Msg['t']>(['hello', 'leave']);

// Untrusted parsed JSON in, the message or the reason it was refused out.
export function parse(v: unknown): Msg | string {
  if (!isObj(v)) return 'not an object';
  if (typeof v.t !== 'string' || !Object.hasOwn(KINDS, v.t)) return 'unknown t'; // hasOwn: t is anyone's text (__proto__)
  const k = bad(v, KINDS[v.t], 't');
  if (k) return `bad ${k}`;
  return (v.t === 'say' || v.t === 'said') && (v.preset === undefined) === (v.text === undefined) ? 'bad line' : v as unknown as Msg;
}

// The online profile endpoints (site/worker.js), JSON over POST like the saves API: the secret id only ever in a body.
// TERMS = the version of runout.win/terms: raise it when the text changes, and every player is asked again.
export const TERMS = 1;
// RULES = the version of runout.win/shelf-rules, sent with each table a maker posts: raise it when that page changes, and the card shows again.
export const RULES = 1;
// POST /api/profile { id, terms?, band?, name? }: the owner's own profile, made on the first call that accepts the terms.
// code = the friend code to share (runout.win/f/<code>); name = the name shown to others (src/online/names.ts shown);
// named = no name to ask for: a typed one is stored, or names are off (muted by reports, site/worker.js report).
export interface Me { pid: string; code: string; name: string; band: string; named: boolean }
// POST /api/player { pid } answers { pid, name }: what anyone may read of a player. Nothing in the app reads it yet.

// The boards (#257, site/worker.js boards()), JSON over POST like the profile. true = self-reported (the AI cup wins and
// the Unbeaten streak): shown to friends only. The others hold only clears the server replayed (src/online/clear.ts).
// ranked8, ranked9 = the season points of ranked 8-ball (#256) and 9-ball (#264), written by the match server.
export const BOARDS = { daily: false, streak: false, scen: false, cups: true, unbeaten: true, week: false, ranked8: false, ranked9: false } as const;
export type Board = keyof typeof BOARDS;
export type View = 'top' | 'me' | 'friends';
export const VIEWS: readonly View[] = ['top', 'me', 'friends'];
export const ROWS = 20;
// POST /api/score { id, ...Score } answers { ok: true }: a clear with the one shot that made it, or the self-reported counts.
// tz = the device's UTC offset in minutes east (-Date.getTimezoneOffset()): the Daily day must be today there, or in the zone the server kept for the player this week.
// { week, plays } = the weekly table (#263): one visit's plays on the week's rack, replayed (src/online/week.ts run); only the week now.
export type Score = { daily: string; tz: number; cue: string; shot: Shot } | { scen: string; cue: string; shot: Shot } | { cups: number; unbeaten: number } | { week: string; plays: Play[] };
// POST /api/board { id, board, view, n, last? } answers a Standing (last: true = last week's weekly board): n = the rows that fit on the screen, 1 to ROWS (the top n, or
// up to n - 1 each side of the player's own row; the friends view is all of them). rank = exact, near the top; pct = the share of the board ahead
// of the player (on a higher score), below it; me = the player's own row. badge = on a ranked board, the season points the
// player ended last season on (their season badge's tier), for any player rated before it ended: the cron rolls every
// rating row, so a season not played gets a badge at the points the reset left.
// shortcut: no badge says whether its season was played; keep a played flag in badges if players ask for only those.
export interface Row { pid: string; name: string; score: number; rank?: number; pct?: number; me?: true }
export interface Standing { board: Board; self: boolean; rows: Row[]; badge?: number }
export const isStanding = (b: any): b is Standing => typeof b?.board === 'string' && Object.hasOwn(BOARDS, b.board) && typeof b.self === 'boolean'
  && Array.isArray(b.rows) && b.rows.every((r: any) => typeof r?.pid === 'string' && typeof r.name === 'string' && typeof r.score === 'number');
// POST /api/week { id } answers a Week: this week (its Monday, UTC) and its rack seed (week.ts weekSeed).
export interface Week { week: string; seed: number }
export const isWeek = (w: any): w is Week => typeof w?.week === 'string' && Number.isInteger(w.seed);

// Friend cups (#262, site/worker.js cups), JSON over POST like the profile. POST /api/cups { id } lists the player's cups;
// POST /api/cup { id, make: CupMake } (answers its code as cup too) | { id, accept | decline | start | leave: code }
// changes one, then lists. A cup is open (taking players, a day), on (its bracket played) or over (the final played).
// entrants: open, the host first then the invited, in = accepted; on and over, by seed (the top one first). res = each
// slot's result (src/online/cup.ts results: bye, a seat with no player; wo, a walkover whose winner never came);
// play = the player's match to play now, by its code (a matches row).
export interface CupMake { game: 8 | 9; best: 1 | 3 | 5; callAll: boolean; async?: boolean; to: string[] }
export interface CupView {
  cup: string; host: string; game: 8 | 9; best: 1 | 3 | 5; callAll: boolean; async: boolean; state: 'open' | 'on' | 'over';
  entrants: { pid: string; name: string; in: boolean }[]; size?: 4 | 8; res?: ({ w: 0 | 1; bye?: true; wo?: true } | null)[]; play?: { slot: number; match: string } | null;
}
export const CUP_MIN = 4, CUP_MAX = 8; // players, the host in
export const isCupView = (c: any): c is CupView => typeof c?.cup === 'string' && typeof c.host === 'string' && [8, 9].includes(c.game) && [1, 3, 5].includes(c.best)
  && typeof c.callAll === 'boolean' && typeof c.async === 'boolean' && ['open', 'on', 'over'].includes(c.state)
  && Array.isArray(c.entrants) && c.entrants.length <= CUP_MAX && c.entrants.every((e: any) => typeof e?.pid === 'string' && typeof e.name === 'string' && typeof e.in === 'boolean')
  && (c.state === 'open' || ([4, 8].includes(c.size) && Array.isArray(c.res) && c.res.length === c.size - 1
    && c.res.every((r: any) => r === null || ((r?.w === 0 || r?.w === 1) && [undefined, true].includes(r.bye) && [undefined, true].includes(r.wo)))
    && (c.play === null || (Number.isInteger(c.play?.slot) && typeof c.play.match === 'string'))));
