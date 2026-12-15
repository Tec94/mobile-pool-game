// Run: npm test   (the Career's stage data against the generated economy, src/progress/economy.ts CAREER)
import assert from 'node:assert';
import test from 'node:test';
import { FREE_TIERS } from '../account/unlock.ts';
import { aiParams } from '../ai/shot-ai.ts';
import { styled } from '../ai/styles.ts';
import { CAREER } from '../progress/economy.ts';
import { calm, mood } from './mood.ts';
import { idOf, place, sheetOf, stageOpen, stageResult, tried } from './progress.ts';
import { CUES } from '../progress/cues.ts';
import { chapterOf, stage, STAGES } from './stages.ts';
import { TELLS, tellLine } from './tells.ts';
import { SET_SHOTS } from '../scenarios/sets.ts';

test('every defined stage is a stage of the economy, of the same type, under an id of its own', () => {
  assert.ok(STAGES.length >= 2);
  assert.strictEqual(new Set(STAGES.map(s => s.id)).size, STAGES.length, 'stage ids are unique');
  for (const s of STAGES) {
    const at = place(s.id);
    assert.ok(at, `${s.id}: no such stage in career.chapters`);
    assert.strictEqual(s.type, CAREER.chapters[at.c].stages[at.n].type, `${s.id}: its type is career.chapters[].stages[].type`);
    assert.ok(s.name && s.line && s.goals.length === 3 && s.goals.every(Boolean), `${s.id}: a name, a rule line and three star lines`);
  }
});

test('chapter 1 holds no 9-ball and no rating above the free tier', () => {
  const garage = STAGES.filter(s => place(s.id).c === 0);
  assert.ok(garage.length >= 2, 'chapter 1 has its two plain matches');
  for (const s of garage) assert.ok(stage(s.id).rating <= CAREER.freeTopRating && stage(s.id).rating <= FREE_TIERS, `${s.id}: rated ${stage(s.id).rating}, over the free tier`);
  for (const s of garage.filter(s => s.play.kind === 'match')) {
    assert.strictEqual(s.play.game, 8, `${s.id}: 8-ball`);
    assert.strictEqual(s.play.callAll, false, `${s.id}: calls the 8 only, as a new player's first match does`);
    if (s.type === 'match') assert.ok(s.goals[2].includes(` ${CAREER.margin.balls} `), `${s.id}: its third star line names the margin of career.margin (${s.goals[2]})`);
    assert.ok(stage(s.id).rating <= CAREER.freeTopRating && stage(s.id).rating <= FREE_TIERS, `${s.id}: rated ${stage(s.id).rating}, over the free tier`);
  }
});

test('stage() gives a defined stage its generated numbers; a stage not built yet is not there', () => {
  const one = stage('garage-1'), data = CAREER.chapters[0].stages[0];
  assert.deepStrictEqual([one.c, one.n, one.rating, one.minutes, one.race, one.first], [0, 0, data.rating, data.minutes, data.race, data.first]);
  assert.deepStrictEqual([one.name, one.play.foe.name, one.play.foe.style, one.race], ['First Rack', 'Benji', undefined, 1], 'First Rack: Benji, plain, one rack');
  const nine = stage('garage-9'), gate = CAREER.chapters[0].stages[8];
  assert.deepStrictEqual([nine.name, nine.play.foe.style, nine.n, nine.rating, nine.first], ['The Cousin', 'banker', 8, gate.rating, gate.first], 'The Cousin: Gus, a Banker, with stage 9\'s own numbers');
  assert.ok(nine.rating > one.rating, 'the gatekeeper is rated over the first match');
  assert.deepStrictEqual([stage('nope-1'), stage('attic-1'), stage('')], [undefined, undefined, undefined]);
});

test('The Coaster: Sal, plain, a coaster who wakes at three balls up, with stage 5\'s own numbers', () => {
  const st = stage('garage-5'), data = CAREER.chapters[0].stages[4];
  assert.deepStrictEqual([st.type, st.n, st.name, st.play.foe.name, st.play.foe.style, st.play.foe.tell, st.rating, st.race, st.first], ['match', 4, 'The Coaster', 'Sal', undefined, 'coaster', data.rating, data.race, data.first]);
  assert.strictEqual(st.line, 'Sal coasts until you\'re three balls up. Then he wakes.');
  assert.deepStrictEqual([st.play.foe.mood.id, st.play.foe.mood.lead], ['coaster', 3], 'the lead in the line is the mood\'s');
});

test('Rafe: the boss of stage 10, a Banker bound to bank the 8, racing the generated race with stage 10\'s own numbers', () => {
  const st = stage('garage-10'), data = CAREER.chapters[0].stages[9];
  assert.deepStrictEqual([st.type, st.n, st.name, st.play.foe.name, st.play.foe.style, st.play.foe.tell, st.rating, st.race, st.first, st.reward], ['boss', 9, 'Rafe', 'Rafe', 'banker', 'banker', data.rating, data.race, data.first, true]);
  assert.strictEqual(st.race, 1, 'a 7-minute boss is a race to 1 (SPEC stage table)');
  assert.deepStrictEqual(sheetOf(st), { sides: [{ race: 1 }, { race: 1 }], breaks: 'alternate', bent: { rule: 'bank8', binds: 1 } }, 'he must bank the 8, and he only');
  assert.deepStrictEqual(st.goals, ['Win', 'Dare: bank the 8 yourself', 'No foul']);
  assert.strictEqual(st.play.boss.cue, 'banker', 'he plays the Banker, the cue the chapter reward builds');
  assert.ok(CAREER.chapters[0].reward.some(d => d.kind === 'piece' && d.id === st.play.boss.cue), 'the chapter reward is his cue\'s pieces');
  assert.ok(st.play.boss.power.length <= 40, 'the power line fits the card');
});

