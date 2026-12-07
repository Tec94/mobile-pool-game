// Writes src/progress/economy.ts from the balance package's economy.json, kept beside this script: only what the app
// reads now (the level tables, each cue's rarity, base stats and levels 2 to 10, the quick-match rank, the migration from
// tuning, the cases, the day's case and Fresh Chalk as a drop). The JSON is
// the source: copy a new one over scripts/economy.json, run this (npm run economy) and commit both; never edit the
// output (economy.test.mjs checks they match). Usage: node scripts/economy.mjs [economy.json] [out]
import assert from 'node:assert';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const src = process.argv[2] ?? join(import.meta.dirname, 'economy.json'), out = process.argv[3] ?? join(import.meta.dirname, '..', 'src', 'progress', 'economy.ts');
const E = JSON.parse(readFileSync(src, 'utf8')), L = E.levels, M = E.migration;

// A level: a stat point, a pay bonus in percent, or a trick dial with its line for the cue page (cues.ts dial, levelText).
const step = l => l.type === 'stat' ? { type: 'stat', stat: l.stat, value: l.value }
  : l.type === 'xp' || l.type === 'coins' ? { type: l.type, value: l.value }
  : (assert.equal(l.type, 'trick', `a level of an unknown type: ${l.type}`), { type: 'trick', constant: l.constant, from: l.from, to: l.to, text: l.text });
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
// The cases (cases.ts): the code follows the rules below in words, so a reworded rule stops here until the code follows it.
const C = E.cases, F = E.faucets;
const SIZE_RULE = 'amount = max(1, round(roll x the band size)) for pieces and wild pieces; coins = round(roll x size / 10) x 10; Fresh Chalk and diamonds are not scaled';
assert.equal(C.sizeRule, SIZE_RULE, 'cases.sizeRule changed: change cases.ts and SIZE_RULE together');
assert.match(C.seed.rule, /^A case's rolls come from mulberry32 \(shot-ai\.ts rng\) seeded with FNV-1a 32 \(daily\.ts hash\) of `\$\{seed\}:\$\{case\}:\$\{opened\[case\]\}`, drawn in slot order: coins, then per slot rarity, cue, size\./, 'cases.seed.rule changed: change cases.ts roll');
assert.equal(C.pity.case, 'tour', 'cases.pity is for the Tour Case only');
for (const k of ['lastDay', 'matchDay', 'buyDay', 'softBought']) assert(F.clock.saved[`stash.${k}`], `faucets.clock.saved: no stash.${k}`);
const chalk = /cap (\d+) stays, a drop over the cap pays (\d+) coins/.exec(E.currencies.chalk);
assert(chalk, `currencies.chalk: "${E.currencies.chalk}" names no cap and coins`);
const slot = s => s.kind === 'coins' ? { kind: 'coins', range: s.range }
  : s.kind === 'pieces' ? { kind: 'pieces', odds: s.odds, stack: s.stack, ...(s.pity ? { sure: true } : {}) }
  : (assert.equal(s.kind, 'bonus', `a case slot of an unknown kind: ${s.kind}`), { kind: 'bonus', table: s.table.map(t => (assert(['pieces', 'wild', 'chalk', 'diamonds'].includes(t.give), `a bonus of an unknown kind: ${t.give}`), { p: t.p, give: t.give, ...(t.rarity !== undefined ? { rarity: t.rarity } : {}), range: t.stack ?? t.n })) });
const box = c => ({ name: c.name, price: c.price, slots: c.slots.map(slot) });
const cases = {
  bands: C.bands.map(b => ({ levels: b.levels, size: b.size })), soft: { ...box(C.soft), perDay: C.soft.buyCap.perDay }, hard: box(C.hard), tour: box(C.tour),
  pity: C.pity.within, pick: C.pick.weights,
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
export type Step = { type: 'stat'; stat: 'power' | 'spin' | 'aim'; value: number } | { type: 'xp' | 'coins'; value: number } | { type: 'trick'; constant: string; from: number; to: number; text: string };
// Each cue's rarity, its stats at level 1 and what each of levels 2 to 10 gives (levels[n - 2]).
export const CUE_LEVELS: Record<string, { rarity: 0 | 1 | 2 | 3; base: { power: number; spin: number; aim: number }; levels: Step[] }> = {
${Object.entries(cues).map(([id, c]) => `  ${id}: ${j(c)},`).join('\n')}
};
// The cases (cases.ts), rolled as cases.sizeRule says: ${C.sizeRule}.
// bands: the player levels of each band (1 to 5) and its size. A slot: coins (a range), pieces (per band the odds of
// each rarity in percent, per rarity a stack range; sure = the Tour Case's sure slot, with pity) or a bonus (rows of p
// percent: pieces or wild pieces of a rarity, Fresh Chalk or diamonds, in a range). soft.perDay: the Soft Cases one day can
// buy. pity: a Tour Case's sure slot is Legendary after pity - 1 with none. pick: the weight of a cue in a rarity.
export type Slot = { kind: 'coins'; range: number[] } | { kind: 'pieces'; odds: number[][]; stack: number[][]; sure?: true } | { kind: 'bonus'; table: { p: number; give: 'pieces' | 'wild' | 'chalk' | 'diamonds'; rarity?: 0 | 1 | 2 | 3; range: number[] }[] };
type Box = { name: string; price: { coins?: number; diamonds?: number }; slots: Slot[] };
export const CASES: { bands: { levels: number[]; size: number }[]; soft: Box & { perDay: number }; hard: Box; tour: Box; pity: number; pick: { owned: number; notOwned: number; stocked: number } } = ${j(cases)};
// The day's case: the Soft Cases the first finished match of a day against the AI holds (faucets.cases.firstMatchOfDay).
export const DAY_CASE = ${j({ soft: F.cases.firstMatchOfDay.soft })};
// Fresh Chalk from a case: the charges the daily save holds at most, and the coins of each one over that.
export const CHALK = ${j({ cap: +chalk[1], coins: +chalk[2] })};
// The quick-match rank (pay.rank, src/progress/rank.ts): the start, the range, the net of counted matches that moves it, how
// far under it a tier is cut, and the cut's multiplier.
export const RANK = ${j(rank)};
// From tuning to cue levels: the level of n paid steps (level[n]), the coins back (back[n]; noStatBack[n] on a cue whose
// levels give no stat), the cue XP of one piece per rarity, the feat that took Tuningmaxxing's place, and the one-time notice.
export const MIGRATION: { level: number[]; back: number[]; noStatBack: number[]; xpPerPiece: number[]; feat: { cues: number; level: number }; notice: string } = ${j(migration)};
`);
console.log(`wrote ${out} from economy.json v${E.v}`);
