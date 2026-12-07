// Protocol fixtures, shared by the app's tests and the site's: a contract change breaks both sides.
import { EQUAL, GOLDEN, type Hello, type Msg, type Play, PROTOCOL, type Setup, type Standing, type Step, TURN_MS, type Week } from './protocol.ts';

export const valid: Msg[] = [
  { t: 'hello', v: PROTOCOL, golden: GOLDEN },
  { t: 'shot', turn: 0, shot: { ang: 0.013, speed: 12, a: 0.1, b: 0.2 } },
  { t: 'shot', turn: 3, shot: { ang: -2.9, speed: 4.2, a: -0.4, b: 0.1, elev: 1.2 }, at: [0.5, 0.6], call: 5 },
  { t: 'shot', turn: 4, shot: { ang: 1, speed: 2, a: 0, b: 0 }, push: true },
  { t: 'pick', turn: 1, i: 2 },
  { t: 'turn', turn: 3, stateHash: '0123456789abcdef', nextPlayer: 1, fouls: [0, 2] },
  { t: 'sync', seat: 1, names: ['Alice', 'Bob'], pids: ['AAAAAAAAAAAA', 'BBBBBBBBBBBB'], chat: 'free', game: 9, race: 3, callAll: false, seed: -5, cues: [EQUAL, EQUAL], log: [{ t: 'shot', turn: 0, shot: { ang: 0, speed: 12, a: 0, b: 0 } }, { t: 'pick', turn: 1, i: 0 }], hash: '0123456789abcdef' },
  { t: 'sync', seat: 0, names: ['A', 'B'], pids: ['AAAAAAAAAAAA', 'BBBBBBBBBBBB'], chat: 'preset', game: 8, race: 1, callAll: true, seed: 1, cues: [{ cue: 'nonchalant', power: 7, spin: 7, aim: 0 }, { cue: 'ram', power: 10, spin: 7, aim: 7 }], log: [], hash: '0123456789abcdef' },
  { t: 'error', error: 'version', message: 'This copy of Runout is out of date. Update it to play online.' },
  { t: 'hello', v: PROTOCOL, golden: GOLDEN, id: 'A'.repeat(26) },
  { t: 'say', preset: 0 }, { t: 'say', text: 'Nice one!' }, { t: 'said', seat: 1, preset: 7 }, { t: 'said', seat: 0, text: 'gg' },
  { t: 'sync', seat: 0, names: ['Alice', 'Bob'], pids: ['AAAAAAAAAAAA', 'BBBBBBBBBBBB'], chat: 'muted', game: 8, race: 1, callAll: true, seed: 1, cues: [EQUAL, EQUAL], log: [], hash: '0123456789abcdef' },
  { t: 'timeout', turn: 2 },
  { t: 'sync', seat: 0, names: ['A', 'B'], pids: ['AAAAAAAAAAAA', 'BBBBBBBBBBBB'], chat: 'free', game: 8, race: 1, callAll: true, seed: 1, cues: [EQUAL, EQUAL], log: [{ t: 'timeout', turn: 0 }], hash: '0123456789abcdef' },
  { t: 'clock', left: 45000, away: [0, 60000] },
  { t: 'clock', left: TURN_MS, away: [0, 0] }, // a turn-by-turn game's day (#254)
  { t: 'sync', seat: 0, names: ['A', 'B'], pids: ['AAAAAAAAAAAA', 'BBBBBBBBBBBB'], chat: 'free', game: 8, race: 1, callAll: true, seed: 1, cues: [EQUAL, EQUAL], log: [], hash: '0123456789abcdef', async: true },
  { t: 'end', winner: 1, why: 'forfeit' },
  { t: 'end', winner: 0, why: 'walkover' }, // a friend cup's match the other player never came to (#262)
  { t: 'concede' },
  { t: 'rematch' },
  { t: 'rematch', seat: 1 },
  { t: 'rematch', code: 'ABCD2345' },
  { t: 'aim', turn: 2, shot: { ang: -1.2, speed: 3, a: 0.1, b: -0.2, elev: 0.3 } },
  { t: 'aim', turn: 0, shot: { ang: 0, speed: 3, a: 0, b: 0 }, at: [0.5, 0.6] },
  { t: 'leave' }, { t: 'left' }, { t: 'match', match: 'ABCD2345' },
  // Ranked (#256): the season points at the start, then after the result, or not counted.
  { t: 'sync', seat: 1, names: ['A', 'B'], pids: ['AAAAAAAAAAAA', 'BBBBBBBBBBBB'], chat: 'preset', game: 8, race: 1, callAll: true, seed: 1, cues: [EQUAL, EQUAL], log: [], hash: '0123456789abcdef', ranked: [1500, 1712] },
  { t: 'sync', seat: 0, names: ['A', 'B'], pids: ['AAAAAAAAAAAA', 'BBBBBBBBBBBB'], chat: 'preset', game: 8, race: 1, callAll: true, seed: 1, cues: [EQUAL, EQUAL], log: [], hash: '0123456789abcdef', ranked: [1500, 1712], unrated: true },
  { t: 'rated', pts: [1662, 1698] }, { t: 'rated' },
  // Ranked 9-ball (#264): the same messages, on a 9-ball table.
  { t: 'sync', seat: 0, names: ['A', 'B'], pids: ['AAAAAAAAAAAA', 'BBBBBBBBBBBB'], chat: 'preset', game: 9, race: 1, callAll: true, seed: 1, cues: [EQUAL, EQUAL], log: [], hash: '0123456789abcdef', ranked: [1650, 1500] },
];
const shot = { t: 'shot', turn: 1, shot: { ang: 0, speed: 3, a: 0, b: 0 } };
const sync = { t: 'sync', seat: 0, names: ['A', 'B'], pids: ['AAAAAAAAAAAA', 'BBBBBBBBBBBB'], chat: 'preset', game: 8, race: 1, callAll: true, seed: 1, cues: [EQUAL, EQUAL], log: [], hash: '0123456789abcdef' };
// Untrusted parsed JSON the validator must refuse. JSON.parse gives Infinity for 1e999.
export const invalid: unknown[] = [
  null, 5, 'hello', [], {}, { t: 'nope' }, { t: '__proto__' }, { t: 'toString' }, { t: ['hello'], v: PROTOCOL, golden: GOLDEN },
  { t: 'hello', v: '1', golden: GOLDEN }, { t: 'hello', v: PROTOCOL }, { t: 'hello', v: 1.5, golden: GOLDEN },
  { t: 'hello', v: PROTOCOL, golden: ['xyz'] }, { t: 'hello', v: PROTOCOL, golden: Array(100).fill(GOLDEN[0]) },
  { t: 'hello', v: PROTOCOL, golden: GOLDEN, extra: 1 },
  { ...shot, shot: { ...shot.shot, speed: NaN } }, { ...shot, shot: { ...shot.shot, ang: Infinity } }, { ...shot, shot: { ...shot.shot, speed: 1e9 } },
  { ...shot, shot: { ...shot.shot, speed: 12.5 } }, { ...shot, shot: { ...shot.shot, a: 0.6 } }, { ...shot, shot: { ...shot.shot, b: -0.6 } }, { ...shot, shot: { ...shot.shot, elev: 1.5 } },
  { ...shot, shot: { ...shot.shot, a: '0' } }, { ...shot, shot: { ...shot.shot, a: 1.5 } }, { ...shot, shot: { ...shot.shot, elev: 2 } }, { ...shot, shot: { ...shot.shot, spin: 1 } }, { ...shot, shot: null }, { ...shot, turn: -1 }, { ...shot, turn: 1e12 },
  { ...shot, at: [0.5] }, { ...shot, at: [0.5, 0.5, 0.5] }, { ...shot, at: [9, 0.5] }, { ...shot, at: { x: 0.5, y: 0.5 } }, { ...shot, call: 6 }, { ...shot, call: 1.5 },
  { t: 'turn', turn: 3, stateHash: 'XYZ', nextPlayer: 1, fouls: [0, 0] }, { t: 'turn', turn: 3, stateHash: '0123456789abcdef', nextPlayer: 2, fouls: [0, 0] },
  { t: 'turn', turn: 3, stateHash: '0123456789abcdef', nextPlayer: 0, fouls: [0] }, { t: 'turn', turn: 3, stateHash: '0123456789abcdef', nextPlayer: 0, fouls: [0, 4] },
  { ...shot, push: false }, { ...shot, push: 1 }, { t: 'hello', v: PROTOCOL, golden: GOLDEN, id: 'a'.repeat(26) }, { t: 'hello', v: PROTOCOL, golden: GOLDEN, id: 'I'.repeat(26) },
  { t: 'pick', turn: 1, i: 4 }, { t: 'pick', turn: 1 }, { t: 'pick', turn: 1, i: 0, shot: shot.shot },
  { ...sync, seat: 2 }, { ...sync, hash: undefined }, { ...sync, hash: 'XYZ' }, { ...sync, game: 10 }, { ...sync, race: 0 }, { ...sync, callAll: 1 }, { ...sync, seed: 2 ** 31 }, { ...sync, async: false }, { ...sync, names: ['a'] },
  { ...sync, cues: undefined }, { ...sync, cues: [EQUAL] }, { ...sync, cues: [EQUAL, { ...EQUAL, cue: 'golden' }] }, { ...sync, cues: [EQUAL, { ...EQUAL, cue: 'toString' }] },
  { ...sync, cues: [EQUAL, { ...EQUAL, power: 11 }] }, { ...sync, cues: [EQUAL, { ...EQUAL, spin: 0 }] }, { ...sync, cues: [EQUAL, { ...EQUAL, aim: 2.5 }] }, { ...sync, cues: [EQUAL, { ...EQUAL, trick: true }] },
  { ...sync, log: [{ ...shot, turn: 1 }] }, { ...sync, log: [{ ...shot, turn: 0 }, { ...shot, turn: 0 }] }, { ...sync, log: [{ t: 'turn', turn: 0, stateHash: '0123456789abcdef', nextPlayer: 0, fouls: [0, 0] }] },
  { ...sync, chat: 'all' }, { ...sync, chat: undefined }, { ...sync, pids: ['A', 'B'] }, { ...sync, pids: undefined },
  { t: 'say' }, { t: 'say', preset: 0, text: 'hi' }, { t: 'say', preset: 8 }, { t: 'say', preset: 1.5 }, { t: 'say', text: 'x'.repeat(81) }, { t: 'say', text: 5 },
  { t: 'said', seat: 0 }, { t: 'said', seat: 2, preset: 0 }, { t: 'said', preset: 0 }, { t: 'said', seat: 1, preset: 0, text: 'hi' },
  { t: 'timeout', turn: -1 }, { t: 'timeout' }, { t: 'clock', left: -1, away: [0, 0] }, { t: 'clock', left: TURN_MS + 30_001, away: [0, 0] }, { t: 'clock', left: 0, away: [0] },
  { t: 'clock', left: 0, away: [0, 60001] }, { t: 'end', winner: 2, why: 'played' }, { t: 'end', winner: 0, why: 'quit' }, { t: 'concede', seat: 0 },
  { t: 'rematch', seat: 2 }, { t: 'rematch', code: 'abc' }, { t: 'rematch', code: 'ILOU2345' },
  { t: 'aim', shot: shot.shot }, { t: 'aim', turn: 1 }, { t: 'aim', turn: 1, shot: { ...shot.shot, speed: NaN } }, { t: 'aim', turn: 1, shot: shot.shot, at: [0.5, -0.1] }, { t: 'aim', turn: 1, shot: shot.shot, at: [0.5] },
  { t: 'leave', now: true }, { t: 'left', seat: 0 }, { t: 'match' }, { t: 'match', match: 'abcd2345' }, { t: 'match', match: 'ILOU2345' }, { t: 'match', match: 5 },
  { ...sync, ranked: [1500] }, { ...sync, ranked: [1500, 1500.5] }, { ...sync, ranked: null }, { ...sync, ranked: [1500, 1500], unrated: false }, { t: 'rated', pts: [1500, '1500'] }, { t: 'rated', pts: [1500, 1e6] }, { t: 'rated', seat: 0 },
  { t: 'error', error: 'x', message: 'y'.repeat(10000) }, { t: 'error', error: 'x'.repeat(41), message: '' }, { t: 'error', error: 5, message: '' },
];
// Hellos from a build that plays a different table: another protocol, or other physics.
export const stale: Hello[] = [
  { t: 'hello', v: PROTOCOL - 1, golden: GOLDEN },
  { t: 'hello', v: PROTOCOL + 1, golden: GOLDEN },
  { t: 'hello', v: PROTOCOL, golden: [...GOLDEN.slice(1), '0000000000000000'] },
  { t: 'hello', v: PROTOCOL, golden: GOLDEN.slice(1) },
];
// A recorded 8-ball match from the unseeded rack: a break, a miss, a scratch, the cue ball in hand and a raised cue (jump
// and swerve), a called pot.
export const MATCH: Play[] = [
  { shot: { ang: 0.013, speed: 12, a: 0.1, b: 0.2 } },
  { shot: { ang: 2.795, speed: 2.5, a: 0, b: -0.2 } },
  { shot: { ang: 1.55, speed: 3, a: 0, b: 0 } },
  { at: [1.3, 0.4], shot: { ang: 1.07, speed: 3.1, a: 0.35, b: -0.3, elev: 0.6 } },
  { call: 4, shot: { ang: -1.8, speed: 2.5, a: 0, b: 0 } },
];

