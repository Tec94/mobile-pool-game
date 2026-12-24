// A Career stage's match (SPEC "Stage types and their engines"): it plays through Game's cup-match seam (GameScreen.tsx
// TourMatch): an injected opponent at the stage's rating, the stage's rules, the player to break, the saved table and
// done(). The stars of a try are judged in career/progress.ts stageResult, and its pay rows for the results come from
// there too (payLines); what else it paid is on the results' drops row (progress.ts careerDone drops).
// A Career match is never a quick match: Game's ai stays -1 and the match is its `tour`, so the quick-match rank rule
// (#316, rank.quick) does not count it, and it is no part of the Unbeaten streak's open match (progress.ts matchOpen).
import { useRef } from 'react';
import { earner, paidFor, payLines, sheetOf, stageResult } from '../career/progress';
import { foesOf, noPicks, offer, type Picks, rackAt } from '../career/racks';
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
import type { Rack } from '../tournament/match';
import type { TourMatch } from './GameScreen';
import type { Carry } from './useCareerRun';

type Paid = ReturnType<typeof careerDone>;
// What App gives Game to play a stage: the spot picked (a Getting Weight stage: 0 full, 1 half, 2 even), the match in
// play as saved (null = a new one), save() at every strike and ruling (false = not saved), done() at the end of a try
// (progress.ts careerDone: the stars it earned, its pay, the cue played: a run plays none), home() from the result, next() = what starts the stage after this one, null = none can start from here (career/progress.ts followUp).
// beaten = the boss stages the player has beaten (Vesper's pick card offers their cues). carry and recue = a run's try
// carried to the table screen mounted again for another cue on loan (GameScreen.tsx Game, useCareerRun.ts Carry).
export interface CareerMatch { stage: Stage; spot: number; live: Live | null; save: (l: Live) => boolean; done: (bits: number, pay: Pay, cue?: CueId) => Paid; home: () => void; next: () => (() => void) | null; beaten?: string[]; carry?: () => Carry | undefined; recue?: (c: Carry) => void }
// The table as Game holds it when a match ends: the balls after the last shot, the rules before its ruling goes on, the
// last shot's record (a boss's dare), the ledger with that shot noted, the cue in play, the sheet's memo (a last pocket),
// a boss's Wits (Kit's and Mara's dares), and Vesper's dare (racks.ts plumbed).
type Seen = () => { B: Ball[]; ids: number[]; rules: State; rec: Rec | null; ledger: Ledger; cue: CueId; memo: Memo; boss: Wits | null; plumb: boolean };

// k = the rack in play (from 0) and picks = Vesper's picks: a stage whose opponent changes between racks plays rack k's
// (career/racks.ts rackAt), as tour.racks gives Game the next one's.
export function useCareerMatch(c: CareerMatch | undefined, cup: TourMatch | undefined, seen: Seen, k = 0, picks: Picks = noPicks()) {
  const end = useRef<{ bits: number; paid: Paid } | null>(null), kept = useRef(!!c?.live); // the try that just ended, for the results; kept = the match in play is in the stash, as of its last strike
  const play = c?.stage.play;
  if (!c || play?.kind !== 'match') return { tour: cup, stage: undefined }; // a run stage plays through useCareerRun.ts
  const st = c.stage, { game } = play, race = st.race ?? 1, beaten = c.beaten ?? [];
  const rack = (k: number, p: Picks): Rack => { const r = rackAt(st, k, p, c.spot); return { name: r.foe.name, style: r.foe.style, say: r.foe.say, boss: r.boss, sheet: r.sheet, callAll: r.callAll, bank: bankOf(r.sheet) }; };
  const { sheet, boss, ...now } = rack(k, picks), foe = foesOf(play)[0], need = sheet?.sides[0].race ?? race; // need = the racks a win takes (Vesper: 3; her pay stays the stage's race)
  // shortcut: a try whose pay is not saved is picked up and ended again, and Game counts its feats again then (GameScreen.tsx featsDone runs before the pay); mark the saved match as counted if a feat count is seen to jump.
  const finish = (score: [number, number], pay: Pay, cue: CueId) => {
    const bits = stageResult(play, need, score, seen(), c.spot), paid = c.done(bits, pay, earner(st, cue)); // a cue on loan earns no play pieces
    end.current = { bits, paid };
    return paid;
  };
  // The player breaks every new match, or the spot's breaker; the opponent plays at the stage's rating, and the pay is at
  // that rating and the stage's race at every spot (career.pay). Only a stage with spots, a sheet of its own (a cue on
  // loan, a clock), a boss or the last-pocket theme (its memo) plays one: a boss's bent bank8 plays with the bank option on, and the sheet darkens the
  // cushions for the side not bound; a clock binds the player (GameScreen.tsx useAimClock).
  const tour: TourMatch = {
    level: st.rating, style: now.style, name: now.name, round: `Stage ${st.n + 1}`, game, race, callAll: now.callAll, bank: now.bank, breaker: breakOf(sheet, 0), sheet, mood: foe.mood, boss, live: c.live, save: l => { kept.current = c.save(l); },
    ...((Array.isArray(play.foe) || play.picks) && { racks: { at: rack, offer: (k, p) => offer(st, beaten, p, k) } }),
    next: null, stakes: 1, prize: () => null, done: (_won, score, pay, cue) => finish(score, pay, cue), // the score says who won
    forfeit: (score = [0, 0]) => { const s = seen(); finish(score, { ...s.ledger.shots }, s.cue); }, // short of the race, a failed try: the shots still pay
  };
  const e = end.current, p = e?.paid, won = !!e && !!(e.bits & 1);
  const lines = (r: Settled): PayLines | undefined => p && payLines(p, won, r);
  return {
    tour,
    // For the results: cleared = the stage is passed, so Next goes on (next(): the stage after it, null = to the map); bits = this try's stars; saved = the try is paid and
    // on record; unsaved = what to say when it is not: its match in play is still in the stash when its last strike was saved;
    // reward = a boss's first clear was paid: Next opens the chapter's reward screen (ChapterReward.tsx) on chapter c's reward as paid.
    stage: { name: st.name, kind: `${CAREER.chapters[st.c].name} · Stage ${st.n + 1}`, goals: st.goals, bits: e?.bits ?? 0, cleared: won || !!p?.replay, saved: !!p?.saved, reward: p?.reward.length ? p.reward : null, c: st.c,
      unsaved: kept.current ? 'Not saved. Resume this stage from Career to be paid.' : 'This try could not be saved.', lines, why: p?.saved ? paidFor(p) : [], home: c.home, next: c.next },
  };
}
