// Run: npm test   (the Career progress model: stars, fails, gates, the next stage and what a try pays)
import assert from 'node:assert';
import test from 'node:test';
import { CAREER } from '../progress/economy.ts';
import { locked } from '../account/unlock.ts';
import { readStash } from '../progress/stash.ts';
import { canSitOut, followUp, heroOf, satOut, chapterOpen, chapterStars, dropWords, earner, gateStars, idOf, leftRun, leftTry, loanOf, sheetOf, matchStars, NINE_MARGIN, next, paidFor, payable, payLines, picked, place, resumeFirst, runLeft, stageOpen, stageResult, theirsLeft, tried, wallOf } from './progress.ts';
import { loanAt } from './run.ts';
import { stage } from './stages.ts';

const NONE = { stars: {}, fails: {}, out: [] }, PAY = { xp: 101, coins: 41 };
const share = n => Math.round(n * CAREER.replayPay); // a replay's part of a pay (career.replayPay), to the nearest
const first = id => { const { c, n } = place(id), s = CAREER.chapters[c].stages[n]; return [...s.first, ...(s.reward ? CAREER.chapters[c].reward : [])]; };
// every stage of the chapters before c at three stars
const full = c => ({ ...NONE, stars: Object.fromEntries(CAREER.chapters.slice(0, c).flatMap((_, k) => Array.from({ length: 10 }, (_, n) => [idOf(k, n), 7]))) });

test('a stage id names its chapter and number, and nothing else does', () => {
  assert.strictEqual(idOf(0, 0), 'garage-1'); assert.strictEqual(idOf(5, 9), 'penthouse-10');
  assert.deepStrictEqual([place('garage-1'), place('bar-10')], [{ c: 0, n: 0 }, { c: 1, n: 9 }]);
  for (const id of ['garage-0', 'garage-11', 'garage-1.5', 'attic-1', 'garage', 'garage-01', '']) assert.strictEqual(place(id), null, id);
});

test('star bits are OR-ed across tries, and each new star pays its diamonds once', () => {
  const a = tried(NONE, 'garage-3', 1, PAY);
  assert.deepStrictEqual([a.career.stars, a.stars, a.drops.filter(d => d.kind === 'diamonds')], [{ 'garage-3': 1 }, 1, [{ kind: 'diamonds', n: CAREER.star }]], 'the pass: one star');
  const b = tried(a.career, 'garage-3', 1 | 4, PAY);
  assert.deepStrictEqual([b.career.stars, b.stars, b.drops], [{ 'garage-3': 5 }, 1, [{ kind: 'diamonds', n: CAREER.star }]], 'a replay with the margin: the third star is new, the first is not paid again');
  const c = tried(b.career, 'garage-3', 1 | 2, PAY);
  assert.deepStrictEqual([a, b, tried(b.career, 'garage-3', 1, PAY), tried(NONE, 'garage-3', 0, PAY)].map(paidFor), [['First clear'], ['New star'], [], []], 'why the drops were paid: none on a replay with no new star, or a fail');
  assert.deepStrictEqual([c.career.stars, c.stars], [{ 'garage-3': 7 }, 1], 'the bits add up to all three');
  const d = tried(c.career, 'garage-3', 7, PAY);
  assert.deepStrictEqual([d.career.stars, d.stars, d.drops], [{ 'garage-3': 7 }, 0, []], 'three stars held: a perfect replay earns none and drops nothing');
  const e = tried(NONE, 'garage-3', 7, PAY);
  assert.deepStrictEqual([e.stars, e.drops[0]], [3, { kind: 'diamonds', n: 3 * CAREER.star }], 'three at once: three times the diamonds');
  assert.deepStrictEqual(tried(NONE, 'garage-3', 15, PAY).career.stars, { 'garage-3': 7 }, 'only the three star bits are kept');
  assert.throws(() => tried(NONE, 'attic-1', 1, PAY), /no Career stage attic-1/, 'a stage that is not there is never paid');
});

test('the first clear is given with the try that first passes, and never again', () => {
  const a = tried(NONE, 'garage-1', 1, PAY);
  assert.deepStrictEqual([a.first, a.drops], [true, [{ kind: 'diamonds', n: CAREER.star }, ...first('garage-1')]], 'the pass: the star and the first clear');
  const b = tried(a.career, 'garage-1', 7, PAY);
  assert.deepStrictEqual([b.first, b.drops], [false, [{ kind: 'diamonds', n: 2 * CAREER.star }]], 'cleared already: new stars only');
  const boss = tried(NONE, 'garage-10', 1, PAY);
  assert.deepStrictEqual(boss.drops.slice(1), [...CAREER.chapters[0].stages[9].first, ...CAREER.chapters[0].reward], 'a boss: its first clear and the chapter reward');
  assert.ok(CAREER.chapters[0].reward.length > 0);
});

test('Kit and Juno: each first clear gives the Tour Case and the chapter reward once (#330)', () => {
  for (const [c, id] of [[1, 'bar-10'], [2, 'club-10']]) {
    const a = tried(NONE, id, 1, PAY), b = tried(a.career, id, 7, PAY);
    assert.deepStrictEqual(a.drops.slice(1), [...CAREER.chapters[c].stages[9].first, ...CAREER.chapters[c].reward], `${id}: its first clear and the chapter reward`);
    assert.ok(a.drops.some(d => d.kind === 'case' && d.case === 'tour'), `${id}: a Tour Case`);
    assert.deepStrictEqual(b.drops, [{ kind: 'diamonds', n: 2 * CAREER.star }], `${id}: cleared already: new stars only, no reward again`);
  }
});

test('a failed try earns nothing but its pay and raises fails; a pass resets it', () => {
  const a = tried(NONE, 'garage-1', 0, PAY);
  assert.deepStrictEqual([a.career, a.stars, a.first, a.drops, a.pay], [{ stars: {}, fails: { 'garage-1': 1 }, out: [] }, 0, false, [], PAY], 'a loss: no star, no first clear, the whole pay');
  const b = tried(a.career, 'garage-1', 6, PAY);
  assert.deepStrictEqual([b.career.fails, b.career.stars, b.stars], [{ 'garage-1': 2 }, {}, 0], 'goals met without the win are no stars: star 1 is the pass');
  const c = tried({ ...b.career, out: ['garage-1', 'garage-2'] }, 'garage-1', 1, PAY);
  assert.deepStrictEqual([c.career.fails, c.career.out, c.first], [{}, ['garage-2'], true], 'the pass: fails start again, the stage is no longer sat out, and its first clear comes');
  const d = tried({ ...NONE, fails: { 'garage-2': 3 } }, 'garage-1', 0, PAY);
  assert.deepStrictEqual([d.career.fails, tried(d.career, 'garage-1', 1, PAY).career.fails], [{ 'garage-2': 3, 'garage-1': 1 }, { 'garage-2': 3 }], 'a try counts and resets its own stage only: the fails of the others stay');
});