// Live matches, as the match server and the client both play them (replay.ts play), on equal stats: the House Cue.
// An 8-ball race to 2: a soft break the next player plays as it lies, a shot that hits no ball, then that ball in hand
// put on the table and a called shot that pots in another pocket.
export const LIVE: { setup: Required<Setup>; log: Step[] } = {
  setup: { game: 8, race: 2, callAll: true, seed: 1234, cues: [EQUAL, EQUAL] },
  log: [
    { t: 'shot', turn: 0, shot: { ang: 0, speed: 1, a: 0, b: 0 } },
    { t: 'pick', turn: 1, i: 0 },
    { t: 'shot', turn: 2, shot: { ang: 3.141592653589793, speed: 1, a: 0, b: 0 } },
    { t: 'shot', turn: 3, at: [1.3, 0.4], call: 4, shot: { ang: 0.385, speed: 2.5, a: 0, b: 0 } },
  ],
};
// A 9-ball race to 2 the host wins the first frame of on the break (the 9 down), then the guest breaks the next rack.
export const NINE: { setup: Required<Setup>; log: Step[] } = {
  setup: { game: 9, race: 2, callAll: true, seed: 8, cues: [EQUAL, EQUAL] },
  log: [{ t: 'shot', turn: 0, shot: { ang: -0.002, speed: 10, a: 0, b: 0 } }],
};
// The boards (#257): an /api/board answer the app reads, answers it refuses, and bodies the Worker refuses before any
// query (a score body is sent with a cue and a shot unless it names its own).
export const STANDING: Standing = { board: 'cups', self: true, rows: [{ pid: 'P0', name: 'N0', score: 9, rank: 1 }, { pid: 'P1', name: 'N1', score: 8, pct: 3, me: true }] };
export const badStandings: unknown[] = [null, { self: true, rows: [] }, { board: 'toString', self: true, rows: [] }, { board: 'scen', rows: [] },
  { board: 'scen', self: false, rows: [{ pid: 'P', name: 'N', score: '1' }] }, { board: 'scen', self: false, rows: [null] }];
