// A Career stage's solo run (SPEC "Stage types and their engines": solo and arcade): it plays on the table screen's solo
// branch (GameScreen.tsx) with the pure run (career/run.ts), stepped once by each shot's record. The table stays between
// shots and no rules module plays: the table's rules only say where the cue ball in hand may go, as a lesson's do.
// Each try racks a new seed, saved as the stage's match in play (stash career.live) when the table opens, so a relaunch
// before the first shot racks the same table; it is not saved over another stage's match in play, which only a strike
// replaces. Each strike saves the seed, the shots, and the score and lives before it; a shot at rest saves them after it. The pay that ends the try drops it
// (progress.ts careerDone); a try left after a shot (a relaunch, or Career from the pause card) ends where its last strike
// saved it when the stage opens again (App.tsx playStage, progress.ts leftTry), and a new try racks a new seed.
import { useEffect, useRef, useState } from 'react';
import { end, lay, type Run, runStars, start, step } from '../career/run';
import { breakSpot, P, type Ball } from '../physics/engine';
import { profile, stash } from '../progress';
import { newLook } from '../render/balls';
import { handCue, newGame, type Rec, type State } from '../rules/rules';
import type { Table } from './GameScreen';
import type { CareerMatch } from './useCareerMatch';

const ball = (x: number, y: number): Ball => ({ x, y, vx: 0, vy: 0, wx: 0, wy: 0, wz: 0, on: true });
const newSeed = () => Math.floor(Math.random() * 2 ** 31);

export function useCareerRun(c: CareerMatch | undefined) {
  const play = c?.stage.play.kind === 'run' ? c.stage.play : undefined;
  const kept = c?.live?.table as { seed?: number; shots?: number } | undefined; // this stage's try saved before its first shot
  const [seed, setSeed] = useState(() => (typeof kept?.seed === 'number' && !kept.shots ? kept.seed : newSeed())), [rolling, setRolling] = useState(false); // rolling = a shot is in play: no Result key
  const [now, setNow] = useState(() => play && start(play, seed)), cur = useRef(now!); // cur: the run as of the last shot, for the table screen's shut() before React renders
  const [say, setSay] = useState(''), [over, setOver] = useState<{ run: Run; bits: number; paid: ReturnType<CareerMatch['done']>; xp0: number } | null>(null);
  const loop = useRef({ marks: now?.marks ?? [], step: (_: Rec) => {} }); // what the frame loop reads (useGameLoop.ts run)
  useEffect(() => { const l = stash().career.live; if (play && (!l || l.id === c!.stage.id)) c!.save({ score: [0, 0], table: { seed, shots: 0 } }); }, [seed]);
  if (!c || !play || !now) return undefined;
  const st = c.stage;

  // The try's table: its balls laid by the seed (numbered from 1), the cue ball in hand anywhere for the first shot.
  const table = (s = seed): Table => {
    const at = lay(play.table.rack, s, P.L, P.W, P.R), [x0, y0] = breakSpot(), B = [ball(x0, y0), ...at.map(([x, y]) => ball(x, y))], ids = B.map((_, i) => i);
    handCue(B, 'any');
    const rules: State = { ...newGame(8, 0, false), phase: 'play', hand: 'any', balls: ids.slice(1) };
    return { B, ids, look: newLook(B), rules, rec: null, push: false };
  };
  const show = (r: Run) => { cur.current = r; loop.current.marks = r.marks; setNow(r); };
  // The try is over: its stars and its pay (the stage's tryPay: a pass or a fail), through careerDone.
  const finish = (r: Run) => {
    const bits = runStars(play, r), xp0 = profile().xp;
    setOver({ run: r, bits, paid: c.done(bits, st.tryPay![r.done === 'pass' ? 'pass' : 'fail']), xp0 });
  };
  // A shot is over, with the table at rest: the run steps, and a cue ball off the table comes back in hand.
  const shot = (rec: Rec, t: Table) => {
    const was = cur.current, r = step(play, was, rec, t.B), hand = !t.B[0].on, got = r.score - was.score;
    setRolling(false);
    if (r === was) return; // over already (the Result key while it rolled): finished once, by end()
    if (hand) handCue(t.B, 'any');
    t.rules = { ...t.rules, hand: hand && 'any', balls: t.ids.filter((id, i) => id && t.B[i].on) };
    setSay(got ? `${got > rec.pots.length ? 'Triple! ' : ''}+${got}` : r.lives < was.lives ? (hand ? 'Scratch: a life lost. Ball in hand.' : rec.first < 0 ? 'No ball hit: a life lost.' : 'No pot: a life lost.') : '');
    show(r);
    if (r.done) finish(r); else c.save({ score: [0, 0], table: { seed, shots: r.shots, score: r.score, lives: r.lives } });
  };
  return {
    play, st, run: now, say, over, loop, table, shot,
    // A strike: the try's seed, its shots with this one, and the score and lives before it are saved.
    strike: () => { setRolling(true); const r = cur.current; c.save({ score: [0, 0], table: { seed, shots: r.shots + 1, score: r.score, lives: r.lives } }); },
    done: () => !!cur.current.done,
    // The HUD's Result key, at the target: the try ends there as a pass.
    end: rolling || now.done || now.score < play.targets[0] ? undefined : () => { const r = end(play, cur.current); if (r !== cur.current) { show(r); finish(r); } },
    // Again: a new try at once, on a new seed. Gives its table.
    again: () => { const s = newSeed(); setSeed(s); setRolling(false); show(start(play, s)); setSay(''); setOver(null); return table(s); },
  };
}
