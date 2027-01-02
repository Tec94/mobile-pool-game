// Run: npm test. The kinds of play (mode.ts): the kind each set of props is, and the rules, names and exits of each.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { stage } from '../career/stages.ts';
import { LESSONS } from '../learn/lessons.ts';
import { SCENARIOS } from '../scenarios/scenarios.ts';
import { DEFAULTS, RIVAL } from '../settings/settings.ts';
import { canCall, judge, legalFirst, newGame, newRec, setCall } from '../rules/rules.ts';
import { modeOf, onlyEight, setupOf } from './mode.ts';

// Two players' settings that differ in everything a kind may read, so a fact read from the wrong place shows.
const SET = { ...DEFAULTS, names: ['Ann', 'Bo'], game: 9, race: 5, callAll: false, bank: 2, aiGame: 8, aiRace: 3 };
const SET2 = { ...DEFAULTS, names: ['Cy', 'Di'], game: 8, race: 1, callAll: true, bank: 1, aiGame: 9, aiRace: 5 };
const cup = { name: 'Vera', game: 9, race: 3, callAll: true, bank: 1, breaker: 1, live: null }, foe = { ...cup, name: 'Benji', game: 8, race: 1, callAll: false, bank: 0, breaker: 0 };
const match = { stage: stage('garage-1') }, solo = { stage: stage('garage-2') };
const net = (seat, more) => { const now = { setup: { game: 9, race: 3, callAll: true, seed: 5 }, seat, names: ['Host', 'Guest'], async: false, ...more }; return { net: now, now: () => now }; };
const host = net(0), guest = net(1, { setup: { game: 8, race: 1, callAll: false, seed: 5 } }), slow = net(1, { async: true });
const week = { week: '2026-11-30', seed: 5, done: () => {} };

const PASS = { game: 9, race: 5, callAll: false, bank: 2, names: ['Ann', 'Bo'], me: -1, vs: false, breaker: 0 };
const QUICK = { ...PASS, game: 8, race: 3, me: 0, vs: true };
const NO_PAY = { label: 'Leave match', sure: 'Leave: the match ends with no pay. Tap again' };
const SAVED = { leave: { label: 'Save and leave' }, lose: { label: 'Forfeit match', sure: 'Forfeit: a loss, shots still pay. Tap again' } };
const online = (name, sure = `Leave: back in time or ${name} wins. Tap again`) => ({ leave: { label: 'Leave match', sure }, lose: { label: 'Concede match', sure: `Concede: ${name} wins. Tap again` } });
const HOST = { game: 9, race: 3, callAll: true, bank: 0, names: ['Host', 'Guest'], me: 0, vs: false, breaker: 0, exit: 'Online', ...online('Guest') };
const CUP = { game: 9, race: 3, callAll: true, bank: 1, names: ['You', 'Vera'], me: 0, vs: true, breaker: 1, exit: 'Bracket', ...SAVED };

// name: the props of the table screen, what setupOf reads beside the settings, the mode, and its facts.
const ALL = {
  'quick match': [{ ai: 2 }, {}, { kind: 'quick', ai: 2, unrated: false }, { ...QUICK, names: ['You', 'Hustler'], exit: 'Home', leave: NO_PAY }],
  'the Rival': [{ ai: RIVAL }, { rating: 2.449 }, { kind: 'quick', ai: RIVAL, unrated: false }, { ...QUICK, names: ['You', 'Rival 2.4'], exit: 'Home', leave: NO_PAY }],
  'the quick queue\'s AI': [{ ai: 0, unrated: true }, {}, { kind: 'quick', ai: 0, unrated: true }, { ...QUICK, names: ['You', 'Rookie AI'], exit: 'Online', leave: NO_PAY }],
  'pass and play': [{ ai: -1 }, {}, { kind: 'pass' }, { ...PASS, exit: 'Home', leave: NO_PAY }],
  'cup match': [{ tour: cup }, { tour: cup }, { kind: 'cup', tour: cup }, CUP],
  'Career match': [{ career: match }, { tour: foe }, { kind: 'stage', career: match }, { game: 8, race: 1, callAll: false, bank: 0, names: ['You', 'Benji'], me: 0, vs: true, breaker: 0, exit: 'Career', ...SAVED }],
  'Career run': [{ career: solo }, {}, { kind: 'run', career: solo }, { ...PASS, exit: 'Career', leave: { label: 'Leave stage' } }],
  lesson: [{ lesson: 0, fresh: true }, {}, { kind: 'lesson', n: 0, lesson: LESSONS[0], fresh: true }, { ...PASS, exit: 'Learn', leave: { label: 'Leave lesson' } }],
  scenario: [{ scen: SCENARIOS[0] }, {}, { kind: 'scenario', scen: SCENARIOS[0], back: 'Scenarios' }, { ...PASS, exit: 'Scenarios', leave: { label: 'Leave scenario' } }],
  'Daily Table': [{ scen: SCENARIOS[1], back: 'Daily Table' }, {}, { kind: 'scenario', scen: SCENARIOS[1], back: 'Daily Table' }, { ...PASS, exit: 'Daily Table', leave: { label: 'Leave table' } }],
  'weekly table': [{ week }, {}, { kind: 'week', week }, { game: 8, race: 1, callAll: true, bank: 0, names: ['You', 'Weekly table'], me: -1, vs: false, breaker: 0, exit: 'Leaderboards', leave: { label: 'Leave table' } }],
  'Workshop table': [{ sandbox: 0 }, {}, { kind: 'sandbox' }, { ...PASS, race: 1, exit: 'Workshop', leave: { label: 'Leave table' } }],
  'friend match': [{ net: host, again: false }, { live: host.now() }, { kind: 'live', net: host, friend: true, again: false, stakes: undefined }, HOST],
  'queue match, as the guest': [{ net: guest, friend: false }, { live: guest.now() }, { kind: 'live', net: guest, friend: false, again: false, stakes: undefined }, { ...HOST, game: 8, race: 1, callAll: false, me: 1, ...online('Host') }],
  'ranked rematch': [{ net: host, friend: false, again: true }, { live: host.now() }, { kind: 'live', net: host, friend: false, again: true, stakes: undefined }, HOST],
  'friend cup match': [{ net: host, stakes: 1.5 }, { live: host.now() }, { kind: 'live', net: host, friend: true, again: false, stakes: 1.5 }, { ...HOST, exit: 'Bracket' }],
  'turn-by-turn match': [{ net: slow }, { live: slow.now() }, { kind: 'live', net: slow, friend: true, again: false, stakes: undefined }, { ...HOST, me: 1, ...online('Host', 'Leave: back within a day of your turn. Tap again') }],
};
const each = f => { for (const [name, [props, x, mode, facts]] of Object.entries(ALL)) f(name, setupOf(modeOf(props), { set: SET, ...x }), mode, props, x, facts); };