export const badBoards: object[] = [{ board: 'rating', view: 'top', n: 10 }, { board: 'scen', view: 'all', n: 10 }, { board: 'toString', view: 'top', n: 10 }, { board: ['scen'], view: 'top', n: 10 }, { board: 'scen', n: 10 }, {},
  { board: 'scen', view: 'top' }, { board: 'scen', view: 'top', n: 0 }, { board: 'scen', view: 'top', n: 21 }, { board: 'scen', view: 'top', n: 2.5 }, { board: 'scen', view: 'top', n: '6' },
  { board: 'week', view: 'top', n: 10, last: 1 }, { board: 'week', view: 'top', n: 10, last: 'yes' }, { board: 'scen', view: 'top', n: 10, last: true }];
const shotted = { ang: 0, speed: 1, a: 0, b: 0 };
export const badScores: object[] = [{}, { scen: 'pots-1', daily: '2026-12-05' }, { scen: 'nope' }, { scen: 7 }, { daily: '2026-13-01', tz: 0 }, { daily: '2026-12-00', tz: 0 }, { daily: '05-12-2026', tz: 0 },
  { daily: '2026-12-05' }, { daily: '2026-12-05', tz: '0' }, { daily: '2026-12-05', tz: 0.5 }, { daily: '2026-12-05', tz: -721 }, { daily: '2026-12-05', tz: 841 }, { scen: 'pots-1', cue: 7 },
  { scen: 'pots-1', shot: null }, { scen: 'pots-1', shot: { ang: 0, speed: 1, a: 0 } }, { scen: 'pots-1', shot: { ...shotted, elev: '1' } }, { scen: 'pots-1', shot: [0, 1, 0, 0] }];

