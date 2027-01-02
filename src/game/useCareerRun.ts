// A Career stage's solo run (SPEC "Stage types and their engines": solo and arcade): it plays on the table screen's solo
// branch (GameScreen.tsx) with the pure run (career/run.ts), stepped once by each shot's record. The table stays between
// shots and no rules module plays: the table's rules only say where the cue ball in hand may go, as a lesson's do.
// Each try racks a new seed, saved as the stage's match in play (stash career.live) when the table opens, so a relaunch
// before the first shot racks the same table; it is not saved over another stage's match in play, which only a strike
// replaces. Each strike saves the seed, the shots, and the score and lives before it; a shot at rest saves them after it. The pay that ends the try drops it
// (progress.ts careerDone); a try left after a shot (a relaunch, or Career from the pause card) ends where its last strike
// saved it when the stage opens again (App.tsx playStage, progress.ts leftTry), and a new try racks a new seed.
// A stage of set shots (Gates, a drill: run.ts layouts) lays its next set shot once a shot rests, the same every try; a
// make is its verdict (sets.ts setVerdict): a gate's needs the crossings the frame loop counts (useGameLoop.ts). One Shot
// lays the same one again after a miss (run.ts layoutAt), as the table it was, ball for ball; a drill's miss on the
// Hindsight is laid again once (run.ts step back), its guide off (blind).
// A cue on loan is the screen's for its life (GameScreen.tsx Game): cue = the one this screen plays, set shot k's (run.ts
// loanAt). Wall of Cues' next set shot on another cue goes on in a screen mounted again (c.recue), with the try carried
// over (Carry: its seed, the run and the line said), as is Again's first shot. Nothing of a loan is saved.
import { useEffect, useRef, useState } from 'react';
import { bank, bonus, breaks, burnt, end, fewer, golden, greys, lay, layoutAt, loanAt, type Mark, onRing, racked, type Run, runStars, safety, start, step, struck, worth } from '../career/run';
import { lessonTable, litCushions } from '../learn/lessons';
import { breakSpot, P, type Ball } from '../physics/engine';
import { profile, stash } from '../progress';
import { newLook } from '../render/balls';
import { handCue, hooked, newGame, type Rec, spotBall, type State } from '../rules/rules';
import { backSay, SET_SHOTS, setVerdict } from '../scenarios/sets';
import type { Table } from './GameScreen';
import type { CareerMatch } from './useCareerMatch';