test('a replay of a cleared stage pays the replay share, won or lost', () => {
  const k = { ...NONE, stars: { 'garage-1': 1 } };
  assert.ok(CAREER.replayPay > 0 && CAREER.replayPay < 1 && share(101) < 101 && share(41) < 41, 'a replay pays a part of the pay');
  assert.deepStrictEqual(tried(k, 'garage-1', 1, PAY).pay, { xp: share(101), coins: share(41) }, 'the share of 101 and 41, to the nearest');
  assert.deepStrictEqual(tried(k, 'garage-1', 1, { xp: 100, coins: 40 }).pay, { xp: share(100), coins: share(40) }, 'the share');
  assert.deepStrictEqual(tried(k, 'garage-1', 0, { xp: 100, coins: 40 }).pay, { xp: share(100), coins: share(40) }, 'a lost replay too');
  assert.deepStrictEqual(tried(k, 'garage-2', 1, PAY).pay, PAY, 'another stage, not cleared: the whole pay');
  assert.strictEqual(tried(k, 'garage-1', 1, PAY).replay, true); assert.strictEqual(tried(NONE, 'garage-1', 1, PAY).replay, false);
});

test('stages go in order inside a chapter; a sat-out stage counts as passed', () => {
  assert.deepStrictEqual(Array.from({ length: 10 }, (_, n) => stageOpen(NONE, 0, n)), [true, ...Array(9).fill(false)], 'a new save: stage 1 only');
  const one = { ...NONE, stars: { 'garage-1': 1 } };
  assert.deepStrictEqual([stageOpen(one, 0, 1), stageOpen(one, 0, 2)], [true, false], 'stage 1 cleared: stage 2 opens, stage 3 waits');
  assert.strictEqual(stageOpen({ ...one, out: ['garage-2'] }, 0, 2), true, 'stage 2 sat out: stage 3 opens');
  assert.strictEqual(stageOpen({ ...NONE, stars: { 'garage-1': 1, 'garage-3': 7 } }, 0, 3), false, 'a gap before it keeps a stage shut');
  assert.deepStrictEqual([next(NONE), next(one), next({ ...one, out: ['garage-2'] })], [{ c: 0, n: 0 }, { c: 0, n: 1 }, { c: 0, n: 2 }], 'the next stage: the first one open and not passed');
});

test('Next on a result: the stage after this one, when one tap can start it', () => {
  const at = (id, k, all = true) => followUp(k, id, all, stage), upTo = (n, more = {}) => ({ ...NONE, stars: Object.fromEntries(Array.from({ length: n }, (_, i) => [idOf(0, i), 1])), ...more });
  assert.strictEqual(at('garage-1', upTo(1)), 'garage-2', 'the stage that this pass opened');
  assert.strictEqual(at('garage-1', upTo(5)), 'garage-2', 'a replay: the one after it, not the first not passed');
  assert.strictEqual(at('garage-1', NONE), null, 'not passed: the next one is shut');
  assert.deepStrictEqual([at('garage-10', upTo(10)), at('garage-10', full(1))], [null, 'bar-1'], 'the end of a chapter: the next chapter\'s first, at its gate only');
  assert.strictEqual(at('garage-10', full(1), CAREER.chapters[1].free), CAREER.chapters[1].free ? 'bar-1' : null, 'a chapter behind the unlock: the map sells it');
  assert.strictEqual(at('penthouse-10', full(6)), null, 'the last stage of all');
  for (const [c, ch] of CAREER.chapters.entries()) for (let n = 1; n < ch.stages.length; n++) assert.strictEqual(at(idOf(c, n - 1), full(6)), stage(idOf(c, n)).play.spots ? null : idOf(c, n), 'a stage with spots to pick from starts on the map');
});

test('a stage can be sat out after the sit-out count of failed tries, never a boss, never one passed', () => {
  const at = f => ({ ...NONE, stars: { 'garage-1': 1 }, fails: { 'garage-2': f } }), { fails } = CAREER.sitOut;
  assert.deepStrictEqual([canSitOut(at(fails - 1), 'garage-2'), canSitOut(at(fails), 'garage-2'), canSitOut(at(fails + 4), 'garage-2')], [false, true, true], `at ${fails} fails, not one fewer`);
  assert.strictEqual(canSitOut({ ...at(fails), out: ['garage-2'] }, 'garage-2'), false, 'sat out already');
  assert.strictEqual(canSitOut({ ...at(fails), stars: { 'garage-1': 1, 'garage-2': 1 } }, 'garage-2'), false, 'passed: nothing to sit out');
  const boss = CAREER.chapters[0].stages.findIndex(s => s.type === 'boss'), id = idOf(0, boss);
  assert.ok(boss >= 0 && CAREER.sitOut.boss === false, 'the generated rule: no boss is sat out');
  assert.strictEqual(canSitOut({ ...NONE, stars: Object.fromEntries(Array.from({ length: boss }, (_, n) => [idOf(0, n), 1])), fails: { [id]: fails + 9 } }, id), false, 'a boss: never, open or not');
  assert.strictEqual(canSitOut({ ...NONE, fails: { 'garage-2': fails } }, 'garage-2'), false, 'a stage not open yet');
  assert.strictEqual(canSitOut({ ...NONE, fails: { 'attic-1': fails } }, 'attic-1'), false, 'a stage of a later app');
});

test('sitting out opens the next stage with no star; a later real pass takes it off and pays the first clear once', () => {
  const k = { ...NONE, stars: { 'garage-1': 1 }, fails: { 'garage-2': CAREER.sitOut.fails } }, out = satOut(k, 'garage-2');
  assert.deepStrictEqual([out.out, out.stars, out.fails], [['garage-2'], { 'garage-1': 1 }, k.fails], 'on the out list, no star bit, the fails as they were');
  assert.deepStrictEqual([stageOpen(out, 0, 2), next(out)], [true, { c: 0, n: 2 }], 'the next stage opens');
  assert.deepStrictEqual([chapterStars(out, 0), gateStars(out, 1)], [1, 1], 'a sat-out stage adds no star to the chapter or to the next gate');
  assert.strictEqual(satOut(NONE, 'garage-2'), NONE, 'a stage that cannot be sat out: the Career as it was');
  assert.strictEqual(satOut(out, 'garage-2'), out, 'sat out once only');
  const a = tried(out, 'garage-2', 1, PAY), b = tried(a.career, 'garage-2', 1, PAY);
  assert.deepStrictEqual([a.career.out, a.first, a.drops.slice(1)], [[], true, first('garage-2')], 'the real pass: off the list, and the first clear');
  assert.deepStrictEqual([b.first, b.drops], [false, []], 'never twice');
});