test('Closing Time: Arlo, a banker, from a set table; the chapter\'s theme and a win without a miss', () => {
  const st = stage('club-3'), data = CAREER.chapters[2].stages[2];
  assert.deepStrictEqual([st.type, st.c, st.n, st.name, st.play.foe.name, st.play.foe.style, st.play.foe.tell, st.rating, st.race, st.first], ['match', 2, 2, 'Closing Time', 'Arlo', 'banker', 'banker', data.rating, data.race, data.first]);
  assert.strictEqual(st.line, 'Arlo needs the 8. You need three and the 8. Your shot.');
  assert.deepStrictEqual([st.play.game, st.play.star2, st.play.star3], [8, 'last', 'nomiss']);
  assert.deepStrictEqual(sheetOf(st), { sides: [{ race: st.race }, { race: st.race }], breaks: 'alternate', from: 'closing-time' }, 'a plain sheet with its set start: no bent rule');
  assert.deepStrictEqual(st.goals, ['Win', '8 in your last ball\'s pocket', 'Win without a miss']);
});

test('Juno: the boss of chapter 3, last pocket for both, on the Coil: her dial curves round one ball, her power names it and its counter (#332)', () => {
  const st = stage('club-10'), data = CAREER.chapters[2].stages[9], b = st.play.boss;
  assert.deepStrictEqual([st.type, st.c, st.n, st.name, st.play.foe.name, st.play.foe.style, st.play.foe.tell, st.rating, st.race, st.first, st.reward], ['boss', 2, 9, 'Juno', 'Juno', 'spin', 'spin', data.rating, data.race, data.first, true]);
  assert.strictEqual(st.line, 'Last pocket: the 8 goes where your last ball went.');
  assert.deepStrictEqual(sheetOf(st), { sides: [{ race: st.race }, { race: st.race }], breaks: 'alternate', bent: { rule: 'lastPocket', binds: 'both' } }, 'the 8 in the last ball\'s pocket, for both');
  assert.deepStrictEqual([b.cue, b.power, b.dial], ['coil', 'Curves round a ball. Hide behind two.', { curve: true }], 'her cue, her power and its dial: the curve (ai/aim.ts bent)');
  assert.ok(b.power.length <= 37, 'two lines of the boss card\'s Power row at 667x375 (125 px): "Curves round one ball. Hide behind two." (39) took three (#332 QA r2)');
  assert.strictEqual(st.play.foe.say, 'Pick your last ball for the 8.', 'a boss card prints no say: the counter is in the power (#332 QA r1)');
  assert.ok(CAREER.chapters[2].reward.some(d => d.kind === 'piece' && d.id === b.cue), 'the chapter reward is her cue\'s pieces');
  assert.deepStrictEqual([st.play.star2, st.goals], ['hook2', ['Win', 'Dare: two hooks in a rack', 'No rack lost']], 'her dare and the third star as the stage table prints them');
});

test('Getting Weight: Cole, a gun, at three spots of race and break only', () => {
  const w = stage('garage-7'), data = CAREER.chapters[0].stages[6];
  assert.deepStrictEqual([w.type, w.n, w.play.foe.name, w.play.foe.style, w.rating, w.first], ['weight', 6, 'Cole', 'gun', data.rating, data.first]);
  assert.deepStrictEqual(w.play.spots.map(s => [s.sides.map(x => x.race), s.breaks]), [[[1, 2], 0], [[1, 1], 0], [[1, 1], 1]], 'full: you need one, Cole two, you break; half: one each, you break; even: one each, Cole breaks');
  for (const s of w.play.spots) assert.deepStrictEqual(Object.keys(s).sort(), ['breaks', 'sides'], 'race and break only: no ball comes off (SPEC open call 2)');
});

test('a scouting card is true of its opponent: the tell is its style\'s, and its dials hold at the stage\'s own rating', () => {
  const num = (t, k) => (k === 'like' ? t.like?.bank ?? 0 : k === 'bankAim' || k === 'hook' ? t[k] ?? 1 : t[k]);
  for (const s of STAGES.filter(s => s.play.kind === 'match')) for (const f of [s.play.foe].flat()) { // Winner Stays: each of its list
    const tell = TELLS[f.tell], r = stage(s.id).rating;
    assert.ok(tell, `${s.id}: no tell ${f.tell}`); assert.strictEqual(f.tell, f.mood?.id ?? f.style ?? 'plain', `${s.id}: the card's tell is the opponent's mood, or else its style`);
    assert.ok(f.name && f.say.length > 8 && f.say.length <= 40, `${s.id}: a name and what to do`);
    const plain = aiParams(r, () => 0.5), own = styled(plain, f.style, 2); // at two balls out, where a closer's dials play
    for (const [dial, way] of tell.why) assert.strictEqual(Math.sign(num(own, dial) - num(plain, dial)), way, `${s.id}: ${f.name}'s ${dial} at ${r}`);
  }
});

