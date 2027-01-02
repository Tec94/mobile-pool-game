// Run: npm test   (the per-side rule sheet, src/career/sheet.ts: SPEC "E1: the per-side rule sheet")
import assert from 'node:assert';
import { forAll } from '../forall.mjs';
import { register } from 'node:module';
import test from 'node:test';
import { judge, newGame, newRec } from '../rules/rules.ts';
import { readStash } from '../progress/stash.ts';
import { snapshot } from '../tournament/fixtures.mjs';
import { fits } from '../tournament/snap.ts';
import { picked, sheetOf } from './progress.ts';
import { overdrive } from '../progress/tricks.ts';
import { bankOf, breakOf, capPull, capped, cutGuide, fresh, guideCap, lastMarks, matchEnd, memoOf, plain, ruled, won } from './sheet.ts';
import { stage } from './stages.ts';
import { CUE, P } from '../physics/engine.ts';
import { aimGuide } from '../shot/aim.ts';

const odds = { sides: [{ race: 1 }, { race: 2 }], breaks: 'alternate' }; // the player needs one rack, the opponent two
const rec = (first, pots = [], more = {}) => ({ ...newRec(), first, pots: pots.map(([id, pocket = 0]) => ({ id, pocket })), railAfter: true, crossed: true, ...more });

test('the match ends when either side reaches its own race', () => {
  assert.deepStrictEqual([won(odds, [0, 0]), won(odds, [1, 0]), won(odds, [0, 1]), won(odds, [0, 2])], [-1, 0, -1, 1], 'the player at 1; the opponent not at 1, at 2');
  assert.deepStrictEqual([won(plain(2), [1, 1]), won(plain(2), [2, 1]), won(plain(2), [1, 2])], [-1, 0, 1], 'equal races: the first to the race');
});

test('racks: every rack is played while the player can still win them all (Winner Stays: win two of three, #329)', () => {
  const ws = { sides: [{ race: 2 }, { race: 2 }], breaks: 'alternate', racks: 3 };
  assert.deepStrictEqual([[0, 0], [1, 0], [2, 0], [3, 0], [2, 1], [1, 1], [0, 2], [1, 2]].map(sc => won(ws, sc)), [-1, -1, -1, 0, 0, -1, 1, 1], 'two up plays the third; two of three wins; the opponent at two wins');
});

test('matchEnd: the match is settled by the sheet, not by the last rack (GameScreen.tsx apply, #329 review r1)', () => {
  const ws = { sides: [{ race: 2 }, { race: 2 }], breaks: 'alternate', racks: 3 };
  assert.deepStrictEqual(matchEnd(ws, [2, 1], true), { over: true, won: true, early: false }, '2-1 with the third rack lost, on an early 8: a win, paid as one');
  assert.deepStrictEqual(matchEnd(ws, [2, 0], false), { over: false, won: false, early: false }, '2-0: the third rack is played');
  assert.deepStrictEqual([matchEnd(ws, [3, 0], false), matchEnd(ws, [1, 2], true), matchEnd(ws, [0, 2], false)], [{ over: true, won: true, early: false }, { over: true, won: false, early: true }, { over: true, won: false, early: false }], 'the sweep; a loss on an early 8; a loss');
  assert.deepStrictEqual([matchEnd(plain(1), [0, 1], true), matchEnd(plain(3), [3, 2], false), matchEnd(plain(3), [2, 2], false)], [{ over: true, won: false, early: true }, { over: true, won: true, early: false }, { over: false, won: false, early: false }], 'no sheet: the race');
});

test('breaks: 0 gives the player every break, 1 the opponent every break, alternate the break as today', () => {
  for (const alt of [0, 1]) {
    assert.strictEqual(breakOf({ ...odds, breaks: 0 }, alt), 0, `breaks 0, the alternate breaker ${alt}`);
    assert.strictEqual(breakOf({ ...odds, breaks: 1 }, alt), 1, `breaks 1, the alternate breaker ${alt}`);
    assert.strictEqual(breakOf(odds, alt), alt, `alternate: ${alt}`);
    assert.strictEqual(breakOf(undefined, alt), alt, `no sheet: ${alt}`);
  }
});