test('a chapter opens at its gate, on the stars of the chapters before it', () => {
  const gate = CAREER.chapters[1].gate, at = k => ({ ...NONE, stars: Object.fromEntries(Array.from({ length: Math.ceil(k / 3) }, (_, n) => [idOf(0, n), n < Math.floor(k / 3) ? 7 : [0, 1, 3][k % 3]])) });
  assert.strictEqual(chapterStars(at(gate), 0), gate); assert.strictEqual(chapterStars(at(gate - 1), 0), gate - 1);
  assert.deepStrictEqual([chapterOpen(NONE, 0), chapterOpen(at(gate - 1), 1), chapterOpen(at(gate), 1)], [true, false, true], `chapter 2 at ${gate} stars, not one fewer`);
  assert.strictEqual(chapterOpen({ ...NONE, stars: { [idOf(1, 0)]: 7, [idOf(1, 1)]: 7, [idOf(1, 2)]: 7, [idOf(1, 3)]: 7, [idOf(1, 4)]: 7 } }, 1), false, 'its own stars do not open it');
  assert.deepStrictEqual([gateStars(at(gate - 1), 1), gateStars(full(2), 2), gateStars(full(2), 1), gateStars(full(2), 0)], [gate - 1, 60, 30, 0], 'the stars that count for a gate: every chapter before it, not its own');
  assert.strictEqual(stageOpen(at(gate - 1), 1, 0), false, 'no stage of a shut chapter is open'); assert.strictEqual(stageOpen(at(gate), 1, 0), true);
  assert.deepStrictEqual(CAREER.chapters.map((_, c) => chapterOpen(full(c), c)), Array(6).fill(true), 'every chapter opens with the ones before it at three stars');
  assert.deepStrictEqual(next(full(1)), { c: 1, n: 0 }, 'chapter 1 done: the next stage is chapter 2\'s first');
  assert.strictEqual(next(full(6)), null, 'all 60 passed: none');
  assert.strictEqual(next({ ...NONE, stars: Object.fromEntries(Array.from({ length: 10 }, (_, n) => [idOf(0, n), 1])) }), null, 'chapter 1 passed under the gate of chapter 2: nothing open to play next');
});

test('a match\'s stars: the win, the themed goal, and the margin by balls in one rack or by racks in a longer race', () => {
  const m = CAREER.margin, r = { won: true, goal: false, left: 0, ahead: 1 };
  assert.strictEqual(matchStars(1, r), 1, 'a bare win'); assert.strictEqual(matchStars(1, { ...r, goal: true }), 3, 'with the goal');
  assert.deepStrictEqual([matchStars(1, { ...r, left: m.balls }), matchStars(1, { ...r, left: m.balls - 1 })], [5, 1], `one rack: ${m.balls} of theirs left, not one fewer`);
  assert.deepStrictEqual([matchStars(2, { ...r, left: 7, ahead: m.racks }), matchStars(2, { ...r, left: 7, ahead: m.racks - 1 })], [5, 1], `a race: ${m.racks} racks ahead, whatever is left on the table`);
  assert.strictEqual(matchStars(1, { ...r, ahead: m.racks }), 1, 'one rack is never won by racks');
  assert.strictEqual(matchStars(1, { won: false, goal: true, left: 7, ahead: 0 }), 0, 'a loss: none, whatever else');
  assert.strictEqual(matchStars(1, { won: true, goal: true, left: 7, ahead: 1 }), 7);
});

test('the opponent\'s balls left: their group still on the table, 7 while the table is open, never the 8', () => {
  assert.strictEqual(theirsLeft(-1, [1, 2, 8, 9]), 7, 'an open table');
  assert.strictEqual(theirsLeft(0, [8, 9, 10]), 2, 'the player has the solids: the stripes are theirs');
  assert.strictEqual(theirsLeft(1, [1, 2, 3, 8, 9]), 3, 'the opponent has the solids');
  assert.strictEqual(theirsLeft(0, [1, 2, 8]), 0, 'none of theirs left');
  assert.deepStrictEqual([theirsLeft(0, [1, 2, 8, 9], 0), theirsLeft(1, [1, 2, 8, 9], 0), theirsLeft(-1, [1], 0)], [2, 1, 7], 'the player\'s own, for a match the player lost (the Rival\'s rating)');
});

test('no stage starts while the stash waits for its first pull: its try could not be paid', () => {
  assert.strictEqual(payable(readStash(null)), true, 'a new save on a device that is not linked');
  assert.strictEqual(payable(readStash('{"wait":true}')), false, 'a linked device before its first pull');
  assert.strictEqual(payable({ ...readStash('{"wait":true}'), career: { stars: { 'garage-1': 7 }, fails: {}, out: [] } }), false, 'whatever its Career holds');
});

// The table as Game holds it at the end of a match: the cue ball and the object balls in `on` are on it.
const table = (solids, on, feats) => ({ ids: Array.from({ length: 16 }, (_, id) => id), B: Array.from({ length: 16 }, (_, id) => ({ on: id === 0 || on.includes(id) })), rules: { solids }, ledger: { shots: { xp: 9, coins: 4 }, ...(feats && { feats }) } });
const stripes = n => Array.from({ length: n }, (_, i) => 9 + i);

test('a try\'s stars are judged from the score, the ledger and the balls left on the table', () => {
  const play = stage('garage-1').play, m = CAREER.margin, few = stripes(m.balls - 1), many = stripes(m.balls);
  assert.strictEqual(stageResult(play, 1, [1, 0], table(0, few)), 1, 'the rack won: the pass');
  assert.strictEqual(stageResult(play, 1, [1, 0], table(0, few, { bank: 1 })), 3, 'with a bank potted: the themed goal');
  assert.strictEqual(stageResult(play, 1, [1, 0], table(0, few, { kick: 2, bank: 0 })), 1, 'another feat is not the theme');
  assert.strictEqual(stageResult(play, 1, [1, 0], table(0, many)), 5, 'their balls on the table at the margin: the third star');
  assert.strictEqual(stageResult(play, 1, [1, 0], table(0, [...few, 1, 2, 3, 8])), 1, 'the player\'s own balls and the 8 are not theirs');
  assert.strictEqual(stageResult(play, 1, [1, 0], table(1, Array.from({ length: m.balls - 1 }, (_, i) => 1 + i))), 1, 'the opponent on solids: the cue ball is not one of theirs');
  assert.strictEqual(stageResult(play, 1, [1, 0], table(-1, [], { bank: 1 })), 7, 'an open table: all seven of theirs count');
  assert.strictEqual(stageResult(play, 1, [0, 1], table(0, many, { bank: 1 })), 0, 'the rack lost: no star, whatever else');
  assert.strictEqual(stageResult(play, 1, [0, 0], table(0, many, { bank: 1 })), 0, 'a forfeit: its score is short of the race, a failed try');
  assert.strictEqual(stageResult(play, 3, [2, 0], table(0, many, { bank: 1 })), 0, 'a forfeit while ahead in a longer race is a failed try too');
  assert.deepStrictEqual([stageResult(play, m.racks + 1, [m.racks + 1, 1], table(0, [])), stageResult(play, m.racks + 1, [m.racks + 1, 2], table(0, many))], [5, 1], 'a longer race: the margin is the racks ahead, the player\'s less the opponent\'s');
});

