// Run: npm test   (income: what play pays beside its pay, src/progress/income.ts)
import assert from 'node:assert';
import test from 'node:test';
import { dayKey } from '../daily/daily.ts';
import { dailyPay, dayNote, dropsRow, featsPay, firstWin, levelCases, lessonsPay, medalPay, NONE, resultsRow, ROW, starsPay, winToday } from './income.ts';
import { readStash } from './stash.ts';
const eq = (a, b, msg) => assert.deepStrictEqual(a, b, msg);
const cases = drops => drops.filter(d => d.kind === 'case').map(d => [d.case, d.n]);

const S = (o = {}) => ({ ...readStash(null), ...o });
test('level cases: a Hard Case every 5th level, a Tour Case every 10th, once by their own mark, never for the levels reached before the update', () => {
  eq(cases(levelCases(S({ casesPaid: 4 }), 4, 5).drops), [['hard', 1]], 'level 5: a Hard Case');
  eq(cases(levelCases(S({ casesPaid: 9 }), 9, 10).drops), [['tour', 1]], 'level 10: a Tour Case, in place of the Hard Case');
  eq(cases(levelCases(S({ casesPaid: 3 }), 3, 21).drops), [['hard', 1], ['tour', 1], ['hard', 1], ['tour', 1]], 'a jump past four: each');
  eq([levelCases(S({ casesPaid: 6 }), 6, 9).drops, levelCases(S({ casesPaid: 10 }), 3, 10), levelCases(S(), 30, 31).drops, levelCases(S(), 34, 35).drops.length, levelCases(S({ paid: 9 }), 1, 6)], [[], NONE, [], 1, NONE], 'none between, none paid twice (the mark), none for the levels a save had (back pay is for diamonds only), none again for a profile started again below the diamonds\' mark');
  eq([levelCases(S({ casesPaid: 9 }), 10, 10), levelCases(S({ casesPaid: 10 }), 10, 10)], [{ drops: [{ kind: 'case', case: 'tour', n: 1 }], mark: { casesPaid: 10 } }, NONE], 'the profile saved at 10 and the stash not (a crash): the next pay pays its case, once');
  eq([cases(levelCases(S({ casesPaid: 49 }), 49, 60).drops), levelCases(S({ casesPaid: 49 }), 49, 60).mark], [[['tour', 1]], { casesPaid: 50 }], 'laps past 50 are no levels: only 50 pays a case');
});

const sum = (drops, kind) => drops.filter(d => d.kind === kind).reduce((a, d) => a + d.n, 0);

test('the first win of the day: 1,000 coins and 3 diamonds once a day by its own mark; every 7th win-day a Tour Case', () => {
  const w = firstWin(S({ lastDay: '2026-12-13', winDays: 2 }), '2026-12-14');
  eq([sum(w.drops, 'coins'), sum(w.drops, 'diamonds'), cases(w.drops), w.mark], [1000, 3, [], { lastDay: '2026-12-14', winDays: 3 }], 'a new day: paid, and the day counted');
  eq([firstWin(S({ lastDay: '2026-12-14' }), '2026-12-14'), firstWin(S({ lastDay: '2026-12-14', winDays: 6 }), '2026-12-12')], [NONE, NONE], 'the same day, or the device day set back: no first win, no week card');
  eq(cases(firstWin(S({ lastDay: '2026-11-01', winDays: 6 }), '2026-12-14').drops), [['tour', 1]], 'the 7th win-day, weeks after the 6th: the week card\'s Tour Case');
  eq([cases(firstWin(S({ winDays: 13 }), '2026-12-14').drops), cases(firstWin(S({ winDays: 7 }), '2026-12-14').drops)], [[['tour', 1]], []], 'the 14th again, not the 8th');
});