// What a ruling shows the mood (mood.ts Seen): the player's own balls left, then the AI's.
const at = (mine, theirs) => ({ balls: [mine, theirs], shot: false, again: false, hooked: false });
test('a reactive card is true: the coaster plays under its rating until the lead its line names, then over it, and stays in the free tier', () => {
  const moody = STAGES.filter(s => s.play.kind === 'match' && s.play.foe.mood?.id === 'coaster'); // the nerves and the hot hand: Nerves and Hot Hand below
  assert.ok(moody.length >= 1);
  for (const s of moody) {
    const def = s.play.foe.mood, r = stage(s.id).rating, n = def.lead;
    assert.strictEqual(s.play.game, 8, `${s.id}: a coaster plays 8-ball: 9-ball has no groups, so no lead wakes it (mood.ts theirsLeft)`);
    const told = tellLine(s.play.foe.tell, def);
    assert.deepStrictEqual(told.match(/\d+/g), [`${n}`], `${s.id}: the card's tell "${told}" prints the lead of ${n}`);
    assert.ok(s.line.includes(`until you're ${['', 'one', 'two', 'three', 'four', 'five'][n]} balls up`), `${s.id}: the line names the lead of ${n}`);
    const asleep = mood(def, calm(def), at(7 - (n - 1), 7)), awake = mood(def, calm(def), at(7 - n, 7)), after = mood(def, awake, at(7 - n, 7 - n));
    assert.ok(calm(def).off < 0 && asleep.off < 0, `${s.id}: coasts, under its rating, short of the lead`);
    assert.ok(awake.off > 0 && after.off > 0, `${s.id}: wakes, over its rating, at the lead, and stays awake`);
    if (place(s.id).c === 0) assert.ok(r + def.over <= CAREER.freeTopRating && r + def.over <= FREE_TIERS && r + def.under > 0, `${s.id}: ${r} ${def.under} ${def.over} in the free tier`);
  }
});

test('Lit Pocket: six balls, three lives, three targets that climb; its try pays the stage\'s try pay and its first clear the generated reward', () => {
  const lp = stage('garage-4'), data = CAREER.chapters[0].stages[3];
  assert.deepStrictEqual([lp.type, lp.name, lp.play.kind, lp.play.table.rack, lp.play.lives, lp.play.targets], ['arcade', 'Lit Pocket', 'run', 6, 3, [12, 12, 15]]);
  for (const s of STAGES.filter(s => s.play.kind === 'run')) {
    const t = s.play.targets, st = stage(s.id);
    if (s.play.rule === 'lit') assert.ok(t[0] <= t[1] && t[1] <= t[2] && t[2] <= 3 * s.play.table.rack, `${s.id}: the targets climb, and three pots in the lit pocket a ball reach them`);
    else if (s.play.rule === 'count' || s.play.rule === 'six') assert.ok(t[0] >= t[1] && t[1] >= t[2] && t[2] >= s.play.table.rack, `${s.id}: a count's targets come down (fewer is better), and a shot a ball reaches them`);
    else if (s.play.rule === 'felt') assert.ok(t[0] <= t[1] && t[1] <= t[2] && t[2] <= 2 * s.play.table.rack, `${s.id}: the targets climb, and a doubled pot a ball reaches them`);
    else if (s.play.rule === 'bank') assert.ok(t[0] <= t[1] && t[1] <= t[2] && t[2] <= s.play.table.rack * (s.play.table.rack + 1) / 2, `${s.id}: the targets climb, and the rack in one run reaches them`);
    else if (s.play.rule === 'hazard') assert.ok(t[0] <= t[1] && t[1] <= t[2] && t[2] <= s.play.table.rack - s.play.marks.length, `${s.id}: the targets climb, and the balls not grey reach them`);
    else if (s.play.rule === 'gold') assert.ok(t[0] <= t[1] && t[1] <= t[2] && t[2] <= s.play.table.rack + 4, `${s.id}: the targets climb, and every ball with the gold last reaches them`);
    else if (s.play.rule === 'runup') assert.ok(t[0] <= t[1] && t[1] <= t[2] && t[2] <= s.play.table.rack * (s.play.table.rack + 1), `${s.id}: the targets climb, and the rack in one row, each the lowest, reaches them`);
    else if (s.play.rule === 'fuse') assert.ok(t[0] <= t[1] && t[1] <= t[2] && t[2] <= s.play.table.rack, `${s.id}: the targets climb, and every ball reaches them`);
    else if (s.play.rule === 'high') assert.ok(t[0] <= t[1] && t[1] <= t[2] && t[2] <= s.play.table.rack, `${s.id}: the runs climb, and the whole rack in one run reaches them`);
    else if (s.play.rule === 'ghost') assert.ok(t[0] <= t[1] && t[1] <= t[2] && t[2] <= s.play.table.rack * s.play.table.racks, `${s.id}: the targets climb, and every ball of every rack reaches them`);
    else assert.ok(t[0] <= t[1] && t[1] <= t[2] && t[2] <= s.play.table.layouts.length, `${s.id}: the makes climb, and one try of each set shot reaches them`);
    assert.ok(st.tryPay?.pass && st.tryPay?.fail, `${s.id}: a run's try pays the generated try pay (career.chapters[].stages[].tryPay)`);
  }
  const NONE = { stars: {}, fails: {}, out: [] }, a = tried(NONE, 'garage-4', 7, data.tryPay.pass);
  assert.deepStrictEqual([a.pay, a.drops], [data.tryPay.pass, [{ kind: 'diamonds', n: 3 * CAREER.star }, { kind: 'coins', n: 100 }, { kind: 'case', case: 'soft', n: 1 }, { kind: 'diamonds', n: 5 }]], 'three stars at once: their diamonds, then 100 coins, a Soft Case and 5 diamonds');
  const b = tried(NONE, 'garage-4', 0, data.tryPay.fail);
  assert.deepStrictEqual([b.pay, b.drops, b.career.fails], [data.tryPay.fail, [], { 'garage-4': 1 }], 'a failed try: the fail pay, nothing dropped, and one more fail');
});