test('On the Clock, 9-ball: the theme is no foul by the player (a time out is one), the margin Cal potting few balls', () => {
  const play = stage('hall-3').play, m = NINE_MARGIN, nine = (theirs, fouls = 0) => ({ ids: Array.from({ length: 10 }, (_, id) => id), B: Array.from({ length: 10 }, (_, id) => ({ on: id === 0 })), rules: { solids: -1 }, ledger: { shots: { xp: 0, coins: 0 }, fouls, ...(theirs >= 0 && { theirs }) } });
  assert.ok(m >= 3 && m <= 5, 'the 9-ball margin: 3 to 5 of Cal\'s pots');
  assert.strictEqual(stageResult(play, 1, [1, 0], nine(m + 1)), 3, `Cal potted ${m + 1}: the theme, no margin`);
  assert.strictEqual(stageResult(play, 1, [1, 0], nine(m + 1, 1)), 1, 'a foul on the way: the pass alone');
  assert.strictEqual(stageResult(play, 1, [1, 0], nine(m, 2)), 5, `Cal potted ${m}: the margin`);
  assert.strictEqual(stageResult(play, 1, [1, 0], nine(-1)), 7, 'Cal potted none (no count in the ledger): the margin, whatever is left on the table');
  assert.strictEqual(stageResult(play, 1, [0, 1], nine(0)), 0, 'the rack lost');
  assert.strictEqual(stage('hall-3').goals[2], `Win, Cal pots ${m} or fewer`, 'the card says the margin');
});

// Chapters 4 to 6 (#331): the themes judged from the ledger, as the match notes it (pay.ts noteShot: fouls, best).
const led = (l) => ({ ...table(0, stripes(1)), ledger: { shots: { xp: 0, coins: 0 }, fouls: 0, ...l } });
test('chapters 4 to 6: the theme is no foul, a run of five, a run of six, judged from the ledger (#331)', () => {
  for (const id of ['hall-1', 'floor-1', 'floor-3', 'floor-5', 'floor-9', 'penthouse-1', 'penthouse-5', 'penthouse-9']) assert.strictEqual(stageResult(stage(id).play, 1, [1, 0], led({})), id.startsWith('hall') ? 3 : 1, `${id}: no foul is chapter 4's theme alone`);
  assert.deepStrictEqual([0, 1, 2].map(fouls => stageResult(stage('hall-1').play, 1, [1, 0], led({ fouls }))), [3, 1, 1], 'Iris: a foul by the player, and the theme is gone');
  assert.deepStrictEqual([4, 5, 6, 9].map(best => stageResult(stage('floor-1').play, 1, [1, 0], led({ best, fouls: 2 }))), [1, 3, 3, 3], 'Bruno: five of your own in one visit, or more; fouls do not matter');
  assert.deepStrictEqual([5, 6, 7].map(best => stageResult(stage('penthouse-9').play, 1, [1, 0], led({ best }))), [1, 3, 3], 'Lucan: six in one visit');
  assert.deepStrictEqual([stageResult(stage('floor-9').play, 1, [0, 1], led({ best: 7 })), stageResult(stage('penthouse-1').play, 1, [0, 1], led({ best: 7 }))], [0, 0], 'a lost match earns no theme');
});

test('Nervous Ned and Lena, 9-ball: no foul is the theme, the margin the opponent\'s pots in the winning rack (#331)', () => {
  const nine = (theirs, fouls = 0) => ({ ids: Array.from({ length: 10 }, (_, id) => id), B: Array.from({ length: 10 }, (_, id) => ({ on: id === 0 })), rules: { solids: -1 }, ledger: { shots: { xp: 0, coins: 0 }, fouls, theirs } });
  for (const [id, name] of [['hall-5', 'Ned'], ['hall-9', 'Lena']]) {
    const st = stage(id);
    assert.deepStrictEqual([st.play.game, st.race, st.play.star2, st.goals[2]], [9, 1, 'clean', `Win, ${name} pots ${NINE_MARGIN} or fewer`]);
    assert.deepStrictEqual([stageResult(st.play, 1, [1, 0], nine(NINE_MARGIN)), stageResult(st.play, 1, [1, 0], nine(NINE_MARGIN + 1)), stageResult(st.play, 1, [1, 0], nine(0, 1)), stageResult(st.play, 1, [0, 1], nine(0))], [7, 3, 5, 0], `${id}: clean and within the margin; clean; a foul; lost`);
  }
});

test('Closing Time\'s stars: the 8 that wins in the player\'s last ball\'s pocket (the sheet\'s memo), and a win without a miss (the ledger)', () => {
  const play = stage('club-3').play;
  const end = ({ turn = 0, pocket = 0, last = 0, misses = 0 } = {}) => ({ ...table(0, []), rules: { solids: 0, turn }, rec: { first: 8, pots: [{ id: 8, pocket }], cush: [] }, memo: { fouls: [0, 0], last: [last, -1] }, ledger: { shots: { xp: 9, coins: 4 }, fouls: 0, ...(misses && { misses }) } });
  assert.strictEqual(stageResult(play, 1, [1, 0], end()), 7, 'the 8 in pocket 0, where the player\'s last ball went, and no miss: all three');
  assert.strictEqual(stageResult(play, 1, [1, 0], end({ pocket: 3 })), 5, 'the 8 in another pocket: no theme');
  assert.strictEqual(stageResult(play, 1, [1, 0], end({ misses: 1 })), 3, 'a miss on the way: the theme, not the third star');
  assert.strictEqual(stageResult(play, 1, [1, 0], end({ turn: 1, misses: 1 })), 1, 'won on Arlo\'s shot (his 8 on a foul): no theme, and the player missed');
  assert.strictEqual(stageResult(play, 1, [1, 0], { ...end(), memo: undefined }), 5, 'no memo: no theme');
  assert.strictEqual(stageResult(play, 1, [0, 1], end()), 0, 'the rack lost: no star');
});

test('chapter 2\'s theme: the player left the opponent hooked at the start of its turn once or more (the ledger\'s hooks)', () => {
  const play = stage('bar-1').play, m = CAREER.margin, few = stripes(m.balls - 1), end = hooks => ({ ...table(0, few), ledger: { shots: { xp: 9, coins: 4 }, ...(hooks && { hooks }) } });
  assert.strictEqual(stageResult(play, 1, [1, 0], end()), 1, 'no hook: the pass alone');
  assert.strictEqual(stageResult(play, 1, [1, 0], end([0, 1])), 3, 'one hook in a rack: the theme');
  assert.strictEqual(stageResult(play, 1, [1, 0], end([1, 1])), 3, 'counted this rack too');
  assert.strictEqual(stageResult(play, 1, [0, 1], end([0, 2])), 0, 'the rack lost: no star');
});

test('Juno\'s stars: the pass, her dare (the player hooked her twice in one rack, the ledger\'s hooks) and no rack lost', () => {
  const play = stage('club-10').play, end = (most = 0, fouls = 0) => ({ ...table(0, []), rules: { solids: 0, turn: 0 }, rec: null, ledger: { shots: { xp: 9, coins: 4 }, fouls, ...(most && { hooks: [0, most] }) } });
  assert.deepStrictEqual([stageResult(play, 2, [2, 0], end(2)), stageResult(play, 2, [2, 1], end(3)), stageResult(play, 2, [2, 0], end(1)), stageResult(play, 2, [2, 1], end()), stageResult(play, 2, [1, 2], end(2))], [7, 3, 5, 1, 0],
    'twice in a rack and no rack lost: all three; once in a rack: no dare; a rack lost: no third star; the match lost: none');
  assert.strictEqual(stageResult(play, 2, [2, 0], end(0, 3)), 5, 'fouls do not touch her stars');
});

