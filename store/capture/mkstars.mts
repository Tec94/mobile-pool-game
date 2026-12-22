import { SCENARIOS } from '../../src/scenarios/data.ts';
import { PACKS } from '../../src/progress/profile.ts';
// stars only in the packs open at the player's level (lib.mjs PROFILE, 22: all of them): a pack shut by level cannot have been played
const o: Record<string, number> = {}; SCENARIOS.forEach((s, i) => { if (i % 12 < 10 && PACKS[s.pack][1] <= 22) o[s.id] = [7, 7, 3, 7, 1, 7, 3, 7][i % 8]; });
console.log(JSON.stringify(o));
