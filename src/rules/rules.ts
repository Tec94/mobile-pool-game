'worklet'; // every function here also runs on the AI's worklet runtime (src/ai/think.ts): define a function before its callers
// 8-ball and 9-ball rules: WPA Rules of Play, effective 2026-10-21 (wpapool.com/rules). Rule numbers below are that
// edition's (8-ball is section 4, 9-ball section 5, fouls section 3). Pure TS: the screen feeds it what happened on
// a shot (Rec, built from the engine's events) and draws what it decides (State).
// Not built, because the engine or a phone cannot produce them: 3.4 foot on floor, 3.6 touched ball, 3.7 double hit,
// 3.8 push shot, 3.9 balls still moving (the screen does not let a shot start), 3.12, 3.14, 3.15, stalemate.
// shortcut: no called safety (1.7), no three-ball break rule (5.3c is a tournament regulation), a ball frozen to a
// rail counts as driven to it (2.7), and on an open table the 8 may not be hit first even when a whole group is
// already down (4.4, last sentence), so with the 8 alone there every shot is a foul; a call names a pocket only, so any legal ball in the called pocket counts (1.7
// asks for ball and pocket), and no shot is obvious enough to need no call; no spotting of the nearest ball when every legal ball is above the head string (1.6).
// Add them when a real game shows the need.
import { asin, atan2, type Ball, cos, type Cue, type Ev, type Game, HOLES, hyp, P, POCKET, RAISED, type Shot, sin, step, strike } from '../physics/engine.ts';
const sq = (x: number) => x * x; // not ** : see the exact maths in the engine

export type Hand = false | 'any' | 'kitchen'; // cue ball in hand: anywhere, or above the head string (the kitchen)
export type Player = 0 | 1;
// A decision the rules give to the player at the table. rack = rack again, with `turn` to break.
export interface Option { label: string; turn?: Player; hand?: Hand; rack?: boolean }
export interface State {
  game: Game; turn: Player; phase: 'break' | 'play' | 'over';
  breaker: Player;        // who broke this rack: the break alternates (1.3)
  balls: number[];        // object balls on the table
  solids: -1 | Player;    // 8-ball: who has balls 1 to 7; -1 = open table
  hand: Hand;
  callAll: boolean;       // 8-ball: true = call every shot (1.7), false = call only the 8
  call: number;           // the called pocket (index into HOLES), -1 = none
  fouls: [number, number];// 9-ball: fouls in a row
  push: boolean;          // 9-ball: the next shot may be a push out (5.4)
  winner: -1 | Player;
  choice: Option[] | null;// the player to shoot picks one before play goes on
  spot: number[];         // balls the table must put back on the foot spot (1.5)
  note: string;           // the ruling on the last shot, for the screen
  foul: boolean;          // the last shot was a foul (the note may say something else when it ended the rack)
  early: boolean;         // 8-ball: the rack was lost on an 8 potted before its group was cleared
  bank: 0 | 1 | 2;        // 8-ball bank shots, an app option: 0 off, 1 the 8 must be banked, 2 every ball
  lit: number[];          // the two adjacent cushions the coming shot must bank off; [] = no bank needed
  seed: number;           // picks the next lit pair
}
// What happened on one shot. first = number of the first ball the cue ball hit (-1 none); pots in the order they fell;
// rails = object balls driven to a rail; railAfter = some ball reached a rail after the first hit; crossed = the cue
// ball crossed the head string, or hit a ball on or below it (3.11); cush = [ball number, cushion, how far it turned
// the ball in radians] of each touch of a cushion nose by an object ball, and by the cue ball before its first hit (a kick).
// For what a pot is paid as (potKind, jumped, massed): shot = the stroke; high = the cue ball's greatest height before
// its first hit, m; bend = how far its direction has turned from the strike (from) to its first hit, radians.
export interface Rec { first: number; pots: { id: number; pocket: number }[]; off: number[]; rails: number[]; railAfter: boolean; crossed: boolean; cush: number[][]; shot?: Shot; high: number; bend: number; from?: number }
export const newRec = (shot?: Shot): Rec => ({ first: -1, pots: [], off: [], rails: [], railAfter: false, crossed: false, cush: [], shot, high: 0, bend: 0 });