test('Dez\'s stars: the pass, his dare (no foul by the player in the match) and no rack lost (#329)', () => {
  const play = stage('hall-10').play, end = (fouls = 0) => ({ ...table(0, []), rules: { solids: 0, turn: 0 }, rec: null, ledger: { shots: { xp: 9, coins: 4 }, fouls } });
  assert.deepStrictEqual([stageResult(play, 2, [2, 0], end()), stageResult(play, 2, [2, 1], end()), stageResult(play, 2, [2, 0], end(1)), stageResult(play, 2, [1, 2], end())], [7, 3, 5, 0],
    'no foul and no rack lost: all three; a rack lost: no third star; a foul: no dare; the match lost: none');
});

test('a boss try: the pass, the dare (the player banks the 8 that wins) and no foul by the player (a longer race: no rack lost)', () => {
  const play = stage('garage-10').play, BANK = [[8, 1, 1]], STRAIGHT = [[8, 4, 1]]; // the 8 off cushion 1 into pocket 2, or down cushion 4, which ends at pocket 2
  const end = ({ turn = 0, cush = BANK, fouls = 0, pots = [{ id: 8, pocket: 2 }] } = {}) => ({ ...table(0, []), rules: { solids: 0, turn }, rec: { first: 8, pots, cush }, ledger: { shots: { xp: 9, coins: 4 }, fouls } });
  assert.strictEqual(stageResult(play, 1, [1, 0], end()), 7, 'the 8 banked in by the player, no foul: all three');
  assert.strictEqual(stageResult(play, 1, [1, 0], end({ cush: STRAIGHT })), 5, 'the 8 straight in: the pass and no foul, not the dare');
  assert.strictEqual(stageResult(play, 1, [1, 0], end({ fouls: 1 })), 3, 'a foul by the player on the way: the dare, not the third star');
  assert.strictEqual(stageResult(play, 1, [1, 0], end({ turn: 1 })), 5, 'won on Rafe\'s shot (the 8 banked in on his foul): no dare');
  assert.strictEqual(stageResult(play, 1, [1, 0], { ...end(), rec: null }), 5, 'no shot record: no dare');
  assert.strictEqual(stageResult(play, 1, [0, 1], end()), 0, 'the rack lost: no star');
  assert.deepStrictEqual([stageResult(play, 2, [2, 0], end({ fouls: 2 })), stageResult(play, 2, [2, 1], end())], [7, 3], 'a race to 2: the third star is no rack lost, fouls or not');
  assert.strictEqual(stageResult(play, 2, [1, 0], end()), 0, 'a race to 2 left at 1-0: a failed try');
  assert.strictEqual(stageResult({ ...play, star2: undefined }, 1, [1, 0], end()), 5, 'a boss with no dare of banking the 8: the banked 8 is no dare');
});

test('Getting Weight: the spot picked is the star earned, and a win at a harder spot sets the easier stars too', () => {
  const w = stage('garage-7'), t = table(0, stripes(7), { bank: 1 });
  assert.deepStrictEqual([0, 1, 2].map(k => stageResult(w.play, w.race, [1, 0], t, k)), [1, 3, 7], 'a win at the full spot, half the spot, even');
  assert.strictEqual(stageResult(w.play, w.race, [1, 1], t, 0), 1, 'the full spot: one rack wins it, with Cole a rack short of his two');
  assert.deepStrictEqual([0, 1, 2].map(k => stageResult(w.play, w.race, [0, 1], t, k)), [0, 0, 0], 'a loss, or a forfeit short of the race: no star');
  const a = tried(NONE, 'garage-7', stageResult(w.play, w.race, [1, 0], t, 2), PAY);
  assert.deepStrictEqual([a.career.stars, a.stars, tried(a.career, 'garage-7', 1, PAY).career.stars], [{ 'garage-7': 7 }, 3, { 'garage-7': 7 }], 'even: all three stars; a later win at the full spot takes none away');
  assert.deepStrictEqual(a.drops.slice(1), CAREER.chapters[0].stages[6].first, 'the first clear: the stage\'s generated reward');
  assert.ok(a.drops.some(d => d.kind === 'case' && d.case === 'hard') && a.drops.some(d => d.kind === 'wild'), 'a Hard Case and a wild piece');
});

test('a saved match is picked up by its own stage only, and only while it is still in play', () => {
  const live = { id: 'garage-1', score: [0, 0], table: {} }, at = score => ({ ...live, score }), on = race => ({ id: 'garage-1', race, play: {} });
  assert.strictEqual(picked(live, on(1)), live);
  assert.strictEqual(picked(live, { ...on(1), id: 'garage-9' }), null, 'another stage starts a new match');
  assert.strictEqual(picked(undefined, on(1)), null, 'none saved');
  assert.deepStrictEqual([picked(live, on(undefined)), picked(at([1, 0]), on(undefined))], [live, null], 'a stage with no race of its own is one rack');
  assert.deepStrictEqual([picked(at([1, 0]), on(1)), picked(at([0, 1]), on(1)), picked(at([5, 0]), on(1))], [null, null, null], 'a score at or over the race is a match that is over: it could never end and be paid');
  assert.deepStrictEqual([picked(at([1, 1]), on(2))?.score, picked(at([2, 1]), on(2)), picked(at([1, 2]), on(2))], [[1, 1], null, null], 'a longer race: every score under it');
});

test('a saved Getting Weight match is picked up at its own spot: each side under its own race', () => {
  const w = stage('garage-7'), at = (score, spot) => ({ id: 'garage-7', score, table: {}, ...(spot !== undefined && { spot }) });
  assert.deepStrictEqual([picked(at([0, 1], 0), w)?.spot, picked(at([0, 1], 1), w), picked(at([0, 1], 2), w)], [0, null, null], 'the full spot: Cole needs two racks; half and even: one');
  assert.deepStrictEqual([picked(at([0, 1]), w)?.score, picked(at([1, 0], 0), w)], [[0, 1], null], 'a save with no spot is the full spot; the player needs one rack');
});

test('a run\'s try left after a shot (a relaunch, or Career from the pause card) is found, so it ends where it was saved', () => {
  const run = shots => ({ id: 'garage-4', score: [0, 0], table: { seed: 7, shots } });
  assert.deepStrictEqual([runLeft(run(1), 'garage-4'), runLeft(run(5), 'garage-4')], [true, true], 'one shot played or more: the try was left');
  assert.deepStrictEqual([runLeft(run(0), 'garage-4'), runLeft({ id: 'garage-4', score: [0, 0], table: { seed: 7 } }, 'garage-4')], [false, false], 'no shot played: nothing to count');
  assert.deepStrictEqual([runLeft(run(1), 'garage-9'), runLeft(undefined, 'garage-4')], [false, false], 'another stage\'s, or none saved');
  assert.strictEqual(runLeft({ id: 'garage-1', score: [0, 0], table: { v: 1, B: [] } }, 'garage-1'), false, 'a match in play is picked up, not counted');
});

