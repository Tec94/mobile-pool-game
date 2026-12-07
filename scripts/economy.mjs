// Writes src/progress/economy.ts from the balance package's economy.json, kept beside this script: only what the app
// reads now (the level tables, each cue's rarity, base stats and levels 2 to 10, the quick-match rank, the migration from tuning). The JSON is
// the source: copy a new one over scripts/economy.json, run this (npm run economy) and commit both; never edit the
// output (economy.test.mjs checks they match). Usage: node scripts/economy.mjs [economy.json] [out]
import assert from 'node:assert';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const src = process.argv[2] ?? join(import.meta.dirname, 'economy.json'), out = process.argv[3] ?? join(import.meta.dirname, '..', 'src', 'progress', 'economy.ts');
const E = JSON.parse(readFileSync(src, 'utf8')), L = E.levels, M = E.migration;

// A level: a stat point, a pay bonus in percent, or a trick dial (kept for the next slice; it grants nothing yet).
const step = l => l.type === 'stat' ? { type: 'stat', stat: l.stat, value: l.value }
  : l.type === 'xp' || l.type === 'coins' ? { type: l.type, value: l.value }
  : (assert.equal(l.type, 'trick', `a level of an unknown type: ${l.type}`), { type: 'trick', constant: l.constant, from: l.from, to: l.to });
const cues = Object.fromEntries(Object.entries(E.cues).map(([id, c]) => {
  for (let lv = 2; lv <= L.max; lv++) assert(c.levels[lv], `${id}: no level ${lv}`);
  return [id, { rarity: c.rarity, base: c.base, levels: Array.from({ length: L.max - 1 }, (_, i) => step(c.levels[i + 2])) }];
}));
const feat = /^(\d+) cues at level (\d+)/.exec(M.feat.now);
assert(feat, `migration.feat.now: "${M.feat.now}" names no count and level`);
assert.equal(typeof M.notice, 'string', 'migration.notice: the one-time line is missing');
const migration = {
  level: M.level.table, back: M.refund.back, noStatBack: M.refund.noStatBack, xpPerPiece: M.pieces.xpPerPiece,
  feat: { cues: +feat[1], level: +feat[2] }, notice: M.notice,
};
const levels = { max: L.max, unlockPieces: L.unlockPieces, piecesToLevel: L.piecesToLevel, coinsToLevel: L.coinsToLevel, maxedPieceCoins: L.maxedPieceCoins };
const R = E.pay.rank, rank = { start: R.start, min: R.min, max: R.max, net: R.net, under: R.under, cut: R.cut };
for (const [k, v] of Object.entries(rank)) assert.equal(typeof v, 'number', `pay.rank.${k}: not a number`);
const j = o => JSON.stringify(o);
writeFileSync(out, `// Written by scripts/economy.mjs from economy.json v${E.v} (${E.made}). Do not edit: run the script on a new economy.json.
// levels: per rarity (0 Common, 1 Rare, 2 Epic, 3 Legendary) the pieces to unlock a cue and to go from level n to n + 1
// (piecesToLevel[r][n - 1]), the coins of that level (coinsToLevel[n - 1]), and the coins a piece pays once its cue needs no more.
export const V = ${E.v};
export const LEVELS = ${j(levels)};
export type Step = { type: 'stat'; stat: 'power' | 'spin' | 'aim'; value: number } | { type: 'xp' | 'coins'; value: number } | { type: 'trick'; constant: string; from: number; to: number };
// Each cue's rarity, its stats at level 1 and what each of levels 2 to 10 gives (levels[n - 2]).
export const CUE_LEVELS: Record<string, { rarity: 0 | 1 | 2 | 3; base: { power: number; spin: number; aim: number }; levels: Step[] }> = {
${Object.entries(cues).map(([id, c]) => `  ${id}: ${j(c)},`).join('\n')}
};
// From tuning to cue levels: the level of n paid steps (level[n]), the coins back (back[n]; noStatBack[n] on a cue whose
// levels give no stat), the cue XP of one piece per rarity, the feat that took Tuningmaxxing's place, and the one-time notice.
// The quick-match rank (pay.rank, src/progress/rank.ts): the start, the range, the net of counted matches that moves it, how
// far under it a tier is cut, and the cut's multiplier.
export const RANK = ${j(rank)};
export const MIGRATION: { level: number[]; back: number[]; noStatBack: number[]; xpPerPiece: number[]; feat: { cues: number; level: number }; notice: string } = ${j(migration)};
`);
console.log(`wrote ${out} from economy.json v${E.v}`);
