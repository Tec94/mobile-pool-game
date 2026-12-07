// A live match played step by step, shot by shot, with the engine and the rules as the game screen plays them: the match
// server's official table, the client's check of it, and the hash both sides compare after every step. In
// exact.test.mjs's list of files that may use only the engine's exact maths.
import { type Ball, breakSpot, CUE, type Cue, type Ev, type Game, rack, step, strike } from '../physics/engine.ts';
import { choose, handCue, type Hand, judge, legalSpot, newGame, newRec, type Player, record, setCall, spotBall, type State, timeUp } from '../rules/rules.ts';
import type { Play, Setup, Step } from './protocol.ts';
import { stick } from '../progress/cues.ts';

// The rules fields that decide the game, in a fixed order. note is the screen's text and a choice's labels are words: a
// copy edit must not split two devices. A new State field fails typecheck here until it is listed or left out on purpose.
const RULED = ['game', 'turn', 'phase', 'breaker', 'balls', 'solids', 'hand', 'callAll', 'call', 'fouls', 'push', 'winner',
  'choice', 'spot', 'foul', 'early', 'bank', 'lit', 'seed'] as const;
true satisfies (Exclude<keyof State, (typeof RULED)[number] | 'note'> extends never ? true : false);
const ruled = (s: State) => JSON.stringify(RULED.map(k => (k === 'choice' ? s.choice?.map(o => [o.turn, o.hand, o.rack]) ?? null : s[k])));

// FNV-1a, 64 bits, over every ball's x, y and on (little-endian float64) and the ruled fields' JSON: pure and the same
// on every JS engine, so no crypto.subtle (async) and no node:crypto.
const PRIME = 0x100000001b3n;
export function stateHash(B: Ball[], s: State) {
  const d = new DataView(new ArrayBuffer(B.length * 24)), json = ruled(s);
  B.forEach((b, i) => { d.setFloat64(i * 24, b.x, true); d.setFloat64(i * 24 + 8, b.y, true); d.setFloat64(i * 24 + 16, b.on ? 1 : 0, true); });
  let h = 0xcbf29ce484222325n;
  const add = (byte: number) => { h = BigInt.asUintN(64, (h ^ BigInt(byte)) * PRIME); };
  for (let i = 0; i < d.byteLength; i++) add(d.getUint8(i));
  for (let i = 0; i < json.length; i++) { const c = json.charCodeAt(i); add(c & 255); add(c >> 8); }
  return h.toString(16).padStart(16, '0');
}

// A cue's reach (the stock cue's unless given), as the app gives it: speed up to breakSpeed on the break and maxSpeed after;
// the tip inside the miscue ring (the control holds hypot(x, y) <= 1 of tipLimit; 1e-9 for the rounding of x / m); the cue
// raised 0 to maxElev. Written so NaN fails every test.
export const fits = ({ speed, a, b, elev = 0 }: Play['shot'], brk: boolean, cue: Cue = CUE) =>
  speed <= (brk ? cue.breakSpeed : cue.maxSpeed) && a * a + b * b <= cue.tipLimit * cue.tipLimit * (1 + 1e-9) && elev >= 0 && elev <= cue.maxElev;
const MAX_STEPS = 30000; // as the rules' ahead(): 30 s of table time
// The stick seat p strikes with (#253): its cue from the setup with its stats, no trick (stick's on); the stock cue when
// the setup has no cues. The game screen strikes both seats' shots with these too.
export const cueAt = (m: Setup, p: number): Cue => { const h = m.cues?.[p]; return h ? stick(h.cue, false, h) : CUE; };

// A match's table: the balls, their numbers (ids[i] is ball i's), the rules' state, the frames won, the steps played, and
// how long the last step's balls rolled in ms of table time (an engine step is 1 ms): the next shot clock starts after.
export interface Table { B: Ball[]; ids: number[]; s: State; score: [number, number]; n: number; roll: number }

