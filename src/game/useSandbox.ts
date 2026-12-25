// The free table on the table screen (GameScreen.tsx): it holds the one value of the free table (src/workshop/sandbox.ts) and
// gives the screen a Table for it after each action. As in a Career run (useCareerRun.ts) the frame loop hands it each shot
// at rest in place of the rules, so nothing here is ruled, paid or counted.
import { useReducer, useRef, useState } from 'react';
import { useSharedValue } from 'react-native-reanimated';
import { type Cue, P, type Shot } from '../physics/engine';
import { newLook } from '../render/balls';
import { newGame, type Rec, type State } from '../rules/rules';
import { breaking, type Card, jump, leaveWatch, move, newReplay, open, pickBall, place, remove, type Replay, rested, rolls, type Sandbox, saved, setUp, shotAtRest, startPlay, startWatch, struck, takeBack, takeShot, tapCard } from '../workshop/sandbox';
import { freeTable } from '../workshop/format';
import { loadTables, saveTables } from '../workshop/save';
import type { Table } from './GameScreen';

export function useSandbox(on?: boolean) {
  const [list] = useState(() => (on ? loadTables() : [])), saveLayout = (T: Sandbox['T']) => { list[0] = { ...list[0], t: freeTable(T) }; return saveTables(list); }; // table 1
  const [now, setNow] = useState(() => (on ? open(list[0].t.balls) : undefined)), cur = useRef(now!); // cur: the value now, for a touch or the frame loop before React renders
  const loop = useRef({ marks: [], step: (_: Rec) => {}, zone: undefined as number[] | undefined, replay: undefined as Replay | undefined, ran: () => {} }); // what the frame loop reads (useGameLoop.ts run); zone = the ring round the picked ball
  const [dead, setDead] = useState(0); // the taps on a full table: each shows the note again
  const at = useSharedValue(0), faces = useRef<number[][]>([]), [, redraw] = useReducer((n: number) => n + 1, 0); // the replay's: its place on the bar, 0 to 1; the faces of the leave it goes back to
  if (!now) return undefined;
  // The table to show: copies of the balls, as the frame loop steps them. m = the turn of their faces, kept from the table before.
  const table = (m?: number[][]): Table => {
    const { T, B: at } = cur.current, B = at.map(b => ({ ...b })), ids = T.map(b => b[0]), look = newLook(B), rules: State = { ...newGame(8, 0, false), phase: 'play', hand: false, balls: ids.slice(1), call: -1 };
    const { state, pick } = cur.current, k = state === 'set' && typeof pick === 'number' ? ids.indexOf(pick) : -1; loop.current.zone = k < 0 ? undefined : [B[k].x, B[k].y, 1.7 * P.R];
    if (m) look.m = m.map(r => [...r]);
    return { B, ids, look, rules, rec: null, push: false };
  };
  const show = (s: Sandbox, m?: number[][]) => { if (s.state !== 'watch') loop.current.replay = undefined; cur.current = s; setNow(s); return table(m); };
  // A set-up action: the layout is saved when it changed, or when the last save failed.
  const put = (s: Sandbox) => show(s.T !== cur.current.T || s.failed ? saved(s, saveLayout(s.T)) : s);
  // The replay on the table: its own balls and look, which the frame loop runs on.
  const last = () => cur.current.shots[cur.current.shots.length - 1], mark = (r: Replay) => { at.value = r.ms / last().ms; rested(r, cur.current); };
  const film = (): Table => { const r = loop.current.replay!; mark(r); return { ...table(), B: r.B, look: r.look }; };
  loop.current.ran = () => { const r = loop.current.replay!; mark(r); if (!rolls(r)) redraw(); }; // no React render while it runs
  return {
    now, cur, loop, table, dead,
    setUp: () => show(setUp(cur.current)),
    card: (c: Card) => put(tapCard(cur.current, c)),
    pick: (i: number) => put(pickBall(cur.current, i)),
    place: (x: number, y: number) => { const s = place(cur.current, x, y); if (s.T === cur.current.T) setDead(n => n + 1); return put(s); },
    remove: () => put(remove(cur.current)),
    // A drag moves the ball with no React render and no save; the drop does both.
    drag: (i: number, x: number, y: number) => { cur.current = move(cur.current, i, x, y); return table(); },
    drop: () => show(saved(cur.current, saveLayout(cur.current.T))),
    off: () => cur.current.state !== 'play', // no shot can be made
    brk: () => breaking(cur.current),
    back: () => cur.current.back,
    // A strike: it gives the balls the frame loop steps. m = the turn of their faces.
    strike: (sh: Shot, cue: Cue, m: number[][]) => { const s = takeShot(cur.current, sh, m); cur.current = s; setNow(s); return struck(last(), cue); },
    rest: (t: Table, r: Rec & { ms?: number }) => show(shotAtRest(cur.current, t.B, r, r.ms ?? 0), t.look.m),
    // Take back and watch give no table when they mean nothing now.
    takeBack: () => { const s = takeBack(cur.current); if (s === cur.current) return; const p = last(); return show(s, p.m); },
    // m = the turn of the faces now, for Done.
    watch: (cue: Cue, m: number[][]) => { const s = startWatch(cur.current); if (s === cur.current) return; faces.current = m; cur.current = s; setNow(s); loop.current.replay = newReplay(last(), cue); return film(); },
    done: () => show(leaveWatch(cur.current), faces.current),
    at, replay: loop.current.replay,
    // Pause and go on; from the end it plays again from the start.
    goOn: () => { const r = loop.current.replay!, on = !rolls(r); if (on && !r.run) jump(r, 0); r.on = on; redraw(); return film(); },
    pace: (v: number) => { loop.current.replay!.speed = v; redraw(); },
    // The bar at a place, 0 to 1. on = it runs on from there: not while a finger holds the bar.
    seek: (to: number, on: boolean) => { const r = loop.current.replay!; r.on = on; jump(r, Math.round(to * last().ms)); if (on) redraw(); return film(); },
    play: () => show(startPlay(cur.current)), // from set up, and Reset the table
  };
}
