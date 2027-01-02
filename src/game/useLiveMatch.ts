// A live match against a friend or the queue (#249): the friend's steps and aim, as the match server sends them, go on the
// table, and the player's aim goes to them. Game (GameScreen.tsx) makes the player's own strikes and rulings, and says each
// step back to the server as it is ruled.
import { type RefObject, useEffect, useRef } from 'react';
import { type Ball, type Shot, strike } from '../physics/engine';
import { newLook } from '../render/balls';
import { LEVEL } from '../render/tip';
import { choose, legalFirst, newGame, newRec, type Rec, setCall, type State, timeUp } from '../rules/rules';
import { nearest, wrap } from '../shot/aim';
import type { Settled } from '../progress/pay';
import type { Live } from '../online/device';
import { glide, next, onScreen } from '../online/match';
import { AIM_SEND } from '../online/protocol';
import { cueAt, endsAt, matchOver, placeCue, type Table as Official } from '../online/replay';
import type { ShotStore } from '../ui/ShotControls';
import type { TipStore } from '../ui/TipControl';
import type { Table } from './GameScreen';

// A live match's official table (src/online/replay.ts), as Game plays it.
export const laid = (t: Pick<Official, 'B' | 'ids' | 's'>) => { const B = t.B.map(b => ({ ...b })); return { B, ids: [...t.ids], look: newLook(B), rules: t.s, rec: null as Rec | null, push: false }; };

// The refs and calls of Game that the friend's steps play through. live and seat = the match's setup and the player's seat,
// fixed for the life of the screen; stepping = the step on the table now (-1 none), which Game reports once ruled; pre =
// the balls at the strike, for the pay.
export interface LiveCtx {
  net?: Live; live?: ReturnType<Live['now']>['setup']; seat: number; game: 8 | 9; callAll: boolean;
  table: RefObject<Table>; score: RefObject<[number, number]>; end: RefObject<Settled | null>; moving: RefObject<boolean>; lining: RefObject<boolean>; stepping: RefObject<number>; pre: RefObject<Ball[]>;
  shot: ShotStore; tip: TipStore; shut: () => boolean; shotOf: (power: number) => Shot; apply: RefObject<(s: State) => void>; payLive: (s: State) => void;
  paint: (again?: boolean) => void; redraw: () => void; wake: RefObject<() => void>;
}

