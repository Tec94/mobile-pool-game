// Run: npm test   (income: what play pays beside its pay, src/progress/income.ts)
import assert from 'node:assert';
import test from 'node:test';
import { dailyPay, featsPay, firstWin, levelCases, lessonsPay, medalPay, NONE, paidLine, starsPay, winLine } from './income.ts';
import { readStash } from './stash.ts';
const eq = (a, b, msg) => assert.deepStrictEqual(a, b, msg);
const cases = drops => drops.filter(d => d.kind === 'case').map(d => [d.case, d.n]);

test('level cases: a Hard Case every 5th level, a Tour Case every 10th, once, never for the levels reached before the update', () => {
  eq(cases(levelCases(4, 4, 5)), [['hard', 1]], 'level 5: a Hard Case');
  eq(cases(levelCases(9, 9, 10)), [['tour', 1]], 'level 10: a Tour Case, in place of the Hard Case');
  eq(cases(levelCases(3, 3, 21)), [['hard', 1], ['tour', 1], ['hard', 1], ['tour', 1]], 'a jump past four: each');
  eq([levelCases(6, 6, 9), levelCases(10, 3, 10), levelCases(1, 30, 31), levelCases(1, 34, 35).length], [[], [], [], 1], 'none between, none paid twice (the mark), none for the levels a save had (back pay is for diamonds only)');
  eq(cases(levelCases(49, 49, 60)), [['tour', 1]], 'laps past 50 are no levels: only 50 pays a case');
});

const S = (o = {}) => ({ ...readStash(null), ...o });
const sum = (drops, kind) => drops.filter(d => d.kind === kind).reduce((a, d) => a + d.n, 0);

test('the first win of the day: 1,000 coins and 3 diamonds once a day by its own mark; every 7th win-day a Tour Case', () => {
  const w = firstWin(S({ lastDay: '2026-12-13', winDays: 2 }), '2026-12-14');
  eq([sum(w.drops, 'coins'), sum(w.drops, 'diamonds'), cases(w.drops), w.mark], [1000, 3, [], { lastDay: '2026-12-14', winDays: 3 }], 'a new day: paid, and the day counted');
  eq([firstWin(S({ lastDay: '2026-12-14' }), '2026-12-14'), firstWin(S({ lastDay: '2026-12-14', winDays: 6 }), '2026-12-12')], [NONE, NONE], 'the same day, or the device day set back: no first win, no week card');
  eq(cases(firstWin(S({ lastDay: '2026-11-01', winDays: 6 }), '2026-12-14').drops), [['tour', 1]], 'the 7th win-day, weeks after the 6th: the week card\'s Tour Case');
  eq([cases(firstWin(S({ winDays: 13 }), '2026-12-14').drops), cases(firstWin(S({ winDays: 7 }), '2026-12-14').drops)], [[['tour', 1]], []], 'the 14th again, not the 8th');
});

test('the Daily Table: today\'s first clear pays 3 diamonds by its own day mark; the streak pays 15 each time floor(best / 7) rises', () => {
  const t = '2026-12-14', d = dailyPay(S({ bestStreak: 3 }), t, t, true, 3, 4);
  eq([d.drops, d.mark], [[{ kind: 'diamonds', n: 3 }], { dailyDay: t, bestStreak: 4 }], 'today\'s first clear');
  eq([dailyPay(S(), '2026-12-13', t, true, 3, 4), dailyPay(S(), t, t, false, 3, 3), dailyPay(S({ dailyDay: t }), t, t, true, 3, 4), dailyPay(S({ dailyDay: t }), '2026-12-12', '2026-12-12', true, 3, 4)], [NONE, NONE, NONE, NONE],
    'a past day\'s table, a clear that is not the first, a day paid already, the device day set back: no diamonds');
  eq(sum(dailyPay(S({ bestStreak: 6 }), t, t, true, 6, 7).drops, 'diamonds'), 18, 'best 7: the streak too');
  eq(sum(dailyPay(S({ bestStreak: 9 }), t, t, true, 3, 4).drops, 'diamonds'), 3, 'a streak built again after a break pays only past the old best');
  eq(sum(dailyPay(S({ bestStreak: 13 }), t, t, true, 13, 14).drops, 'diamonds'), 18, 'best 14: again');
  eq([sum(dailyPay(S(), t, t, true, 6, 7).drops, 'diamonds'), dailyPay(S(), t, t, true, 20, 20).mark.bestStreak], [18, 20], 'an old save: its mark starts at the best it had, so 7 pays when reached now, and 20 had before pays nothing');
});

test('scenario stars: 4 diamonds and a Soft Case each 12; lessons: 1 diamond each and a case at 1, 5 and 15', () => {
  const st = starsPay(S({ starsPaid: 23 }), 23, 25);
  eq([sum(st.drops, 'diamonds'), cases(st.drops), st.mark], [4, [['soft', 1]], { starsPaid: 25 }], 'the 24th star');
  eq([starsPay(S({ starsPaid: 25 }), 25, 26).drops, starsPay(S({ starsPaid: 40 }), 30, 31).drops, starsPay(S(), 24, 25).drops], [[], [], []], 'none between, none below the mark (stars started again), none back for an old save\'s 24');
  eq(sum(starsPay(S(), 23, 48).drops, 'diamonds'), 12, 'an old save at 23: 24, 36 and 48 pay');
  eq(starsPay(S({ starsPaid: 40 }), 30, 31).mark, { starsPaid: 40 }, 'the mark never comes down');
  const l = lessonsPay(S({ lessonsPaid: 0 }), 0, 1);
  eq([sum(l.drops, 'diamonds'), cases(l.drops), l.mark], [1, [['soft', 1]], { lessonsPaid: 1 }], 'the first lesson: a diamond and a Soft Case');
  eq([cases(lessonsPay(S({ lessonsPaid: 4 }), 4, 5).drops), cases(lessonsPay(S({ lessonsPaid: 14 }), 14, 15).drops), lessonsPay(S({ lessonsPaid: 7 }), 7, 7).drops], [[['soft', 1]], [['hard', 1]], []], 'the 5th, the 15th; a replay nothing');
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

test('a paid line: each kind once, in words, ready for the card', () => {
  eq(paidLine([{ kind: 'diamonds', n: 3 }, { kind: 'case', case: 'tour', n: 1 }, { kind: 'diamonds', n: 15 }, { kind: 'wild', rarity: 1, n: 5 }]), '+18 diamonds, +1 Tour Case, +5 wild Rare pieces');
  eq(paidLine([]), '', 'nothing: no line');
});

test('a first gold\'s wild pieces are listed per cup in the bracket\'s order', async () => {
  const { FAUCETS } = await import('./economy.ts'), { CUPS } = await import('../tournament/bracket.ts');
  eq(FAUCETS.gold.map(g => g.cup), CUPS.map(c => c.name));
});

test('the first win\'s line: its pay, and the week card\'s case when it came', () => {
  eq(winLine(firstWin(S(), '2026-12-14').drops), 'First win of the day: +1000 coins, +3 diamonds');
  eq(winLine(firstWin(S({ winDays: 6 }), '2026-12-14').drops), 'First win of the day: +1000 coins, +3 diamonds · Week card: +1 Tour Case');
});
