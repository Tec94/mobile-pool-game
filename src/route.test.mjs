// Run: npm test. The root's route (src/route.ts): where each table is left to, what the gate is asked, where the paywall
// leads back to and when its answer still lands, a refund on a menu, Android back, and the settings a match gets.
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { locked } from './account/unlock.ts';
import { back, gateBack, onLink, paywall, playing, QUIT, quit, refunded, sellFrom, still, tableSet, whatOf } from './route.ts';
import { DEFAULTS, RIVAL } from './settings/settings.ts';

const eq = assert.deepStrictEqual, home = { at: 'home' };
// One route for each name. MENUS are bare but the paywall.
const TABLES = {
  match: { at: 'match' }, ai: { at: 'ai' }, lesson: { at: 'lesson', lesson: 6 }, scenario: { at: 'scenario', scen: 3 }, daily: { at: 'daily' },
  tourMatch: { at: 'tourMatch', tour: { name: 'Ann' } }, stage: { at: 'stage', career: { stage: { c: 2 } }, tries: 1 }, week: { at: 'week', week: { week: '2026-52', seed: 7 } },
  live: { at: 'live', code: 'AB12CD34', friend: true }, quickAi: { at: 'quickAi', game: 9 }, sandbox: { at: 'sandbox', bench: 0 },
};
const NAMES = ['home', 'settings', 'account', 'signin', 'cues', 'learn', 'workshop', 'scenarios', 'calendar', 'setup', 'pass', 'tour', 'paywall', 'online', 'career', 'shop', 'feedback', 'newsFeedback', 'linked'];
const MENUS = NAMES.map(at => (at === 'paywall' ? { at, back: { at: 'shop' }, what: 'tour' } : { at })), PLAY = Object.values(TABLES), ALL = [...MENUS, ...PLAY];
const each = (rs, f) => Object.fromEntries(rs.map(r => [r.at, f(r)])), menu = at => MENUS.find(r => r.at === at);

test('the fixtures hold every menu of Menus.tsx and every table', () => {
  const type = /export type Screen = ([^;]+);/.exec(readFileSync(new URL('./ui/Menus.tsx', import.meta.url), 'utf8'))[1];
  eq([...type.matchAll(/'(\w+)'/g)].map(m => m[1]).sort(), [...NAMES].sort());
  eq(Object.keys(QUIT).sort(), Object.keys(TABLES).sort());
  eq(ALL.filter(playing), PLAY, 'the tables play, no menu does');
});

test('each table is left to its own menu, never to a table; the weekly table and a friend cup to their board', () => {
  eq(each(PLAY, quit), { match: home, ai: home, lesson: { at: 'learn' }, scenario: { at: 'scenarios' }, daily: { at: 'calendar' }, tourMatch: { at: 'tour' }, stage: { at: 'career' },
    week: { at: 'online', open: 'week' }, live: { at: 'online' }, quickAi: { at: 'online' }, sandbox: { at: 'workshop' } });
  eq(quit({ ...TABLES.live, stakes: 2 }), { at: 'online', open: 'cups' });
  for (const r of PLAY) assert.ok(MENUS.some(m => m.at === quit(r).at), r.at);
});

test('the gate is asked by the tier and game, the lesson, the chapter, Online for its matches, else the screen', () => {
  const own = Object.fromEntries([...NAMES, 'match', 'scenario', 'daily', 'tourMatch', 'week', 'sandbox'].map(k => [k, k]));
  eq(each(ALL, r => whatOf(r, { tier: 5, aiGame: 9 })), { ...own, ai: { tier: 5, game: 9 }, lesson: { lesson: 6 }, stage: { chapter: 2 }, live: 'online', quickAi: 'online' });
});

test('a table opened by a link is left to Home, one of the Shelf to the Workshop, and the link stays in the address only while its table is loading or up', () => {
  const row = { id: 'ABCDEFGH2345', code: 'x', name: [0, 0] }, up = { at: 'sandbox', bench: { ...row, link: true } }, shelf = { at: 'sandbox', bench: row };
  assert.deepStrictEqual([quit(up), quit(shelf), quit({ at: 'sandbox', bench: 'code' })], [menu('home'), menu('workshop'), menu('workshop')]);
  assert.deepStrictEqual([menu('linked'), up, shelf, TABLES.sandbox, menu('home'), menu('workshop')].map(onLink), [true, true, false, false, false, false]);
});
test('the Workshop is free: the gate asks for neither its screen nor its tables', () => { for (const r of [TABLES.sandbox, menu('workshop'), menu('linked')]) assert.strictEqual(locked(whatOf(r, DEFAULTS), false), false); });

