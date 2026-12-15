// Run: npm test   (a match whose opponent changes between racks, src/career/racks.ts: Winner Stays and Vesper, #329)
import assert from 'node:assert';
import test from 'node:test';
import { CUE } from '../physics/engine.ts';
import { stick } from '../progress/cues.ts';
import { CAREER } from '../progress/economy.ts';
import { stickFor } from './boss.ts';
import { sheetOf, stageResult } from './progress.ts';
import { hers, lastRack, noPicks, offer, pick, picksOf, plumbed, rackAt, rackNote, rackWon } from './racks.ts';
import { breakOf, fresh, ruled, won } from './sheet.ts';
import { STAGES, stage } from './stages.ts';

const BOSSES = ['garage-10', 'bar-10', 'club-10', 'hall-10', 'floor-10'];

test('Winner Stays: rack k\'s opponent, style and rating are the list\'s k-th, at the stage\'s rating; two racks win, three sweep', () => {
  const st = stage('penthouse-3'), data = CAREER.chapters[5].stages[2];
  assert.deepStrictEqual([st.type, st.c, st.n, st.name, st.line, st.rating, st.first], ['match', 5, 2, 'Winner Stays', 'Three regulars, one rack each. Win two.', data.rating, data.first]);
  const racks = [0, 1, 2].map(k => rackAt(st, k));
  assert.deepStrictEqual(racks.map(r => [r.foe.name, r.foe.style, r.foe.tell]), [['Dot', 'gun', 'gun'], ['Bruno', 'wall', 'wall'], ['Corin', 'closer', 'closer']], 'a gun, a wall, a closer, one a rack');
  assert.deepStrictEqual(racks.map(r => r.foe), st.play.foe, 'each rack\'s opponent is the list\'s, unchanged');
  assert.ok(racks.every(r => !r.boss && !r.callAll && r.sheet === racks[0].sheet), 'no boss, the 8 called only, one sheet for every rack');
  assert.strictEqual(rackAt(st, 3).foe.name, 'Corin', 'past the list: its last');
  const sh = sheetOf(st);
  assert.deepStrictEqual([sh.sides.map(x => x.race), sh.racks, lastRack(sh)], [[2, 2], 3, 2], 'win two; the third is played for the sweep');
  assert.deepStrictEqual([[2, 0], [3, 0], [2, 1], [0, 2]].map(sc => won(sh, sc)), [-1, 0, 0, 1]);
  const t = (more = {}) => ({ B: [], ids: [], rules: { solids: -1, turn: 1 }, ledger: { fouls: 0, ...more } });
  const res = (score, more) => stageResult(st.play, sh.sides[0].race, score, t(more));
  assert.deepStrictEqual([res([2, 1]), res([3, 0]), res([1, 2]), res([2, 1], { best: 6 }), res([3, 0], { best: 5 }), res([3, 0], { best: 6 })], [1, 5, 0, 3, 5, 7], 'a win; a sweep is star 3; a loss is none; a run of six is star 2');
  assert.deepStrictEqual([res([2, 0]), res([2, 0], { best: 6 }), res([1, 0]), res([0, 0])], [0, 0, 0, 0], 'a forfeit at 2-0 (useCareerMatch.ts forfeit: the score so far) is a loss, as its button says: no win, no sweep');
});