test('Three-Ball: a tight rack of three to break, no lives, the count of shots under 7, 6 and 5', () => {
  const st = stage('garage-2');
  assert.deepStrictEqual([st.type, st.n, st.play.table, st.play.rule, st.play.lives, st.play.targets, st.first], ['solo', 1, { rack: 3, racked: true }, 'count', undefined, [7, 6, 5], CAREER.chapters[0].stages[1].first]);
  assert.ok(st.line.includes('The break counts'), 'the line says the break counts');
});

test('On Loan: Dot, a gun; the player\'s side plays the Ironwood on loan, the sheet otherwise plain', () => {
  const st = stage('garage-3');
  assert.deepStrictEqual([st.type, st.n, st.play.foe.name, st.play.foe.style, st.play.foe.tell, st.race, st.play.star2], ['match', 2, 'Dot', 'gun', 'gun', 1, 'bank']);
  assert.deepStrictEqual(st.play.sheet, { sides: [{ race: 1, cue: 'ironwood' }, { race: 1 }], breaks: 'alternate' }, 'race to 1 each, the break as ever: the loan is the one change');
  assert.ok(st.line.endsWith('Tonight you play the Ironwood.'));
});

test('Off the Rail and Gates: set shots the same every try, their counts as stage data', () => {
  const drill = stage('garage-6'), gates = stage('garage-8');
  assert.deepStrictEqual([drill.type, drill.n, drill.play.rule, drill.play.cue, drill.play.table.layouts.length, drill.play.targets], ['drill', 5, 'drill', 'banker', 5, [3, 4, 5]], 'five banks on the Banker: 3, 4 and 5 of 5');
  assert.deepStrictEqual([gates.type, gates.n, gates.play.rule, gates.play.lives, gates.play.table.layouts.length, gates.play.targets], ['arcade', 7, 'gate', undefined, 6, [4, 5, 6]], 'six gates, no lives: 4, 5 and 6 of 6');
  for (const id of [...drill.play.table.layouts, ...gates.play.table.layouts]) assert.ok(SET_SHOTS[id], `${id}: a set shot`);
  assert.ok(gates.play.table.layouts.every(id => SET_SHOTS[id].gate) && drill.play.table.layouts.every(id => SET_SHOTS[id].type === 'bank'), 'gates have gates; the drill banks');
});

test('stages 2, 3, 6 and 8: a first clear pays the generated first clear and the stars\' diamonds once; a replay neither', () => {
  const NONE = { stars: {}, fails: {}, out: [] };
  for (const id of ['garage-2', 'garage-3', 'garage-6', 'garage-8']) {
    const st = stage(id), pay = st.tryPay?.pass ?? { xp: 50, coins: 20 }, a = tried(NONE, id, 7, pay), b = tried(a.career, id, 7, pay);
    assert.deepStrictEqual(a.drops, [{ kind: 'diamonds', n: 3 * CAREER.star }, ...st.first], `${id}: three stars and the first clear`);
    assert.deepStrictEqual([b.drops, b.first, b.replay], [[], false, true], `${id}: the same again pays no drop`);
  }
});

test('The Ghost: chapter 2\'s solo, two tight racks of four to break, its rack size and count as stage data', () => {
  const st = stage('bar-2');
  assert.deepStrictEqual([st.type, st.c, st.n, st.play.rule, st.play.table, st.play.lives, st.play.targets], ['solo', 1, 1, 'ghost', { rack: 4, racked: true, racks: 2 }, undefined, [5, 7, 8]]);
  assert.ok(st.line.includes('Run the four') && st.line.includes('Two racks'), 'the line names the rack size and count');
});

test('Hot Felt: chapter 2\'s arcade, a gold ring and a red ring apart on the cloth, three lives', () => {
  const st = stage('bar-8'), rings = st.play.marks.filter(m => m.t === 'ring');
  assert.deepStrictEqual([st.type, st.c, st.n, st.play.rule, st.play.lives, rings.map(m => m.tone)], ['arcade', 1, 7, 'felt', 3, ['gold', 'red']]);
  const [g, r] = rings.map(m => m.at);
  assert.ok(Math.hypot(g[0] - r[0], g[1] - r[1]) > g[2] + r[2], 'the rings do not overlap');
  for (const [x, y, rad] of [g, r]) assert.ok(x - rad > 0.1 && x + rad < 2.1 && y - rad > 0.1 && y + rad < 1.0, 'each ring on the cloth, clear of the cushions');
});

