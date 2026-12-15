// The quick-match rank (economy.json pay.rank, #316): a rank 1 to 6 in the stash, shared by 8-ball and 9-ball. A tier a
// full tier or more under it pays x RANK.cut and counts nothing; there is no bonus. A counted win is +1, a counted loss -1
// only when the AI ended the rack on its own shot, and a net of RANK.net moves the rank.
import { TIERS } from '../ai/shot-ai.ts';
import { RANK } from './economy.ts';
import type { State } from '../rules/rules.ts';
import type { Pay } from './pay.ts';
import type { Stash } from './stash.ts';

// What the setup and the results card say of a cut tier, e.g. -30%.
export const CUT = `-${Math.round((1 - RANK.cut) * 100)}%`;
// The results card's line on the rank (GameScreen). from, to = the rank before the match and after its save. A match that
// moved the rank names the tier whose pay changed with it, so a Rematch at the new rank is no surprise. Else the cut, only
// when the match paid something, as a cut of nothing is noise. A cut match moves no rank, so the two never meet.
// top = the highest tier the player can pick (rankAfter): a move down to a tier above it names no tier the player cannot pick.
export function rankNote(m: { cut: number; foe: string; pay: Pay; from: number; to: number; top: number }) {
  if (m.to > m.from) return `Rank ${m.to}: ${TIERS[m.to - 2].name} now pays ${CUT}.`;
  if (m.to < m.from) return m.to > m.top ? '' : `Rank ${m.to}: ${TIERS[m.to - 1].name} pays in full.`;
  return m.cut < 1 && (m.pay.xp || m.pay.coins) ? `Pays ${CUT}: ${m.foe} is under your rank ${m.to}.` : '';
}
// The rule plays in a quick match against the AI only (Game's ai, a tier or the Rival): not pass and play, a cup or
// Career match, nor a live match (none has ai, and tour and net are checked as well), nor an online queue's AI match (unrated).
export const quick = (g: { ai?: number; unrated?: boolean; tour?: unknown; net?: unknown }) => (g.ai ?? -1) >= 0 && !g.unrated && !g.tour && !g.net;
// The pay multiplier against an opponent of this rating (a tier's number, or the Rival's tenth, frozen for the match).
// top = the highest tier the player can pick (unlock.ts topTier), never cut, even under a saved rank over it; the Rival
// is not a tier, so never protected.
export const rankCut = (rating: number, rank: number, top: number, rival: boolean) => (rating > rank - RANK.under || (!rival && rating === top) ? 1 : RANK.cut);
// The stash after a finished quick match. before, after = the state around the ruling of its last shot (rules.ts judge);
// the player is seat 0, the AI 1. A win counts however the rack ended. A loss counts only when the AI's own shot ended
// the rack (a legal 8 or 9): the shooter is before.turn, as on three fouls in 9-ball the rules pass the turn to the AI as
// they end the rack. A cut match, or a loss the player's own shot gave away, counts nothing. The rank never rises past
// top, and where it cannot move the net is held.
// Only a counted match moves the rank: a net held at the top (or read from a save) waits for one when the unlock raises top.
export function rankAfter(s: Stash, m: { rating: number; rival: boolean; top: number; before: Pick<State, 'turn'>; after: Pick<State, 'winner'> }): Stash {
  const n = rankCut(m.rating, s.rank, m.top, m.rival) < 1 ? 0 : m.after.winner === 0 ? 1 : m.before.turn === 1 ? -1 : 0;
  if (!n) return s;
  let rank = s.rank, net = s.rankNet + n;
  if (net >= RANK.net) { if (rank < Math.min(RANK.max, m.top)) { rank++; net = 0; } else net = RANK.net; }
  else if (net <= -RANK.net) { if (rank > RANK.min) { rank--; net = 0; } else net = -RANK.net; }
  return rank === s.rank && net === s.rankNet ? s : { ...s, rank, rankNet: net };
}
