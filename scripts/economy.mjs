// Writes src/progress/economy.ts from the balance package's economy.json, kept beside this script: only what the app
// reads now (the level tables, each cue's rarity, base stats and levels 2 to 10, the quick-match rank, the migration from
// tuning, the cases, the day's case, what play pays beside its pay, Fresh Chalk as a drop and the Career). The JSON is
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
// The Career (src/career): per chapter its gate, its reward and its ten stages. A reward is a list of drops (loot.ts
// Drop), so progress.ts give() takes it as it is. The numbers the json has only in words are read from those words, so a
// reworded rule stops here until the code follows it.
const K = E.career, RUNS = K.tryPay.types, TYPES = ['match', 'weight', 'boss', ...RUNS];
const rackMin = /match pay x minutes \/ (\d+)/.exec(K.tryPay.rule), bossRace = /a (\d+)-minute boss is a race to (\d+)/.exec(K.pay);
const margin = /race to 1 with (\d+) or more of the opponent's balls left, 9-ball race to 1 with the opponent potting (\d+) or fewer in the winning rack, a longer race by (\d+) racks or more/.exec(K.stars.meaning.match[2]);
assert(rackMin, 'career.tryPay.rule names no minutes of a rack'); assert(bossRace, 'career.pay names no race of a long boss'); assert(margin, 'career.stars.meaning.match: the margin names no balls, 9-ball pots and racks');
// A match, weight or boss stage is a race by its minutes (SPEC "Stage table": a stage of 7 minutes is a race to 1, a boss
// of 13 minutes a race to 2): the racks that fit, at least one. The minutes of a rack are in the json only in words, in
// career.tryPay.rule. The balance sim (sim.mjs raceOf) races a boss alone by its minutes and plays every other match as
// one rack, so a match or weight stage whose minutes make a longer race stops below, and so does a boss past the longest
// race career.pay names: the json must then give that race as a number, and this script must read it.
const raceOf = min => Math.max(1, Math.round(min / +rackMin[1]));
assert.equal(raceOf(+bossRace[1]), +bossRace[2], 'career.pay: the race of a long boss is not its minutes over a rack');
const drops = (o, at) => Object.entries(o).flatMap(([k, v]) => {
  if (k === 'coins' || k === 'diamonds') return [{ kind: k, n: v }];
  if (k === 'pieces') return Object.entries(v).map(([id, n]) => (assert(E.cues[id], `${at}: no cue ${id}`), { kind: 'piece', id, n, rarity: E.cues[id].rarity }));
  if (k === 'cases') return Object.entries(v).map(([id, n]) => (assert(C[id]?.slots, `${at}: no case ${id}`), { kind: 'case', case: id, n }));
  if (k === 'wild') return [{ kind: 'wild', rarity: v[0], n: v[1] }];
  if (k === 'cue') return [(assert(E.cues[v], `${at}: no cue ${v}`), { kind: 'cue', id: v, n: 1, rarity: E.cues[v].rarity })];
  assert.equal(k, 'chapterReward', `${at}: a reward of an unknown kind: ${k}`); return [];
});
const career = {
  star: F.diamonds.careerStar, replayPay: K.replayPay, sitOut: { fails: K.sitOut.fails, boss: K.sitOut.boss }, freeTopRating: K.freeTopRating,
  margin: { balls: +margin[1], nine: +margin[2], racks: +margin[3] }, meaning: K.stars.meaning,
  chapters: K.chapters.map((c, i) => {
    const at = `career chapter ${i + 1}`;
    assert.equal(c.chapter, i + 1, `${at}: out of order`); assert.equal(c.stages.length, 10, `${at}: not ten stages`); assert.equal(!c.gate, !i, `${at}: only chapter 1 has no gate`);
    assert(!c.free || c.stages.every(s => s.rating <= K.freeTopRating), `${at}: free, with a stage over career.freeTopRating`);
    return { id: c.id, name: c.name, free: c.free, gate: c.gate?.stars ?? 0, reward: drops(c.reward, at), stages: c.stages.map((s, j) => {
      assert.equal(s.stage, j + 1, `${at}: stage ${j + 1} out of order`); assert(TYPES.includes(s.type), `${at}: a stage of an unknown type: ${s.type}`);
      assert.equal(!!s.tryPay, RUNS.includes(s.type), `${at} stage ${j + 1}: a try pay is for a solo, arcade or drill stage only`);
      assert(s.tryPay || (s.type === 'boss' ? raceOf(s.minutes) <= +bossRace[2] : raceOf(s.minutes) === 1), `${at} stage ${j + 1}: a ${s.type} of ${s.minutes} minutes is a race to ${raceOf(s.minutes)}: ${s.type === 'boss' ? `career.pay names no race past ${bossRace[2]}` : 'sim.mjs plays it as one rack'}`); assert.equal(!!s.firstClear.chapterReward, j === 9, `${at}: the chapter reward comes with stage 10`);
      return { type: s.type, rating: s.rating, minutes: s.minutes, ...(s.tryPay ? { tryPay: s.tryPay } : { race: raceOf(s.minutes) }), first: drops(s.firstClear, `${at} stage ${j + 1}`), ...(s.firstClear.chapterReward ? { reward: true } : {}) };
    }) };
  }),
};
for (const t of TYPES) assert(K.stars.meaning[t]?.length === 3, `career.stars.meaning: no three lines for ${t}`);
// What play pays beside its pay (income.ts). The rules the json has only in words are read from those words, so a
// reworded rule stops here until the code follows it.
const FD = F.diamonds, week = /^Every (\d+)th day with a win \(days need not be in a row\)$/.exec(FD.weekCard.rule);
assert(week, `faucets.diamonds.weekCard.rule: "${FD.weekCard.rule}" names no count of win-days`);
assert(/stash\.paid counts on past 50/.test(FD.levelUp.lapAfter50.rule), 'faucets.diamonds.levelUp.lapAfter50.rule changed: change stash.ts levelPay');
const lap = /every ([\d,]+) XP .* pays (\d+) diamonds/.exec(FD.levelUp.lapAfter50.rule);
assert(lap && +lap[1].replace(/,/g, '') === FD.levelUp.lapAfter50.xp && +lap[2] === FD.levelUp.lapAfter50.diamonds, 'faucets.diamonds.levelUp.lapAfter50: the rule\'s words and its xp, diamonds differ');
assert(FD.dailyTableStreak.rule.startsWith(`Paid when floor(best streak / ${FD.dailyTableStreak.every}) rises`), 'faucets.diamonds.dailyTableStreak.rule changed: change income.ts daily');
assert.equal(FD.tournamentMedal.rule, 'once per cup and medal; a higher medal also pays the lower ones not yet paid', 'faucets.diamonds.tournamentMedal.rule changed: change income.ts medal');
for (const k of ['winDays', 'bestStreak']) assert(F.clock.saved[`stash.${k}`], `faucets.clock.saved: no stash.${k}`);
const levelCases = Object.entries(F.cases.levelUp).map(([k, c]) => { const n = /^every(\d+)$/.exec(k); assert(n && C[c]?.slots, `faucets.cases.levelUp.${k}: not every n levels a case`); return [+n[1], c]; }).sort((a, b) => b[0] - a[0]);
assert(levelCases.every(([n]) => n % levelCases.at(-1)[0] === 0), 'faucets.cases.levelUp: each count a multiple of the least, so a level takes the case of the largest count it meets (as sim.mjs pays them)');
for (const [n, c] of Object.entries(FD.lesson.cases)) assert(Number.isInteger(+n) && C[c]?.slots, `faucets.diamonds.lesson.cases.${n}: no case ${c}`);
const faucets = {
  levelUp: FD.levelUp.perLevel, lap: { xp: FD.levelUp.lapAfter50.xp, diamonds: FD.levelUp.lapAfter50.diamonds }, levelCases,
  firstWin: { coins: F.coins.firstWinOfDay, diamonds: FD.firstWinOfDay }, weekCard: { days: +week[1], cases: FD.weekCard.cases },
  dailyFirst: FD.dailyTableFirstClear, dailyStreak: { every: FD.dailyTableStreak.every, diamonds: FD.dailyTableStreak.diamonds },
  medal: [0, FD.tournamentMedal.bronze, FD.tournamentMedal.silver, FD.tournamentMedal.gold], feat: FD.feat,
  stars: FD.scenarioStars, lesson: FD.lesson, gold: F.pieces.tournamentGoldFirstTime.map(g => ({ cup: g.cup, wild: g.wild })),
};
const levels = { max: L.max, unlockPieces: L.unlockPieces, piecesToLevel: L.piecesToLevel, coinsToLevel: L.coinsToLevel, maxedPieceCoins: L.maxedPieceCoins };
const R = E.pay.rank, rank = { start: R.start, min: R.min, max: R.max, net: R.net, under: R.under, cut: R.cut };
for (const [k, v] of Object.entries(rank)) assert.equal(typeof v, 'number', `pay.rank.${k}: not a number`);
const j = o => JSON.stringify(o);
writeFileSync(out, `// Written by scripts/economy.mjs from economy.json v${E.v} (${E.made}). Do not edit: run the script on a new economy.json.
// levels: per rarity (0 Common, 1 Rare, 2 Epic, 3 Legendary) the pieces to unlock a cue and to go from level n to n + 1
// (piecesToLevel[r][n - 1]), the coins of that level (coinsToLevel[n - 1]), and the coins a piece pays once its cue needs no more.
import type { CaseId, Drop } from './loot.ts';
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
// What play pays beside its pay (faucets, income.ts). levelUp[l - 2]: the diamonds of reaching level l; lap: past the
// level cap, each lap of xp pays diamonds; levelCases: [every n levels, the case], largest n first, a level taking the first
// it meets; firstWin: the first win of the day; weekCard: every days-th day with a win, its cases; dailyFirst: today's
// Daily Table cleared; dailyStreak: each time floor(best streak / every) rises; medal: by trophy (1 bronze to 3 gold);
// feat: a full feat; stars: each every-th scenario star; lesson: each lesson passed, and a case at the counts listed;
// gold: per cup, in the bracket's order, the wild pieces (rarity, n) of its first gold.
export const FAUCETS: { levelUp: number[]; lap: { xp: number; diamonds: number }; levelCases: [number, CaseId][]; firstWin: { coins: number; diamonds: number };
  weekCard: { days: number; cases: Partial<Record<CaseId, number>> }; dailyFirst: number; dailyStreak: { every: number; diamonds: number }; medal: number[]; feat: number;
  stars: { every: number; diamonds: number; cases: Partial<Record<CaseId, number>> }; lesson: { each: number; cases: Record<number, CaseId> }; gold: { cup: string; wild: [0 | 1 | 2 | 3, number] }[] } = ${j(faucets)};
// Fresh Chalk from a case: the charges the daily save holds at most, and the coins of each one over that.
export const CHALK = ${j({ cap: +chalk[1], coins: +chalk[2] })};
// The quick-match rank (pay.rank, src/progress/rank.ts): the start, the range, the net of counted matches that moves it, how
// far under it a tier is cut, and the cut's multiplier.
export const RANK = ${j(rank)};
// The Career (src/career). star: the diamonds of each new star; replayPay: the share of a try's pay on a cleared stage;
// sitOut: after fails failed tries a stage can be sat out (boss: a boss too); freeTopRating: no stage of a free chapter is
// rated over it; margin: a match's third star, the opponent's balls left in a race to 1 (nine: at most its pots, 9-ball), the racks ahead in a longer one;
// meaning: the three star lines of each stage type. A chapter: gate = the stars that open it, reward = what its boss's
// first clear adds. A stage: race = the racks to win (a match, weight or boss stage), tryPay = a solo, arcade or drill
// try's pay, first = its first clear, reward = it carries the chapter reward.
export type StageType = 'match' | 'solo' | 'arcade' | 'drill' | 'weight' | 'boss';
export type CareerStage = { type: StageType; rating: number; minutes: number; race?: number; tryPay?: Record<'pass' | 'fail', { xp: number; coins: number }>; first: Drop[]; reward?: true };
export const CAREER: { star: number; replayPay: number; sitOut: { fails: number; boss: boolean }; freeTopRating: number; margin: { balls: number; nine: number; racks: number }; meaning: Record<StageType, string[]>;
  chapters: { id: string; name: string; free: boolean; gate: number; reward: Drop[]; stages: CareerStage[] }[] } = {
  star: ${career.star}, replayPay: ${career.replayPay}, sitOut: ${j(career.sitOut)}, freeTopRating: ${career.freeTopRating}, margin: ${j(career.margin)},
  meaning: ${j(career.meaning)},
  chapters: [
${career.chapters.map(c => `    { id: ${j(c.id)}, name: ${j(c.name)}, free: ${c.free}, gate: ${c.gate}, reward: ${j(c.reward)}, stages: [\n${c.stages.map(s => `      ${j(s)},`).join('\n')}\n    ] },`).join('\n')}
  ],
};
// From tuning to cue levels: the level of n paid steps (level[n]), the coins back (back[n]; noStatBack[n] on a cue whose
// levels give no stat), the cue XP of one piece per rarity, the feat that took Tuningmaxxing's place, and the one-time notice.
export const MIGRATION: { level: number[]; back: number[]; noStatBack: number[]; xpPerPiece: number[]; feat: { cues: number; level: number }; notice: string } = ${j(migration)};
`);
console.log(`wrote ${out} from economy.json v${E.v}`);