test('the results card\'s day line: after the first win what a win tomorrow pays, after a day\'s first match lost what a win today still pays, else nothing', () => {
  const t = '2026-12-14', win = firstWin(S({ lastDay: '2026-12-13' }), t).drops, noon = new Date(2026, 11, 14, 12), soft = [{ kind: 'case', case: 'soft', n: 1 }];
  eq(dayNote(S({ lastDay: t }), noon, soft, win), 'Win against the AI tomorrow: 1,000 coins.', 'the first win, with the day\'s case');
  eq(dayNote(S({ lastDay: t }), noon, [], win), 'Win against the AI tomorrow: 1,000 coins.', 'the first win, after a match lost');
  eq(dayNote(S({ lastDay: '2026-12-13' }), noon, soft, []), 'Win against the AI today: 1,000 coins.', 'the day\'s first match, lost');
  eq([dayNote(S({ lastDay: '2026-12-13' }), noon, [], []), dayNote(S({ lastDay: t }), noon, [], []), dayNote(S({ lastDay: '2026-12-20' }), noon, soft, [])], ['', '', ''], 'a second loss, a match after the win, and a device day set back: nothing');
  // every hour from Monday 04:00 to Tuesday 03:00: the hour named is the one where the next win pays
  for (let i = 4; i < 28; i++) eq(dayNote(S({ lastDay: t }), new Date(2026, 11, 14, i, 59), [], win), `Win against the AI ${i < 20 ? 'tomorrow' : 'after 4 am'}: 1,000 coins.`, `a win at ${i % 24}:59`);
  eq([winToday(S({ lastDay: '2026-12-13' }), t), winToday(S({ lastDay: t }), t), winToday(S({ lastDay: '2026-12-20' }), t)], [['Win today:', '1,000 coins'], null, null], 'Home says it until the win is paid, not on a device day set back');
  eq([[3, 59], [4, 0]].map(([h, m]) => firstWin(S({ lastDay: t }), dayKey(new Date(2026, 11, 15, h, m))).drops.length > 0), [false, true], 'a win pays again from 04:00, not before');
});

test('the Daily Table: today\'s first clear pays 3 diamonds by its own day mark; the run of today-clears pays 15 each time floor(run / 7) passes the best paid', async () => {
  const { addDays } = await import('../daily/daily.ts'), t = '2026-12-14';
  // clears today's table on each of n days from `from`, the marks saved between; gives the stash and the streak's diamonds
  const days = (s, from, n, best = 0) => { let got = 0; for (let i = 0; i < n; i++) { const d = addDays(from, i), p = dailyPay(s, d, d, true, best); got += sum(p.drops, 'diamonds') - (p.drops.length ? 3 : 0); s = { ...s, ...p.mark }; } return { s, got }; };
  const d = dailyPay(S({ bestStreak: 3 }), t, t, true, 3);
  eq([d.drops, d.mark], [[{ kind: 'diamonds', n: 3 }], { dailyDay: t, dailyRun: 1, bestStreak: 3 }], 'today\'s first clear');
  eq([dailyPay(S(), '2026-12-13', t, true, 3), dailyPay(S(), t, t, false, 3), dailyPay(S({ dailyDay: t }), t, t, true, 3), dailyPay(S({ dailyDay: t }), '2026-12-12', '2026-12-12', true, 3)], [NONE, NONE, NONE, NONE],
    'a past day\'s table, a clear that is not the first, a day paid already, the device day set back: no diamonds');
  eq(days(S({ bestStreak: 0 }), t, 7).got, 15, '7 today-clears in a row: the streak\'s 15');
  eq([...Array(97)].map((_, i) => dailyPay(S({ bestStreak: 0 }), addDays(t, -i - 1), t, true, 98)), Array(97).fill(NONE), '97 past days back-filled: nothing');
  eq(sum(dailyPay(S({ bestStreak: 0, dailyDay: addDays(t, -1), dailyRun: 1 }), t, t, true, 98).drops, 'diamonds'), 3, 'and today after them counts the run of today-clears (2), not the back-filled best');
  const broke = S({ bestStreak: 9, dailyRun: 9, dailyDay: addDays(t, -2) });
  eq([days(broke, t, 13).got, days(broke, t, 13).s.dailyRun, days(broke, t, 14).got], [0, 13, 15], 'a break starts the run at 1 again: it pays only when it passes the old best\'s 7s');
  eq([days(S(), t, 7, 20).got, days(S(), t, 1, 20).s.bestStreak, days(S(), t, 21, 20).got], [0, 20, 15], 'an old save: the mark starts at the best it had, so its 20 pays nothing back and a run of 21 pays');
});