test('Bank the Run: chapter 4\'s arcade, fifteen balls and three misses', () => {
  const st = stage('hall-4');
  assert.deepStrictEqual([st.type, st.c, st.n, st.play.rule, st.play.table, st.play.lives], ['arcade', 3, 3, 'bank', { rack: 15 }, 3]);
  assert.ok(st.line.includes('Tap Bank'), 'the line names the key');
});

test('Hazard Balls: chapter 4\'s arcade, three lives, its hazards grey balls of its own rack', () => {
  const st = stage('hall-8'), grey = st.play.marks;
  assert.deepStrictEqual([st.type, st.c, st.n, st.play.rule, st.play.lives], ['arcade', 3, 7, 'hazard', 3]);
  assert.ok(grey.length >= 1 && grey.every(m => m.t === 'ball' && m.tone === 'grey' && m.id >= 1 && m.id <= st.play.table.rack), 'grey ball marks, each a ball of the rack');
});

test('Hot Felt, Hazard Balls and Golden Ball: the line says that a miss costs a life, and fits the card and the banner', () => {
  for (const id of ['bar-8', 'hall-8', 'club-8']) {
    const { line } = stage(id);
    assert.ok(/miss(?: or scratch)?: lose a life/i.test(line), `${id}: the line names the miss rule (run.ts step)`);
    assert.ok(line.length <= 64, `${id}: the line fits the stage panel's four lines at 667x375 (QA 325 qa2: 79 and 85 were cut) (${line.length})`);
  }
});

test('One Shot: chapter 2\'s arcade, three set tables that each want three balls potted in one shot', () => {
  const st = stage('bar-4'), sets = st.play.table.layouts.map(id => SET_SHOTS[id]);
  assert.deepStrictEqual([st.type, st.c, st.n, st.play.rule, st.play.lives, st.play.cue, st.play.targets], ['arcade', 1, 3, 'oneshot', undefined, undefined, [2, 3, 3]]);
  assert.deepStrictEqual(sets.map(s => s?.count), [3, 3, 3], 'three tables, pot three each (scenarios.test.mjs makes each one on its reference)');
  assert.ok(sets.every(s => s.balls.length >= 3), 'each table has three balls or more');
});

test('Kit, On the Clock and Mara: the clock is stage data, on the player only, and the line names it (#328)', () => {
  const words = ['no', 'one', 'two'];
  for (const [id, clock] of [['bar-10', { shot: 20 }], ['hall-3', { bank: 90 }], ['floor-10', { shot: 30, extensions: 1 }]]) {
    const st = stage(id), sh = sheetOf(st), data = CAREER.chapters[st.c].stages[st.n];
    assert.deepStrictEqual(sh.clock, clock, `${id}: its clock`);
    assert.deepStrictEqual(sh.sides.map(x => x.race), [data.race, data.race], `${id}: the generated race each`);
    assert.ok(st.line.includes(`${clock.shot ?? clock.bank} s`), `${id}: the line names ${clock.shot ?? clock.bank} seconds (${st.line})`);
    if (clock.extensions) assert.ok(st.line.includes(`${clock.extensions} extension`) || st.line.includes(`${words[clock.extensions]} extension`), `${id}: the line names the extensions`);
    assert.ok(st.line.length <= 64, `${id}: the line fits the stage panel at 667x375 (${st.line.length})`);
  }
  const cal = stage('hall-3');
  assert.deepStrictEqual([cal.type, cal.n, cal.play.game, cal.play.foe.name, cal.play.foe.style, cal.play.star2, cal.race], ['match', 2, 9, 'Cal', 'gun', 'clean', 1], 'On the Clock: 9-ball against Cal, a gun; the theme is no foul');
});

test('Kit and Mara: bosses of chapters 2 and 5, their cues the economy\'s and their chapter rewards\' pieces', () => {
  for (const [id, name, cue, style] of [['bar-10', 'Kit', 'ram', 'gun'], ['floor-10', 'Mara', 'hindsight', 'closer']]) {
    const st = stage(id), data = CAREER.chapters[st.c].stages[st.n];
    assert.deepStrictEqual([st.type, st.n, st.name, st.play.foe.name, st.play.foe.style, st.rating, st.race, st.reward, st.play.boss.cue], ['boss', 9, name, name, style, data.rating, data.race, true, cue]);
    assert.ok(CAREER.chapters[st.c].reward.some(d => d.kind === 'piece' && d.id === cue), `${id}: the chapter reward is her cue's pieces`);
    assert.ok(st.play.boss.power.length <= 40 && !st.play.boss.bent, `${id}: a short power; her rule is the clock, no bent rule`);
    assert.strictEqual(st.goals[2], 'No rack lost', `${id}: a race to ${st.race}: the third star is no rack lost`);
  }
});

