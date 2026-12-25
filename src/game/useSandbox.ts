// The free table on the table screen (GameScreen.tsx): it holds the one value of the free table (src/workshop/sandbox.ts) and
// gives the screen a Table for it after each action. As in a Career run (useCareerRun.ts) the frame loop hands it each shot
// at rest in place of the rules, so nothing here is ruled, paid or counted.
import { useRef, useState } from 'react';
import { type Cue, P, type Shot } from '../physics/engine';
import { newLook } from '../render/balls';
import { newGame, type Rec, type State } from '../rules/rules';
import { breaking, type Card, move, open, pickBall, place, remove, type Sandbox, saved, setUp, shotAtRest, startPlay, struck, takeBack, takeShot, tapCard } from '../workshop/sandbox';
import { loadLayout, saveLayout } from '../workshop/save';
import type { Table } from './GameScreen';

export function useSandbox(on?: boolean) {
  const [now, setNow] = useState(() => (on ? open(loadLayout()) : undefined)), cur = useRef(now!); // cur: the value now, for a touch or the frame loop before React renders
  const loop = useRef({ marks: [], step: (_: Rec) => {}, zone: undefined as number[] | undefined }); // what the frame loop reads (useGameLoop.ts run); zone = the ring round the picked ball
  const [dead, setDead] = useState(0); // the taps on a full table: each shows the note again
  if (!now) return undefined;
  // The table to show: copies of the balls, as the frame loop steps them. m = the turn of their faces, kept from the table before.
  const table = (m?: number[][]): Table => {
    const { T, B: at } = cur.current, B = at.map(b => ({ ...b })), ids = T.map(b => b[0]), look = newLook(B), rules: State = { ...newGame(8, 0, false), phase: 'play', hand: false, balls: ids.slice(1), call: -1 };
    const { state, pick } = cur.current, k = state === 'set' && typeof pick === 'number' ? ids.indexOf(pick) : -1; loop.current.zone = k < 0 ? undefined : [B[k].x, B[k].y, 1.7 * P.R];
    if (m) look.m = m.map(r => [...r]);
    return { B, ids, look, rules, rec: null, push: false };
  };
  const show = (s: Sandbox, m?: number[][]) => { cur.current = s; setNow(s); return table(m); };
  // A set-up action: the layout is saved when it changed, or when the last save failed.
  const put = (s: Sandbox) => show(s.T !== cur.current.T || s.failed ? saved(s, saveLayout(s.T)) : s);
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
    strike: (sh: Shot, cue: Cue, m: number[][]) => { const s = takeShot(cur.current, sh, m); cur.current = s; setNow(s); return struck(s.shots[s.shots.length - 1], cue); },
    rest: (t: Table, r: Rec & { ms?: number }) => show(shotAtRest(cur.current, t.B, r, r.ms ?? 0), t.look.m),
    takeBack: () => { const p = cur.current.shots[cur.current.shots.length - 1]; return show(takeBack(cur.current), p?.m); },
    play: () => show(startPlay(cur.current)), // from set up, and Reset the table
  };
}