test('scenario stars: 4 diamonds and a Soft Case each 12; lessons: 1 diamond each and a case at 1, 5 and 13 (the last)', () => {
  const st = starsPay(S({ starsPaid: 23 }), 23, 25);
  eq([sum(st.drops, 'diamonds'), cases(st.drops), st.mark], [4, [['soft', 1]], { starsPaid: 25 }], 'the 24th star');
  eq([starsPay(S({ starsPaid: 25 }), 25, 26).drops, starsPay(S({ starsPaid: 40 }), 30, 31).drops, starsPay(S(), 24, 25).drops], [[], [], []], 'none between, none below the mark (stars started again), none back for an old save\'s 24');
  eq(sum(starsPay(S(), 23, 48).drops, 'diamonds'), 12, 'an old save at 23: 24, 36 and 48 pay');
  eq(starsPay(S({ starsPaid: 40 }), 30, 31).mark, { starsPaid: 40 }, 'the mark never comes down');
  const l = lessonsPay(S({ lessonsPaid: 0 }), 0, 1);
  eq([sum(l.drops, 'diamonds'), cases(l.drops), l.mark], [1, [['soft', 1]], { lessonsPaid: 1 }], 'the first lesson: a diamond and a Soft Case');
  eq([cases(lessonsPay(S({ lessonsPaid: 4 }), 4, 5).drops), cases(lessonsPay(S({ lessonsPaid: 12 }), 12, 13).drops), lessonsPay(S({ lessonsPaid: 7 }), 7, 7).drops], [[['soft', 1]], [['hard', 1]], []], 'the 5th, the 13th; a replay nothing');
  eq(lessonsPay(S(), 10, 11).drops, [{ kind: 'diamonds', n: 1 }], 'an old save with 10 lessons: the 11th pays its diamond, and nothing back for 1 and 5');
});

test('feats: 15 diamonds each; cup medals: once per cup and medal, a higher one paying the lower ones too, a first gold its wild pieces', () => {
  eq([featsPay(S({ featsPaid: 2 }), 2, 3).drops, featsPay(S({ featsPaid: 2 }), 2, 4).mark, featsPay(S(), 5, 5).drops, featsPay(S({ featsPaid: 6 }), 2, 3).drops], [[{ kind: 'diamonds', n: 15 }], { featsPaid: 4 }, [], []], 'one, two; an old save\'s full feats pay nothing back; a mark ahead (started again) waits');
  const g = medalPay(S(), [0, 0, 0, 0], 1, 3);
  eq([sum(g.drops, 'diamonds'), g.drops.filter(d => d.kind === 'wild').map(d => [d.rarity, d.n]), g.mark], [70, [[1, 5]], { medalsPaid: [-1, 3, -1, -1] }], 'City gold first: bronze, silver and gold, and its wild pieces');
  eq(medalPay(S(), [0, 0, 0, 0], 1, 2).drops, [{ kind: 'diamonds', n: 30 }], 'silver first: bronze and silver, and no wild pieces');
  eq([sum(medalPay(S({ medalsPaid: [-1, 1, -1, -1] }), [0, 1, 0, 0], 1, 2).drops, 'diamonds'), medalPay(S({ medalsPaid: [-1, 3, -1, -1] }), [0, 3, 0, 0], 1, 3).drops], [20, []], 'silver after bronze pays silver; gold again pays nothing');
  eq([medalPay(S(), [3, 0, 0, 0], 0, 3).drops, medalPay(S(), [3, 0, 0, 0], 0, 1).drops, medalPay(S({ medalsPaid: [3, -1, -1, -1] }), [0, 0, 0, 0], 0, 2).drops], [[], [], []], 'an old save\'s Club gold: no medal pays back, and no wild pieces; a profile started again waits for its mark');
});

test('a first gold\'s wild pieces are listed per cup in the bracket\'s order', async () => {
  const { FAUCETS } = await import('./economy.ts'), { CUPS } = await import('../tournament/bracket.ts');
  eq(FAUCETS.gold.map(g => g.cup), CUPS.map(c => c.name));
});