test('the props of each kind of play give its mode, with only what that kind has', () => each((name, _, mode, props) => assert.deepStrictEqual(modeOf(props), mode, name)));

test('each kind has its own rules, names, side, breaker and exits', () => each((name, got, _mode, _props, _x, facts) => assert.deepStrictEqual(got, facts, name)));

test('the player is "You" against the AI and on the weekly table; only pass and play\'s settings name two players', () => each((name, got, { kind }) => {
  if (got.vs || kind === 'week') assert.equal(got.names[0], 'You', name);
  assert.equal(got.names === SET.names, ['pass', 'run', 'lesson', 'scenario', 'sandbox'].includes(kind), name);
}));

test('the player has a side against the AI (0) and in a live match (their seat), and none anywhere else', () => each((name, got, { kind }, _p, x) =>
  assert.equal(got.me, got.vs ? 0 : kind === 'live' ? x.live.seat : -1, name)));

test('the settings change nothing of a live match, a cup or Career match or the weekly table', () => each((name, got, { kind }, props, x) => {
  const same = ['live', 'cup', 'stage', 'week'].includes(kind), other = setupOf(modeOf(props), { set: SET2, ...x });
  if (same) assert.deepStrictEqual(other, got, name); else assert.notDeepStrictEqual(other, got, name);
}));

test('a match restarted from its score breaks by its frames, unless its sheet says who breaks', () => {
  const breaker = (more) => { const tour = { ...cup, ...more }; return setupOf(modeOf({ tour }), { set: SET, tour }).breaker; }, sheet = breaks => ({ sides: [{ race: 1 }, { race: 1 }], breaks });
  const at = (a, b) => ({ live: { score: [a, b], table: null } });
  assert.deepEqual([breaker(at(0, 0)), breaker(at(1, 0)), breaker(at(1, 1)), breaker({ breaker: 0, ...at(0, 1) })], [1, 0, 1, 1]);
  assert.deepEqual([breaker({ ...at(1, 0), sheet: sheet(1) }), breaker({ ...at(1, 1), sheet: sheet(0) }), breaker({ ...at(1, 0), sheet: sheet('alternate') })], [1, 0, 0]);
});

