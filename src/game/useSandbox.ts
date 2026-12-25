// The free table on the table screen (GameScreen.tsx): it holds the one value of the free table (src/workshop/sandbox.ts) and
// gives the screen a Table for it after each action. As in a Career run (useCareerRun.ts) the frame loop hands it each shot
// at rest in place of the rules, so nothing here is ruled, paid or counted.
import { useRef, useState } from 'react';
import type { Cue, Shot } from '../physics/engine';
import { newLook } from '../render/balls';
import { newGame, type Rec, type State } from '../rules/rules';
import { breaking, open, type Sandbox, shotAtRest, startPlay, struck, takeBack, takeShot } from '../workshop/sandbox';
import { loadLayout } from '../workshop/save';
import type { Table } from './GameScreen';

export function useSandbox(on?: boolean) {
  const [now, setNow] = useState(() => (on ? open(loadLayout()) : undefined)), cur = useRef(now!); // cur: the value now, for a touch or the frame loop before React renders
  const loop = useRef({ marks: [], step: (_: Rec) => {} }); // what the frame loop reads (useGameLoop.ts run)
  if (!now) return undefined;
  // The table to show: copies of the balls, as the frame loop steps them. m = the turn of their faces, kept from the table before.
  const table = (m?: number[][]): Table => {
    const { T, B: at } = cur.current, B = at.map(b => ({ ...b })), ids = T.map(b => b[0]), look = newLook(B), rules: State = { ...newGame(8, 0, false), phase: 'play', hand: false, balls: ids.slice(1), call: -1 };
    if (m) look.m = m.map(r => [...r]);
    return { B, ids, look, rules, rec: null, push: false };
  };
  const show = (s: Sandbox, m?: number[][]) => { cur.current = s; setNow(s); return table(m); };
  return {
    now, loop, table,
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
