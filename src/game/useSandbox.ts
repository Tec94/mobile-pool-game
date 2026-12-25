// A Workshop table on the table screen (GameScreen.tsx): it holds the one value of the table (src/workshop/sandbox.ts) and
// gives the screen a Table for it after each action. As in a Career run (useCareerRun.ts) the frame loop hands it each shot
// at rest in place of the rules, so nothing here is ruled, paid or counted.
import { useEffect, useReducer, useRef, useState } from 'react';
import { useSharedValue } from 'react-native-reanimated';
import { type Cue, P, type Shot } from '../physics/engine';
import { newLook } from '../render/balls';
import { newGame, type Rec, type State } from '../rules/rules';
import { drag, type Grab, pickUp, place, type Tool, tapTool } from '../workshop/build';
import { codeOf, faults, type Piece, readCode } from '../workshop/format';
import { newRun, type Run, runFor } from '../workshop/level';
import { type Name, wordsOf } from '../workshop/names';
import { breaking, build, copyOf, filmed, handOver, jump, leaveWatch, newReplay, open, proven, type Replay, rested, rolls, type Sandbox, saved, setUp, shotAtRest, showStroke, startPlay, startWatch, stepOf, type Stepped, struck, takeBack, takeShot, upTo } from '../workshop/sandbox';
import { isFull, loadTables, type Own, saveTables } from '../workshop/save';
import type { Table } from './GameScreen';

// A table of the Shelf (src/online/shelf.ts Shown), in play. by, pid = its maker; link = opened by a link, not from the Shelf; solve = it opens on its solution.
export interface Posted { id: string; code: string; name: Name; by?: string; pid?: string; link?: boolean; solve?: boolean }
export type Bench = number | string | Posted; // the table to open: the place of an own one, in set up; a code that readCode takes, in play; one of the Shelf
const SLICE = 4; // ms of a frame an opened code's proof may take

