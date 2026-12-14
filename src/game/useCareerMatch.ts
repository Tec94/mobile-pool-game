// A Career stage's match (SPEC "Stage types and their engines"): it plays through Game's cup-match seam (GameScreen.tsx
// TourMatch): an injected opponent at the stage's rating, the stage's rules, the player to break, the saved table and
// done(). The stars of a try are judged in career/progress.ts stageResult, and its pay rows for the results come from
// there too (payLines); what else it paid is on the results' drops row (progress.ts careerDone drops).
// A Career match is never a quick match: Game's ai stays -1 and the match is its `tour`, so the quick-match rank rule
// (#316, rank.quick) does not count it, and it is no part of the Unbeaten streak's open match (progress.ts matchOpen).
import { useRef } from 'react';
import { earner, payLines, sheetOf, stageResult } from '../career/progress';
import { bankOf, breakOf, type Memo } from '../career/sheet';
import type { Wits } from '../career/boss';
import type { Stage } from '../career/stages';
import type { Ball } from '../physics/engine';
import type { careerDone } from '../progress';
import type { CueId } from '../progress/cues';
import { CAREER } from '../progress/economy';
import type { Ledger, Pay, Settled } from '../progress/pay';
import type { Rec, State } from '../rules/rules';
import type { Live } from '../tournament/bracket';
import type { PayLines } from '../ui/MatchHud';
import type { TourMatch } from './GameScreen';

type Paid = ReturnType<typeof careerDone>;
// What App gives Game to play a stage: the spot picked (a Getting Weight stage: 0 full, 1 half, 2 even), the match in
// play as saved (null = a new one), save() at every strike and ruling (false = not saved), done() at the end of a try
// (progress.ts careerDone: the stars it earned, its pay, the cue played: a run plays none), home() from the result.
export interface CareerMatch { stage: Stage; spot: number; live: Live | null; save: (l: Live) => boolean; done: (bits: number, pay: Pay, cue?: CueId) => Paid; home: () => void }
// The table as Game holds it when a match ends: the balls after the last shot, the rules before its ruling goes on, the
// last shot's record (a boss's dare), the ledger with that shot noted, the cue in play, the sheet's memo (a last pocket),
// and a boss's Wits (Kit's and Mara's dares).
type Seen = () => { B: Ball[]; ids: number[]; rules: State; rec: Rec | null; ledger: Ledger; cue: CueId; memo: Memo; boss: Wits | null };

export function useCareerMatch(c: CareerMatch | undefined, cup: TourMatch | undefined, seen: Seen) {
  const end = useRef<{ bits: number; paid: Paid } | null>(null), kept = useRef(!!c?.live); // the try that just ended, for the results; kept = the match in play is in the stash, as of its last strike
  const play = c?.stage.play;
  if (!c || play?.kind !== 'match') return { tour: cup, stage: undefined }; // a run stage plays through useCareerRun.ts
  const st = c.stage, { foe, game, callAll, spots, boss } = play, race = st.race ?? 1, sheet = (spots || play.sheet || boss) && sheetOf(st, c.spot);
  // shortcut: a try whose pay is not saved is picked up and ended again, and Game counts its feats again then (GameScreen.tsx featsDone runs before the pay); mark the saved match as counted if a feat count is seen to jump.
  const finish = (score: [number, number], pay: Pay, cue: CueId) => {
    const bits = stageResult(play, race, score, seen(), c.spot), paid = c.done(bits, pay, earner(st, cue)); // a cue on loan earns no play pieces
    end.current = { bits, paid };
    return paid;
  };
  // The player breaks every new match, or the spot's breaker; the opponent plays at the stage's rating, and the pay is at
  // that rating and the stage's race at every spot (career.pay). Only a stage with spots, a sheet of its own (a cue on
  // loan, a clock) or a boss plays one: a boss's bent bank8 plays with the bank option on, and the sheet darkens the
  // cushions for the side not bound; a clock binds the player (GameScreen.tsx useAimClock).
  const tour: TourMatch = {
    level: st.rating, style: foe.style, name: foe.name, round: `Stage ${st.n + 1}`, game, race, callAll, bank: bankOf(sheet), breaker: breakOf(sheet, 0), sheet, mood: foe.mood, boss, live: c.live, save: l => { kept.current = c.save(l); },
    next: null, stakes: 1, prize: () => null, done: (_won, score, pay, cue) => finish(score, pay, cue), // the score says who won
    forfeit: (score = [0, 0]) => { const s = seen(); finish(score, { ...s.ledger.shots }, s.cue); }, // short of the race, a failed try: the shots still pay
  };
  const e = end.current, p = e?.paid, won = !!e && !!(e.bits & 1);
  const lines = (r: Settled): PayLines | undefined => p && payLines(p, won, r);
  return {
    tour,
    // For the results: cleared = the stage is passed, so Next goes on; bits = this try's stars; saved = the try is paid and
    // on record; unsaved = what to say when it is not: its match in play is still in the stash when its last strike was saved;
    // reward = a boss's first clear was paid: Next opens the chapter's reward screen (ChapterReward.tsx), chapter c's.
    stage: { name: st.name, kind: `${CAREER.chapters[st.c].name} · Stage ${st.n + 1}`, goals: st.goals, bits: e?.bits ?? 0, cleared: won || !!p?.replay, saved: !!p?.saved, reward: !!p?.saved && p.first && !!st.reward, c: st.c,
      unsaved: kept.current ? 'Not saved. Resume this stage from Career to be paid.' : 'This try could not be saved.', lines, home: c.home },
  };
}