test('a left run ends where its last strike saved it: a pass at the target with the stars it held, else a fail', () => {
  const play = stage('garage-4').play, [t1, t2, t3] = play.targets, at = (score, lives) => leftTry(play, { id: 'garage-4', score: [0, 0], table: { seed: 7, shots: 3, score, lives } });
  assert.deepStrictEqual(at(t1 - 1, play.lives), { bits: 0, pass: false }, 'short of the target: a fail');
  assert.deepStrictEqual(at(t1, 0), { bits: 1, pass: true }, 'at the target with no life left: the pass alone');
  assert.deepStrictEqual(at(t2, 1), { bits: 1 | 2 | (t2 >= t3 && play.lives === 1 ? 4 : 0), pass: true }, 'the second target with a life left');
  assert.deepStrictEqual(at(t3, play.lives), { bits: 7, pass: true }, 'the top target, no life lost: three stars');
  assert.deepStrictEqual(leftTry(play, { id: 'garage-4', score: [0, 0], table: { seed: 7, shots: 3 } }), { bits: 0, pass: false }, 'a save with no score: a fail');
  const three = stage('garage-2').play, count = score => leftTry(three, { id: 'garage-2', score: [0, 0], table: { seed: 7, shots: score, score, lives: 0 } });
  assert.deepStrictEqual([count(3), count(three.targets[0]), count(three.targets[0] + 2)], [{ bits: 0, pass: false }, { bits: 0, pass: false }, { bits: 0, pass: false }], 'a count left with its rack on the table is a fail, under, at or over its target');
});

test('One Shot left after a shot, short of its target, is one failed try toward career.sitOut', () => {
  const left = (shots, score) => leftRun({ id: 'bar-4', score: [0, 0], table: { seed: 7, shots, score } }, stage);
  for (const solved of [0, 1]) {
    const l = left(1, solved), k = tried({ ...NONE, stars: { 'garage-1': 1 } }, l.id, l.bits, l.pay).career;
    assert.deepStrictEqual([l.bits, l.pay, k.fails['bar-4']], [0, { xp: 0, coins: 0 }, 1], `left at ${solved} solved: a fail, paying nothing, one toward ${CAREER.sitOut.fails}`);
  }
  assert.strictEqual(left(2, 2).bits, 1, 'left at its target (2 solved): the pass alone, as any run left there');
  assert.strictEqual(left(0, 0), null, 'left before the first shot: nothing counts');
});

test('a left run, of any stage, ends before a new try: its own stage\'s stars and pay; nothing else is ended', () => {
  const play = stage('garage-4').play, at = (id, score) => ({ id, score: [0, 0], table: { seed: 7, shots: 3, score, lives: 0 } });
  assert.deepStrictEqual(leftRun(at('garage-4', play.targets[0]), stage), { id: 'garage-4', bits: 1, pay: stage('garage-4').tryPay.pass }, 'at its target: a pass, its pass pay');
  assert.deepStrictEqual(leftRun(at('garage-2', 3), stage), { id: 'garage-2', bits: 0, pay: { xp: 0, coins: 0 } }, 'a count left on the table: a fail, paying nothing');
  assert.strictEqual(leftRun({ id: 'garage-4', score: [0, 0], table: { seed: 7, shots: 0 } }, stage), null, 'no shot played: nothing to end');
  assert.strictEqual(leftRun({ id: 'garage-1', score: [0, 0], table: { v: 1, B: [] } }, stage), null, 'a match in play: picked up, not ended');
  assert.deepStrictEqual([leftRun(at('garage-x', 9), stage), leftRun(undefined, stage)], [null, null], 'no stage of this app, or none saved');
});

test('another stage\'s match in play holds the key ("Resume stage n first"); a run left after a shot does not, nor the stage\'s own save', () => {
  const match = { id: 'garage-1', score: [0, 0], table: { v: 1, B: [] } }, run = { id: 'garage-4', score: [0, 0], table: { seed: 7, shots: 2 } };
  assert.strictEqual(resumeFirst(match, stage('garage-1'))?.id, 'garage-1', 'a match in play of another stage');
  assert.strictEqual(resumeFirst({ ...match, score: [1, 0] }, stage('garage-1')), undefined, 'a match already won: nothing to resume');
  assert.deepStrictEqual([resumeFirst(run, stage('garage-4')), resumeFirst(undefined, undefined)], [undefined, undefined], 'a left run is ended as any stage opens; none saved');
});

test('a cue on loan earns no cue bonus and no play pieces; the player\'s own cue earns both, in the Career and out of it', () => {
  assert.deepStrictEqual([earner(stage('garage-3'), 'ironwood'), earner(stage('garage-6'), 'banker')], [undefined, undefined], 'On Loan\'s Ironwood, the drill\'s Banker');
  assert.deepStrictEqual([earner(stage('garage-1'), 'whisper'), earner(undefined, 'whisper')], ['whisper', 'whisper'], 'a stage with no loan, or no stage');
});

// Wall of Cues (#331): the loan is the set shot's, from stage data alone, so no exit can keep one: a finish or a fail pays
// no cue (earner), a try left mid-way (the pause card, or a relaunch) ends on its save, which holds no cue (leftRun).
test('Wall of Cues: a loan a shot, none earned and none kept; a try left mid-way ends on its save, with no cue in it', () => {
  const wall = stage('penthouse-6'), cues = wall.play.cues;
  assert.deepStrictEqual([0, 1, 2, 3, 4].map(k => loanAt(wall.play, k)), cues, 'set shot k plays cues[k]');
  assert.deepStrictEqual([loanAt(stage('floor-6').play, 3), loanAt(stage('hall-6').play, 5), loanAt(stage('hall-2').play, 2)], ['hindsight', 'vernier', undefined], 'a drill\'s one loan on every shot; Jailbreak plays the house stick');
  for (const c of [...cues, 'star']) assert.strictEqual(earner(wall, c), undefined, `${c}: no pay bonus and no play pieces from Wall of Cues`);
  const left = (shots, score) => leftRun({ id: 'penthouse-6', score: [0, 0], table: { seed: 7, shots, score, lives: 0 } }, stage);
  assert.deepStrictEqual([left(3, 2), left(4, 3)], [{ id: 'penthouse-6', bits: 0, pay: { xp: 0, coins: 0 } }, { id: 'penthouse-6', bits: 1, pay: wall.tryPay.pass }], 'left after the Plumb\'s shot: under three made, a fail; three, a pass');
});

test('a stage is behind the unlock when its chapter is not in the free slice', () => {
  assert.deepStrictEqual(CAREER.chapters.map((_, c) => locked(wallOf({ c }), false)), [false, true, true, true, true, true], 'chapter 1 plays in a locked build; chapters 2 to 6 open the paywall');
  assert.strictEqual(locked(wallOf(stage('garage-9')), false), false, 'a stage is gated by its own chapter');
  assert.deepStrictEqual(CAREER.chapters.map((_, c) => locked(wallOf({ c }), true)), Array(6).fill(false), 'the full game: every chapter');
});