export function useSandbox(bench?: Bench) {
  const mine = useRef<{ list: Own[]; at: number }>({ list: [], at: -1 }); // the saved tables, and which one is up (-1: an opened code)
  const [now, setNow] = useState(() => {
    if (bench === undefined) return undefined;
    const list = loadTables(), own = typeof bench === 'number', on = typeof bench === 'object'; mine.current = { list, at: own ? bench : -1 };
    return own ? setUp(open(list[bench].t)) : open(readCode(on ? bench.code : bench)!, false, on);
  });
  const cur = useRef(now!); // the value now, for a touch or the frame loop before React renders
  // What the frame loop reads (useGameLoop.ts run). level = the table its balls are of, go = its step (none: the engine's own);
  // pieces = to draw under the balls; zone = the ring round the picked ball.
  const loop = useRef({ marks: [], step: (_: Rec) => {}, zone: undefined as number[] | undefined, replay: undefined as Replay | undefined, ran: () => {},
    level: undefined as Stepped['level'], go: undefined as Stepped['go'], pieces: [] as Piece[], pick: undefined as Piece | undefined, bad: [] as number[][] });
  const [dead, setDead] = useState(0); // the taps that were refused: each shows the note again
  const at = useSharedValue(0), faces = useRef<number[][]>([]), [, redraw] = useReducer((n: number) => n + 1, 0); // the replay's: its place on the bar, 0 to 1; the faces of the leave it goes back to
  const proof = useRef<Run | null>(null); // the play of an opened table's proof
  useEffect(() => { // the proof of an opened code, while its table is already in play
    const s = cur.current; if (!s || s.own || !s.t.proof.length) return;
    const r = proof.current = newRun(s.t), go = () => { runFor(r, SLICE, () => performance.now()); if (!r.over) raf = requestAnimationFrame(go); else { cur.current = proven(cur.current, r); setNow(cur.current); } }; let raf = requestAnimationFrame(go);
    return () => cancelAnimationFrame(raf);
  }, []);
  if (!now) return undefined;
  // The table to show: a copy that the frame loop may step. m = the turn of the balls' faces, kept from the table before.
  const table = (m?: number[][]): Table => {
    const { t, state, pick } = cur.current, on = handOver(cur.current, loop.current), { B, ids } = on.level, look = newLook(B), rules: State = { ...newGame(8, 0, false), phase: 'play', hand: false, balls: ids.slice(1), call: -1 };
    const set = state === 'set', k = set && pick && 'ball' in pick ? pick.ball : -1, f = set ? faults(t) : { balls: [], tracks: [] };
    Object.assign(loop.current, { ...on, zone: k < 0 ? undefined : [B[k].x, B[k].y, 1.7 * P.R], pieces: t.pieces, pick: set && pick && 'piece' in pick ? t.pieces[pick.piece] : undefined,
      bad: [...f.balls.map(i => t.balls[i].slice(1)), ...f.tracks.map(i => t.pieces[i].at[t.pieces[i].at.length - 1])] });
    if (m) look.m = m.map(r => [...r]);
    return { B, ids: [...ids], look, rules, rec: null, push: false };
  };
  // A changed table is saved, and saved again when the last save failed.
  const save = (s: Sandbox) => { const { list, at } = mine.current; list[at] = { ...list[at], t: s.t }; return saved(s, saveTables(list)); };
  const show = (s: Sandbox, m?: number[][]) => { if (s.state !== 'watch' && s.state !== 'solve') loop.current.replay = undefined; const k = s.own && (s.t !== cur.current.t || s.failed) ? save(s) : s; cur.current = k; setNow(k); return table(m); };
  const set = (f: (s: Sandbox) => Sandbox | null) => { const s = build(cur.current, f); if (s.say) setDead(n => n + 1); return show(s); }; // an action of the builder
  // The replay on the table: its own balls and look, which the frame loop runs on.
  const mark = (r: Replay) => { at.value = r.ms / filmed(cur.current).ms; rested(r, cur.current); };
  const film = (): Table => { const r = loop.current.replay!, t = table(); mark(r); loop.current.level = r.L; return { ...t, B: r.L.B, look: r.look }; };
  const reel = (s: Sandbox, cue: Cue) => { cur.current = s; setNow(s); loop.current.replay = newReplay(filmed(s), cue); return film(); };
  loop.current.ran = () => { const r = loop.current.replay!; mark(r); if (!rolls(r)) redraw(); }; // no React render while it runs
  return {
    now, cur, loop, table, dead,
    name: () => mine.current.list[mine.current.at]?.name, // none: an opened table
    title: typeof bench === 'object' && mine.current.at < 0 ? wordsOf(bench.name) : mine.current.at < 0 ? 'Opened table' : wordsOf(mine.current.list[mine.current.at].name),
    rename: (name: Own['name']) => { const { list, at } = mine.current; list[at] = { ...list[at], name }; cur.current = save(cur.current); setNow(cur.current); redraw(); },
    code: () => codeOf(cur.current.t),
    // The table is on the Shelf with this id: false = that is not saved.
    posted: (shelf: string) => { const { list, at } = mine.current; list[at] = { ...list[at], shelf }; cur.current = save(cur.current); return !cur.current.failed; },
    nth: () => mine.current.at, // in the list of the player's own
    shelf: typeof bench === 'object' && mine.current.at < 0 ? bench : undefined, // the table of the Shelf that is up, till it is copied
    setUp: () => show(setUp(cur.current)),
    // Set up: a card, what a touch is on, a tap on free cloth, a key of what is picked.
    tool: (t: Tool) => set(s => tapTool(s, t)),
    pick: (g: Grab) => set(s => pickUp(s, g)),
    place: (x: number, y: number) => set(s => place(s, x, y)),
    set,
    // A drag moves what is held with no React render and no save; the drop does both.
    drag: (g: Grab, x: number, y: number) => { cur.current = build(cur.current, s => drag(s, g, x, y)); return table(); },
    drop: () => { const s = save(cur.current); cur.current = s; setNow(s); return table(); },
    refuse: (say: string) => set(s => ({ ...s, say })),
    off: () => cur.current.state !== 'play' || cur.current.end !== 'on', // no shot can be made
    brk: () => breaking(cur.current),
    back: () => cur.current.back,
    // A strike: it gives the balls the frame loop steps. m = the turn of their faces.
    strike: (sh: Shot, cue: Cue, m: number[][]) => { const s = takeShot(cur.current, sh, m), p = filmed(s), L = struck(p, cue); cur.current = s; setNow(s); Object.assign(loop.current, { level: L, go: stepOf(p.x, L) }); return L.B; },
    rest: (t: Table, r: Rec & { ms?: number }) => show(shotAtRest(cur.current, loop.current.level!, r, r.ms ?? 0), t.look.m),
    // Take back and watch give no table when they mean nothing now.
    takeBack: () => { const p = filmed(cur.current), s = takeBack(cur.current); return s === cur.current ? undefined : show(s, p.m); },
    // m = the turn of the faces now, for Done.
    watch: (cue: Cue, m: number[][]) => { const s = startWatch(cur.current); if (s === cur.current) return; faces.current = m; return reel(s, cue); },
    // The solution's stroke k (sandbox.ts showStroke).
    solve: (k: number, cue: Cue) => { if (cur.current.kept) cur.current = proven(cur.current, upTo(proof.current!, k)); const s = showStroke(cur.current, k); return s === cur.current ? undefined : reel(s, cue); },
    done: () => show(leaveWatch(cur.current), cur.current.state === 'watch' ? faces.current : undefined),
    at, replay: loop.current.replay,
    // Pause and go on; from the end it plays again from the start.
    goOn: () => { const r = loop.current.replay!, on = !rolls(r); if (on && !r.run) jump(r, 0); r.on = on; redraw(); return film(); },
    pace: (v: number) => { loop.current.replay!.speed = v; redraw(); },
    // The bar at a place, 0 to 1. on = it runs on from there: not while a finger holds the bar.
    seek: (to: number, on: boolean) => { const r = loop.current.replay!; r.on = on; jump(r, Math.round(to * filmed(cur.current).ms)); if (on) redraw(); return film(); },
    play: () => show(startPlay(cur.current)), // from set up, and Reset the table
    // An opened table as one more of the player's own, on the bench. None = there are 12 already.
    copy: (name: Own['name']) => { const { list } = mine.current; if (isFull(list)) return; const s = copyOf(cur.current); list.push({ t: s.t, name }); mine.current.at = list.length - 1; const k = save(s); cur.current = k; setNow(k); loop.current.replay = undefined; return table(); },
  };
}
