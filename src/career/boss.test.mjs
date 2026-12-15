// Run: npm test   (boss hooks, src/career/boss.ts: SPEC "Boss sheets")
import assert from 'node:assert';
import test from 'node:test';
import { aimSd, HOUSE, tipSd } from '../ai/aim.ts';
import { aiParams } from '../ai/shot-ai.ts';
import { styled } from '../ai/styles.ts';
import { think } from '../ai/turn.ts';
import { stateHash } from '../online/replay.ts';
import { breakSpot, CUE, rack, simulate, step, STRAIGHT, strike } from '../physics/engine.ts';
import { hooked, judge, newGame, newRec, record } from '../rules/rules.ts';
import { deadStop, hookedBlind, kept, nextRack, sharp, stickFor, stopAfter, struck, takesBack, thinkAt, token, tookBack, winNote, witsOf } from './boss.ts';
import { stageResult } from './progress.ts';
import { fresh, plain, ruled } from './sheet.ts';
import { sheetOf } from './progress.ts';
import { noPicks, pick, rackAt } from './racks.ts';
import { stage } from './stages.ts';
import { stick } from '../progress/cues.ts';

// The cue ball's line error on a shot (rad): the aim's scatter and the side tip's squirt (aim.ts aimSd, aiShot's strike).
const line = (t, type) => Math.hypot(aimSd(t, type), tipSd(t, type) * CUE.squirt);
test('Rafe\'s bank sight: at his rating his bank aim error is lower than the banker style\'s, and his other shots are the style\'s', () => {
  const st = stage('garage-10'), style = styled(aiParams(st.rating, () => 0.5), 'banker'), rafe = { ...style, ...st.play.boss.dial }; // as ai/turn.ts think lays the dial over the style
  assert.ok(line(rafe, 'bank') < line(style, 'bank'), `bank ${line(rafe, 'bank')} vs the style's ${line(style, 'bank')}`);
  assert.ok(line(rafe, 'kick') < line(style, 'kick'), 'a kick too');
  assert.deepStrictEqual([aimSd(rafe, 'direct'), tipSd(rafe, 'direct')], [aimSd(style, 'direct'), tipSd(style, 'direct')], 'a straight shot as the style plays it');
});

test('the token reads his cue\'s trick, lit only while the shot the AI chose is a bank', () => {
  const b = stage('garage-10').play.boss;
  assert.deepStrictEqual([token(b, 'bank').text, token(b, 'bank').dim, token(b, 'bank2').dim], ['Bank sight', false, false], 'a bank, off one cushion or more: lit');
  assert.deepStrictEqual(['direct', 'kick', 'safety', 'combo', undefined].map(k => token(b, k).dim), [true, true, true, true, true], 'any other shot, or no shot chosen yet: dim');
  for (const k of ['bank', undefined]) assert.ok(token(b, k).text.length <= 40 && token(b, k).label.includes('Bank sight'), 'short, and its label says what it is');
});

test('Rafe potting the 8 straight: the player\'s winning card names him, not a loss of the player\'s', () => {
  const rafe = { ...plain(1), bent: { rule: 'bank8', binds: 1 } }, rec = (first, pots = [], more = {}) => ({ ...newRec(), first, pots: pots.map(([id, pocket]) => ({ id, pocket })), railAfter: true, crossed: true, ...more });
  const s0 = { ...newGame(8, 0, false, 1, 7), phase: 'play', solids: 1, hand: false, balls: [8] }, his = ruled(rafe, fresh(), s0, rec(8)).s; // the player misses: Rafe on the 8
  const lost = ruled(rafe, fresh(), { ...his, call: 2 }, rec(8, [[8, 2]])).s, note = winNote(lost, 'Rafe');
  assert.deepStrictEqual([lost.winner, note], [0, 'Rafe shot the 8 straight. The rack is yours.']);
  assert.ok(note.length <= 60, 'one short line');
  const mine = judge({ ...s0, call: 2 }, rec(8, [[8, 2]]));
  assert.strictEqual(winNote(mine, 'Rafe'), mine.note, 'the player\'s own 8: the rules\' note');
});