test('a drop in words: a count and what it counts, or a cue by its name', () => {
  assert.deepStrictEqual([{ kind: 'xp', n: 30 }, { kind: 'xp', n: 1 }].map(d => dropWords(d)), ['30 XP', '1 XP'], 'XP has no plural');
  assert.deepStrictEqual([{ kind: 'coins', n: 100 }, { kind: 'diamonds', n: 1 }, { kind: 'piece', id: 'house', n: 6, rarity: 0 }, { kind: 'piece', id: 'house', n: 1, rarity: 0 }, { kind: 'wild', rarity: 2, n: 3 }, { kind: 'case', case: 'tour', n: 1 }, { kind: 'cue', id: 'house', n: 1, rarity: 0 }].map(d => dropWords(d)),
    ['100 coins', '1 diamond', '6 House Cue pieces', '1 House Cue piece', '3 wild Epic pieces', '1 Tour Case', 'the House Cue']);
  assert.deepStrictEqual([{ kind: 'coins', n: 100 }, { kind: 'case', case: 'soft', n: 1 }, { kind: 'case', case: 'soft', n: 2 }, { kind: 'cue', id: 'house', n: 1, rarity: 0 }].map(d => dropWords(d, '+')), ['+100 coins', '+1 Soft Case', '+2 Soft Cases', 'the House Cue'], 'on the results a count has its sign; a cue has none');
});

test('a try on the results card: its pay rows', () => {
  const r = { match: { xp: 50, coins: 20 }, shots: { xp: 9, coins: 4 }, chalk: null, cue: { xp: 3, coins: 1 }, total: { xp: 62, coins: 25 } };
  const one = tried(NONE, 'garage-1', 1 | 4, PAY), again = tried(one.career, 'garage-1', 1 | 2, PAY);
  assert.deepStrictEqual(payLines({ replay: one.replay, paid: one.pay }, true, r),
    { rows: [{ label: 'Match win', ...r.match }, { label: 'Shots', ...r.shots }, { label: 'Cue level', ...r.cue }], total: r.total }, 'a first clear: the match rows');
  assert.deepStrictEqual(payLines({ replay: again.replay, paid: again.pay }, true, r),
    { rows: [{ label: 'Replay pay', xp: share(PAY.xp), coins: share(PAY.coins) }], total: { xp: share(PAY.xp), coins: share(PAY.coins) } }, 'a replay: one row of its share');
  const lost = tried(NONE, 'garage-1', 0, PAY);
  assert.deepStrictEqual(payLines({ replay: lost.replay, paid: lost.pay }, false, { ...r, cue: undefined }).rows.map(x => x.label), ['Match', 'Shots'], 'a lost try has no win row');
});

test('a cue on loan: On Loan\'s sheet gives the player the Ironwood, the drill its Banker; every other stage plays the player\'s own', () => {
  const loan = stage('garage-3');
  assert.deepStrictEqual([sheetOf(loan).sides[0].cue, loanOf(loan), loanOf(stage('garage-6'))], ['ironwood', 'ironwood', 'banker']);
  assert.deepStrictEqual(['garage-1', 'garage-2', 'garage-4', 'garage-7', 'garage-8'].map(id => loanOf(stage(id))), [undefined, undefined, undefined, undefined, undefined]);
  assert.deepStrictEqual([sheetOf(stage('garage-7'), 1).sides.map(x => x.race), sheetOf(stage('garage-1'))], [[1, 1], { sides: [{ race: 1 }, { race: 1 }], breaks: 'alternate' }], 'a spot\'s sheet, or the plain one');
});

// The Play hero (Home): what it shows from the progress model. stageOf = stages.ts stage; full = the unlock.
test('the Play hero shows the next stage to play, with its fails and whether it can be sat out', () => {
  assert.deepStrictEqual(heroOf(NONE, false, stage), { kind: 'stage', c: 0, n: 0, id: 'garage-1', live: false, fails: 0, sit: false }, 'a new save: stage 1');
  const three = { ...NONE, stars: { 'garage-1': 1 }, fails: { 'garage-2': CAREER.sitOut.fails } };
  assert.deepStrictEqual(heroOf(three, false, stage), { kind: 'stage', c: 0, n: 1, id: 'garage-2', live: false, fails: CAREER.sitOut.fails, sit: true }, 'stage 2 failed to the count: its fails, and Sit one out');
});

test('a match in play takes the Play hero, as the Career screen opens on it; a run left after a shot or a stage not built does not', () => {
  const k = { ...NONE, stars: { 'garage-1': 1, 'garage-2': 1, 'garage-3': 1 }, fails: { 'garage-3': 4 }, live: { id: 'garage-3', score: [0, 0], table: {} } };
  assert.deepStrictEqual(heroOf(k, false, stage), { kind: 'stage', c: 0, n: 2, id: 'garage-3', live: true, fails: 4, sit: false }, 'a replay of stage 3 in play: Resume');
  const own = { ...NONE, stars: { 'garage-1': 1, 'garage-2': 1 }, fails: { 'garage-3': CAREER.sitOut.fails }, live: { id: 'garage-3', score: [0, 0], table: {} } };
  assert.deepStrictEqual(heroOf(own, false, stage), { kind: 'stage', c: 0, n: 2, id: 'garage-3', live: true, fails: CAREER.sitOut.fails, sit: false }, 'its match in play: Resume, never Sit one out');
  const run = { ...NONE, stars: { 'garage-1': 1 }, live: { id: 'garage-2', score: [0, 0], table: { seed: 7, shots: 2, score: 2, lives: 0 } } };
  assert.deepStrictEqual(heroOf(run, false, stage), { kind: 'stage', c: 0, n: 1, id: 'garage-2', live: false, fails: 0, sit: false }, 'a run left after a shot: Play (it ends first, App.tsx playStage)');
  const later = { ...NONE, stars: { 'garage-1': 1 }, live: { id: 'nope-1', score: [0, 0], table: {} } };
  assert.deepStrictEqual(heroOf(later, false, stage), heroOf({ ...NONE, stars: { 'garage-1': 1 } }, false, stage), 'a match of a stage this app does not have: the next stage');
});

test('a chapter done: the Play hero shows the next chapter\'s gate, shut by stars or by the unlock', () => {
  const few = { ...NONE, stars: { 'garage-1': 1, 'garage-10': 1 }, out: Array.from({ length: 8 }, (_, n) => idOf(0, n + 1)) }; // two stars, the rest sat out
  assert.deepStrictEqual(heroOf(few, true, stage), { kind: 'gate', c: 1, have: 2, need: CAREER.chapters[1].gate, paid: false }, 'too few stars, with the unlock');
  assert.deepStrictEqual(heroOf(few, false, stage), { kind: 'gate', c: 1, have: 2, need: CAREER.chapters[1].gate, paid: true }, 'too few stars, free: the unlock too');
  const got = full(1);
  assert.deepStrictEqual(heroOf(got, false, stage), { kind: 'gate', c: 1, have: 30, need: CAREER.chapters[1].gate, paid: true }, 'the stars, free: the unlock alone');
  assert.deepStrictEqual(heroOf(got, true, stage), { kind: 'stage', c: 1, n: 0, id: 'bar-1', live: false, fails: 0, sit: false }, 'the stars and the unlock: chapter 2\'s stage 1');
  const pass = { ...NONE, stars: Object.fromEntries([0, 1].flatMap(c => Array.from({ length: 10 }, (_, n) => [idOf(c, n), 1]))) };
  assert.deepStrictEqual(heroOf(pass, true, stage), { kind: 'gate', c: 2, have: 20, need: CAREER.chapters[2].gate, paid: false }, 'two chapters at one star each: chapter 3 waits for stars');
});