test('the memo counts each side\'s fouls in a row and keeps each side\'s last pocket', () => {
  const s0 = judge(newGame(8, 0, false), rec(1, [], { rails: [1, 2, 3, 4] })); // a dry legal break: player 1 at an open table
  const m0 = fresh();
  let x = ruled(odds, m0, s0, rec(-1)); // player 1 hits nothing: a foul
  assert.deepStrictEqual(x.memo, { fouls: [0, 1], last: [-1, -1] });
  x = ruled(odds, x.memo, x.s, rec(-1)); // player 0 hits nothing
  assert.deepStrictEqual(x.memo, { fouls: [1, 1], last: [-1, -1] });
  x = ruled(odds, x.memo, x.s, rec(-1)); // player 1 again: two in a row
  assert.deepStrictEqual(x.memo.fouls, [1, 2]);
  x = ruled(odds, x.memo, x.s, rec(3, [[3, 4]])); // player 0 pots the 3 in pocket 4: no foul, a last pocket
  assert.deepStrictEqual(x.memo, { fouls: [0, 2], last: [4, -1] });
  x = ruled(odds, x.memo, x.s, rec(2)); // player 0 misses: the turn passes, the pocket stays
  assert.deepStrictEqual(x.memo, { fouls: [0, 2], last: [4, -1] });
  x = ruled(odds, x.memo, x.s, rec(9, [[0, 2]])); // player 1 scratches in pocket 2: a foul, and the cue ball is no pot of theirs
  assert.deepStrictEqual(x.memo, { fouls: [0, 3], last: [4, -1] });
  assert.deepStrictEqual(m0, fresh(), 'the memo before is not changed');
});

test('bent bank8 binding Rafe (side 1): he must bank the 8, the player need not, and the cushions light only on his turn', () => {
  const rafe = { ...plain(1), bent: { rule: 'bank8', binds: 1 } };
  // both sides on the 8 (the player has stripes, Rafe solids, none left), the bank option on as the boss match plays it
  assert.deepStrictEqual([bankOf(rafe), bankOf(plain(1)), bankOf(undefined)], [1, 0, 0], 'the bank option: on under bank8 only');
  const s0 = { ...newGame(8, 0, false, bankOf(rafe), 7), phase: 'play', solids: 1, hand: false, balls: [8] };
  const mine = ruled(rafe, fresh(), s0, rec(8)); // the player misses the 8: Rafe to shoot, on the 8
  assert.deepStrictEqual([mine.s.turn, mine.s.lit.length], [1, 2], 'Rafe to shoot: two cushions lit');
  const his = ruled(rafe, mine.memo, mine.s, rec(8)); // Rafe misses: the player to shoot, on the 8
  assert.deepStrictEqual([his.s.turn, his.s.lit], [0, []], 'the player to shoot: no cushion lit');
  assert.strictEqual(ruled(rafe, his.memo, { ...his.s, call: 2 }, rec(8, [[8, 2]])).s.winner, 0, 'the player pots the 8 straight: the rack is the player\'s');
  assert.strictEqual(ruled(rafe, mine.memo, { ...mine.s, call: 2 }, rec(8, [[8, 2]])).s.winner, 0, 'Rafe pots the 8 straight: he loses the rack');
  const both = { ...rafe, bent: { rule: 'bank8', binds: 'both' } };
  assert.strictEqual(ruled(both, mine.memo, mine.s, rec(8)).s.lit.length, 2, 'binds both: the player must bank it too');
});

// Both sides on the 8 (the player solids, the opponent stripes, none left), as a last-pocket match reaches it.
const onThe8 = (turn, more = {}) => ({ ...newGame(8, 0, false), phase: 'play', solids: 0, hand: false, balls: [8], turn, ...more });
const last = { ...plain(1), bent: { rule: 'lastPocket', binds: 'both' } };