export const newGame = (game: Game, breaker: Player = 0, callAll = true, bank: 0 | 1 | 2 = 0, seed = 0): State => ({
  game, turn: breaker, breaker, phase: 'break', balls: Array.from({ length: game === 8 ? 15 : 9 }, (_, i) => i + 1), solids: -1,
  hand: 'kitchen', callAll, call: -1, fouls: [0, 0], push: false, winner: -1, choice: null, spot: [], note: '', foul: false, early: false, bank, lit: [], seed,
});

// The six cushions a ball can bank off, round the table: the y = 0 rail's head half (0) and foot half (1), the foot rail
// (2), the y = W rail's foot half (3) and head half (4), the head rail (5). Neighbours share a pocket.
// nose(k) = its nose line [x0, y0, x1, y1] from pocket point to pocket point (POCKET in the engine).
export function nose(k: number) {
  const { L, W } = P, { cc, sc } = POCKET, m = L / 2;
  return [[cc, 0, m - sc, 0], [m + sc, 0, L - cc, 0], [L, cc, L, W - cc], [L - cc, W, m + sc, W], [m - sc, W, cc, W], [0, W - cc, 0, cc]][k];
}
export const ENDS = [[0, 4], [4, 1], [1, 3], [3, 5], [5, 2], [2, 0]]; // the pockets at the two ends of each cushion
// The cushion whose nose a ball centred at (x, y) touches (centre within `within`, a radius when left out, of the nose line), or -1: a pocket jaw or point
// is no cushion to bank off.
export function cushionAt(x: number, y: number, within?: number) {
  const near = within ?? P.R;
  for (let k = 0; k < 6; k++) {
    const [a, b, c, d] = nose(k), ex = c - a, ey = d - b, l = Math.sqrt(ex * ex + ey * ey), t = ((x - a) * ex + (y - b) * ey) / (l * l);
    if (t >= 0 && t <= 1 && Math.abs((x - a) * ey - (y - b) * ex) / l < near) return k;
  }
  return -1;
}

const nearest = (x: number, y: number) => { let k = 0, best = Infinity; HOLES.forEach((h, i) => { const d = sq(h[0] - x) + sq(h[1] - y); if (d < best) { best = d; k = i; } }); return k; };
// Add one engine step's events to the record. ids[i] = the number of ball i; ball 0 is the cue ball.
export function record(r: Rec, ev: Ev[], B: Ball[], ids: number[]) {
  const head = P.L / 4, rail = (id: number) => { if (id && !r.rails.includes(id)) r.rails.push(id); if (r.first >= 0) r.railAfter = true; };
  for (const e of ev) {
    const id = ids[e.a];
    if (e.t === 'bb') {
      const other = ids[e.b!];
      if (!id && r.first < 0) { r.first = other; r.crossed ||= e.x > head || B[e.b!].x >= head; }
    } else if (e.t === 'rail') {
      if (!id && r.first < 0 && e.x > head) r.crossed = true;
      const k = cushionAt(e.x, e.y); if (k >= 0 && (id || r.first < 0)) r.cush.push([id, k, e.turn ?? Math.PI]);
      rail(id);
    } else if (e.t === 'pocket') { r.pots.push({ id, pocket: nearest(e.x, e.y) }); rail(id); } // 2.7: a potted ball counts as driven to a rail
    else if (e.t === 'off') { r.off.push(id); rail(id); }
  }
  const c = B[0]; // after the events: on the step of the first hit the cue ball already goes another way
  if (r.first < 0 && c.on && (c.vx || c.vy)) { const d = atan2(c.vy, c.vx); r.from ??= d; r.bend = Math.abs(atan2(sin(d - r.from), cos(d - r.from))); r.high = Math.max(r.high, c.z || 0); }
}

// What a pot was, by what happened on the table and not by what was aimed. kicks = the cushions the cue ball came off
// before its first hit; bank = the potted ball came off a cushion that does not end at its pocket; combo = the potted
// ball was not the first ball hit. A touch counts when it turns the ball by 20 degrees or more, so a ball that
// brushes the rail beside its pocket is a direct pot.
const TURN = 20 * Math.PI / 180;
export function potKind(r: Rec, p: { id: number; pocket: number }) {
  const off = (id: number) => r.cush.filter(c => c[0] === id && c[2] >= TURN);
  return { kicks: off(0).length, bank: off(p.id).some(c => !ENDS[c[1]].includes(p.pocket)), combo: p.id !== r.first };
}
// A jump: the cue ball was 3 cm or more off the cloth before its first hit. A massé: the cue raised 4 degrees or more
// and the cue ball's line 5 degrees or more off its line at the strike when it hit, with no cushion between. The
// height and the turn are there so that a cue tilted a little does not make a lucky pot a skilled one.
export const jumped = (r: Rec) => r.high >= 0.03;
export const massed = (r: Rec) => (r.shot?.elev ?? 0) >= RAISED && r.bend >= 5 * Math.PI / 180 && !r.cush.some(c => !c[0]);