test('every stage passed: the Play hero shows the Career finished', () => {
  assert.deepStrictEqual(heroOf(full(CAREER.chapters.length), true, stage), { kind: 'done' });
  const again = { ...full(CAREER.chapters.length), live: { id: 'garage-1', score: [0, 0], table: {} } };
  assert.deepStrictEqual([heroOf(again, true, stage).kind, heroOf({ ...again, live: undefined }, true, stage).kind], ['stage', 'done'], 'a replay in play: the hero resumes it, and the Career screen, which asks without it, stays finished');
});

// A save from 1.4.0, which ended at chapter 3: it goes on into chapter 4 with nothing given again.
test('chapter 3 cleared in 1.4.0: the Play hero goes on to chapter 4, by its star gate and the unlock', () => {
  assert.deepStrictEqual(heroOf(full(3), true, stage), { kind: 'stage', c: 3, n: 0, id: 'hall-1', live: false, fails: 0, sit: false }, 'every star: chapter 4 is open');
  assert.deepStrictEqual(heroOf(full(3), false, stage), { kind: 'gate', c: 3, have: 90, need: CAREER.chapters[3].gate, paid: true }, 'no unlock: the paid gate');
  const pass = { ...NONE, stars: Object.fromEntries([0, 1, 2].flatMap(c => Array.from({ length: 10 }, (_, n) => [idOf(c, n), 1]))) };
  assert.deepStrictEqual(heroOf(pass, true, stage), { kind: 'gate', c: 3, have: 30, need: CAREER.chapters[3].gate, paid: false }, 'one star each: the star gate');
});

// Chapters 4 to 6 (#331): the gates, the rewards, the end of the Career and its totals, played through tried().
// played = a save with every stage of the chapters before c passed at the stars given (7 = all three).
const played = (c, bits = 7) => ({ ...NONE, stars: Object.fromEntries(CAREER.chapters.slice(0, c).flatMap((_, k) => Array.from({ length: 10 }, (_, n) => [idOf(k, n), bits]))) });
test('chapters 4, 5 and 6 open at their generated star totals, and not one star sooner (#331)', () => {
  for (const c of [3, 4, 5]) {
    const need = CAREER.chapters[c].gate, all = played(c), take = 3 * 10 * c - need, ids = Object.keys(all.stars); // take stars off, last stage first
    const at = n => { const k = { ...all, stars: { ...all.stars } }; for (let i = 0; i < n; i++) { const id = ids[ids.length - 1 - Math.floor(i / 2)]; k.stars[id] = [3, 1][i % 2]; } return k; };
    assert.deepStrictEqual([gateStars(at(take), c), chapterOpen(at(take), c), gateStars(at(take + 1), c), chapterOpen(at(take + 1), c)], [need, true, need - 1, false], `chapter ${c + 1} opens at ${need}`);
  }
});

test('Dez, Mara and Vesper: each first clear gives its Tour Case and the chapter reward once; Vesper\'s gives the Heirloom (#331)', () => {
  for (const [c, id] of [[3, 'hall-10'], [4, 'floor-10'], [5, 'penthouse-10']]) {
    const a = tried(played(c), id, 1, PAY), b = tried(a.career, id, 7, PAY), tours = a.drops.filter(d => d.kind === 'case' && d.case === 'tour').reduce((x, d) => x + d.n, 0);
    assert.deepStrictEqual([a.drops.slice(1), a.reward], [[...CAREER.chapters[c].stages[9].first, ...CAREER.chapters[c].reward], CAREER.chapters[c].reward], `${id}: its first clear and the chapter reward`);
    assert.strictEqual(tours, c === 5 ? 2 : 1, `${id}: the boss's Tour Case${c === 5 ? ', and the Penthouse reward\'s' : ''}`);
    assert.deepStrictEqual([b.drops, b.reward, b.replay], [[{ kind: 'diamonds', n: 2 * CAREER.star }], [], true], `${id}: cleared already: new stars only, no reward again`);
  }
  assert.ok(tried(played(5), 'penthouse-10', 1, PAY).drops.some(d => d.kind === 'cue' && d.id === 'heirloom'), 'the Heirloom');
});

test('the whole Career can be finished in order, then every stage replayed for career.replayPay (#331)', () => {
  let k = NONE, n = 0;
  for (let at = next(k); at; at = next(k), n++) {
    const id = idOf(at.c, at.n), h = heroOf(k, true, stage);
    assert.ok(h.kind === 'stage' && h.id === id, `${id}: the Play hero shows the next stage`);
    k = tried(k, id, 7, PAY).career;
  }
  assert.deepStrictEqual([n, heroOf(k, true, stage), heroOf(k, false, stage).kind], [60, { kind: 'done' }, 'done'], 'sixty stages, then the Career finished');
  for (const c of CAREER.chapters.keys()) for (const i of CAREER.chapters[c].stages.keys()) {
    const r = tried(k, idOf(c, i), 7, PAY);
    assert.deepStrictEqual([r.replay, r.pay, r.drops, stageOpen(k, c, i)], [true, { xp: share(PAY.xp), coins: share(PAY.coins) }, [], true], `${idOf(c, i)}: a replay pays the replay share and nothing else`);
  }
});

test('the totals: every star of all sixty stages gives the diamonds, cases, pieces and cue the generated data lists (#331)', async () => {
  const json = JSON.parse((await import('node:fs')).readFileSync(new URL('../../scripts/economy.json', import.meta.url), 'utf8'));
  const sum = () => ({ diamonds: 0, coins: 0, cases: {}, pieces: {}, wild: {}, cues: [] }), add = (o, key, k, n) => { o[key][k] = (o[key][k] ?? 0) + n; };
  const want = sum(), give = x => { if (!x) return; want.diamonds += x.diamonds ?? 0; want.coins += x.coins ?? 0; for (const [k, n] of Object.entries(x.cases ?? {})) add(want, 'cases', k, n); for (const [k, n] of Object.entries(x.pieces ?? {})) add(want, 'pieces', k, n); if (x.wild) add(want, 'wild', x.wild[0], x.wild[1]); if (x.cue) want.cues.push(x.cue); };
  for (const ch of json.career.chapters) { give(ch.reward); for (const s of ch.stages) give(s.firstClear); }
  want.diamonds += 180 * json.faucets.diamonds.careerStar;
  let k = NONE; const got = sum();
  for (let at = next(k); at; at = next(k)) for (const d of (({ career, drops }) => (k = career, drops))(tried(k, idOf(at.c, at.n), 7, PAY))) {
    if (d.kind === 'diamonds' || d.kind === 'coins') got[d.kind] += d.n; else if (d.kind === 'case') add(got, 'cases', d.case, d.n); else if (d.kind === 'piece') add(got, 'pieces', d.id, d.n); else if (d.kind === 'wild') add(got, 'wild', d.rarity, d.n); else got.cues.push(d.id);
  }
  assert.deepStrictEqual(got, want, 'the pay path gives what economy.json lists');
  assert.strictEqual(got.diamonds, json.totals.careerDiamonds, 'and the diamonds are economy.json totals.careerDiamonds');
  console.log(`# Career totals, all 180 stars: ${JSON.stringify(got)}`);
});