test('bent lastPocket: the 8 in the pocket of the shooter\'s last ball wins the rack; the 8 in another pocket loses it', () => {
  const memo = { fouls: [0, 0], last: [3, 5] }; // the player's last ball went in pocket 3, the opponent's in pocket 5
  assert.strictEqual(ruled(last, memo, { ...onThe8(0), call: 3 }, rec(8, [[8, 3]])).s.winner, 0, 'the player: the 8 in pocket 3, its last ball\'s');
  const wrong = ruled(last, memo, { ...onThe8(0), call: 2 }, rec(8, [[8, 2]])).s;
  assert.deepStrictEqual([wrong.phase, wrong.winner], ['over', 1], 'the player: the 8 in pocket 2, called, is a rack lost');
  assert.match(wrong.note, /last ball/);
  assert.strictEqual(ruled(last, memo, { ...onThe8(1), call: 5 }, rec(8, [[8, 5]])).s.winner, 1, 'the opponent: the 8 in pocket 5, its last ball\'s');
  assert.strictEqual(ruled(last, memo, { ...onThe8(1), call: 3 }, rec(8, [[8, 3]])).s.winner, 0, 'the opponent: the 8 in the player\'s pocket is not its own');
  const one = { ...last, bent: { rule: 'lastPocket', binds: 1 } };
  assert.strictEqual(ruled(one, memo, { ...onThe8(0), call: 2 }, rec(8, [[8, 2]])).s.winner, 0, 'binds the opponent only: the player\'s 8 goes anywhere called');
  assert.strictEqual(ruled(one, memo, { ...onThe8(1), call: 2 }, rec(8, [[8, 2]])).s.winner, 0, 'binds the opponent only: its 8 elsewhere loses');
});

test('lastPocket memo: it follows each side\'s last ball, the later of two on one shot, whoever potted it', () => {
  const s = { ...newGame(8, 0, false), phase: 'play', solids: 0, hand: false, balls: [2, 3, 5, 8, 9, 12], turn: 0 }; // the player solids
  let x = ruled(last, fresh(), s, rec(2, [[2, 1], [5, 4]])); // two of the player's on one shot: the 5 fell later, in pocket 4
  assert.deepStrictEqual(x.memo.last, [4, -1], 'the later of the two');
  x = ruled(last, x.memo, x.s, rec(3, [[3, 0], [12, 2]])); // the player's 3, then the opponent's 12 on the same shot
  assert.deepStrictEqual(x.memo.last, [0, 2], 'each ball to its own side: the 12 is the opponent\'s last ball, though the player potted it');
  x = ruled(last, x.memo, { ...x.s, turn: 1 }, rec(9, [[9, 5], [3, 1]])); // the opponent pots its 9, then the player's 3 (a foul: wrong ball)
  assert.deepStrictEqual(x.memo.last, [1, 5], 'the player\'s ball potted by the opponent is the player\'s last ball');
  const open = { ...newGame(8, 0, false), phase: 'play', hand: false, balls: [3, 8, 12], turn: 1 }; // no groups yet
  x = ruled(last, fresh(), open, rec(3, [[3, 4], [0, 2]])); // the opponent pots the 3 and scratches: the table stays open
  assert.deepStrictEqual(x.memo.last, [-1, 4], 'an open table: the ball is the shooter\'s');
});

test('lastPocket tie: the side\'s last ball and the 8 on one shot lose the rack as the 8 down early, whatever the pocket', () => {
  // One of the player's left (the 2) and the 8: the 2 in pocket 3, the 8 after it in pocket 1, called.
  const s = { ...newGame(8, 0, false), phase: 'play', solids: 0, hand: false, balls: [2, 8], turn: 0, call: 1 };
  const x = ruled(last, { fouls: [0, 0], last: [0, -1] }, s, rec(2, [[2, 3], [8, 1]]));
  assert.deepStrictEqual([x.s.winner, x.s.early], [1, true], 'not on the 8 when the shot began: lost, as the rules have it');
  const fair = ruled(last, x.memo, { ...s, balls: [8], call: 3 }, rec(8, [[8, 3]]));
  assert.strictEqual(fair.s.winner, 0, 'on the 8, in the pocket of the last ball before it: won');
  assert.deepStrictEqual(x.memo.last, [3, -1], 'the 8 is no side\'s last ball');
});

test('lastPocket memo survives a relaunch: saved with the table as the table screen saves it (Snap.memo), read back through the stash, Juno\'s match picked up, it rules the same', () => {
  const x = ruled(last, fresh(), { ...newGame(8, 0, false), phase: 'play', solids: 0, hand: false, balls: [5, 8, 9], turn: 0 }, rec(5, [[5, 2]]));
  const table = { ...snapshot(8), memo: x.memo }; // GameScreen.tsx snap(): the table, the rules, the ledger and the sheet's memo
  const st = stage('club-10'), live = picked(readStash(JSON.stringify({ career: { stars: {}, fails: {}, out: [], live: { id: st.id, score: [0, 0], table } } })).career.live, st);
  assert.ok(live && fits(live.table, 8), 'the stash keeps the match in play and its table, and Juno\'s stage picks it up');
  const back = memoOf(live.table.memo);
  assert.deepStrictEqual(back, { fouls: [0, 0], last: [2, -1] });
  assert.strictEqual(ruled(last, back, { ...onThe8(0), balls: [8, 9], call: 4 }, rec(8, [[8, 4]])).s.winner, 1, 'after the relaunch the 8 still must go in pocket 2');
});