// The shooter's own balls still on the table (8-ball, groups decided).
const own = (s: State, p: Player) => (s.solids < 0 ? [] : s.balls.filter(id => id !== 8 && (id < 8) === (s.solids === p)));
// 9-ball: the ball that must be hit first.
export const lowest = (s: State) => Math.min(...s.balls);
// The cue ball may hit ball id first on this shot (3.3): 9-ball the lowest ball; 8-ball on the break any ball, on an
// open table any ball but the 8, else the shooter's group, and the 8 once the group is down.
export function legalFirst(s: State, id: number) {
  if (s.game === 9) return id === lowest(s);
  const mine = own(s, s.turn);
  return s.phase === 'break' || (s.solids < 0 ? id !== 8 : mine.length ? mine.includes(id) : id === 8);
}
// 8-ball with the groups set: the balls the table marks as the shooter's own, or the 8 once they are down.
export const marked = (B: Ball[], ids: number[], s: State) => (s.solids < 0 ? [] : B.filter((b, i) => i && b.on && legalFirst(s, ids[i])));
// The shooter has no straight line from the cue ball to any part of a ball that may be hit first (Escape Artist):
// every line across every such ball meets another ball first.
export function hooked(B: Ball[], ids: number[], s: State) {
  const c = B[0], D = 2 * P.R, on = B.map((_, i) => i).filter(i => i && B[i].on);
  for (const t of on) {
    if (!legalFirst(s, ids[t])) continue;
    const mid = atan2(B[t].y - c.y, B[t].x - c.x), half = asin(Math.min(1, D / hyp(B[t].x - c.x, B[t].y - c.y)));
    for (let k = -20; k <= 20; k++) {
      const a = mid + half * k / 20.5, ux = cos(a), uy = sin(a);
      // how far along the line the cue ball goes before it meets ball i
      const reach = (i: number) => { const x = B[i].x - c.x, y = B[i].y - c.y, along = x * ux + y * uy, side = x * uy - y * ux; return along > 0 && Math.abs(side) < D ? along - Math.sqrt(D * D - side * side) : Infinity; };
      const far = reach(t); if (on.every(i => i === t || reach(i) >= far)) return false;
    }
  }
  return true;
}
export const onEight = (s: State) => s.game === 8 && s.phase === 'play' && s.solids >= 0 && !own(s, s.turn).length;
// The rack s ended on by's own shot and by won it outright: the 8, or the 9 last. Not given (a foul on the 8, three fouls),
// nor the 9 with balls left (on the break, a combination): pay.ts rackOver's ran, for the Chinese Masters' x10.
export const ranOut = (by: Player, s: State) => s.winner === by && (s.game === 8 || !s.balls.length);
// The shooter must call a pocket before this shot: on every shot but the break with Call every shot, else on the 8 (4.8c).
export const canCall = (s: State) => s.game === 8 && s.phase === 'play' && (s.callAll || onEight(s));
export const setCall = (s: State, pocket: number): State => ({ ...s, call: pocket });

// A pot is banked when the ball touched a lit cushion that does not end at its pocket (else it ran down the rail), or the
// cue ball kicked off a lit cushion before its first hit.
export const banked = (s: Pick<State, 'lit'>, r: Rec, p: { id: number; pocket: number }) =>
  r.cush.some(([id, k]) => s.lit.includes(k) && (id ? id === p.id && !ENDS[k].includes(p.pocket) : true));