test('Vesper: race to 3, her own boss the Heirloom with no power, her dare the Plumb\'s rack, the chapter reward on her first clear', () => {
  const st = stage('penthouse-10'), data = CAREER.chapters[5].stages[9], sh = sheetOf(st);
  assert.deepStrictEqual([st.type, st.c, st.n, st.name, st.play.foe.name, st.play.foe.tell, st.rating, st.reward, st.play.boss], ['boss', 5, 9, 'Vesper', 'Vesper', 'plain', data.rating, true, { cue: 'heirloom' }]);
  assert.deepStrictEqual([sh.sides.map(x => x.race), sh.breaks, sh.bent, sh.clock, lastRack(sh)], [[3, 3], 'alternate', undefined, undefined, 4], 'race to 3: the fifth rack (2-2) is the last');
  assert.ok(CAREER.chapters[5].reward.some(d => d.kind === 'cue' && d.id === 'heirloom'), 'the chapter reward is the Heirloom');
  assert.deepStrictEqual(st.play.picks, BOSSES, 'the five bosses before her, in chapter order');
  assert.ok(st.line.length <= 64 && st.goals.every(g => g.length <= 26), 'the line and goals fit the 667x375 panel');
  const plumb = rackWon(rackWon(pick(pick(noPicks(), 0, 'hall-10'), 1, 'garage-10'), 0, 0), 1, 1), lost = rackWon(plumb, 0, 1);
  assert.deepStrictEqual([plumbed(plumb), plumbed(lost), plumbed(rackWon(pick(noPicks(), 0, 'garage-10'), 0, 0))], [true, false, false], 'won with the Plumb: the dare');
  const t = p => ({ B: [], ids: [], rules: { solids: -1, turn: 1 }, ledger: { fouls: 0 }, plumb: plumbed(p) });
  assert.deepStrictEqual([stageResult(st.play, 3, [3, 1], t(plumb)), stageResult(st.play, 3, [3, 0], t(lost)), stageResult(st.play, 3, [2, 3], t(plumb))], [3, 5, 0], 'the dare; no rack lost; short of 3 is no win');
});

test('Vesper\'s rack k: the picked boss\'s cue, trick, bent rule and clock, his style and call rule, on her race; the Heirloom calls every shot', () => {
  const st = stage('penthouse-10'), base = sheetOf(st);
  for (const id of BOSSES) {
    const b = stage(id), r = rackAt(st, 0, pick(noPicks(), 0, id)), own = sheetOf(b);
    assert.strictEqual(r.boss, b.play.boss, `${id}: his boss, unchanged (his hooks: dial, power, take-back, blind)`);
    assert.deepStrictEqual([r.foe.name, r.foe.style, r.foe.tell, r.foe.say, r.callAll], ['Vesper', b.play.foe.style, b.play.foe.tell, b.play.foe.say, b.play.callAll], `${id}: his style, tell and call rule, on her plate`);
    assert.deepStrictEqual(r.sheet, { ...base, ...(own.bent && { bent: own.bent }), ...(own.clock && { clock: own.clock }) }, `${id}: his bent rule and clock, her race`);
  }
  assert.deepStrictEqual([rackNote(0, pick(noPicks(), 0, 'bar-10')), rackNote(1, pick(noPicks(), 0, 'bar-10'))], ['Ram: 20 s a shot. A time out is a foul.', 'The Heirloom: no trick, no bent rule. Call every shot.'], 'the banner as the rack is laid');
  assert.strictEqual(rackNote(0, pick(noPicks(), 0, 'garage-10')), 'Banker: Vesper never shoots the 8 straight. She banks it.', 'a boss\'s line that names him reads as hers');
  for (const id of BOSSES) { // the pick card's words too (GameScreen.tsx): his power and his line, as Vesper plays them
    const b = stage(id), words = [b.play.boss.power, b.line].filter(Boolean).map(t => hers(t, b.name)).join(' ');
    assert.ok(!words.includes(b.name) && !/\b(he|his|him)\b/i.test(words), `${id}: the card speaks of her: ${words}`);
    const note = rackNote(0, pick(noPicks(), 0, id)); // the banner's note, the standing line and the pause card's rule line (#400)
    assert.ok(BOSSES.every(o => !note.includes(stage(o).name)) && !/\b(he|his|him)\b/i.test(note), `${id}: the rule line speaks of her: ${note}`);
  }
  assert.strictEqual(hers('Straight hits stop his cue ball dead.', 'Dez'), 'Straight hits stop her cue ball dead.');
  const coil = rackAt(st, 0, pick(noPicks(), 0, 'club-10')); // #332: her rack curves as Juno does (ai/aim.test.mjs plays it)
  assert.deepStrictEqual([coil.sheet.bent, coil.boss.dial, stickFor(coil.boss, { phase: 'play' }, CUE).curl], [{ rule: 'lastPocket', binds: 'both' }, { curve: true }, stick('coil', false, undefined, true).curl], 'Juno\'s rack: last pocket, the curve on her dial, the Coil\'s curl on her strike');
  for (const p of [noPicks(), pick(noPicks(), 0, null)]) {
    const r = rackAt(st, 0, p);
    assert.deepStrictEqual([r.foe, r.boss, r.sheet, r.callAll], [st.play.foe, st.play.boss, base, true], 'the Heirloom: no trick, no bent rule, call every shot');
  }
});