test('lastPocket marks: a side\'s 8 pocket is marked in its colour once its last ball is down, and only then', () => {
  const memo = { fouls: [0, 0], last: [3, 5] }, at = (balls, solids = 0) => ({ ...newGame(8, 0, false), phase: 'play', solids, hand: false, balls, turn: 0 });
  assert.deepStrictEqual(lastMarks(last, memo, at([2, 8, 9])), [], 'both sides have balls left: no mark');
  assert.deepStrictEqual(lastMarks(last, memo, at([8, 9])), [{ t: 'pocket', pocket: 3, side: 0 }], 'the player is on the 8: its pocket, its colour');
  assert.deepStrictEqual(lastMarks(last, memo, at([8, 9], 1)), [{ t: 'pocket', pocket: 5, side: 1 }], 'the player has stripes: the opponent (solids) is on the 8');
  assert.deepStrictEqual(lastMarks(last, memo, at([8])), [{ t: 'pocket', pocket: 3, side: 0 }, { t: 'pocket', pocket: 5, side: 1 }], 'both on the 8');
  assert.deepStrictEqual(lastMarks({ ...last, bent: { rule: 'lastPocket', binds: 1 } }, memo, at([8])), [{ t: 'pocket', pocket: 5, side: 1 }], 'only a bound side is marked');
  assert.deepStrictEqual([lastMarks(plain(1), memo, at([8])), lastMarks(last, fresh(), at([8])), lastMarks(last, memo, { ...at([8]), phase: 'over' })], [[], [], []], 'no rule, no pocket yet, or the rack over: none');
  assert.deepStrictEqual(lastMarks(plain(1), memo, at([8]), true), [{ t: 'pocket', pocket: 3, side: 0 }], 'mine (a stage whose theme is the last pocket, Closing Time): the player\'s pocket with no rule');
  assert.deepStrictEqual([lastMarks(plain(1), memo, at([2, 8]), true), lastMarks(plain(1), fresh(), at([8]), true)], [[], []], 'mine: not before the player is on the 8, nor with no ball of its down');
});

test('a sheet with equal races, alternate breaks and no other field judges every state of the rules tests as judge does', async () => {
  // The rules tests run with judge() swapped for one that rules through a plain sheet and checks it against the rules'.
  const at = f => new URL(f, import.meta.url).href;
  const shim = `export * from ${JSON.stringify(at('../rules/rules.ts'))};
import { judge as j } from ${JSON.stringify(at('../rules/rules.ts'))}; import { fresh, plain, ruled } from ${JSON.stringify(at('./sheet.ts'))}; import assert from 'node:assert';
export function judge(s, r, push = false) { const a = j(s, r, push), b = ruled(plain(1), fresh(), s, r, push).s; assert.deepStrictEqual(b, a); globalThis.sheeted = (globalThis.sheeted ?? 0) + 1; return b; }`;
  const hooks = `export async function resolve(spec, ctx, next) {
  if (spec === './rules.ts' && ctx.parentURL?.endsWith('/rules/rules.test.mjs')) return { url: ${JSON.stringify('data:text/javascript,' + encodeURIComponent(shim))}, shortCircuit: true };
  return next(spec, ctx); }`;
  register('data:text/javascript,' + encodeURIComponent(hooks));
  await import(at('../rules/rules.test.mjs'));
  assert.ok(globalThis.sheeted > 100, `the rules tests judged ${globalThis.sheeted} states through the sheet`);
});

// Three fouls in a row lose the rack (Dez's bent rule, SPEC "Boss sheets"): the memo's fouls in a row, per side.
const three = { ...plain(1), bent: { rule: 'threeFouls', binds: 'both' } };
const opened = (turn = 0) => ({ ...newGame(8, 0, false), phase: 'play', solids: 0, hand: false, balls: [2, 3, 8, 9, 12], turn });

