// The kind of play on the table screen (GameScreen.tsx), as one value: each kind carries only what it has, so a rule
// written for one kind cannot leak into another. setupOf gives what the screen reads of the kind: its rules, names and
// the words of its exits. Pure, so mode.test.mjs pins every kind.
import { TIERS } from '../ai/shot-ai.ts';
import { breakOf } from '../career/sheet.ts';
import { type Lesson, LESSONS } from '../learn/lessons.ts';
import type { Live } from '../online/device.ts';
import type { Net } from '../online/match.ts';
import type { Play } from '../online/protocol.ts';
import { shown } from '../progress/rival.ts';
import { choose, type State } from '../rules/rules.ts';
import type { Scenario } from '../scenarios/scenarios.ts';
import { RIVAL, type Settings } from '../settings/settings.ts';
import type { TourMatch } from './GameScreen.tsx';
import type { CareerMatch } from './useCareerMatch.ts';
import type { Bench } from './useSandbox.ts';

export interface Week { week: string; seed: number; done: (plays: Play[], pts: number) => void }
// quick: ai = the tier (index into TIERS) or RIVAL; unrated = the quick queue's AI match. stage = a Career stage's match,
// run = its solo or arcade run. scenario: the Daily Table is one too, back = the page it returns to. live: again = a
// ranked match's rematch, stakes = a friend cup's round. sandbox = a Workshop table (useSandbox.ts).
export type Mode =
  | { kind: 'quick'; ai: number; unrated: boolean }
  | { kind: 'pass' }
  | { kind: 'cup'; tour: TourMatch }
  | { kind: 'stage'; career: CareerMatch }
  | { kind: 'run'; career: CareerMatch }
  | { kind: 'lesson'; n: number; lesson: Lesson; fresh: boolean }
  | { kind: 'scenario'; scen: Scenario; back: string }
  | { kind: 'week'; week: Week }
  | { kind: 'live'; net: Live; friend: boolean; again: boolean; stakes?: number }
  | { kind: 'sandbox' };

// The Mode of the table screen's props. Two kinds at once never come from App.tsx; the order is the one the table is laid in.
export function modeOf({ net, friend = true, again = false, stakes, ai = -1, unrated = false, tour, career, lesson: n = -1, fresh = false, scen, back = 'Scenarios', week, sandbox }: { net?: Live; friend?: boolean; again?: boolean; stakes?: number; ai?: number; unrated?: boolean; tour?: TourMatch; career?: CareerMatch; lesson?: number; fresh?: boolean; scen?: Scenario; back?: string; week?: Week; sandbox?: Bench }): Mode {
  if (career?.stage.play.kind === 'run') return { kind: 'run', career };
  if (scen) return { kind: 'scenario', scen, back };
  if (LESSONS[n]) return { kind: 'lesson', n, lesson: LESSONS[n], fresh };
  if (net) return { kind: 'live', net, friend, again, stakes };
  if (week) return { kind: 'week', week };
  if (sandbox !== undefined) return { kind: 'sandbox' };
  if (career) return { kind: 'stage', career };
  if (tour) return { kind: 'cup', tour };
  return ai >= 0 ? { kind: 'quick', ai, unrated } : { kind: 'pass' };
}

// A key of the pause card: its label, and what it says once tapped when it wants a second tap.
export interface Key { label: string; sure?: string }
// me = the player's side at the table, -1 = no "you". vs = against the AI, in seat 1. breaker = who breaks a fresh rack.
// exit = the name of the place onQuit opens, for a game over; leave = the key out of one in play; lose = the key that gives it up.
export interface Facts { game: 8 | 9; race: number; callAll: boolean; bank: 0 | 1 | 2; names: [string, string]; me: -1 | 0 | 1; vs: boolean; breaker: 0 | 1; exit: string; leave: Key; lose?: Key }

// live = the match server's word now (net.now()), for a live match; tour = the match of the rack in play, for a cup or a
// Career stage (useCareerMatch.ts); rating = the Rival's, frozen for the match.
export function setupOf(m: Mode, { set, live, tour, rating }: { set: Settings; live?: Pick<Net, 'setup' | 'seat' | 'names' | 'async'>; tour?: TourMatch; rating?: number }): Facts {
  const pass = { game: set.game, race: set.race, callAll: set.callAll, bank: set.bank, names: set.names, me: -1, vs: false, breaker: 0 } as const; // a lesson, a scenario, a run and the free table have these too: they play by none of them
  switch (m.kind) {
    case 'live': {
      const { setup, seat, names, async } = live!, { game, race, callAll } = setup!, foe = names[1 - seat];
      return { game, race, callAll, bank: 0, names, me: seat, vs: false, breaker: 0, exit: m.stakes ? 'Bracket' : 'Online',
        leave: { label: 'Leave match', sure: async ? 'Leave: back within a day of your turn. Tap again' : `Leave: back in time or ${foe} wins. Tap again` },
        lose: { label: 'Concede match', sure: `Concede: ${foe} wins. Tap again` } };
    }
    case 'cup': case 'stage': {
      const { game, race, callAll, bank, name, breaker, sheet, live: saved } = tour!;
      // a fresh rack in a match that has frames already (its saved table did not fit): the break alternates by frame (WPA 1.3), or the sheet says who
      return { game, race, callAll, bank, names: ['You', name], me: 0, vs: true, breaker: breakOf(sheet, ((breaker + (saved ? saved.score[0] + saved.score[1] : 0)) % 2) as 0 | 1), exit: m.kind === 'cup' ? 'Bracket' : 'Career',
        leave: { label: 'Save and leave' }, lose: { label: 'Forfeit match', sure: 'Forfeit: a loss, shots still pay. Tap again' } };
    }
    case 'week': return { ...pass, game: 8, race: 1, callAll: true, bank: 0, names: ['You', 'Weekly table'], exit: 'Leaderboards', leave: { label: 'Leave table' } }; // as the server replays it (week.ts run)
    case 'run': return { ...pass, exit: 'Career', leave: { label: 'Leave stage' } };
    case 'sandbox': return { ...pass, race: 1, exit: 'Workshop', leave: { label: 'Leave table' } }; // no second tap: the table is saved
    case 'lesson': return { ...pass, exit: 'Learn', leave: { label: 'Leave lesson' } };
    case 'scenario': return { ...pass, exit: m.back, leave: { label: m.back === 'Scenarios' ? 'Leave scenario' : 'Leave table' } };
    case 'quick': case 'pass': {
      const leave = { label: 'Leave match', sure: 'Leave: the match ends with no pay. Tap again' };
      if (m.kind === 'pass') return { ...pass, exit: 'Home', leave };
      const foe = m.ai === RIVAL ? `Rival ${shown(rating!)}` : m.unrated ? `${TIERS[m.ai].name} AI` : TIERS[m.ai].name;
      return { ...pass, game: set.aiGame, race: set.aiRace, names: ['You', foe], me: 0, vs: true, exit: m.unrated ? 'Online' : 'Home', leave };
    }
  }
}

// The 8 alone on an open 8-ball table: rules.ts has every shot there as a foul, so both players are put on the 8 (WPA 4.4).
// shortcut: for the offline tables only. Move it into rules.ts with the next change that raises PROTOCOL.
export const onlyEight = (s: State): State =>
  s.game === 8 && s.phase === 'play' && s.solids < 0 && !s.choice && s.balls.join() === '8' ? choose({ ...s, solids: s.turn, choice: [{ label: '' }] }, 0) : s; // choose() lights the cushions of Bank shots