// The rack laid before step n: every rack of a match has its own seed (the app draws one offline), from the match's seed
// and n, so both sides lay the same one. No seed = the engine's fixed rack.
export const rackAt = (m: Setup, s: State, n: number) => {
  const [x, y] = breakSpot(), r = rack(m.game, undefined, undefined, m.seed === undefined ? undefined : (m.seed + Math.imul(n, 0x9e3779b9)) | 0);
  const mk = (bx: number, by: number): Ball => ({ x: bx, y: by, vx: 0, vy: 0, wx: 0, wy: 0, wz: 0, on: true });
  return { B: [mk(x - 1e-3, y), ...r.map(([, bx, by]) => mk(bx, by))], ids: [0, ...r.map(([id]) => id)], s }; // above the head string, not on it, as GameScreen racks
};
// Player 0 (the host) breaks the first rack.
export const begin = (m: Setup): Table => ({ ...rackAt(m, newGame(m.game, 0, m.callAll), 0), score: [0, 0], n: 0, roll: 0 });
export const matchOver = (m: Setup, t: Table) => Math.max(...t.score) >= m.race;
// The server's table, laid over the screen's, ends the match the screen had not seen end (was = the screen's frames
// won): it pays then. A finished match entered again, or synced again after its end, pays nothing.
export const endsAt = (m: Setup, was: readonly number[], t: Table) => matchOver(m, t) && Math.max(...was) < m.race;
// The frame is over and the match is not: the next rack, its break to the other player (WPA 1.3). Laid when the next
// step comes, or when a player asks for it on the screen: both before step t.n, so both lay the same rack.
export const nextRack = (m: Setup, t: Table): Table => ({ ...t, ...rackAt(m, newGame(m.game, (1 - t.s.breaker) as Player, m.callAll), t.n) });

// The cue ball in hand put exactly at (x, y), where the rules let it lie. The shooter's screen puts it there too before
// the strike, so both tables strike the same ball. False = it may not lie there.
export function placeCue(B: Ball[], x: number, y: number, hand: Hand) {
  if (!hand || !legalSpot(B, x, y, hand)) return false;
  Object.assign(B[0], { x, y, vx: 0, vy: 0, wx: 0, wy: 0, wz: 0, z: 0, vz: 0, on: true });
  return true;
}

// The frames won, after a ruling.
const won = (score: [number, number], s: State) => { const x: [number, number] = [...score]; if (s.phase === 'over' && s.winner !== -1) x[s.winner]++; return x; };
// The table after one step. Throws on a step after the match is over, on a pick the rules do not offer, on a shot while
// a pick is pending, on a stroke the shooter's cue cannot play (cueAt), on a ball in hand the rules do not give or that
// may not lie there, on a push out the rules do not allow, and on balls still moving after MAX_STEPS. t is left as it was.
// see = shown the balls and the events after every engine step of a shot (accuracy.ts); it must not change them.
export function play(m: Setup, t0: Table, p: Step, see?: (B: Ball[], ev: Ev[]) => void): Table {
  if (matchOver(m, t0)) throw Error('replay: the game is over');
  const t = t0.s.phase === 'over' ? nextRack(m, t0) : t0, n = t.n + 1, B = t.B.map(b => ({ ...b }));
  if (p.t === 'pick') {
    if (!t.s.choice?.[p.i]) throw Error('replay: no such choice');
    const s = choose(t.s, p.i);
    return s.phase === 'break' ? { ...t, ...rackAt(m, s, t.n), n, roll: 0 } : { ...t, B, s, n, roll: 0 };
  }
  let s = t.s;
  if (s.choice) throw Error('replay: a rules choice is pending');
  if (p.t === 'timeout') { const r = timeUp(s); return { ...t, B, s: r, n, score: won(t.score, r), roll: 0 }; } // the cue ball at rest where it lies is where the ball in hand starts
  const cue = cueAt(m, s.turn);
  if (!fits(p.shot, s.phase === 'break', cue)) throw Error('replay: the cue cannot play that shot');
  if (p.push && !s.push) throw Error('replay: no push out here');
  if (p.at && !placeCue(B, p.at[0], p.at[1], s.hand)) throw Error('replay: no ball in hand there');
  if (p.call !== undefined) s = setCall(s, p.call);
  const rec = newRec(p.shot), ev: Ev[] = [];
  strike(B[0], p.shot, cue);
  let k = 0;
  while ((ev.length = 0, step(B, ev))) { record(rec, ev, B, t.ids); see?.(B, ev); if (++k > MAX_STEPS) throw Error('replay: the balls did not stop'); }
  s = judge(s, rec, !!p.push);
  for (const id of s.spot) spotBall(B, t.ids.indexOf(id));
  if (s.hand) handCue(B, s.hand);
  return { B, ids: t.ids, s, score: won(t.score, s), n, roll: k };
}

// The hash of the table after plays, from a new game of `game` on the fixed rack, player 0 to break, one frame.
export function replay(game: Game, plays: Play[]) {
  const m: Setup = { game, race: 1, callAll: true };
  const t = plays.reduce((t, p, turn) => play(m, t, { t: 'shot', turn, ...p }), begin(m));
  return stateHash(t.B, t.s);
}