// Kit and Mara (#328). Tables in metres, ids [0, 9, 10, 8]: the AI (side 1) has stripes and plays at Kit's rating.
const mk = (x, y) => ({ x, y, vx: 0, vy: 0, wx: 0, wy: 0, wz: 0, on: true });
const rec = (first, pots = []) => ({ ...newRec(), first, pots: pots.map(([id, pocket]) => ({ id, pocket })), railAfter: true, crossed: true });
const lay = xy => xy.map(([x, y]) => mk(x, y));
const hers = (more = {}) => ({ ...newGame(8, 0, false), phase: 'play', turn: 1, solids: 0, hand: false, balls: [9, 10, 8], ...more });
const LONG = [[1.32, 0.11], [1.96, 0.41], [0.8, 0.89], [0.6, 0.26]], EASY = [[1.6, 0.3], [1.9, 0.15], [0.3, 1.0], [1.0, 0.9]], ids4 = [0, 9, 10, 8];
const kitThink = (xy, s, seed, dial) => { const st = stage('bar-10'); return think(lay(xy), ids4, s, st.rating, seed, 0, st.play.foe.style, Infinity, dial); };

test('Kit\'s overdrive: a speed factor on her strike, on the break and on a shot planned at full power, and on no other', () => {
  const kit = stage('bar-10').play.boss, f = kit.dial.over, [bx, by] = breakSpot(), R = rack(8), brk = [[bx - 1e-3, by], ...R.map(([, x, y]) => [x, y])], ids = [0, ...R.map(([id]) => id)];
  assert.ok(f > 1, 'past full power');
  for (const seed of [1, 2, 3]) {
    const on = think(lay(brk), ids, newGame(8, 1, false), 3.2, seed, 0, 'gun', Infinity, kit.dial), off = think(lay(brk), ids, newGame(8, 1, false), 3.2, seed, 0, 'gun', Infinity, {});
    assert.deepStrictEqual([on.over, off.over, on.shot.speed / off.shot.speed], [true, undefined, f], `the break, seed ${seed}`);
    const hard = kitThink(LONG, hers(), seed, kit.dial), plain = kitThink(LONG, hers(), seed, {}), easy = kitThink(EASY, hers(), seed, kit.dial);
    assert.deepStrictEqual([hard.over, plain.over, hard.shot.ang, Math.abs(hard.shot.speed / plain.shot.speed - f) < 1e-12], [true, undefined, plain.shot.ang, true], `a long pot that wants full power, seed ${seed}: the same shot, harder`);
    assert.deepStrictEqual([easy.over, easy.shot.speed < HOUSE.maxSpeed], [undefined, true], `an easy pot, seed ${seed}: as she plans it`);
  }
});

test('Kit\'s blind shot: after an overdrive her next think plays at her rating less the offset, and only that one', () => {
  const kit = stage('bar-10').play.boss, r = stage('bar-10').rating, at = r + kit.off, near = (a, b, m) => assert.ok(Math.abs(a - b) < 1e-9, `${m}: ${a} vs ${b}`);
  assert.ok(kit.blind >= 1.5 && kit.blind <= 2.5 && kit.off < 0 && kit.off > -0.5, 'about two tiers lower, and a little under her rating');
  let w = struck(sharp(), true); // her overdrive strike
  near(thinkAt(kit, r, w), at - kit.blind, 'the think after it: blind');
  near(thinkAt(kit, r, w), at - kit.blind, 'asked again for the same table (a pause, a relaunch): the same blind think');
  w = struck(w, false); // the blind shot struck
  near(thinkAt(kit, r, w), at, 'the think after the blind shot: her rating');
  near(thinkAt(kit, r, struck(struck(sharp(), true), true)), at - kit.blind, 'a blind shot struck past full power: the next one is blind too');
  assert.strictEqual(thinkAt(stage('garage-10').play.boss, r, struck(sharp(), true)), r, 'a boss with no blind offset never plays blind');
});

