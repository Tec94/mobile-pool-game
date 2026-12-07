// Cue levels (the economy rework, economy.ts): each cue climbs levels 1 to 10 with its own pieces and coins; a level
// gives a stat point, a pay bonus, or a trick dial (the next slice: none of those grants anything yet). The state is in
// the stash (stash.ts), never in the profile.
import { CUES, type CueId } from './cues.ts';
import { CUE_LEVELS } from './economy.ts';
import { maxStats } from './mastery.ts';
import type { Profile } from './profile.ts';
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
