// Cue levels (the economy rework, economy.ts): each cue climbs levels 1 to 10 with its own pieces and coins; a level
// gives a stat point, a pay bonus, or a trick dial (the next slice: none of those grants anything yet). The state is in
// the stash (stash.ts), never in the profile.
import { CUES, type CueId } from './cues.ts';
import { CUE_LEVELS, LEVELS } from './economy.ts';
import { maxStats } from './mastery.ts';
import { type Profile, unlock } from './profile.ts';
import type { Stash } from './stash.ts';

export const cueLevel = (s: Pick<Stash, 'levels'>, id: CueId) => s.levels[id] ?? 1;
// The levels a cue has passed, 2 up to `level`.
const passed = (id: CueId, level: number) => CUE_LEVELS[id].levels.slice(0, level - 1);
// The stats of a cue at a level: its base plus the stat points of every level up to it.
export function statsAt(id: CueId, level: number) {
  const { power, spin, aim } = CUES[id], st = { power, spin, aim };
  for (const l of passed(id, level)) if (l.type === 'stat') st[l.stat] += l.value;
  return st;
}
// The stats a player's cue plays with and its card shows: its level's, or the Maxxed's last pick.
export const cueStats = (p: Pick<Profile, 'maxxed'>, s: Pick<Stash, 'levels'>, id: CueId) => (id === 'maxxed' ? maxStats(p.maxxed) : statsAt(id, cueLevel(s, id)));

const rarity = (id: CueId) => CUE_LEVELS[id].rarity;
// The pieces a cue can spend: its own and the wild ones of its rarity (none for an Heirloom not owned: levels.wild).
export const piecesOf = (p: Pick<Profile, 'owned'>, s: Stash, id: CueId) => (s.pieces[id] ?? 0) + (id === 'heirloom' && !p.owned.includes(id) ? 0 : s.wild[rarity(id)]);
// What the next level costs, or null at level 10.
export const nextLevel = (s: Pick<Stash, 'levels'>, id: CueId) => {
  const lv = cueLevel(s, id);
  return lv < LEVELS.max ? { pieces: LEVELS.piecesToLevel[rarity(id)][lv - 1], coins: LEVELS.coinsToLevel[lv - 1] } : null;
};
export const unlockPieces = (id: CueId) => LEVELS.unlockPieces[rarity(id)];
// n of a cue's pieces spent: its own first, then wild.
function spend(s: Stash, id: CueId, n: number): Stash {
  const own = s.pieces[id] ?? 0, mine = Math.min(own, n), pieces = { ...s.pieces, [id]: own - mine };
  if (!pieces[id]) delete pieces[id];
  return { ...s, pieces, wild: s.wild.map((w, r) => (r === rarity(id) ? w - (n - mine) : w)) };
}
type Both = { profile: Profile; stash: Stash } | null;
// The next level of an owned cue, for its pieces and coins. null = not owned, at level 10, or too few of either.
export function levelUp(p: Profile, s: Stash, id: CueId): Both {
  const need = nextLevel(s, id);
  if (!p.owned.includes(id) || !need || piecesOf(p, s, id) < need.pieces || p.coins < need.coins) return null;
  const t = spend(s, id, need.pieces);
  return { profile: { ...p, coins: p.coins - need.coins }, stash: { ...t, levels: { ...t.levels, [id]: cueLevel(s, id) + 1 } } };
}
// A cue not owned, for its rarity's unlock count of pieces. The old ways (a price, a feat, a level, lessons) stay.
export function pieceUnlock(p: Profile, s: Stash, id: CueId): Both {
  if (p.owned.includes(id) || piecesOf(p, s, id) < unlockPieces(id)) return null;
  return { profile: unlock(p, id), stash: spend(s, id, unlockPieces(id)) };
}