test('each token shows the boss\'s real state: Kit\'s lights from the rating her next think plays at, Mara\'s pip from her take-back left', () => {
  const kit = stage('bar-10').play.boss, mara = stage('floor-10').play.boss, r = 3.2, miss = judge(hers(), rec(9)), on = hers();
  for (const w of [sharp(), struck(sharp(), true), struck(struck(sharp(), true), false)]) {
    const t = token(kit, 'direct', w);
    assert.strictEqual(t.dim, thinkAt(kit, r, w) === thinkAt(kit, r, sharp()), 'lit exactly while her next think is blind');
    assert.strictEqual(t.text, 'Blind');
  }
  for (const w of [sharp(), tookBack(sharp(), on)]) {
    const t = token(mara, undefined, w, on);
    assert.strictEqual(!t.dim, takesBack(mara, w, on, miss), 'the pip is full exactly while a miss would be taken back');
    assert.strictEqual(t.text, t.dim ? '○' : '●');
  }
  const two = hers({ balls: [9, 8] }); // one stripe and the 8: two balls out
  assert.deepStrictEqual([token(mara, undefined, sharp(), two).text, token(mara, undefined, sharp(), two).dim], ['Locked in', false], 'two balls out with the take-back: Locked in');
  assert.strictEqual(token(mara, undefined, tookBack(sharp(), on), two).text, '○', 'spent: the empty pip');
  for (const t of [token(kit, 'direct', sharp()), token(kit, 'direct', struck(sharp(), true)), token(mara, undefined, sharp(), two), token(mara, undefined, sharp(), on)]) assert.ok(t.label.length > 8 && t.text.length <= 12, t.label);
});

test('Kit\'s dare: the player leaves her hooked at the start of a blind turn, judged with hooked()', () => {
  const s0 = { ...newGame(8, 0, false), phase: 'play', turn: 0, solids: 0, hand: false, balls: [1, 9, 8] };
  // the 9, her ball, behind the 1 from the cue ball, the 8 off on its own: hooked; with the 1 moved away: not
  const hook = lay([[0.5, 0.56], [0.8, 0.56], [1.4, 0.56], [2.0, 1.0]]), open = lay([[0.5, 0.56], [0.8, 0.2], [1.4, 0.56], [2.0, 1.0]]), id = [0, 1, 9, 8];
  const miss = { ...s0, turn: 1 }; // the player's shot is ruled: Kit to shoot, no ball in hand
  assert.ok(hooked(hook, id, miss) && !hooked(open, id, miss), 'the tables: hooked, then not');
  const blind = struck(sharp(), true);
  assert.strictEqual(hookedBlind(blind, s0, miss, hook, id).hooked, true, 'hooked at the start of her blind turn: the dare');
  assert.strictEqual(hookedBlind(sharp(), s0, miss, hook, id).hooked, false, 'hooked, not blind: no dare');
  assert.strictEqual(hookedBlind(blind, s0, miss, open, id).hooked, false, 'blind, not hooked: no dare');
  assert.strictEqual(hookedBlind(blind, s0, { ...miss, hand: 'any' }, hook, id).hooked, false, 'ball in hand is no hook');
  assert.strictEqual(hookedBlind(blind, { ...s0, turn: 1 }, miss, hook, id).hooked, false, 'her own turn going on is no start of a turn');
  const won = st => stageResult(st.play, st.race, [2, 0], { B: [], ids: [], rules: { solids: 0, turn: 0 }, ledger: { fouls: 0 }, rec: null, boss: { ...sharp(), hooked: true } });
  assert.strictEqual(won(stage('bar-10')), 7, 'won, the dare, no rack lost');
  assert.strictEqual(stageResult(stage('bar-10').play, 2, [2, 0], { B: [], ids: [], rules: { solids: 0, turn: 0 }, ledger: { fouls: 0 }, rec: null, boss: nextRack({ ...sharp(), hooked: true }) }), 7, 'met in rack 1: still met after the rerack');
  assert.strictEqual(stageResult(stage('bar-10').play, 2, [2, 1], { B: [], ids: [], rules: { solids: 0, turn: 0 }, ledger: { fouls: 0 }, rec: null, boss: sharp() }), 1, 'won, no dare, a rack lost');
});