test('Vesper\'s picks: every pick order offers only cues not played, one alone when one is left, and the fifth rack is the Heirloom', () => {
  const st = stage('penthouse-10');
  let orders = 0;
  const walk = (p, k, played) => {
    const o = offer(st, BOSSES, p, k), left = BOSSES.filter(id => !played.includes(id));
    if (k === 4) { assert.deepStrictEqual(o, [], 'the fifth rack: no pick'); const r = rackAt(st, 4, pick(p, 4, null)); assert.ok(r.callAll && !r.sheet.bent && !r.sheet.clock, 'the Heirloom'); orders++; return; }
    assert.deepStrictEqual(o, left.slice(0, 2), `rack ${k + 1} after ${played.join(', ') || 'none'}: the first two left`);
    for (const id of o) {
      const q = pick(p, k, id);
      assert.deepStrictEqual(q.ids, [...played, id], 'the pick is kept for its rack');
      assert.deepStrictEqual(pick(q, k, o.find(x => x !== id) ?? null), q, 'a rack picked is not picked again (a relaunch shows no new pick)');
      assert.deepStrictEqual(picksOf(JSON.parse(JSON.stringify(q)), st), q, 'saved and read back as it was');
      assert.strictEqual(rackAt(st, k, q).boss, stage(id).play.boss, 'rack k plays the pick');
      walk(q, k + 1, [...played, id]);
    }
  };
  walk(noPicks(), 0, []);
  assert.strictEqual(orders, 16, 'two choices at each of four racks');
  assert.deepStrictEqual(offer(st, ['hall-10', 'garage-10'], noPicks(), 0), ['garage-10', 'hall-10'], 'beaten bosses only');
  assert.deepStrictEqual(offer(st, ['hall-10', 'garage-10'], pick(noPicks(), 0, 'hall-10'), 1), ['garage-10'], 'one left: shown alone');
  assert.deepStrictEqual(offer(st, ['hall-10'], pick(noPicks(), 0, 'hall-10'), 1), [], 'none left: the Heirloom');
  assert.deepStrictEqual(offer(stage('hall-10'), BOSSES, noPicks(), 0), [], 'a stage with no picks offers none');
  assert.deepStrictEqual([offer(st, BOSSES, pick(noPicks(), 0, 'garage-10'), 0), offer(st, BOSSES, pick(noPicks(), 0, null), 0)], [[], []], 'rack k picked: no card, so play unlocks (GameScreen.tsx shut reads it live)');
  for (const bad of [null, {}, { ids: ['nope-1'], won: [] }, { ids: [], won: [2] }, { ids: 'garage-10', won: [] }]) assert.deepStrictEqual(picksOf(bad, st), noPicks(), `a bad save: no picks (${JSON.stringify(bad)})`);
});

test('a stage whose theme is the last pocket plays a sheet, so the game keeps the memo that judges it; its race and break are unchanged', () => {
  const last = STAGES.filter(d => d.play.kind === 'match' && d.play.star2 === 'last').map(d => stage(d.id));
  assert.ok(last.length >= 4, 'Closing Time and chapter 3\'s matches');
  for (const st of last) {
    const { sheet } = rackAt(st, 0), race = st.race ?? 1;
    assert.ok(sheet, `${st.id}: a sheet (GameScreen.tsx rules through ruled() only with one)`);
    if (!st.play.sheet) assert.deepStrictEqual([sheet.sides.map(x => x.race), breakOf(sheet, 0), sheet.bent, sheet.limit], [[race, race], 0, undefined, undefined], `${st.id}: the plain sheet: its race, the player breaks, no bent rule or limit`);
    const s = { game: 8, turn: 0, solids: 0, phase: 'play' };
    const { memo } = ruled(sheet, fresh(), s, { pots: [{ id: 1, pocket: 3 }] }, false, x => x); // the player's last solid into pocket 3
    const res = pocket => stageResult(st.play, race, [race, 0], { B: [], ids: [], rules: { solids: 0, turn: 0 }, ledger: { fouls: 0 }, rec: { pots: [{ id: 8, pocket }] }, memo });
    assert.deepStrictEqual([res(3) & 2, res(4) & 2], [2, 0], `${st.id}: star 2 with the 8 in the last ball's pocket, none in another`);
  }
});
