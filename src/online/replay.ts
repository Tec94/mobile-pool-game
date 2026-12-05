// A recorded match played again, shot by shot, with the engine and the rules as the game screen plays them: the match
// server's check of the official table, and the hash both sides compare after every shot. In exact.test.mjs's list of
// files that may use only the engine's exact maths.
import { type Ball, breakSpot, CUE, type Ev, type Game, rack, step, strike } from '../physics/engine.ts';
import { handCue, judge, moveCue, newGame, newRec, record, setCall, spotBall, type State } from '../rules/rules.ts';
import type { Play } from './protocol.ts';

// The rules fields that decide the game, in a fixed order. note is the screen's text and a choice's labels are words: a
// copy edit must not split two devices. A new State field fails typecheck here until it is listed or left out on purpose.
const RULED = ['game', 'turn', 'phase', 'breaker', 'balls', 'solids', 'hand', 'callAll', 'call', 'fouls', 'push', 'winner',
  'choice', 'spot', 'foul', 'early', 'bank', 'lit', 'seed'] as const;
true satisfies (Exclude<keyof State, (typeof RULED)[number] | 'note'> extends never ? true : false);
const ruled = (s: State) => JSON.stringify(RULED.map(k => (k === 'choice' ? s.choice?.map(o => [o.turn, o.hand, o.rack]) ?? null : s[k])));

// FNV-1a, 64 bits, over every ball's x, y and on (little-endian float64) and the ruled fields' JSON: pure and the same
// on every JS engine, so no crypto.subtle (async) and no node:crypto.
const PRIME = 0x100000001b3n;
function stateHash(B: Ball[], s: State) {
  const d = new DataView(new ArrayBuffer(B.length * 24)), json = ruled(s);
  B.forEach((b, i) => { d.setFloat64(i * 24, b.x, true); d.setFloat64(i * 24 + 8, b.y, true); d.setFloat64(i * 24 + 16, b.on ? 1 : 0, true); });
  let h = 0xcbf29ce484222325n;
  const add = (byte: number) => { h = BigInt.asUintN(64, (h ^ BigInt(byte)) * PRIME); };
  for (let i = 0; i < d.byteLength; i++) add(d.getUint8(i));
  for (let i = 0; i < json.length; i++) { const c = json.charCodeAt(i); add(c & 255); add(c >> 8); }
  return h.toString(16).padStart(16, '0');
}

// The stock cue's reach, as the app gives it: speed up to breakSpeed on the break and maxSpeed after; the tip inside the
// miscue ring (the control holds hypot(x, y) <= 1 of tipLimit; 1e-9 for the rounding of x / m); the cue raised 0 to maxElev.
// Written so NaN fails every test.
const fits = ({ speed, a, b, elev = 0 }: Play['shot'], brk: boolean) =>
  speed <= (brk ? CUE.breakSpeed : CUE.maxSpeed) && a * a + b * b <= CUE.tipLimit * CUE.tipLimit * (1 + 1e-9) && elev >= 0 && elev <= CUE.maxElev;
const MAX_STEPS = 30000; // as the rules' ahead(): 30 s of table time

// A new game of `game` at the break, player 0 to break: the unseeded rack, or the rack of a seed (the weekly table).
export function start(game: Game, seed?: number) {
  const [x, y] = breakSpot(), r = rack(game, undefined, undefined, seed), ids = [0, ...r.map(([id]) => id)];
  const mk = (bx: number, by: number): Ball => ({ x: bx, y: by, vx: 0, vy: 0, wx: 0, wy: 0, wz: 0, on: true });
  const B = [mk(x - 1e-3, y), ...r.map(([, bx, by]) => mk(bx, by))]; // above the head string, not on it, as GameScreen racks
  return { B, ids, s: newGame(game) };
}
// One play on the table B (moved in place): the rules after it. Throws on a shot after the game is over, on a stroke the
// stock cue cannot play (online is a matched game: both players on the stock CUE, as the engine strikes when given no
// cue), on a ball in hand the rules do not give or that does not fit there, on balls still moving after MAX_STEPS, and on
// a rules choice (illegal break, push out).
export function play(B: Ball[], ids: number[], s: State, p: Play) {
  if (s.phase === 'over') throw Error('replay: the game is over');
  if (s.choice) throw Error('replay: a rules choice is pending');
  if (!fits(p.shot, s.phase === 'break')) throw Error('replay: the cue cannot play that shot');
  if (p.at && !(s.hand && moveCue(B, p.at[0], p.at[1], s.hand))) throw Error('replay: no ball in hand there');
  if (p.call !== undefined) s = setCall(s, p.call);
  const rec = newRec(p.shot), ev: Ev[] = [];
  strike(B[0], p.shot);
  let n = 0;
  while ((ev.length = 0, step(B, ev))) { record(rec, ev, B, ids); if (++n > MAX_STEPS) throw Error('replay: the balls did not stop'); }
  s = judge(s, rec);
  for (const id of s.spot) spotBall(B, ids.indexOf(id));
  if (s.hand) handCue(B, s.hand);
  return s;
}

// The hash of the table after plays, from a new game of `game` on the unseeded rack (start), each play checked as play().
// shortcut: no choice and no rack seed in the protocol yet; the match server ticket adds both to the messages.
export function replay(game: Game, plays: Play[]) {
  let { B, ids, s } = start(game);
  for (const p of plays) s = play(B, ids, s, p);
  return stateHash(B, s);
}