test('Mara\'s take-back: only a miss with no foul that ends her turn, at most once a rack, and the table comes back exactly as it was at the strike', () => {
  const mara = stage('floor-10').play.boss, on = hers(), pot = judge(on, rec(9, [[9, 2]])), miss = judge(on, rec(9)), foul = judge(on, rec(-1)), lost = judge(hers({ balls: [8], call: 2 }), rec(8, [[0, 2], [8, 2]]));
  assert.deepStrictEqual([miss.turn, foul.foul, lost.winner, pot.turn], [0, true, 0, 1], 'the rulings: a miss, a foul, a rack lost, a pot that keeps her at the table');
  assert.deepStrictEqual([miss, foul, lost].map(n => takesBack(mara, sharp(), on, n)), [true, false, false], 'a miss: taken back; a foul, a rack lost: not (#328: a miss that would end her turn)');
  assert.strictEqual(takesBack(mara, sharp(), on, pot), false, 'a pot: her turn goes on');
  assert.strictEqual(takesBack(mara, sharp(), on, miss, true), false, 'a safety she played: no miss, not taken back');
  assert.deepStrictEqual([kept([], on).safety, kept([], on, true).safety], [false, true], 'the safety is kept with the strike');
  assert.strictEqual(takesBack(mara, sharp(), hers({ balls: [8], call: 2 }), judge(hers({ balls: [8], call: 2 }), rec(8, [[8, 2]]))), false, 'the 8 down: she won');
  assert.strictEqual(takesBack(mara, sharp(), { ...on, phase: 'break' }, miss), false, 'not on the break');
  assert.strictEqual(takesBack(mara, sharp(), { ...on, turn: 0 }, judge({ ...on, turn: 0 }, rec(1))), false, 'not the player\'s miss');
  const w = tookBack(sharp(), on);
  assert.deepStrictEqual([w.spent, w.blind], [true, true], 'spent, and the replay thinks blind');
  assert.ok(Math.abs(thinkAt(mara, 5.6, w) - (5.6 + mara.off - mara.blind)) < 1e-9 && mara.off < 0, 'the replay at a lower rating, under the one she plays at');
  assert.strictEqual(takesBack(mara, w, on, miss), false, 'once a rack');
  assert.strictEqual(takesBack(mara, nextRack(w), on, miss), true, 'a new rack: again');
  assert.strictEqual(takesBack(stage('bar-10').play.boss, sharp(), on, miss), false, 'Kit has no take-back');
  // a real shot on the engine: the table as kept at the strike hashes as it was before the balls moved
  const B = lay(LONG), s = hers({ call: 0 }), hash = stateHash(B, s), k = kept(B, s), r = newRec(), ev = [];
  strike(B[0], { ang: 0.3, speed: 3, a: 0, b: 0 }); for (let i = 0; i < 60000 && (ev.length = 0, step(B, ev)); i++) record(r, ev, B, ids4);
  assert.notStrictEqual(stateHash(B, s), hash, 'the balls moved');
  assert.strictEqual(stateHash(k.B, k.rules), hash, 'the kept table: state hash equal');
  // inside a Vesper rack with her cue picked: the sheet's memo counts the miss she takes back, and the kept one is restored
  const v = stage('penthouse-10'), rk = rackAt(v, 1, pick(noPicks(), 1, 'floor-10')), m0 = { fouls: [1, 2], last: [-1, 3] }, km = kept(B, on, false, m0);
  const x = ruled(rk.sheet, m0, on, rec(9));
  assert.ok(rk.boss.back && takesBack(rk.boss, sharp(), km.rules, x.s), 'her miss in the Vesper rack: taken back');
  assert.deepStrictEqual(x.memo.fouls, [1, 0], 'the ruling counted it: her fouls in a row reset');
  m0.fouls[1] = 9; // the caller's memo changes after the strike: the kept one does not
  assert.deepStrictEqual(km.memo, { fouls: [1, 2], last: [-1, 3] }, 'the take-back restores the memo as it was at the strike');
});

test('Mara\'s dare: in every rack she spends the take-back before she is two balls out', () => {
  const st = stage('floor-10'), out = (w, score = [2, 0]) => stageResult(st.play, st.race, score, { B: [], ids: [], rules: { solids: 0, turn: 0 }, ledger: { fouls: 0 }, rec: null, boss: w });
  const early = tookBack(sharp(), hers()), late = tookBack(sharp(), hers({ balls: [9, 8] }));
  assert.deepStrictEqual([early.early, late.early], [true, false], 'spent with two stripes left, and with one');
  assert.strictEqual(out(early), 7, 'one rack, early: the dare');
  assert.strictEqual(out(nextRack(early)), 5, 'rack 2 not spent yet when the match ended: no dare');
  assert.strictEqual(out(tookBack(nextRack(early), hers())), 7, 'early in both racks');
  assert.strictEqual(out(tookBack(nextRack(late), hers())), 5, 'late in rack 1: lost for the match');
  assert.strictEqual(out(sharp()), 5, 'never spent');
  assert.deepStrictEqual(witsOf(JSON.parse(JSON.stringify(late))), late, 'saved with the match');
  assert.deepStrictEqual(witsOf({ blind: 'x' }), sharp(), 'a bad save: a new rack\'s state');
});