test('Dez: the boss of chapter 4, a wall on the Plumb: his dial has the dead stop, three fouls lose a rack for both, his dare is no foul (#329)', () => {
  const st = stage('hall-10'), data = CAREER.chapters[3].stages[9], boss = st.play.boss;
  assert.deepStrictEqual([st.type, st.c, st.n, st.name, st.play.game, st.play.foe.name, st.play.foe.style, st.play.foe.tell, st.rating, st.race, st.reward], ['boss', 3, 9, 'Dez', 8, 'Dez', 'wall', 'wall', data.rating, data.race, true]);
  assert.deepStrictEqual([boss.cue, boss.dial.dead, boss.bent, sheetOf(st).bent, st.play.star2], ['plumb', true, { rule: 'threeFouls', binds: 'both' }, { rule: 'threeFouls', binds: 'both' }, 'clean']);
  assert.ok(CAREER.chapters[3].reward.some(d => d.kind === 'piece' && d.id === 'plumb'), 'the chapter reward is his cue\'s pieces');
  assert.ok(boss.power.length <= 40 && st.line.length <= 64 && !sheetOf(st).clock, 'a short power and line; no clock');
  assert.deepStrictEqual(st.goals, ['Win', 'Dare: no foul', 'No rack lost']);
});

test('High Run: chapter 3\'s solo, fifteen balls laid by the seed, three misses, runs of 6, 8 and 10', () => {
  const st = stage('club-2');
  assert.deepStrictEqual([st.type, st.c, st.n, st.play.rule, st.play.table, st.play.lives, st.play.targets], ['solo', 2, 1, 'high', { rack: 15 }, 3, [6, 8, 10]]);
  assert.ok(/call/i.test(st.line) && /miss/.test(st.line), 'the line says each shot is called, and what a miss costs');
  assert.ok(/Wrong pocket ends the run, not a miss/.test(st.line), 'the line says a pot in another pocket ends the run and costs no miss (run.ts step)');
});

test('Six for Six: chapter 3\'s arcade, six balls laid by the seed, no lives, a count of twelve shots', () => {
  const st = stage('club-4');
  assert.deepStrictEqual([st.type, st.c, st.n, st.play.rule, st.play.table, st.play.lives, st.play.targets], ['arcade', 2, 3, 'six', { rack: 6 }, undefined, [12, 11, 8]]);
});

test('Golden Ball: chapter 3\'s arcade, seven balls laid by the seed, one of them gold, three lives', () => {
  const st = stage('club-8');
  assert.deepStrictEqual([st.type, st.c, st.n, st.play.rule, st.play.table, st.play.lives, st.play.targets], ['arcade', 2, 7, 'gold', { rack: 7 }, 3, [7, 7, 11]]);
  const gold = st.play.marks.filter(m => m.t === 'ball' && m.tone === 'gold');
  assert.ok(gold.length === 1 && gold[0].id >= 1 && gold[0].id <= 7, 'one gold ball, a ball of the rack');
});

test('Ghost with a Safety: chapter 5\'s solo, The Ghost with its safety, two tight racks of seven', () => {
  const st = stage('floor-2');
  assert.deepStrictEqual([st.type, st.c, st.n, st.play.rule, st.play.table, st.play.lives, st.play.targets], ['solo', 4, 1, 'ghost', { rack: 7, racked: true, racks: 2, safety: true }, undefined, [8, 11, 14]]);
  assert.ok(/miss ends a rack/.test(st.line) && /lowest is hidden/.test(st.line), 'the line says a miss ends a rack, and the safety: the lowest hidden');
});

test('Run It Up: chapter 5\'s arcade, fifteen balls laid by the seed, sixteen shots, no lives', () => {
  const st = stage('floor-4');
  assert.deepStrictEqual([st.type, st.c, st.n, st.play.rule, st.play.table, st.play.lives, st.play.targets], ['arcade', 4, 3, 'runup', { rack: 15, shots: 16 }, undefined, [25, 40, 60]]);
  assert.ok(/pays 1 \+ your row/.test(st.line) && /lowest pays double/.test(st.line), 'the line gives the pay: run.ts bonus()');
});

test('Fuse Balls: chapter 5\'s arcade, six balls laid by the seed, a fuse on each as stage data, three lives', () => {
  const st = stage('floor-8');
  assert.deepStrictEqual([st.type, st.c, st.n, st.play.rule, st.play.table, st.play.lives, st.play.targets], ['arcade', 4, 7, 'fuse', { rack: 6 }, 3, [4, 4, 6]]);
  assert.deepStrictEqual(st.play.marks.map(m => [m.t, m.id]), [1, 2, 3, 4, 5, 6].map(id => ['ball', id]), 'a fuse on each ball of the rack');
  assert.ok(st.play.marks.every(m => m.fuse >= 1), 'each fuse a shot or more');
  assert.ok(/scratch: lose a life/.test(st.line) && /Miss: free/.test(st.line), 'the line says a scratch costs a life and a miss does not (run.ts step)');
});

test('the six formats of #326: each line fits the stage panel at 667x375 (QA 325: lines over 64 were cut)', () => {
  for (const id of ['club-2', 'club-4', 'club-8', 'floor-2', 'floor-4', 'floor-8']) assert.ok(stage(id).line.length <= 63, `${id} (${stage(id).line.length})`);
});