// Every other ball went down on a foul, in a wrong pocket or with no bank, so no group was ever set.
test('the 8 alone on an open table: either player may call it and win (WPA 4.4)', () => {
  for (const bank of [0, 1, 2]) for (const turn of [0, 1]) for (const hand of [false, 'any']) for (const callAll of [false, true]) {
    const open = { ...newGame(8, 0, callAll, bank, 5), phase: 'play', turn, hand, balls: [8], note: 'Foul: scratch.' }, s = onlyEight(open);
    assert(!legalFirst(open, 8), 'rules.ts has every shot there as a foul');
    assert(legalFirst(s, 8) && canCall(s) && s.lit.length === (bank ? 2 : 0), `bank ${bank}: the 8 is the ball to call`);
    assert.deepEqual([s.turn, s.hand, s.note, s.choice], [turn, hand, open.note, null], 'the turn, the ball in hand and the ruling stay');
    const shot = { ...newRec(), first: 8, railAfter: true }, pot = { ...shot, pots: [{ id: 8, pocket: 0 }], cush: s.lit.map(k => [0, k]) };
    const won = judge(setCall(s, 0), pot); assert.deepEqual([won.phase, won.winner], ['over', turn], won.note);
    const miss = judge(s, shot); assert(!miss.foul && miss.turn === 1 - turn && legalFirst(miss, 8), 'a miss passes the turn, and the other player is on the 8 too');
  }
  for (const more of [{ balls: [3, 8] }, { solids: 0 }, { phase: 'break' }, { game: 9 }]) { const s = { ...newGame(8, 0), phase: 'play', balls: [8], ...more }; assert.equal(onlyEight(s), s, 'any other state stays as it is'); }
});

// GameScreen.tsx and useGameLoop.ts are React Native, so their wiring is read, not run: a rule guards a fix only where the screen calls it with the right values.
test('the table screen calls these rules where the fixes were made', () => {
  const read = f => readFileSync(new URL(f, import.meta.url), 'utf8'), screen = read('./GameScreen.tsx'), loop = read('./useGameLoop.ts');
  const once = (src, line, why) => assert.equal(src.split(line).length - 1, 1, why);
  once(screen, "last.current = sh; if (L || sb || aimed.current || shot.get().fine) setGreen(false);", 'how to shoot stays until a stroke the player aimed: the dial, its keys, the wheel and VoiceOver set fine');
  assert.equal(screen.split('aimed.current = true').length, 3, 'and a drag and a tap on the table aim too');
  once(screen, "(green || miss.current === 1) && profile().xp === 0 ? firstShot(asks, !!last.current, table.current.push, free, miss.current === 1 ? AIM_LINE : undefined) : undefined", 'it ends with the first match that pays XP, for a player who never aims');
  once(screen, 'const mode = modeOf({ net, friend, again, stakes, ai, unrated, tour: cup, career, lesson: n, fresh, scen: S, back, week: wk, sandbox });', 'every prop that makes a kind reaches modeOf');
  once(screen, 'const { game, race, callAll, bank: bankRule, names, me, vs, breaker: fresh0, exit, leave, lose } = setupOf(mode, { set, live: net?.now(), tour, rating: level.current });', "the hook's match (a Career match has one, no cup) and the frozen rating reach setupOf");
  once(screen, 'const level = useRef(tour ? tour.level : rival ? profile().rival[set.aiGame].rating : ai + 1)', "the Rival's rating is the one of the game played against the AI");
  once(screen, 'newTable({ ...newGame(game, fresh0, callAll, bankRule,', 'a match restarted from its score breaks as setupOf says (c0c214a)');
  once(screen, 'safe.current = { row: 0, rack: 0 }; newRack(won.current);', 'a run of pots ends with its rack (f03d971)');
  once(screen, 'if (!net && !wk) s = onlyEight(s);', 'the server rules a live match and a weekly visit with rules.ts alone');
  once(screen, 'rules: onlyEight(s.rules),', 'a cup or career match saved by 1.5.0 with the 8 alone is picked up on the 8');
  once(screen, 'closed.current = !isOn(wk.week, Date.now());', 'a visit after its week is not sent (4f527de)');
  once(screen, 'won: m.won, early: m.early,', 'only an early 8 is an early loss (eea7af3)');
  once(screen, 'net ? laid(onScreen(net.now()))', 'a live match starts on the table under the step to play next, not on one with that step on it');
  once(screen, 'net ? [...onScreen(net.now()).score]', 'and with its score');
  once(screen, 'net?.now().won ?? newLedger()', 'a live match the app was killed in pays the shots before too');
  once(screen, 'g = awardLive(net!.code, e.total);', 'a live match is paid by its code, so once');
  once(loop, 'noteShot(won.current, p, fouled(next),', 'the foul is the one of the ruling, read by fouled (bb38346)');
  // The pause card: each key says its own words, and asks again in the words of the same key.
  for (const [line, why] of [
    ['<Act label={leave.label} onPress={onQuit} />', 'a cup or Career match is left with no second tap: it is saved'],
    ['label={sure ? lose!.sure! : lose!.label} onPress={() => { if (!sure) return setSure(true);', 'Forfeit asks in its own words'],
    ["label={sure === 'leave' ? leave.sure! : leave.label} onPress={() => { if (sure !== 'leave') return setSure('leave'); onQuit(); }}", 'a live Leave asks in its own words'],
    ['label={sure === true ? lose!.sure! : lose!.label} disabled={!net.net.up}', 'Concede asks in its own words'],
    ['label={done || sr?.over || (wk && visited(rules)) ? exit : sure && leave.sure || leave.label}', 'a finished table says where the key goes'],
  ]) once(screen, line, why);
});