test('Juno\'s token: a pip for her Coil\'s trick (#332 QA r1: "J… ◔ Serpe…"), lit while the shot she chose is a curve; her 8 in the wrong pocket names her on the player\'s winning card (#332)', () => {
  const st = stage('club-10'), b = st.play.boss, rec = (first, pots = []) => ({ ...newRec(), first, pots: pots.map(([id, pocket]) => ({ id, pocket })), railAfter: true, crossed: true });
  const on = token(b, 'curve'), off = [token(b, 'bank'), token(b, 'direct'), token(b)];
  assert.deepStrictEqual([on.text, on.dim, on.label], ['●', false, 'Serpentine: she lines up a curve'], 'lit by the AI\'s choice (turn.ts kindOf): a pip, read out by the trick\'s name');
  assert.deepStrictEqual(off.map(t => [t.text, t.dim, t.label]), Array(3).fill(['○', true, 'Serpentine: lights when she lines up a curve']), 'any other shot, or none chosen: dim');
  assert.strictEqual(token(stage('garage-10').play.boss, 'bank').text, 'Bank sight', 'Rafe\'s plate keeps the word');
  const s = { ...newGame(8, 0, false), phase: 'play', solids: 0, hand: false, balls: [8], turn: 1, call: 2 }; // Juno (stripes) on the 8, her last ball in pocket 5
  const lost = ruled(sheetOf(st), { fouls: [0, 0], last: [3, 5] }, s, rec(8, [[8, 2]])).s, note = winNote(lost, 'Juno');
  assert.deepStrictEqual([lost.winner, note], [0, 'Juno put the 8 in the wrong pocket. The rack is yours.']);
});

test('Dez\'s dead stop: his strike takes a cue with the dead flag, not on the break; no other boss\'s does (#329)', () => {
  const dez = stage('hall-10').play.boss, play = { ...newGame(8, 1, false), phase: 'play' }, brk = newGame(8, 1, false);
  assert.deepStrictEqual([stickFor(dez, play, CUE).dead, stickFor(dez, brk, CUE).dead], [true, undefined], 'his shots in play stop dead; his break does not');
  for (const id of ['garage-10', 'bar-10', 'floor-10']) assert.strictEqual(stickFor(stage(id).play.boss, play, CUE), CUE, `${id}: the cue as it is`);
  const juno = stickFor(stage('club-10').play.boss, play, CUE); // #332: her Coil's curl, which only a raised cue feels (engine.ts strike)
  assert.deepStrictEqual([juno.curl, juno.dead, juno.maxSpeed], [stick('coil', false, undefined, true).curl, undefined, CUE.maxSpeed], 'Juno: the Coil\'s curl on her cue, no dead stop');
  assert.strictEqual(stickFor(undefined, play, CUE), CUE, 'no boss: the cue as it is');
});

test('Juno\'s curve is the Coil\'s: her strike and a player\'s raised Coil at level 1 give the same shot on the engine (#332)', async () => {
  const { hookTable } = await import('../ai/boss-rack.mjs'), STICK = stick('house', true), { statsAt } = await import('../progress/levels.ts');
  const b = stage('club-10').play.boss, t = hookTable(1, 1), m = think(t.B.map(x => ({ ...x })), t.ids, t.s, 3.9, 10, 0, 'spin', Infinity, b.dial);
  const hers = stickFor(b, t.s, STICK), mine = stick('coil', false, statsAt('coil', 1), true, 1); // useAiTurn.ts (game/stick.ts STICK); GameScreen.tsx cue (a Coil at level 1)
  // shortcut: the AI strikes inside the House Cue's limits, as every AI does (aim.ts HOUSE): her top speed and side tip
  // are the House Cue's, the player's Coil has more of both. strike() reads neither, so the same Shot plays the same.
  assert.deepStrictEqual(Object.keys(mine).filter(k => mine[k] !== hers[k]).sort(), ['breakSpeed', 'maxSpeed', 'tipLimit'], 'only the stats strike() does not read');
  const run = cue => { const B = t.B.map(x => ({ ...x })), r = newRec(), ev = []; strike(B[0], m.shot, cue); for (let k = 0; k < 60000 && (ev.length = 0, step(B, ev)); k++) record(r, ev, B, t.ids); return [r, B.map(x => [x.x, x.y, x.on])]; };
  assert.strictEqual(m.kind, 'curve', 'she curves');
  assert.deepStrictEqual(run(mine), run(hers), 'the same record and end table');
});