test('bent threeFouls: a third foul in a row by one side loses that side the rack, in 8-ball', () => {
  let x = ruled(three, { fouls: [2, 0], last: [-1, -1] }, opened(0), rec(-1)); // the player's third foul in a row: no ball hit
  assert.deepStrictEqual([x.s.phase, x.s.winner, x.s.hand, x.memo.fouls], ['over', 1, false, [3, 0]], 'the player loses the rack');
  assert.match(x.s.note, /[Tt]hree fouls/);
  x = ruled(three, { fouls: [0, 2], last: [-1, -1] }, opened(1), rec(9, [[0, 2]])); // the opponent scratches for its third
  assert.deepStrictEqual([x.s.phase, x.s.winner], ['over', 0], 'the opponent loses the rack');
  x = ruled(three, { fouls: [1, 0], last: [-1, -1] }, opened(0), rec(-1));
  assert.deepStrictEqual([x.s.phase, x.memo.fouls], ['play', [2, 0]], 'a second foul: play goes on');
  assert.match(x.s.note, /^Foul: .+\. Next foul loses the rack\.$/, 'the second foul warns on the ruling (the banner)');
  assert.doesNotMatch(ruled(three, fresh(), opened(0), rec(-1)).s.note, /Next foul/, 'the first does not');
  assert.doesNotMatch(ruled({ ...three, bent: { rule: 'threeFouls', binds: 1 } }, { fouls: [1, 0], last: [-1, -1] }, opened(0), rec(-1)).s.note, /Next foul/, 'nor a side the rule does not bind');
});

test('bent threeFouls: a legal shot resets the side\'s count, and the count is per side', () => {
  let x = ruled(three, { fouls: [2, 2], last: [-1, -1] }, opened(0), rec(2)); // the player (solids) hits the 2 first: legal, a miss
  assert.deepStrictEqual([x.s.phase, x.memo.fouls], ['play', [0, 2]], 'the player\'s legal miss: its count is 0, the opponent\'s stays 2');
  x = ruled(three, x.memo, x.s, rec(-1)); // the opponent's third foul in a row: the player's fouls between do not break it
  assert.deepStrictEqual([x.s.phase, x.s.winner], ['over', 0]);
  const one = { ...three, bent: { rule: 'threeFouls', binds: 1 } };
  assert.strictEqual(ruled(one, { fouls: [2, 0], last: [-1, -1] }, opened(0), rec(-1)).s.phase, 'play', 'binds the opponent only: the player\'s third foul is a foul');
  assert.strictEqual(ruled(plain(1), { fouls: [2, 0], last: [-1, -1] }, opened(0), rec(-1)).s.phase, 'play', 'no rule: a foul');
  const nine = { ...newGame(9, 0, false), phase: 'play', hand: false, balls: [3, 9], turn: 0 }; // the rules' own count (5.8) is at 0
  assert.strictEqual(ruled(three, { fouls: [2, 0], last: [-1, -1] }, nine, rec(-1)).s.phase, 'play', '9-ball: the rules\' own three fouls rule, not the sheet\'s');
});

test('threeFouls memo survives a relaunch: saved with the table (Snap.memo), Dez\'s match picked up, the next foul is the third (#329)', () => {
  const sh = sheetOf(stage('hall-10'));
  let x = ruled(sh, fresh(), opened(0), rec(-1)); x = ruled(sh, x.memo, { ...x.s, turn: 0 }, rec(-1)); // two fouls in a row by the player
  const st = stage('hall-10'), live = picked(readStash(JSON.stringify({ career: { stars: {}, fails: {}, out: [], live: { id: st.id, score: [1, 0], table: { ...snapshot(8), memo: x.memo } } } })).career.live, st);
  assert.ok(live && fits(live.table, 8), 'the stash keeps Dez\'s match in play');
  const back = memoOf(live.table.memo);
  assert.deepStrictEqual(back.fouls, [2, 0]);
  assert.deepStrictEqual([ruled(sh, back, opened(0), rec(-1)).s.phase, ruled(sh, back, opened(0), rec(-1)).s.winner], ['over', 1], 'after the relaunch the player\'s next foul loses the rack');
});

