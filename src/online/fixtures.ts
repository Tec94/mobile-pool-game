// Protocol fixtures, shared by the app's tests and the site's: a contract change breaks both sides.
import { GOLDEN, type Hello, type Msg, type Play, PROTOCOL, type Standing, type Week } from './protocol.ts';

export const valid: Msg[] = [
  { t: 'hello', v: PROTOCOL, golden: GOLDEN },
  { t: 'shot', turn: 0, shot: { ang: 0.013, speed: 12, a: 0.1, b: 0.2 } },
  { t: 'shot', turn: 3, shot: { ang: -2.9, speed: 4.2, a: -0.4, b: 0.1, elev: 1.2 }, at: [0.5, 0.6], call: 5 },
  { t: 'turn', turn: 3, stateHash: '0123456789abcdef', nextPlayer: 1, fouls: [0, 2] },
  { t: 'error', error: 'version', message: 'This copy of Runout is out of date. Update it to play online.' },
];
const shot = { t: 'shot', turn: 1, shot: { ang: 0, speed: 3, a: 0, b: 0 } };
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

// The weekly table (#263): one visit recorded on the week of 2026-11-30's rack: a break that pots a ball, a called pot,
// then a miss that passes the turn. 2 balls in 3 shots.
export const WEEK = { week: '2026-11-30', plays: [
  { shot: { ang: -0.06, speed: 12, a: -0.2, b: 0 } },
  { call: 4, shot: { ang: -3.067, speed: 2.5, a: 0, b: 0 } },
  { call: 0, shot: { ang: -1, speed: 1.5, a: 0, b: 0 } },
] as Play[] };
const play = WEEK.plays[0];
// The /api/week answer on 2026-12-03, and answers the app refuses.
export const THIS_WEEK: Week = { week: '2026-11-30', seed: 85029263, last: '2026-11-23' };
export const badWeekAnswers: unknown[] = [null, {}, { week: '2026-11-30', last: '2026-11-23' }, { ...THIS_WEEK, seed: '85029263' }, { ...THIS_WEEK, seed: 1.5 }, { ...THIS_WEEK, week: 5 }, { ...THIS_WEEK, last: null }];
// Weekly scores the Worker refuses before any query: each play is checked as the match protocol's shot message.
export const badWeeks: object[] = [{ week: 5, plays: WEEK.plays }, { plays: WEEK.plays }, { week: WEEK.week }, { week: WEEK.week, plays: 'x' }, { week: WEEK.week, plays: {} },
  ...[null, [], 5, { ...play, extra: 1 }, { ...play, call: 6 }, { ...play, at: [9, 0.5] }, { shot: { ...play.shot, speed: NaN } }, { shot: { ...play.shot, speed: 12.5 } }, { shot: { ...play.shot, a: '0' } }]
    .map(p => ({ week: WEEK.week, plays: [p, ...WEEK.plays.slice(1)] }))];
