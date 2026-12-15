// Authored tables a Career match starts from (SPEC E1 sheet.from): each is a cup match's saved table (tournament/snap.ts
// Snap), so the table screen loads it on the path that picks a saved match up (GameScreen.tsx snap0). Its cue, stats and
// seed are placeholders: the match plays the player's own cue, and the AI a seed of its own each try, as any new match does. A table with a bent rule saves its memo
// here too (an opponent's last pocket); Closing Time plays none. Each must pass fits (from.test.mjs), and the player's
// balls and the 8 each have a wide aim window from the start (`npm run scenarios -- --from`, scripts/make-scenarios.mjs).
import type { Ball } from '../physics/engine.ts';
import { CUES } from '../progress/cues.ts';
import { newLedger } from '../progress/pay.ts';
import { newGame } from '../rules/rules.ts';
import type { Snap } from '../tournament/snap.ts';
import type { Sheet } from './sheet.ts';

// A table: the cue ball, the balls on the cloth [id, x, y] (m), who has the solids, who shoots. Every other ball is down.
function laid(cue: [number, number], on: [number, number, number][], solids: 0 | 1, turn: 0 | 1): Snap {
  const at = (x: number, y: number, up: boolean): Ball => ({ x, y, vx: 0, vy: 0, wx: 0, wy: 0, wz: 0, on: up }), ids = Array.from({ length: 16 }, (_, id) => id);
  const B = ids.map(id => { const b = id ? on.find(o => o[0] === id) : [0, ...cue]; return b ? at(b[1], b[2], true) : at(0, 0, false); }); // a ball down lies nowhere: nothing reads it
  const rules = { ...newGame(8, 1, false, 0, 327), phase: 'play' as const, turn, solids, hand: false as const, balls: on.map(o => o[0]) };
  const { power, spin, aim } = CUES.house;
  return { v: 1, B, ids, rules, push: false, ledger: newLedger(), safe: { row: 0, rack: 0 }, seed: 327, cue: 'house', stats: { power, spin, aim } };
}
// Closing Time: Arlo (stripes) has the 8 left, the player (solids) the 2, the 4, the 6 and the 8, and the shot.
export const FROM: Record<string, Snap> = {
  'closing-time': laid([1.2, 0.5], [[2, 1.85, 0.85], [4, 1.7, 0.25], [6, 0.4, 0.16], [8, 0.75, 0.15]], 0, 0),
};
// The table a sheet's match starts from (sheet.from), a copy; undefined = it racks.
export const fromOf = (sh?: Sheet): Snap | undefined => (sh?.from && FROM[sh.from] ? JSON.parse(JSON.stringify(FROM[sh.from])) : undefined);