test('limit.power: the player\'s pull past the limit is held at it after the break; the break, the opponent and a sheet with no limit are free (Soft Touch)', () => {
  const soft = sheetOf(stage('bar-3')), play = (turn, phase = 'play') => ({ ...newGame(8), turn, phase });
  assert.deepStrictEqual([0.3, 0.5, 0.8, 1, 1.2].map(p => capped(soft, play(0), p)), [0.3, 0.5, 0.5, 0.5, 0.5], 'held at half power: under it, as pulled');
  assert.deepStrictEqual([capped(soft, play(0, 'break'), 1), capped(soft, play(1), 1), capped(plain(1), play(0), 1), capped(undefined, play(0), 0.9)], [1, 1, 1, 0.9], 'the break, the AI, no limit, no sheet: the pull as it is');
  const ram = ok => p => overdrive(p, ok); // the Ram's Overdrive: a pull stands for 1.2 times it (raised: up to 100%)
  for (const [name, power] of [['a plain cue', p => p], ['the Ram', ram(true)], ['the Ram raised', ram(false)]]) {
    const at = capPull(soft, play(0), power);
    assert.ok(Math.abs(power(at) - 0.5) < 1e-9 && power(at - 0.01) < 0.5, `${name}: the mark is the least pull that strikes at the limit (${at})`);
  }
  assert.strictEqual(+capPull(soft, play(0), ram(true)).toFixed(3), 0.417, 'the Ram reaches half power at 0.417 of the pull, not 0.5');
  assert.deepStrictEqual([capPull(soft, play(0, 'break'), p => p), capPull(soft, play(1), p => p), capPull(plain(1), play(0), p => p)], [undefined, undefined, undefined], 'no limit now: no mark');
});

// limit.guide (Lights Low, #331): the guide past the first thing the cue ball meets is cut to the stage's length, for
// every cue and trick. len = a line's length; at = its points' lengths from the cue ball.
const len = p => p.slice(1).reduce((a, q, i) => a + Math.hypot(q[0] - p[i][0], q[1] - p[i][1]), 0);
const mk = (x, y) => ({ x, y, vx: 0, vy: 0, wx: 0, wy: 0, wz: 0, on: true }), sh = (ang, speed = 2) => ({ ang, speed, a: 0, b: 0 });
test('limit.guide: the player\'s guide only, on every shot of theirs; the opponent and a sheet with no limit are free (Lights Low)', () => {
  const low = sheetOf(stage('floor-3')), play = (turn, phase = 'play') => ({ ...newGame(8), turn, phase });
  assert.deepStrictEqual([guideCap(low, play(0)), guideCap(low, play(0, 'break')), guideCap(low, play(1)), guideCap(plain(1), play(0)), guideCap(undefined, play(0))], [0.1, 0.1, undefined, undefined, undefined]);
});

test('limit.guide: a guide is cut to the length past the first contact, however long its Aim, cue or trick drew it', () => {
  const B = [mk(0.5, P.W / 2), mk(1, P.W / 2 + 0.02)], L = 0.1, cut = g => cutGuide(g, L), past = g => len(g.path.slice(g.base - 1));
  for (const [name, g] of [['Aim 10 (the line past the hit, the stub from 7 Aim)', aimGuide(B, sh(0), 10)], ['the Surveyor\'s real path (Giant Pencil)', aimGuide(B, sh(0), 10, undefined, undefined, true, 0.85)],
    ['the Daybreak, the object ball\'s line to what it meets', aimGuide(B, sh(0), 10, 12000, CUE, false, 1, 'daybreak')]]) {
    const c = cut(g);
    assert.ok(len(g.ob) > L && len(c.ob) <= L + 1e-9 && past(c) <= L + 1e-9 && len(c.stub) <= L + 1e-9, `${name}: ${len(g.ob).toFixed(2)} m of object ball line cut to ${len(c.ob).toFixed(2)}`);
    assert.deepStrictEqual([c.path.slice(0, g.base), c.ghost, c.first], [g.path.slice(0, g.base), g.ghost, g.first], `${name}: the line to the ghost ball and the ghost stay`);
  }
  const short = aimGuide(B, sh(0), 1), same = cut(short);
  assert.deepStrictEqual([same.ob, same.path], [short.ob, short.path], 'a guide inside the length (Aim 1: 10 cm) is drawn as it was');
});