const ball = (x: number, y: number): Ball => ({ x, y, vx: 0, vy: 0, wx: 0, wy: 0, wz: 0, on: true });
const newSeed = () => Math.floor(Math.random() * 2 ** 31);
export interface Carry { seed: number; run: Run; say: string }
export function useCareerRun(c: CareerMatch | undefined) {
  const play = c?.stage.play.kind === 'run' ? c.stage.play : undefined, sets = play && 'layouts' in play.table ? play.table.layouts : null;
  // The marks on the cloth: the run's, and the gate of the set shot up.
  const marksAt = (r: Run): Mark[] => { const g = sets && SET_SHOTS[sets[layoutAt(play!, r)]]?.gate; return g ? [...r.marks, { t: 'gate', a: g[0], b: g[1] }] : r.marks; };
  const kept = c?.live?.table as { seed?: number; shots?: number } | undefined, carried = useRef(c?.carry?.()).current; // this stage's try saved before its first shot; a try carried to this screen
  const [seed, setSeed] = useState(() => carried?.seed ?? (typeof kept?.seed === 'number' && !kept.shots ? kept.seed : newSeed())), [rolling, setRolling] = useState(false); // rolling = a shot is in play: no Result key
  const [now, setNow] = useState(() => play && (carried?.run ?? start(play, seed))), cur = useRef(now!); // cur: the run as of the last shot, for the table screen's shot() before React renders
  const cue = useRef(play && loanAt(play, sets ? layoutAt(play, now!) : 0)).current; // the cue on loan this screen plays
  const [say, setSay] = useState(carried?.say ?? ''), [over, setOver] = useState<{ run: Run; bits: number; paid: ReturnType<CareerMatch['done']>; xp0: number } | null>(null);
  const loop = useRef({ marks: now ? marksAt(now) : [], step: (_: Rec) => {} }); // what the frame loop reads (useGameLoop.ts run)
  useEffect(() => { const l = stash().career.live; if (play && !cur.current.shots && (!l || l.id === c!.stage.id)) c!.save({ score: [0, 0], table: { seed, shots: 0 } }); }, [seed]); // a try carried after a shot keeps its last strike's save
  if (!c || !play || !now) return undefined;
  const st = c.stage;

  // The try's table: its balls laid by the seed (numbered from 1), the cue ball in hand anywhere for the first shot; a
  // racked stage's in a tight rack, the cue ball in hand behind the head string for the break; set shot k's as a lesson
  // lays it, its pocket marked and a bank's cushions lit.
  const table = (s = seed, k = sets ? layoutAt(play, cur.current) : 0): Table => {
    const set = sets && SET_SHOTS[sets[k]];
    if (set) {
      const { B, ids } = lessonTable(set), rules: State = { ...newGame(8, 0, false), phase: 'play', hand: false, balls: ids.slice(1), call: set.goal.pocket ?? -1, lit: litCushions(set) ?? [] };
      return { B, ids, look: newLook(B), rules, rec: null, push: false };
    }
    const tb = play.table as { rack: number; racked?: true }, n = tb.rack, at = tb.racked ? racked(n, P.L, P.W, P.R) : lay(n, s, P.L, P.W, P.R), [x0, y0] = breakSpot(), B = [ball(x0, y0), ...at.map(([x, y]) => ball(x, y))], ids = B.map((_, i) => i);
    const hand = tb.racked ? 'kitchen' : 'any';
    handCue(B, hand);
    const rules: State = { ...newGame(8, 0, play.rule === 'high'), phase: 'play', hand, balls: ids.slice(1) }; // High Run: every shot called, as Call every shot asks (rules.ts canCall)
    return { B, ids, look: newLook(B), rules, rec: null, push: false };
  };
  const show = (r: Run) => { cur.current = r; loop.current.marks = marksAt(r); setNow(r); };
  // The try saved as of r (shots: a strike's counts itself): its seed, shots, score and lives.
  const keep = (r: Run, shots = struck(r)) => c.save({ score: [0, 0], table: { seed, shots, score: r.score, lives: r.lives } });
  // The try is over: its stars and its pay (the stage's tryPay: a pass or a fail), through careerDone.
  const finish = (r: Run) => {
    const bits = runStars(play, r), xp0 = profile().xp;
    setOver({ run: r, bits, paid: c.done(bits, st.tryPay![r.done === 'pass' ? 'pass' : 'fail']), xp0 });
  };
  // A shot is over, with the table at rest: the run steps, and a cue ball off the table comes back in hand (Three-Ball: an
  // object ball off the table comes back on the foot spot, the cue ball in hand where it lies). A stage of
  // set shots gives the next one's table, to go on in place of this one.
  const shot = (rec: Rec & { cross?: number; touch?: number[] }, t: Table): Table | undefined => {
    const was = cur.current, set = sets && SET_SHOTS[sets[layoutAt(play, was)]], v = set ? setVerdict(set, rec, t.B[0]) : undefined;
    const out = play.rule === 'fuse' ? burnt(was.marks, t.B) : []; // Fuse Balls: the balls whose fuse burns out on this shot, read before they come off
    const hid = play.rule === 'ghost' && !!play.table.safety && t.B[0].on && hooked(t.B, t.ids, { ...t.rules, game: 9, balls: t.ids.filter((id, i) => id && t.B[i].on) }), saved = safety(play, was, { ...rec, hid }); // Safety Ghost: the lowest ball hidden on the table at rest (9-ball's first ball: with 1 to 7 all legal, the nearest is always in view)
    const r = step(play, was, { ...rec, made: v?.ok, call: t.rules.call, hid }, t.B), off = fewer(play) && rec.off.some(id => id), hand = !t.B[0].on || off || !!was.brk || saved, got = r.score - was.score; // The Ghost: the ball in hand after a break, or a safety
    const rackOver = r.rack! > was.rack!; // The Ghost: a miss or a cleared table ends the rack, and the next goes on racked
    const red = play.rule === 'felt' && onRing(was.marks, t.B[0], 'red'); // Hot Felt: read before a scratched cue ball goes back in hand
    setRolling(false);
    if (r === was) return; // over already (the Result key while it rolled): finished once, by end()
    const line = !v ? '' : play.rule === 'oneshot' ? (got ? `Solved: ${r.score} of ${sets!.length}` : `${v.say} Again: the same table.`) : got ? `Made: ${r.score} of ${sets!.length}` : r.back ? backSay(v.say) : v.say;
    if (v) setSay(line);
    else {
      if (off) for (const id of rec.off) if (id) spotBall(t.B, t.ids.indexOf(id)); // Three-Ball, Six for Six: a ball off the table is spotted again (run.ts step: a foul)
      for (const id of out) t.B[t.ids.indexOf(id)].on = false; // Fuse Balls: a fuse out takes its ball off the table
      if (hand) handCue(t.B, 'any');
      t.rules = { ...t.rules, hand: hand && 'any', balls: t.ids.filter((id, i) => id && t.B[i].on), call: -1 }; // High Run: the next shot is called again
      const life = play.rule === 'high' ? 'a miss used' : 'a life lost', lost = r.lives < was.lives ? (hand ? `Scratch: ${life}. Ball in hand.` : rec.first < 0 ? `No ball hit: ${life}.` : `No pot: ${life}.`) : ''; // High Run counts misses, not lives
      const cost = was.lives - r.lives, lives = (k: number) => (k === 1 ? 'a life' : `${k} lives`); // the lives the shot cost (none past the last)
      const into = rec.pots.flatMap(p => (p.id ? [p.pocket] : [])), shut = into.some(k => was.marks.some(m => m.t === 'pocket' && m.closed && m.pocket === k)); // Six for Six
      const goldIn = rec.pots.some(p => golden(was.marks).includes(p.id)), objs = rec.pots.filter(p => p.id).length; // Golden Ball
      const left = Math.max(0, play.targets[0] - r.score); // Six for Six: the shots left on the count
      const hz = greys(was.marks, rec); // Hazard Balls: the words come from the record, as the cost the lives left can cut short
      const words: Partial<Record<typeof play.rule, string>> = {
        count: got > 1 ? 'Foul: counts as 2 shots. Ball in hand.' : '',
        six: shut ? 'A ball went in a closed pocket. The try is over.' : new Set(into).size < into.length ? 'Two balls went in one pocket. The try is over.'
          : [got > 1 && 'Foul: counts as 2 shots. Ball in hand.', into.length && (into.length > 1 ? `${into.length} pockets closed.` : 'A pocket closed.')].filter(Boolean).join(' ')
            || `No pot. ${left} ${left === 1 ? 'shot' : 'shots'} left.`,
        ghost: rackOver ? (got ? `+${got}. The rack is over.` : rec.off.includes(0) || rec.pots.some(p => !p.id) ? 'Scratch: the rack is over.' : 'A miss: the rack is over.') : got ? `+${got}` : saved ? 'Safety: the lowest ball is hidden. Ball in hand.' : 'Ball in hand.',
        bank: r.score > was.score ? `Banked: +${r.score - was.score}` : r.streak ? `Run: ${worth(r.streak)}` : was.streak ? `${lost} The run of ${worth(was.streak)} is lost.` : lost, // a cleared table banks the run (run.ts step)
        high: r.streak ? `Run: ${r.streak}` : rec.pots.some(p => p.id) && !hand ? `Not in the called pocket: ${was.streak ? `the run of ${was.streak} is over` : 'no run'}.` : [lost, was.streak && `The run of ${was.streak} is over.`].filter(Boolean).join(' '), // a pot with no foul and no run: a pot elsewhere
        gold: !got ? [lost, goldIn && 'The gold went in on the foul: no score.'].filter(Boolean).join(' ') : !goldIn ? `+${got}` : got > objs ? `The gold went last: +${got}!` : `+${got}. The gold went ${objs > 1 || rec.off.some(id => id) ? 'with another ball' : 'early'}: it scores one.`, // got > the balls: the gold's five
        runup: got ? `+${got}${rec.pots.some(p => p.id === bonus(was).low) ? `: the ${bonus(was).low} paid double` : ''}` : hand ? `Scratch${was.streak ? ': the row starts again' : ''}. Ball in hand.` : was.streak ? 'No pot: the row starts again.' : 'No pot.',
        fuse: [got && `+${got}`, out.length && `Fuse out: the ${out.join(' and the ')} ${out.length > 1 ? 'are' : 'is'} off.`, hand && 'Scratch.', cost && `${cost === 1 ? 'A life' : `${cost} lives`} lost.`, hand && 'Ball in hand.'].filter(Boolean).join(' ') || 'No pot. The fuses burn on.',
        hazard: [got && `+${got}`, hz.in ? `${hz.in > 1 ? `${hz.in} grey balls` : 'A grey ball'} went in: ${lives(cost)} lost.${hand ? ' Ball in hand.' : ''}` : hz.touch && !hand ? `${got ? 'The' : 'No pot, and the'} cue ball touched a grey ball: a life lost.` : lost].filter(Boolean).join(' '),
      };
      setSay(words[play.rule] ?? [got ? `${play.rule === 'lit' && got > rec.pots.length ? 'Triple! ' : was.double ? 'Doubled! ' : ''}+${got}` : lost, // Lit Pocket, Hot Felt
        red && (got || cost > 1) ? 'On red: a life lost.' : r.double && !was.double ? 'On gold: the next pot doubles.' : ''].filter(Boolean).join(' ')); // a miss on red at the last life costs that one life: one sentence
    }
    show(r);
    if (r.done) finish(r); else keep(r);
    if (!r.done && sets && moveOn(r, line)) return;
    return r.done ? undefined : sets ? table(seed, layoutAt(play, r)) : rackOver ? table(seed) : undefined; // shortcut: the next set shot goes on as the last one rests; add a beat if QA finds it abrupt
  };
  // The set shot up on another cue than this screen's (Wall of Cues): it goes on in a screen mounted again, the try carried.
  const moveOn = (r: Run, said: string, s = seed) => { const ok = !!c.recue && loanAt(play, layoutAt(play, r)) !== cue; if (ok) c.recue!({ seed: s, run: r, say: said }); return ok; };
  // What the HUD shows (StageHud.tsx): Hot Felt's doubled next pot, Bank the Run's run, the plate's line under the name,
  // the score's word, the lives (none: no chip), and the shots chip: the shots played, or for a count and set shots the
  // shots left, for One Shot the tables to solve, for The Ghost the racks to play.
  const n = sets?.length ?? 0, first = play.targets[0], count = fewer(play), one = play.rule === 'oneshot', racks = play.rule === 'ghost' ? Math.max(1, play.table.racks! - now.rack!) : 0;
  const hud = {
    flag: now.double ? 'next pot' : undefined, run: play.rule === 'bank' ? worth(now.streak) : undefined, bonus: play.rule === 'runup' ? bonus(now) : undefined,
    sub: count ? `${first} shots or fewer` : play.rule === 'high' ? `A run of ${first}` : one ? `Solve ${first} of ${n}` : sets ? `Make ${first} of ${n}` : `Reach ${first}`,
    unit: count ? ['shot', 'shots'] as const : play.rule === 'high' ? ['in a row', 'in a row'] as const : one ? ['solved', 'solved'] as const : sets ? ['made', 'made'] as const : racks ? ['ball', 'balls'] as const : ['point', 'points'] as const, lives: play.lives ?? 0, misses: play.rule === 'high',
    shots: count ? [Math.max(0, first - now.score), 'left'] as const : play.rule === 'runup' ? [play.table.shots! - now.shots, 'left'] as const : play.rule === 'high' ? [now.streak, 'run now'] as const : one ? [n - now.score, n - now.score === 1 ? 'table' : 'tables'] as const : sets ? [n - layoutAt(play, now), 'left'] as const : racks ? [racks, racks === 1 ? 'rack' : 'racks'] as const : [now.shots, now.shots === 1 ? 'shot' : 'shots'] as const,
  };
  return {
    play, st, run: now, say, over, loop, table, shot, hud, cue,
    // The shot up is a take-back's (run.ts back): the Hindsight's price, its guide off.
    blind: () => !!cur.current.back,
    // A strike: the try's seed, its shots with this one, and the score and lives before it are saved.
    strike: () => { setRolling(true); keep(cur.current, cur.current.shots + 1); },
    // The shot up breaks a tight rack: its table is in the rules' play, so the table screen asks here for the break speed.
    brk: () => breaks(play, cur.current),
    done: () => !!cur.current.done,
    // The HUD's Result key, at the target: the try ends there as a pass.
    end: rolling || now.done || now.score < play.targets[0] ? undefined : () => { const r = end(play, cur.current); if (r !== cur.current) { show(r); finish(r); } },
    // Bank the Run's Bank key, between shots with a run: the run goes into the score, saved at once, so no miss and no
    // relaunch can take it (a try left keeps the score its last save holds: progress.ts leftTry).
    bank: rolling || now.done || !now.streak ? undefined : () => { const r = bank(cur.current); show(r); setSay(`Banked: +${r.score - now.score}`); keep(r); },
    // Again: a new try at once, on a new seed. Gives its table, or none when its first shot is on another cue (moveOn).
    again: () => { const s = newSeed(), r = start(play, s); if (sets && moveOn(r, '', s)) return undefined; setSeed(s); setRolling(false); show(r); setSay(''); setOver(null); return table(s); },
  };
}