// Rule on a finished shot. push = the shooter declared a push out (9-ball, 5.4).
function rule(s: State, r: Rec, push: boolean): State {
  const me = s.turn, opp = (1 - me) as Player, brk = s.phase === 'break', G = s.game;
  const pots = r.pots.filter(p => p.id), scratch = pots.length < r.pots.length || r.off.includes(0);
  const gone = (id: number) => pots.some(p => p.id === id) || r.off.includes(id);
  const mine = own(s, me), legal = (id: number) => legalFirst(s, id);
  // 3.1, 3.5, 3.3, 3.2, 3.11, 3.3, and the 9-ball break (5.3b). A push out suspends 3.2 and 3.3.
  const foul = scratch ? 'scratch' : r.off.length ? 'ball off the table' : push ? ''
    : r.first < 0 ? 'no ball hit' : !legal(r.first) ? 'wrong ball first'
    : s.hand === 'kitchen' && !r.crossed ? 'ball behind the head string played from behind it'
    : pots.length ? '' : brk ? (G === 9 && r.rails.length < 4 ? 'fewer than four balls to a rail' : '') : r.railAfter ? '' : 'no rail after contact';
  const n: State = { ...s, phase: 'play', balls: s.balls.filter(id => !gone(id)), hand: false, call: -1, push: false, choice: null, spot: [], note: foul && `Foul: ${foul}.`, foul: !!foul, early: false, fouls: [s.fouls[0], s.fouls[1]] };
  const spot = (id: number) => { n.balls.push(id); n.spot.push(id); };
  const pass = (hand: Hand = false) => { n.turn = opp; n.hand = hand; n.note ||= `${pots.length ? 'Not your ball' : 'No pot'}: the turn passes.`; }; // a turn never passes without a reason
  const over = (w: Player, why: string) => { n.phase = 'over'; n.winner = w; n.hand = false; n.note = why; };

  if (G === 9) {
    if (gone(9) && (foul || push || r.off.includes(9))) spot(9); // 5.6
    if (foul) { pass('any'); if (++n.fouls[me] >= 3) over(opp, 'Three fouls in a row.'); return n; } // 5.8
    n.fouls[me] = 0;
    if (push) { pass(); n.note = 'Push out.'; n.choice = [{ label: 'Shoot' }, { label: 'Pass it back', turn: me }]; return n; }
    if (n.spot.length === 0 && gone(9)) over(me, 'The 9 is down.');
    else if (!pots.length) pass();
    n.push = brk;
    return n;
  }

  if (brk) { // 4.3
    if (gone(8)) spot(8);
    if (pots.some(p => p.id === 8)) {
      n.note += ' The 8 went down on the break.';
      if (foul) { pass(); n.choice = [{ label: 'Spot the 8, ball in hand behind the line', hand: 'kitchen' }, { label: 'Break again', rack: true }]; } // (f)
      else n.choice = [{ label: 'Spot the 8 and play on' }, { label: 'Break again', rack: true }]; // (e)
    } else if (foul) { // (g), (h)
      pass(scratch ? 'kitchen' : false);
      if (!scratch) n.choice = [{ label: 'Play it as it lies' }, { label: 'Ball in hand behind the line', hand: 'kitchen' }];
    } else if (!pots.length && r.rails.length < 4) { // (d)
      pass(); n.note = 'Illegal break: fewer than four balls to a rail.';
      n.choice = [{ label: 'Play it as it lies' }, { label: 'Rack again and break', rack: true }, { label: 'Make them break again', rack: true, turn: me }];
    } else if (!pots.length) pass(); // (c): a ball down and no foul keeps the breaker at the table, and the table stays open
    return n;
  }
  if (gone(8)) { // 4.8, and the win
    const eight = pots.find(p => p.id === 8 && p.pocket === s.call), win = !foul && onEight(s) && !!eight && (!s.lit.length || banked(s, r, eight));
    n.early = !win && !r.off.includes(8) && !foul && !onEight(s);
    over(win ? me : opp, win ? 'The 8 is down.' : `Lost the rack: the 8 ${r.off.includes(8) ? 'left the table' : foul ? 'went down on a foul' : !onEight(s) ? 'went down early' : !eight ? 'went in a pocket that was not called' : 'went in without a bank'}.`);
    return n;
  }
  if (foul) { pass('any'); return n; } // 4.9
  // Call every shot: a pot counts only in the called pocket (1.7); no call, no pot counts. Else every pot counts. Then,
  // with cushions lit, only a banked pot counts.
  const called = pots.filter(p => !s.callAll || p.pocket === s.call), good = called.filter(p => !s.lit.length || banked(s, r, p));
  if (pots.length && !good.length) n.note = called.length ? 'No bank: the turn passes.' : 'Wrong pocket: the turn passes.';
  if (s.solids < 0) { // 4.4: the first ball legally potted decides the groups
    const p = good[0];
    if (p) { n.solids = p.id < 8 ? me : opp; n.note = `${p.id < 8 ? 'Solids' : 'Stripes'}.`; } else pass();
  } else if (!good.some(p => mine.includes(p.id))) pass(); // 4.5
  return n;
}