test('limit.guide: the stub of a 30 degree cut, and a near kick\'s lines past its ball, stay inside the length', () => {
  const g = aimGuide([mk(0.5, P.W / 2), mk(1, P.W / 2 + 0.035)], sh(0), 10);
  assert.ok(len(g.stub) > 0.11 && Math.abs(len(cutGuide(g, 0.1).stub) - 0.1) < 1e-9, `a cut past 30 degrees: its ${len(g.stub).toFixed(3)} m stub is cut to 10 cm`);
  const k = aimGuide([mk(0.4, 0.4), mk(0.99, 0.07)], sh(Math.atan2(-0.3725, 0.5)), 10), c = cutGuide(k, 0.1), run = len(k.path.slice(k.base - 1)); // the ghost ball is 5 cm past the cushion
  assert.ok(k.first === 1 && run > 0.04 && run < 0.06 && len(k.ob) > 0.1 && len(k.stub) > 0.06, `uncut, the kick meets the ball ${run.toFixed(3)} m past the cushion, with a line and a ${len(k.stub).toFixed(3)} m stub`);
  assert.ok(c.ghost && Math.abs(run + len(c.ob) - 0.1) < 1e-9, `the object ball's line gets what is left (${len(c.ob).toFixed(3)} m)`);
  assert.ok(Math.abs(run + len(c.stub) - 0.1) < 1e-9, `and so does the stub (${len(c.stub).toFixed(3)} m)`);
});

test('limit.guide: the Vernier\'s kick line, which runs off two cushions to the ball, stops 10 cm past the first cushion, and shows no ghost ball', () => {
  const v = aimGuide([mk(0.4, 0.4), mk(1.4, 0.4)], sh(Math.atan2(-0.3725, 0.5)), 7, 3200, CUE, false, 1, 'vernier'), c = cutGuide(v, 0.1);
  assert.ok(v.first === 1 && len(v.path.slice(v.base - 1)) > 0.5, 'uncut, the Vernier reaches the ball past the cushion');
  assert.ok(Math.abs(len(c.path) - len(v.path.slice(0, v.base)) - 0.1) < 1e-9, `cut: to the cushion and 10 cm on (${len(c.path).toFixed(3)} m)`);
  assert.deepStrictEqual([c.ghost, c.first, c.ob, c.stub], [undefined, -1, [], []], 'no ghost, ball or line beyond the cut');
});

test('limit.guide, any table, Aim, cue trick and limit (bounded: seeds): nothing past the first contact is longer than the limit, and a kick out of reach names no ball', () => forAll(400, d => {
  const B = [mk(d.real(0.1, 2.1), d.real(0.1, 1))]; while (B.length < 6) { const b = mk(d.real(0.05, 2.18), d.real(0.05, 1.06)); if (B.every(o => Math.hypot(o.x - b.x, o.y - b.y) > 0.06)) B.push(b); }
  const trick = d.of(['', '', 'vernier', 'banker', 'daybreak']), g = aimGuide(B, { ang: d.real(-3.1, 3.1), speed: d.real(0.5, 4.5), a: d.real(-0.4, 0.4), b: d.real(-0.4, 0.4) }, d.int(1, 10), 6000, CUE, !trick && d.bool(0.3), 1, trick), L = d.real(0.02, 0.6), c = cutGuide(g, L);
  const at = g.path[g.base - 1], run = p => len(p.slice(g.base - 1)), kick = g.ghost && Math.hypot(g.ghost[0] - at[0], g.ghost[1] - at[1]) > 1e-6, near = kick ? run(g.path) : 0;
  assert.deepStrictEqual(c.path.slice(0, g.base), g.path.slice(0, g.base), 'the line to the first contact stays'); assert.ok(Math.abs(run(c.path) - Math.min(L, run(g.path))) < 1e-9, `the cue ball's line: ${run(c.path)} of ${L}`);
  if (near > L) return assert.deepStrictEqual([c.ghost, c.first, c.ob, c.stub], [undefined, -1, [], []], 'a kick out of reach names its ball');
  for (const p of ['ob', 'stub']) assert.ok(near + len(c[p]) <= L + 1e-9 && len(c[p]) <= len(g[p]) + 1e-9, `${p}: ${near + len(c[p])} of ${L}`); assert.deepStrictEqual([c.ghost, c.first], [g.ghost, g.first]);
}));
