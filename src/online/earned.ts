// The player's pay so far in a live match, for an app that was killed in the match and opened again in it: one step of the
// match server's log played (replay.ts play), and the player's shot noted in l as the table screen notes it when it is ruled
// (useGameLoop.ts noteShot, GameScreen.tsx apply), so the end pays what it pays a player who never left.
import { candsFor, potPay } from '../ai/turn.ts';
import { fouled, hustler, type Ledger, newRack, noteShot, rackOver, type Vs } from '../progress/pay.ts';
import { newRec, record } from '../rules/rules.ts';
import type { Setup, Step } from './protocol.ts';
import { cueAt, nextRack, placeCue, play, type Table } from './replay.ts';

export function noted(l: Ledger, m: Setup, t0: Table, p: Step, seat: 0 | 1, vs: Vs): Table {
  const at = t0.s.phase === 'over' ? nextRack(m, t0) : t0, mine = p.t === 'shot' && at.s.turn === seat, rec = newRec(p.t === 'shot' ? p.shot : undefined);
  const t = play(m, at, p, mine ? (B, ev) => record(rec, ev, B, at.ids) : undefined), s = t.s, over = s.phase === 'over';
  if (mine) {
    const B = at.B.map(b => ({ ...b })), brk = at.s.phase === 'break'; // the called pocket decides the ruling (play), and no pay reads it
    if (p.at) placeCue(B, p.at[0], p.at[1], at.s.hand);
    const pay = potPay(brk || !rec.pots.length ? [] : candsFor(B, at.ids, at.s), rec, at.s, s, l.run, vs, cueAt(m, seat).tipLimit);
    noteShot(l, pay, fouled(s), brk && over && s.winner === seat, hustler(vs), over && s.winner === 1 - seat, !over && s.turn !== seat);
  }
  if (over && s.winner !== -1) rackOver(l, s.winner === seat, hustler(vs));
  if (s.phase === 'break') newRack(l);
  return t;
}