// follow = show the friend's aim from here (a rack just laid); aimMoved = the player dragged the cue ball in hand.
export function useLiveMatch({ net, live, seat, game, callAll, table, score, end, moving, lining, stepping, pre, shot, tip, shut, shotOf, apply, payLive, paint, redraw, wake }: LiveCtx) {
  // A live match: the friend's cue as they aim (#251), shown as the AI lines up (useAiTurn.ts lineUp): the stick and its
  // guide, the rail and the tip, locked, and the cue ball in hand where they hold it. Each aim heard glides on from where
  // the cue is drawn (match.ts glide).
  // shortcut: the friend's guide is drawn with the House Cue's stick and aim, in an own-stats match too; draw their cue's if it misleads.
  // shortcut: the cue ball in hand jumps between spots; glide it if that shows.
  const gliding = useRef({ shot: null as Shot | null, raf: 0 }); // the friend's cue as drawn last, and the frame asked for
  const follow = () => {
    const g = gliding.current, from = g.shot, t0 = performance.now(); cancelAnimationFrame(g.raf);
    const go = (now: number) => {
      const a = net!.now().aim, to = a?.shot, t = table.current, c = t.B[0];
      if (!to || t.rules.turn === seat || t.rules.phase === 'over' || moving.current || t.rec || stepping.current >= 0) return; // the friend shot, the turn went, or the rack is not laid yet
      if (a.at && (c.x !== a.at[0] || c.y !== a.at[1]) && placeCue(t.B, a.at[0], a.at[1], t.rules.hand)) paint(); // pull() places it exactly again for the shot
      const s = g.shot = from ? glide(from, to, now - t0) : to, k = cueAt(live!, t.rules.turn), top = t.rules.phase === 'break' ? k.breakSpeed : k.maxSpeed;
      lining.current = true; shot.set({ aim: s.ang, power: Math.min(1, s.speed / top), shown: true });
      tip.set({ x: s.a / k.tipLimit, y: s.b / k.tipLimit, elev: Math.round((s.elev ?? 0) * 180 / Math.PI) });
      if (s !== to) g.raf = requestAnimationFrame(go);
    };
    g.raf = requestAnimationFrame(go);
  };
  if (net) net.aimed.current = follow;
  useEffect(() => () => { cancelAnimationFrame(gliding.current.raf); if (net) net.aimed.current = () => {}; }, []); // the screen is gone: no glide on its table
  // The friend's step plays, or the table is laid again: their aim is put away, and the real shot is drawn from here.
  const unline = () => {
    cancelAnimationFrame(gliding.current.raf); gliding.current.shot = null;
    if (lining.current) { lining.current = false; tip.set(LEVEL); shot.set({ power: 0, shown: false }); }
  };
  // A live match: the player's aim goes to the friend as it changes, from the store and not React state (no render per
  // touch), AIM_SEND apart, so the server's cap drops none, and once more when it rests, so the friend's last view is this
  // one. With the cue ball in hand, its spot goes too, also as it is dragged.
  // shortcut: an aim delayed on the network past the server's cap is dropped, the last one too; the friend then sees the
  // one before until the shot, as does a friend who joins or is synced mid-turn until the next move. Send the last one
  // again after a pause if that shows.
  const aimMoved = useRef(() => {}); // the cue ball in hand was dragged: no store tells of it
  useEffect(() => {
    if (!net) return;
    let sent = '', at = 0, later: ReturnType<typeof setTimeout> | undefined;
    const send = () => {
      clearTimeout(later);
      if (shut()) { sent = ''; return; } // not the player's turn, or the table moving: the next turn's first aim goes, even the same one
      const sh = shotOf(shot.get().power), r = table.current.rules, c = table.current.B[0]; sh.ang = wrap(sh.ang);
      const spot = r.hand ? [c.x, c.y] as [number, number] : undefined, key = JSON.stringify([sh, spot]);
      if (key === sent) return;
      const wait = at + AIM_SEND - Date.now();
      if (wait > 0) { later = setTimeout(send, wait); return; }
      sent = key; at = Date.now(); net.feed({ t: 'aiming', shot: sh, ...(spot && { at: spot }) });
    };
    aimMoved.current = send;
    const off = [shot.sub(send), tip.sub(send)];
    send(); // the match's first aim: no ruling sets the cue before the break
    return () => { off.forEach(f => f()); clearTimeout(later); };
  }, []);
  // A live match: the friend's next step goes on the table once this one rests. A frame that is over racks first.
  const pull = () => {
    const t = table.current, st = net && next(net.now());
    if (!st || !live || moving.current || t.rec || stepping.current >= 0) return;
    unline();
    if (t.rules.phase === 'over') { apply.current(newGame(game, (1 - t.rules.breaker) as 0 | 1, callAll)); return pull(); }
    if (st.t === 'pick') { if (t.rules.choice?.[st.i]) { stepping.current = st.turn; apply.current(choose(t.rules, st.i)); } return; } // a pick the rules do not offer: the server sets the table back
    if (st.t === 'timeout') { if (!t.rules.choice) { stepping.current = st.turn; apply.current(timeUp(t.rules)); } return; } // the shooter's shot clock ran out
    if (st.at && !placeCue(t.B, st.at[0], st.at[1], t.rules.hand)) return;
    if (st.call !== undefined) t.rules = setCall(t.rules, st.call);
    pre.current = t.B.map(b => ({ ...b })); // as fire (GameScreen.tsx): a step can be the player's own, struck again after a sync or a start of the app, and its pots are priced from here
    stepping.current = st.turn; t.push = !!st.push; t.rec = newRec(st.shot); strike(t.B[0], st.shot, cueAt(live, t.rules.turn));
    moving.current = true; shot.set({ aim: st.shot.ang, power: 0, locked: true }); paint(); redraw(); wake.current();
  };
  // The server's table is laid when this one is not it (the reducer raised reset), then the steps after it play.
  const resets = useRef(net?.net.reset);
  // The match the app was killed in was played out meanwhile: it pays now (awardLive pays a match once).
  useEffect(() => { const o = net?.rejoined && onScreen(net.now()); if (o && matchOver(live!, o)) { payLive(o.s); paint(); } }, []);
  useEffect(() => {
    if (!net) return;
    if (resets.current === net.net.reset) { pull(); follow(); return; } // an aim heard while this table moved shows once it rests
    resets.current = net.net.reset; stepping.current = -1; moving.current = false; unline();
    const o = onScreen(net.now()), was = score.current; table.current = laid(o); score.current = [...o.score];
    if (endsAt(live!, was, o) && !end.current) payLive(o.s); // the last step came in the sync
    paint(); redraw(); shot.set({ aim: nearest(o.B, shot.get().aim, i => legalFirst(o.s, o.ids[i])), power: 0, fine: false, locked: shut() }); pull(); follow();
  }, [net?.net.reset, net?.net.steps.length, net?.net.shown]); // shown: a step that came in while this table moved plays once it rests
  return { follow, aimMoved };
}