test('a locked place leads back to the menu it was tapped on, a lesson to Learn, any other table and the paywall to Home', () => {
  for (const r of MENUS) eq(gateBack(r), r.at === 'paywall' ? home : r, r.at);
  for (const r of PLAY) eq(gateBack(r), r.at === 'lesson' ? { at: 'learn' } : home, r.at);
  for (const r of ALL) { const b = gateBack(r); assert.ok(!playing(b) && b.at !== 'paywall', r.at); }
  eq(gateBack({ at: 'online', open: 'week' }), { at: 'online', open: 'week' }, 'Online keeps the board it is on');
});

test('the paywall names the locked thing; asked for by name it names none and leads back to where it was asked (0a21186)', () => {
  for (const r of ALL) {
    eq(paywall(r, 'tour'), { at: 'paywall', back: gateBack(r), what: 'tour' }, r.at);
    eq(paywall(r), { at: 'paywall', back: r, what: undefined }, r.at);
  }
});

test('a table under a store paywall goes to Home first; the app\'s own paywall is sold from any screen', () => {
  for (const r of ALL) { eq(sellFrom(r, true), playing(r) ? home : r, r.at); assert.strictEqual(sellFrom(r, false), r); }
});

test('a late paywall answer lands only on the screen it was sold from (d739b1c)', () => {
  for (const from of ALL) for (const now of ALL) assert.strictEqual(still(from, now), from === now, `${from.at}, now ${now.at}`);
  assert.ok(still(menu('home'), { at: 'home' }), 'the screen counts, not the object');
  assert.ok(still({ at: 'lesson', lesson: 1 }, { at: 'lesson', lesson: 2 }), 'nor its data: the next lesson is the same screen');
});

test('a refund sends a locked menu home, never a table in play (eb85c5d)', () => {
  for (const full of [true, false]) for (const r of ALL) eq(refunded(r, full), !playing(r) && locked(r.at, full) ? home : r, `${r.at}, full ${full}`);
  eq(MENUS.filter(r => refunded(r, false) !== r).map(r => r.at), ['scenarios', 'calendar', 'pass', 'tour', 'online']);
});

test('Android back takes any menu to Home, and is not taken on Home or at a table (23b94ed)', () => {
  for (const r of ALL) eq(back(r), r.at === 'home' || playing(r) ? null : home, r.at);
});

test('the queue\'s AI match plays the queue\'s game, one rack, every shot called, unrated, and never the Rival (552a63a)', () => {
  const set = { ...DEFAULTS, tier: 4, aiGame: 8, aiRace: 5, callAll: false };
  for (const game of [8, 9]) {
    const r = { at: 'quickAi', game };
    eq(tableSet(r, set, null), { set: { ...set, aiGame: game, aiRace: 1, callAll: true }, ai: 4, unrated: true });
    eq(tableSet(r, { ...set, tier: RIVAL }, null).ai, 2);
  }
});

test('a quick match plays the saved setup, or a fresh player\'s first match over it; pass and play has no AI', () => {
  const set = { ...DEFAULTS, tier: RIVAL, aiGame: 9, aiRace: 3 }, intro = { tier: 0, aiGame: 8, aiRace: 1, callAll: false };
  eq(tableSet(TABLES.ai, set, null), { set, ai: RIVAL });
  eq(tableSet(TABLES.ai, set, intro), { set: { ...set, ...intro }, ai: 0 }, 'tier 0 is a tier, not a missing one');
  eq(tableSet(TABLES.match, set, null), { set, ai: -1 });
});

// App.tsx is React Native, so its wiring is read, not run: the rules above guard a fix only where the root calls them.
test('the root calls these rules where the fixes were made', () => {
  const app = readFileSync(new URL('../App.tsx', import.meta.url), 'utf8');
  assert.ok(app.includes("history.replaceState(history.state, '', dropCode(location.href));"), 'a used friend code leaves the address (2e8bdc4)');
  assert.ok(app.includes("goTo({ at: 'quickAi', game })"), "the queue's game goes to its AI match (552a63a)");
  eq(app.split('{...tableSet(route, set, intro)}').length - 1, 2, 'a quick match and the queue\'s AI match get their settings from tableSet');
  assert.ok(app.includes('useEffect(() => { if (!table && !tabOld()) bossCues(); }, [table]);'), "each menu, the launch's too, gives the cue of a beaten boss whose reward screen never opened");
});
test('Home shows a gift, but not in the App Clip, and not over a save that cannot take it or from a late answer', () => {
  const home = readFileSync(new URL('./ui/screens/Home.tsx', import.meta.url), 'utf8');
  assert.ok(home.includes('else if (!CLIP) return gifts(); }, []);'));
  assert.ok(home.includes('if (!b || !here || up || profileDamaged() || stash().wait || tabOld()) return;'));
  assert.ok(home.includes('cover(<GiftCard gift={b} done={() => {') && home.includes('const paid = claim(b)'));
});