test('the drops row: one drop per kind of thing, a cue then the currencies then the things, the tiles it has room for and the rest in words', () => {
  const t = '2026-12-14', win = firstWin(S({ winDays: 6 }), t).drops, gold = medalPay(S(), [0, 0, 0, 0], 3, 3).drops, lv = levelCases(S({ casesPaid: 9 }), 9, 10).drops;
  const pieces = [{ kind: 'piece', id: 'house', n: 2, rarity: 0 }, { kind: 'coins', n: 5 }], soft = { kind: 'case', case: 'soft', n: 1 }, feats = featsPay(S({ featsPaid: 0 }), 0, 1).drops;
  const all = [soft, ...win, ...feats, { kind: 'diamonds', n: 5 }, ...lv, ...gold, ...pieces]; // GameScreen's order: the day's case, the first win, the feats, then the award's (a level's diamonds and cases, the medal, the pieces)
  eq(dropsRow(all, ROW), { tiles: [{ kind: 'diamonds', n: 3 + 15 + 70 + 5 }, { kind: 'coins', n: 1005 }, { kind: 'case', case: 'tour', n: 2 }], rest: '+1 Daily Case, +3 wild Legendary pieces, +2 House Cue pieces' },
    'a cup final\'s worst case (the week card, the day\'s case, a feat, Legends gold, level 10, play pieces): the diamonds one tile, the coins one, the two Tour Cases one, and the rest past the row\'s tiles in words');
  eq(dropsRow(all, ROW - 1).rest, '+2 Tour Cases, +1 Daily Case, +3 wild Legendary pieces, +2 House Cue pieces', 'beside a level-up\'s tile, room for two: the big figures keep theirs');
  eq(dropsRow([{ kind: 'case', case: 'soft', n: 1 }, { kind: 'diamonds', n: 3 }, { kind: 'cue', id: 'marble', n: 1, rarity: 2 }], 2).tiles.map(d => d.kind), ['cue', 'diamonds'], 'a new cue first');
  eq(dropsRow([{ kind: 'coins', n: 1000 }, { kind: 'diamonds', n: 3 }], ROW), { tiles: [{ kind: 'diamonds', n: 3 }, { kind: 'coins', n: 1000 }], rest: '' }, 'room for all: no words');
  eq(dropsRow([soft, { kind: 'case', case: 'hard', n: 1 }, { kind: 'case', case: 'tour', n: 1 }], 1), { tiles: [{ kind: 'case', case: 'tour', n: 1 }], rest: '+1 Hard Case, +1 Daily Case' }, 'cases by tier, whatever their order: the Tour Case takes the tile');
  eq(dropsRow([{ kind: 'wild', rarity: 0, n: 2 }, { kind: 'wild', rarity: 3, n: 1 }, { kind: 'piece', id: 'house', n: 2, rarity: 0 }, { kind: 'piece', id: 'banker', n: 1, rarity: 1 }], 4).tiles.map(d => d.rarity), [3, 0, 1, 0], 'wild and pieces: the highest rarity first');
  eq(dropsRow([{ kind: 'cue', id: 'aura', n: 1, rarity: 2 }, { kind: 'cue', id: 'aura', n: 1, rarity: 2 }], ROW).tiles, [{ kind: 'cue', id: 'aura', n: 1, rarity: 2 }], 'a cue two pays name: one cue');
  eq([dropsRow([], ROW), dropsRow([{ kind: 'piece', id: 'house', n: 1, rarity: 0 }, { kind: 'piece', id: 'banker', n: 15, rarity: 1 }], ROW).tiles.length], [{ tiles: [], rest: '' }, 2], 'nothing: no row; two cues\' pieces: a tile each');
});

test('a results row: a level-up\'s bonus coins join the coins and its level tile keeps a slot; a pay not saved (no g) adds none', () => {
  const g = { from: 4, to: 5, bonus: 100 }, case_ = { kind: 'case', case: 'hard', n: 1 };
  eq(resultsRow([], g), { tiles: [{ kind: 'coins', n: 100 }], rest: '', up: true }, 'a level-up alone: its coins');
  eq(resultsRow([{ kind: 'coins', n: 5 }, { kind: 'diamonds', n: 4 }, case_], g), { tiles: [{ kind: 'diamonds', n: 4 }, { kind: 'coins', n: 105 }], rest: '+1 Hard Case', up: true }, 'with other drops: one coins tile, two tiles beside the level\'s');
  eq(resultsRow([{ kind: 'diamonds', n: 4 }, case_], { from: 5, to: 5, bonus: 0 }), { tiles: [{ kind: 'diamonds', n: 4 }, case_], rest: '', up: false }, 'no level-up: the whole row');
  eq([resultsRow([], null), resultsRow([case_], undefined, ROW + 1).tiles], [{ tiles: [], rest: '', up: false }, [case_]], 'no award: the drops as they are');
});

test('every lesson case is earnable: none past the last lesson', async () => {
  const { FAUCETS } = await import('./economy.ts'), { LESSONS } = await import('../learn/lessons.ts');
  for (const n of Object.keys(FAUCETS.lesson.cases)) assert.ok(+n <= LESSONS.length, `case at lesson ${n} of ${LESSONS.length}`);
});
