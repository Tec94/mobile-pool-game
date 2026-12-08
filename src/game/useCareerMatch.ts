// A Career stage's match (SPEC "Stage types and their engines"): it plays through Game's cup-match seam (GameScreen.tsx
// TourMatch): an injected opponent at the stage's rating, the stage's rules, the player to break, the saved table and
// done(). What is the Career's own stays in this file: the stars of a try, its pay rows and its notes for the results.
// A Career match is never a quick match: Game's ai stays -1 and the match is its `tour`, so the quick-match rank rule
// (#316, rank.quick) does not count it, and it is no part of the Unbeaten streak's open match (progress.ts matchOpen).
import { useRef } from 'react';
import { matchStars, theirsLeft } from '../career/progress';
import type { Stage } from '../career/stages';
import type { Ball } from '../physics/engine';
import type { careerDone } from '../progress';
import { CUES, type CueId } from '../progress/cues';
import { CAREER, CASES } from '../progress/economy';
import type { Drop } from '../progress/loot';
import type { Ledger, Pay, Settled } from '../progress/pay';
import type { State } from '../rules/rules';
import { RARITY } from '../theme';
import type { Live } from '../tournament/bracket';
import type { PayLines } from '../ui/MatchHud';
import type { TourMatch } from './GameScreen';

type Paid = ReturnType<typeof careerDone>;
// What App gives Game to play a stage: the match in play as saved (null = a new one), save() at every strike and ruling
// (false = not saved), done() at the end of a try (progress.ts careerDone: the stars it earned, its pay, the cue played), home() from the result.
export interface CareerMatch { stage: Stage; live: Live | null; save: (l: Live) => boolean; done: (bits: number, pay: Pay, cue: CueId) => Paid; home: () => void }
// The table as Game holds it when a match ends: the balls after the last shot, the rules before its ruling goes on, the
// ledger with that shot noted, and the cue in play.
type Seen = () => { B: Ball[]; ids: number[]; rules: State; ledger: Ledger; cue: CueId };

const some = (n: number, one: string) => `+${n} ${one}${n > 1 ? 's' : ''}`;
// A first clear's drop in words, for its plain row of the results (the drops row comes with #314).
const said = (d: Drop) => (d.kind === 'piece' ? some(d.n, `${CUES[d.id!].name} piece`) : d.kind === 'wild' ? some(d.n, `wild ${RARITY[d.rarity!].name} piece`)
  : d.kind === 'case' ? `+${d.n} ${CASES[d.case!].name}` : d.kind === 'cue' ? `the ${CUES[d.id!].name}` : some(d.n, d.kind.replace(/s$/, '')));

export function useCareerMatch(c: CareerMatch | undefined, cup: TourMatch | undefined, seen: Seen) {
  const end = useRef<{ bits: number; paid: Paid } | null>(null), kept = useRef(!!c?.live); // the try that just ended, for the results; kept = the match in play is in the stash, as of its last strike
  if (!c) return { tour: cup, stage: undefined };
  const st = c.stage, { foe, game, callAll, star2 } = st.play, race = st.race ?? 1;
  // shortcut: a try whose pay is not saved is picked up and ended again, and Game counts its feats again then (GameScreen.tsx featsDone runs before the pay); mark the saved match as counted if a feat count is seen to jump.
  const finish = (won: boolean, score: [number, number], pay: Pay, cue: CueId) => {
    const { B, ids, rules, ledger } = seen();
    const left = theirsLeft(rules.solids, ids.filter((id, i) => id !== 0 && B[i].on)); // read after the last shot: its ruling changes no group
    const goal = star2 === 'bank' && (ledger.feats?.bank ?? 0) > 0; // the chapter's theme: the player potted a bank (ai/turn.ts potPay counts it)
    const bits = matchStars(race, { won, goal, left, ahead: score[0] - score[1] }), paid = c.done(bits, pay, cue);
    end.current = { bits, paid };
    return paid;
  };
  // The player breaks every new match; the opponent plays at the stage's rating, and the pay is at that rating (career.pay).
  const tour: TourMatch = {
    level: st.rating, style: foe.style, name: foe.name, round: `Stage ${st.n + 1}`, game, race, callAll, bank: 0, breaker: 0, live: c.live, save: l => { kept.current = c.save(l); },
    next: null, stakes: 1, prize: () => null, done: finish,
    forfeit: (score = [0, 0]) => { const s = seen(); finish(false, score, { ...s.ledger.shots }, s.cue); }, // a failed try: the shots still pay
  };
  const e = end.current, p = e?.paid, won = !!e && !!(e.bits & 1);
  // The pay rows of the try as it was paid: a replay's share on one row, else the match's own rows.
  const lines = (r: Settled): PayLines | undefined => (!p ? undefined : p.replay ? { rows: [{ label: 'Replay, half pay', ...p.paid }], total: p.paid }
    : { rows: [{ label: won ? 'Match win' : 'Match', ...r.match }, { label: 'Shots', ...r.shots }, ...(r.cue ? [{ label: 'Cue level', ...r.cue }] : [])], total: r.total });
  // What the try gave beside its pay, as plain rows: each new star's diamonds, and the first clear (with a boss, the chapter reward).
  const clear = p?.first ? [...st.first, ...(st.reward ? CAREER.chapters[st.c].reward : [])].map(said).join(', ') : '';
  const notes = !p?.saved ? [] : [p.stars && `${p.stars > 1 ? `${p.stars} new stars` : 'A new star'}: ${some(p.stars * CAREER.star, 'diamond')}`, clear && `First clear: ${clear}`].filter((t): t is string => !!t);
  return {
    tour,
    // For the results: cleared = the stage is passed, so Next goes on; bits = this try's stars; saved = the try is paid and
    // on record; unsaved = what to say when it is not: its match in play is still in the stash when its last strike was saved.
    stage: { name: st.name, kind: `${CAREER.chapters[st.c].name} · Stage ${st.n + 1}`, goals: st.goals, bits: e?.bits ?? 0, cleared: won || !!p?.replay, saved: !!p?.saved,
      unsaved: kept.current ? 'Not saved. Resume this stage from Career to be paid.' : 'This try could not be saved.', lines, notes, home: c.home },
  };
}