// The whole Career (#317's data test, #331): every stage defined at its generated type, its cues and set shots real.
test('all sixty stages are defined at their generated types, and every cue and set shot they name is real', () => {
  for (const c of CAREER.chapters.keys()) for (const n of CAREER.chapters[c].stages.keys()) {
    const st = stage(idOf(c, n));
    assert.ok(st, `${idOf(c, n)}: defined`);
    assert.strictEqual(st.type, CAREER.chapters[c].stages[n].type, `${st.id}: its generated type`);
    const p = st.play, cues = p.kind === 'run' ? [p.cue, ...p.cues ?? []] : [p.sheet?.sides[0].cue, p.boss?.cue];
    for (const id of cues.filter(Boolean)) assert.ok(CUES[id], `${st.id}: ${id} is a cue`);
    for (const id of p.table?.layouts ?? []) assert.ok(SET_SHOTS[id], `${st.id}: ${id} is a set shot`);
    if (c > 0) assert.ok(st.line.length <= 63, `${st.id}: the line fits the stage panel at 667x375 (QA 325: lines over 64 were cut) (${st.line.length})`);
  }
  const open = { stars: Object.fromEntries(CAREER.chapters[0].stages.map((_, n) => [idOf(0, n), 7])), fails: {}, out: [] };
  assert.ok(stageOpen(open, 1, 0), 'Mags opens once chapter 1\'s stars reach the gate');
});

test('the chapter themes are star 2 of every plain match: a hook, the 8 in your last ball\'s pocket, no foul, a run of five, a run of six', () => {
  for (const [c, star2] of [[1, 'hook'], [2, 'last'], [3, 'clean'], [4, 'run5'], [5, 'run6']]) for (const n of CAREER.chapters[c].stages.keys()) {
    const st = stage(idOf(c, n));
    if (st?.type === 'match') assert.strictEqual(st.play.star2, star2, `${st.id}: the chapter's theme`);
  }
});

test('Soft Touch: Otis, a banker; the player\'s pull is held at half power after the break (sheet limit.power)', () => {
  const st = stage('bar-3');
  assert.deepStrictEqual([st.type, st.play.foe.name, st.play.foe.style, st.play.foe.tell], ['match', 'Otis', 'banker', 'banker']);
  assert.deepStrictEqual(sheetOf(st), { sides: [{ race: 1 }, { race: 1 }], breaks: 'alternate', limit: { power: 0.5 } }, 'the plain sheet with the power limit');
  assert.ok(/half power/.test(st.line) && /break/.test(st.line), 'the line names half power and the break');
});

test('Nerves and Hot Hand: Rhea rattles for the shots her line names, Viv sharpens with each pot', () => {
  const rhea = stage('bar-5'), viv = stage('club-5'), r = rhea.play.foe.mood, v = viv.play.foe.mood;
  assert.deepStrictEqual([rhea.play.foe.name, rhea.play.foe.style, rhea.play.foe.tell, r.id], ['Rhea', undefined, 'nerves', 'nerves']);
  assert.deepStrictEqual([viv.play.foe.name, viv.play.foe.style, viv.play.foe.tell, v.id], ['Viv', undefined, 'hot', 'hot']);
  assert.ok(rhea.line.includes(`next ${['', 'one', 'two', 'three'][r.shots]} shots`), `the line names her ${r.shots} shots`);
  assert.deepStrictEqual(tellLine('nerves', r).match(/\d+/g), [`${r.shots}`], 'the card prints her count');
  const hooked = { balls: [7, 7], shot: false, again: false, hooked: true }, potted = { balls: [7, 6], shot: true, again: true, hooked: false };
  assert.ok(calm(r).off === 0 && mood(r, calm(r), hooked).off < 0, 'calm at her rating; hooked, under it');
  assert.ok(calm(v).off === 0 && mood(v, calm(v), potted).off > 0, 'cold at her rating; a pot, over it');
});

test('the Play hero counts chapters of the Career built, not of every chapter planned (#422)', () => {
  assert.strictEqual(chapterOf(0), 'Career · 1 of 3', 'this build: chapters 1 to 3 (progress.test.mjs careerEnd)');
  assert.strictEqual(chapterOf(2), 'Career · 3 of 3');
});

// Chapters 4 to 6 (#331).
test('every nerves and hot opponent: the line names its shots, the card prints them, and the mood moves the way the tell says', () => {
  const hooked = { balls: [7, 7], shot: false, again: false, hooked: true }, potted = { balls: [7, 6], shot: true, again: true, hooked: false };
  const nerves = STAGES.filter(s => s.play.foe?.mood?.id === 'nerves'), hot = STAGES.filter(s => s.play.foe?.mood?.id === 'hot');
  assert.deepStrictEqual([nerves.map(s => s.play.foe.name), hot.map(s => s.play.foe.name)], [['Rhea', 'Ned'], ['Viv', 'Isla']]);
  for (const s of nerves) {
    const r = s.play.foe.mood;
    assert.ok(s.line.includes(`next ${['', 'one', 'two', 'three'][r.shots]} shots`), `${s.id}: the line names the ${r.shots} shots`);
    assert.deepStrictEqual(tellLine('nerves', r).match(/\d+/g), [`${r.shots}`], `${s.id}: the card prints the count`);
    assert.ok(calm(r).off === 0 && mood(r, calm(r), hooked).off < 0, `${s.id}: calm at the rating; hooked, under it`);
  }
  for (const s of hot) { const v = s.play.foe.mood; assert.ok(calm(v).off === 0 && mood(v, calm(v), potted).off > 0, `${s.id}: cold at the rating; a pot, over it`); }
  assert.strictEqual(stage('hall-5').play.game, 9, 'Nervous Ned plays 9-ball (mood.test.mjs: hooked on a 9-ball table)');
});