test('Dez\'s token: "Stop", lit after a shot whose first hit the engine stopped dead, as the loop sees its events (#329)', () => {
  const dez = stage('hall-10').play.boss, ev = (cut, more = {}) => ({ t: 'bb', a: 0, b: 1, x: 0, y: 0, cut, ...more });
  assert.deepStrictEqual([deadStop(ev(0)), deadStop(ev(STRAIGHT)), deadStop(ev(STRAIGHT + 1e-3)), deadStop(ev(0, { air: true })), deadStop(ev(0, { a: 2 })), deadStop({ t: 'rail', a: 0, x: 0, y: 0 })],
    [true, true, false, false, false, false], 'a straight hit by the cue ball on the cloth, as the engine stops it (engine.ts land)');
  // the engine's own events: a straight hit with the dead flag stops the cue ball where it hits, and deadStop says so
  const B = [{ x: 0.5, y: 0.5, vx: 0, vy: 0, wx: 0, wy: 0, wz: 0, on: true }, { x: 1, y: 0.5, vx: 0, vy: 0, wx: 0, wy: 0, wz: 0, on: true }], S = B.map(b => ({ ...b })), seen = [];
  strike(S[0], { ang: 0, speed: 2, a: 0, b: 0.3 }, stickFor(dez, { phase: 'play' }, CUE));
  for (let k = 0; k < 20000 && !seen.some(deadStop); k++) { const e = []; if (!step(S, e)) break; seen.push(...e); }
  assert.ok(seen.some(deadStop) && !S[0].vx && !S[0].vy && Math.abs(S[0].x - (1 - 2 * 0.028575)) < 1e-3, `the event marks the stop: the cue ball has no speed at the hit (${S[0].x.toFixed(4)})`);
  const off = token(dez, 'direct'), on = token(dez, 'direct', sharp(), undefined, true);
  assert.deepStrictEqual([off.text, off.dim, on.text, on.dim], ['Stop', true, 'Stop', false], 'short, for a portrait plate');
  assert.ok(off.label.startsWith('Dead stop:'), 'read out by the trick\'s name');
  assert.ok(off.label.length > 8 && on.label !== off.label);
  const play = turn => ({ turn, phase: 'play' });
  assert.deepStrictEqual([stopAfter(false, play(1), true), stopAfter(true, play(0), false), stopAfter(true, play(1), false), stopAfter(false, { turn: 1, phase: 'break' }, true)], [true, true, false, false],
    'lit by his dead stop, kept through the player\'s shot, dimmed by his next shot that does not stop (design call 3), never by a break');
  const out = { ...newGame(8, 0, false), phase: 'over', winner: 0, note: ruled(sheetOf(stage('hall-10')), { fouls: [0, 2], last: [-1, -1] }, { ...newGame(8, 0, false), phase: 'play', solids: 0, hand: false, balls: [2, 9], turn: 1 }, { ...newRec(), first: -1 }).s.note };
  assert.strictEqual(winNote(out, 'Dez'), 'Dez fouled three times in a row. The rack is yours.', 'his third foul: the player\'s card says who lost the rack');
});

test('a boss\'s token on Vesper\'s plate: a pip, lit or dim, read out as hers (#329 QA r1: "Ves… Bank si…", "his cue ball")', () => {
  const ids = ['garage-10', 'bar-10', 'club-10', 'hall-10', 'floor-10'], two = { ...newGame(8, 0, false), phase: 'play', solids: 0, balls: [1, 8, 9, 10, 11, 12, 13, 14, 15], turn: 1 };
  for (const id of ids) {
    const b = stage(id).play.boss;
    for (const [kind, w, s, stop] of [['bank', sharp(), undefined, true], ['curve', sharp(), undefined, false], ['direct', struck(sharp(), true), two, false], [undefined, tookBack(sharp(), two), two, false]]) {
      const own = token(b, kind, w, s, stop), hers = token(b, kind, w, s, stop, true);
      assert.deepStrictEqual([hers.text, hers.dim], [own.dim ? '○' : '●', own.dim], `${id}: a pip, lit as his token is`);
      assert.ok(!/\b(he|his)\b/.test(hers.label) && hers.label.split(':')[0] === own.label.split(':')[0], `${id}: read out as hers, by the trick's name: ${hers.label}`);
    }
  }
  assert.strictEqual(token(stage('club-10').play.boss, 'curve', sharp(), undefined, false, true).text, '●', 'Juno\'s curve lights her pip');
});