// Bank shots: light a new pair of adjacent cushions for the player now to shoot, when the option asks for a bank.
function light(n: State): State {
  if (!(n.game === 8 && n.phase === 'play' && (n.bank === 2 || (n.bank === 1 && onEight(n))))) return { ...n, lit: [] };
  const seed = (Math.imul(n.seed, 1664525) + 1013904223) >>> 0, k = (seed >>> 16) % 6; // an LCG: its high bits are the random ones
  return { ...n, seed, lit: [k, (k + 1) % 6] };
}
export function judge(s: State, r: Rec, push = false): State { return light(rule(s, r, push)); }
// The shot clock ran out (a live match): WPA makes it a standard foul, ruled as a stroke that touched nothing, so the
// foul's own rules follow: the break's (4.3), the cue ball in hand, the fouls in a row (5.8).
export const timeUp = (s: State): State => { const n = judge(s, newRec()); return { ...n, note: n.note.replace('no ball hit', 'the shot clock ran out') }; };
// A whole shot played ahead on a copy of the table, with its ruling (the Seer's Omen). The engine has no randomness, so
// this is what the shot does. null = the balls did not come to rest within maxSteps.
export function ahead(B: Ball[], ids: number[], s: State, shot: Shot, stick: Cue, maxSteps = 30000) {
  const S = B.map(b => ({ ...b })), r = newRec(shot), ev: Ev[] = []; let n = 0, mv = true;
  strike(S[0], shot, stick);
  while (mv && n++ < maxSteps) { ev.length = 0; mv = step(S, ev); record(r, ev, S, ids); }
  return mv ? null : { r, next: judge(s, r) };
}

// The player to shoot took option i of the choice.
export function choose(s: State, i: number): State {
  const o = s.choice![i], turn = o.turn ?? s.turn;
  return o.rack ? newGame(s.game, turn, s.callAll, s.bank, s.seed) : light({ ...s, choice: null, turn, hand: o.hand ?? s.hand });
}

// --- Where balls may go ---------------------------------------------------------------------------------------------
const clear = (B: Ball[], i: number, x: number, y: number, gap = 0) => B.every((b, k) => k === i || !b.on || sq(b.x - x) + sq(b.y - y) >= sq(2 * P.R + gap));
// May the cue ball lie here? On the playing surface, touching no ball, and above the head string when the rules say so.
const EDGE = 0.96 * P.R; // a ball at rest on a cushion: its centre is 0.963 R from the nose line
export const legalSpot = (B: Ball[], x: number, y: number, hand: Hand) =>
  x >= EDGE && x <= P.L - EDGE && y >= EDGE && y <= P.W - EDGE && (hand !== 'kitchen' || x < P.L / 4) && clear(B, 0, x, y);
// Move the cue ball in hand towards (x, y): held on the table, and slid round a ball in the way. False = it cannot go there.
export function moveCue(B: Ball[], x: number, y: number, hand: Hand) {
  const lim = (v: number, hi: number) => Math.max(P.R, Math.min(hi - P.R, v));
  x = lim(x, hand === 'kitchen' ? P.L / 4 + P.R - 1e-3 : P.L); y = lim(y, P.W);
  for (let k = 1; k < B.length; k++) { const b = B[k], dx = x - b.x, dy = y - b.y, d = Math.sqrt(dx * dx + dy * dy), m = 2 * P.R + 1e-4;
    if (b.on && d < m && d > 0) { x = b.x + dx / d * m; y = b.y + dy / d * m; break; } }
  if (!legalSpot(B, x, y, hand)) return false;
  Object.assign(B[0], { x, y, vx: 0, vy: 0, wx: 0, wy: 0, wz: 0, z: 0, vz: 0, on: true });
  return true;
}
// Put the cue ball in hand on the table: where it lies if that is legal, else the free place nearest the head spot.
export function handCue(B: Ball[], hand: Hand) {
  const c = B[0], hx = P.L / 4 - 1e-3, hy = P.W / 2; if (c.on && legalSpot(B, c.x, c.y, hand)) return;
  let best = Infinity, bx = hx, by = hy;
  for (let x = hx; x >= P.R; x -= P.R / 2) for (let k = -Math.floor(hy / P.R * 2) + 2; hy + k * P.R / 2 <= P.W - P.R; k++) {
    const y = hy + k * P.R / 2, d = sq(x - hx) + sq(y - hy); if (d < best && legalSpot(B, x, y, hand)) { best = d; bx = x; by = y; } }
  Object.assign(c, { x: bx, y: by, vx: 0, vy: 0, wx: 0, wy: 0, wz: 0, z: 0, vz: 0, on: true });
}
// 1.5: spot ball i on the long string, as near the foot spot as it fits, towards the foot rail first; a hair off the cue ball.
export function spotBall(B: Ball[], i: number) {
  const y = P.W / 2, x0 = 0.75 * P.L, ok = (x: number) => clear(B, i, x, y) && (!B[0].on || sq(B[0].x - x) + sq(B[0].y - y) >= sq(2 * P.R + 1e-3));
  let x = x0; while (x <= P.L - P.R && !ok(x)) x += 5e-4;
  if (x > P.L - P.R) { x = x0; while (x > P.R && !ok(x)) x -= 5e-4; }
  Object.assign(B[i], { x, y, vx: 0, vy: 0, wx: 0, wy: 0, wz: 0, z: 0, vz: 0, on: true });
}