test('Getting Weight in every chapter: a visitor from the next venue, at three spots of race and break only', () => {
  const weights = STAGES.filter(s => s.type === 'weight');
  assert.deepStrictEqual(weights.map(s => s.play.foe.name), ['Cole', 'Ines', 'Hank', 'Ana', 'Odette', 'Marek']);
  for (const s of weights) {
    assert.deepStrictEqual(s.play.spots.map(x => [x.sides.map(y => y.race), x.breaks]), [[[1, 2], 0], [[1, 1], 0], [[1, 1], 1]], `${s.id}: Cole's spots`);
    assert.deepStrictEqual(s.goals, ['Win with the full spot', 'Win with half the spot', 'Win even']);
    const { c } = place(s.id), next = CAREER.chapters[c + 1]?.name;
    assert.ok(next ? s.line.includes(next) : s.line.includes('on tour'), `${s.id}: the line names where the visitor is from (${s.line})`);
  }
});

test('the Penthouse reuses the formats at full size: The Ghost runs nine, Lit Pocket and Bank the Run fifteen (SPEC open call 6)', () => {
  const g = stage('penthouse-2'), lp = stage('penthouse-4'), br = stage('penthouse-8');
  assert.deepStrictEqual([g.play.rule, g.play.table, g.play.targets], ['ghost', { rack: 9, racked: true, racks: 2 }, [12, 15, 18]], 'two tight racks of nine; every ball is the top star');
  assert.deepStrictEqual([lp.play.rule, lp.play.table, lp.play.lives], ['lit', { rack: 15 }, 3]);
  assert.deepStrictEqual([br.play.rule, br.play.table, br.play.lives], ['bank', { rack: 15 }, 2]);
  assert.ok(g.line.includes('Run the nine') && lp.line.startsWith('Fifteen balls') && br.line.includes('Two misses'), 'each line names its size');
});

test('Lights Low: Suki, a spin player; the player\'s guide is cut short (sheet limit.guide), and the line says by how much', () => {
  const st = stage('floor-3'), sh = sheetOf(st);
  assert.deepStrictEqual([st.type, st.play.foe.name, st.play.foe.style, st.play.star2], ['match', 'Suki', 'spin', 'run5']);
  assert.deepStrictEqual(sh, { sides: [{ race: 1 }, { race: 1 }], breaks: 'alternate', limit: { guide: 0.1 } }, 'the plain sheet with the guide limit');
  assert.ok(st.line.includes(`${Math.round(100 * sh.limit.guide)} cm`), `the line names the length (${st.line})`);
});

// Chapters 4 to 6 (#331): the set-shot stages and their cues on loan.
test('Jailbreak, Two Rails, Second Look and Wall of Cues: their generated types, set shots and counts, lines that fit', () => {
  const rows = ['hall-2', 'hall-6', 'floor-6', 'penthouse-6'].map(id => { const st = stage(id), p = st.play; return [st.type, st.name, p.rule, p.cue, p.cues, p.table.layouts.length, p.targets, st.goals]; });
  assert.deepStrictEqual(rows, [
    ['solo', 'Jailbreak', 'drill', undefined, undefined, 5, [3, 4, 5], ['3 of 5', '4 of 5', '5 of 5']],
    ['drill', 'Two Rails', 'drill', 'vernier', undefined, 6, [4, 5, 6], ['4 of 6', '5 of 6', '6 of 6']],
    ['drill', 'Second Look', 'drill', 'hindsight', undefined, 5, [3, 4, 5], ['3 of 5', '4 of 5', '5 of 5']],
    ['drill', 'Wall of Cues', 'drill', undefined, ['banker', 'ram', 'coil', 'plumb', 'hindsight'], 5, [3, 4, 5], ['3 of 5', '4 of 5', '5 of 5']],
  ], 'Jailbreak on the house stick; the three drills on their loans (SPEC stage table: Wall of Cues the five bosses\' cues in chapter order)');
  for (const id of ['hall-2', 'hall-6', 'floor-6', 'penthouse-6']) {
    const st = stage(id);
    assert.ok(st.line.length <= 63, `${id}: the line fits the stage panel at 667x375 (${st.line.length})`);
    for (const l of st.play.table.layouts) assert.ok(SET_SHOTS[l], `${id}: ${l} is a set shot`);
    assert.ok(st.tryPay?.pass && st.first, `${id}: the generated try pay and first clear`);
  }
  const shots = id => stage(id).play.table.layouts.map(l => SET_SHOTS[l]);
  assert.ok(shots('hall-2').every(s => s.hit === 0) && shots('hall-6').every(s => s.hit === 2), 'Jailbreak wants a legal hit; Two Rails a legal hit off two cushions');
  const bosses = ['garage-10', 'bar-10', 'club-10', 'hall-10', 'floor-10'].map(id => stage(id).play.boss.cue);
  assert.deepStrictEqual(stage('penthouse-6').play.cues, bosses, 'Wall of Cues: the cues of the five bosses before Vesper, in order');
  const [bank, send, block, plumb, look] = shots('penthouse-6');
  assert.deepStrictEqual([bank.type, send.over, block.curve, plumb.goal.pot, look.id.startsWith('look')], ['bank', true, true, 1, true], 'each shot needs or shows its cue\'s trick: a bank, past full power, a curve, a straight pot to stop, a cut to take back');
});