// The weekly table (#263): one visit on the week of 2026-11-30's rack, recorded as GameScreen records plays on the House
// Cue (stick('house', true)): a full-power break from where the cue ball is racked (at), which pots a ball, a called pot,
// then a miss that passes the turn. 2 balls in 3 shots.
export const WEEK = { week: '2026-11-30', plays: [
  { at: [0.5578, 0.5588], shot: { ang: -0.172, speed: 10.34074074074074, a: 0.1838888888888889, b: 0, elev: 0 } },
  { call: 3, shot: { ang: -3.115, speed: 1.9388888888888889, a: 0, b: 0, elev: 0 } },
  { call: 0, shot: { ang: -2.94, speed: 1.551111111111111, a: 0, b: 0, elev: 0 } },
] as Play[] };
// A whole visit (1 ball in 2 shots) that only the stock CUE plays: a 10.5 m/s break, past the House Cue's 10.34. Refused.
export const OVER_HOUSE = { week: WEEK.week, plays: [{ ...WEEK.plays[0], shot: { ...WEEK.plays[0].shot, ang: -0.186, speed: 10.5 } }, WEEK.plays[2]] };
const play = WEEK.plays[0];
// The /api/week answer on 2026-12-03, and answers the app refuses.
export const THIS_WEEK: Week = { week: '2026-11-30', seed: 85029263 };
export const badWeekAnswers: unknown[] = [null, {}, { week: '2026-11-30' }, { ...THIS_WEEK, seed: '85029263' }, { ...THIS_WEEK, seed: 1.5 }, { ...THIS_WEEK, week: 5 }];
// Weekly scores the Worker refuses before any query: each play is checked as the match protocol's shot message.
export const badWeeks: object[] = [{ week: 5, plays: WEEK.plays }, { plays: WEEK.plays }, { week: WEEK.week }, { week: WEEK.week, plays: 'x' }, { week: WEEK.week, plays: {} },
  ...[null, [], 5, { ...play, extra: 1 }, { ...play, call: 6 }, { ...play, at: [9, 0.5] }, { shot: { ...play.shot, speed: NaN } }, { shot: { ...play.shot, speed: 12.5 } }, { shot: { ...play.shot, a: '0' } }]
    .map(p => ({ week: WEEK.week, plays: [p, ...WEEK.plays.slice(1)] }))];