// --- The free table: places on the grid of docs/workshop-format.md -------------------------------------------------
export const GRID = 1e-4; // m: a place in a layout is whole steps of 0.1 mm from the head-left corner of the playing surface
export type Spot = [id: number, x: number, y: number]; // a ball of a layout: its number (0 = the cue ball), and its place in steps
const snap = (v: number) => Math.round(v / GRID), held = (v: number, hi: number) => Math.max(P.R, Math.min(hi - P.R, v));
// May ball i of layout T (T.length = a new one) lie at grid place (x, y)? Tested in whole steps, so a legal layout is still legal once saved and read.
export const maySit = (T: Spot[], i: number, x: number, y: number) =>
  x * GRID >= EDGE && x * GRID <= P.L - EDGE && y * GRID >= EDGE && y * GRID <= P.W - EDGE && T.every(([, a, b], k) => k === i || sq(a - x) + sq(b - y) >= sq(2 * P.R / GRID));
// Drag ball i towards the finger at (x, y) metres, as moveCue moves the cue ball. T itself = it cannot go there and stays.
export function slideBall(T: Spot[], i: number, x: number, y: number): Spot[] {
  x = held(x, P.L); y = held(y, P.W);
  for (let k = 0; k < T.length; k++) { const bx = T[k][1] * GRID, by = T[k][2] * GRID, dx = x - bx, dy = y - by, d = Math.sqrt(dx * dx + dy * dy), m = 2 * P.R + 1e-4;
    if (k !== i && d < m && d > 0) { x = bx + dx / d * m; y = by + dy / d * m; break; } }
  const gx = snap(x), gy = snap(y);
  return maySit(T, i, gx, gy) ? T.map((b, k) => (k === i ? [b[0], gx, gy] : b)) : T;
}
// The place nearest (x, y) that is ok, in metres: rings half a radius apart, a point each quarter radius or so. Farther than the table is long and wide there is none.
function freeSpot(x: number, y: number, ok: (x: number, y: number) => boolean): [number, number] | undefined {
  for (let k = 0; k * P.R / 2 <= P.L + P.W; k++) for (let j = 0, n = Math.max(1, 12 * k); j < n; j++) {
    const a = 2 * Math.PI * j / n, r = k * P.R / 2, px = x + r * cos(a), py = y + r * sin(a);
    if (ok(px, py)) return [px, py];
  }
}
// The grid place for a new ball tapped at (x, y) metres: there, held on the table, else the nearest free place, or none.
export function nearSpot(T: Spot[], x: number, y: number): [number, number] | undefined {
  const at = freeSpot(held(x, P.L), held(y, P.W), (a, b) => maySit(T, T.length, snap(a), snap(b)));
  return at && [snap(at[0]), snap(at[1])];
}
// After a scratch on the free table: the cue ball back at (x, y), where it was struck from, or on the nearest free place when a ball lies there.
export function cueBack(B: Ball[], x: number, y: number) {
  if (!clear(B, 0, x, y)) [x, y] = freeSpot(x, y, (a, b) => legalSpot(B, a, b, 'any')) ?? [x, y];
  Object.assign(B[0], { x, y, vx: 0, vy: 0, wx: 0, wy: 0, wz: 0, z: 0, vz: 0, on: true });
}
