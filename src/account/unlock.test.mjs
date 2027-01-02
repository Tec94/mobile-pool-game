// Run: npm test. The unlock (src/account/unlock.ts): the free slice's gate and every money rule, with RevenueCat faked.
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { FIRST_FREE_BUILD, FREE_LESSONS, freeMatch, fullOf, grandfathered, locked, passEnd, unlocker, WEEK } from './unlock.ts';
import { KEYS } from './keys.ts';
import { RIVAL } from '../settings/settings.ts';
const eq = (a, b, msg) => assert.deepStrictEqual(a, b, msg);
const ID = 'A'.repeat(26), ID2 = 'B'.repeat(26);
const info = (on, original = '7') => ({ entitlements: { active: on ? { full: {} } : {} }, originalApplicationVersion: original });

// A device: the account, RevenueCat's answers (a function throws or answers late), and every call it got.
function device({ key = 'k', ios = false, store = true, played = false, acc = {}, sdk = {}, clock } = {}) {
  const calls = [], s = { a: { v: 1, id: ID, full: false, rev: 0, dirty: true, sync: false, ...acc }, pushes: 0, told: [], listener: null };
  const call = (n, def) => async (...a) => { calls.push([n, ...a]); const r = n in sdk ? sdk[n] : def; return typeof r === 'function' ? r(...a) : r; };
  const u = unlocker({
    key, ios, store, acc: () => s.a, now: () => clock?.t ?? Date.now(), keep: a => (s.nokeep ? false : ((s.a = a), true)), push: () => { s.pushes++; }, played: () => played,
    sdk: {
      configure: (k, id) => { calls.push(['configure', k, id]); if (sdk.configure) sdk.configure(); }, listen: f => { s.listener = f; },
      info: call('info', info(false)), sync: call('sync', undefined), logIn: call('logIn', info(false)), restore: call('restore', info(false)),
      offer: call('offer', { price: '1,99 €', pkg: 'lifetime' }), buy: call('buy', info(true)), fresh: call('fresh', info(true)),
    },
  });
  u.onChange(f => s.told.push(f));
  return { u, s, calls };
}
const fail = () => { throw Object.assign(new Error('offline'), { code: '10' }); };

test('the free slice: 8-ball against Rookie and Regular, five lessons; everything else, Online too, locked until the unlock', () => {
  for (const open of ['home', 'setup', 'learn', 'cues', 'settings', 'account', { tier: 0, game: 8 }, { tier: 1, game: 8 }, { lesson: 0 }, { lesson: FREE_LESSONS - 1 }])
    eq(locked(open, false), false, JSON.stringify(open));
  const shut = ['pass', 'match', 'scenarios', 'scenario', 'calendar', 'daily', 'tour', 'tourMatch', 'online', 'week', { game: 9 }, { tier: 0, game: 9 }, { lesson: FREE_LESSONS }, { lesson: 30 },
    ...[2, 3, 4, 5, 6, RIVAL].map(tier => ({ tier, game: 8 }))]; // Hustler up to the Master (6), and the Rival
  for (const w of shut) { eq(locked(w, false), true, JSON.stringify(w)); eq(locked(w, true), false, `${JSON.stringify(w)} with the unlock`); }
});

test('Career in the free slice: the screen and chapter 1 are open, chapters 2 to 6 need the unlock', () => {
  for (const open of ['career', 'stage', { chapter: 0 }]) eq(locked(open, false), false, JSON.stringify(open));
  for (const chapter of [1, 2, 3, 4, 5]) { eq(locked({ chapter }, false), true, `chapter ${chapter + 1}`); eq(locked({ chapter }, true), false, `chapter ${chapter + 1} with the unlock`); }
  eq(locked({ chapter: 9 }, false), true, 'a chapter that is not there is not free');
});

test('a saved locked opponent or 9-ball falls back to Rookie and 8-ball, and only without the unlock', () => {
  const s = { tier: 5, aiGame: 9, aiRace: 3 };
  eq(freeMatch(s, false), { tier: 0, aiGame: 8, aiRace: 3 });
  eq(freeMatch({ ...s, tier: RIVAL, aiGame: 8 }, false).tier, 0, 'the Rival too');
  eq(freeMatch({ ...s, tier: 1 }, false), { tier: 1, aiGame: 8, aiRace: 3 }, 'Regular stays');
  const ok = { tier: 1, aiGame: 8 }; assert.equal(freeMatch(ok, false), ok, 'nothing locked: the same object, so no save');
  assert.equal(freeMatch(s, true), s);
});

test('an empty key: purchases off, the whole game open, RevenueCat never called', async () => {
  const d = device({ key: '' });
  await d.u.start(); await d.u.adopted(ID2);
  eq([d.u.full(), await d.u.offer(), d.calls], [true, null, []]);
  eq(KEYS.ios === '' || FIRST_FREE_BUILD > 0, true, 'the iOS key is set: set FIRST_FREE_BUILD too, or no buyer of the paid app keeps it');
});

test('an empty key on the web: the free slice stays locked and nothing sells, as the site is public', async () => {
  const d = device({ key: '', store: false });
  await d.u.start(); await d.u.adopted(ID2);
  eq([d.u.full(), d.u.sells, await d.u.offer(), await d.u.restore(), d.calls], [false, false, null, 'none', []], 'Restore finds nothing and never calls the SDK, which is not in the bundle');
  eq(locked('daily', d.u.full()), true);
  const edited = device({ key: '', store: false, acc: { full: true } }); // account.json edited in localStorage
  eq(edited.u.full(), false, 'no key on the web: the cached unlock counts for nothing');
});

test('offline: the cached unlock holds; RevenueCat answering moves it', async () => {
  const off = device({ acc: { full: true }, sdk: { info: fail } });
  await off.u.start(); eq([off.u.full(), off.s.a.full], [true, true], 'no answer: the cache');
  const none = device({ sdk: { info: fail } }); await none.u.start(); eq(none.u.full(), false);
  const boom = device({ acc: { full: true }, sdk: { configure: fail } }); await boom.u.start(); eq(boom.u.full(), true, 'configure throws: still the cache');
  const on = device({ sdk: { info: info(true) } });
  await on.u.start(); eq([on.u.full(), on.s.a.full, on.s.told, on.calls[0]], [true, true, [true], ['configure', 'k', ID]], 'configured with the account id; cached');
});

test('the listener sets and clears full: a refund locks again', async () => {
  const d = device(); await d.u.start();
  d.s.listener(info(true)); eq([d.u.full(), d.s.a.full], [true, true]);
  d.s.listener(info(false)); eq([d.u.full(), d.s.a.full, d.s.told], [false, false, [true, false]], 'refund: cleared, cache too');
  const unsaved = device(); await unsaved.u.start(); unsaved.s.nokeep = true;
  unsaved.s.listener(info(true)); eq([unsaved.u.full(), unsaved.s.a.full], [true, false], 'the cache save failed: memory still holds the purchase');
});

test('iOS grandfather: a whole build below FIRST_FREE_BUILD keeps everything; null and the sandbox "1.0" do not', () => {
  eq([grandfathered(null, 120), grandfathered('1.0', 120), grandfathered('119', 120), grandfathered('120', 120), grandfathered('', 120), grandfathered('x', 120), grandfathered('5a', 120)], [false, false, true, false, false, false, false]);
  eq(grandfathered('1', 0), false, 'not cut yet: nobody');
  eq([fullOf(info(false, '5'), true, 120), fullOf(info(false, '5'), false, 120), fullOf(info(false, null), true, 120), fullOf(info(true, null), false, 120)], [true, false, false, true], 'iOS only; the entitlement anywhere');
});

test('iOS: the receipt is synced once, and account.json remembers it after RevenueCat answered', async () => {
  const d = device({ ios: true, sdk: { info: info(false, null) } });
  await d.u.start(); eq([d.calls.map(c => c[0]), d.s.a.synced], [['configure', 'info', 'sync', 'info'], true]);
  const next = device({ ios: true, acc: d.s.a }); await next.u.start(); eq(next.calls.map(c => c[0]), ['configure', 'info'], 'the next launch: never again');
  const andr = device({ sdk: { info: info(false, null) } }); await andr.u.start(); eq([andr.calls.map(c => c[0]), andr.s.a.synced], [['configure', 'info'], undefined], 'Android: no sync');
  const down = device({ ios: true, acc: { full: true }, sdk: { info: info(false, null), sync: fail } });
  await down.u.start(); eq([down.calls.map(c => c[0]), down.s.a.synced], [['configure', 'info', 'sync'], undefined], 'a failed sync: tried at the next launch');
  let n = 0; const mute = device({ ios: true, sdk: { info: () => { if (n++) fail(); return info(false); } } });
  await mute.u.start(); eq(mute.s.a.synced, undefined, 'synced but no answer after it: tried again');
  await d.u.start(); eq(d.calls.length, 4, 'once a launch');
});

test('iOS: a device with a save from before the key waits for RevenueCat after the receipt sync; a fresh install does not', async () => {
  const off = device({ ios: true, played: true, sdk: { info: fail } }), s = { tier: 5, aiGame: 9 };
  await off.u.start(); eq([off.u.full(), freeMatch(s, off.u.full()), off.s.a.old], [true, s, true], 'XP > 0, offline: open, the saved setup kept, decided');
  const fresh = device({ ios: true, sdk: { info: fail } });
  await fresh.u.start(); eq([fresh.u.full(), fresh.s.a.old], [false, false], 'a fresh install offline: locked, decided');
  const kept = device({ ios: true, played: true, acc: { old: false }, sdk: { info: fail } }); eq(kept.u.full(), false, 'decided once: XP earned later does not open it');
  eq(device({ played: true, sdk: { info: fail } }).u.full(), false, 'Android: never waits');
  const d = device({ ios: true, played: true, sdk: { info: info(false, null) } });
  d.u.start(); eq(d.u.full(), true, 'asking');
  await new Promise(r => setTimeout(r, 0)); eq([d.u.full(), d.s.told], [false, [false]], 'answered: the free slice');
  const later = device({ ios: true, played: true, acc: { synced: true, old: true }, sdk: { info: fail } }); await later.u.start(); eq(later.u.full(), false, 'answered before: the cache');
});

test('buying: done unlocks and turns sync on with a push; cancel is silent; owned and fail change nothing', async () => {
  const d = device(); await d.u.start();
  const o = await d.u.offer(); eq(o, { price: '1,99 €', pkg: 'lifetime' }, "the store's price string");
  eq([await d.u.buy(o), d.u.full(), d.s.a.full, d.s.a.sync, d.s.pushes], ['done', true, true, true, 1]);
  for (const [code, want] of [['1', 'cancel'], ['6', 'owned'], ['20', 'pending'], ['10', 'fail']]) {
    const e = device({ sdk: { buy: () => { throw { code }; } } }); await e.u.start();
    eq([await e.u.buy(o), e.u.full(), e.s.a.full, e.s.a.sync, e.s.pushes], [want, false, false, false, 0], code);
  }
  const odd = device({ sdk: { buy: info(false) } });
  eq([await odd.u.buy(o), odd.u.full(), odd.s.a.sync], ['charged', false, true], 'paid but no entitlement in the answer: charged, the sync on');
  const wait = device({ sdk: { buy: () => { throw { code: '20' }; } } }); await wait.u.start(); await wait.u.buy(o);
  wait.s.listener(info(true)); eq([wait.u.full(), wait.s.told], [true, [true]], 'pending: the listener unlocks when the payment completes');
  eq([await device({ sdk: { offer: fail } }).u.offer(), await device({ sdk: { offer: null } }).u.offer()], ['offline', null], 'the store did not answer, or has no offer');
});

test('restore: done unlocks here, none when there is nothing, fail when offline', async () => {
  eq(await device({ sdk: { restore: info(true) } }).u.restore(), 'done');
  eq(await device().u.restore(), 'none');
  const off = device({ acc: { full: true }, sdk: { restore: fail, info: fail } }); eq([await off.u.restore(), off.u.full()], ['fail', true]);
});

test('a gift code granted: RevenueCat is asked afresh; with no answer, or one from before the grant, the server\'s word unlocks', async () => {
  const d = device(); await d.u.start();
  await d.u.gifted();
  eq([d.u.full(), d.s.a.full, d.s.told, d.calls.at(-1)], [true, true, [true], ['fresh']]);
  const off = device({ sdk: { fresh: fail } }); await off.u.start(); await off.u.gifted();
  eq([off.u.full(), off.s.a.full], [true, true], 'no answer (a re-signed build): unlocked, cached');
  const stale = device({ sdk: { fresh: info(false) } }); await stale.u.start(); await stale.u.gifted();
  eq(stale.u.full(), true, 'an answer from before the grant');
  const none = device({ key: '', store: false }); await none.u.gifted();
  eq([none.u.full(), none.calls], [false, []], 'nothing sells here (no key on the web): nothing to unlock');
});

test('iOS takes no gift code (App Review 3.1.1: the unlock is sold by In-App Purchase only); Android and the web do', () => {
  eq([device({ ios: true }).u.gifts, device().u.gifts, device({ store: false }).u.gifts], [false, true, true], 'iOS, Android, the web');
  eq(device({ key: '', store: false }).u.gifts, false, 'nothing sells here: no gift to unlock');
});

test('an adopted id: RevenueCat logs in to it; a store buyer whose new id lacks the unlock restores', async () => {
  const d = device({ acc: { full: true }, sdk: { info: info(true) } }); await d.u.start(); // bought on this id
  d.s.a = { ...d.s.a, id: ID2 }; await d.u.adopted(ID2);
  eq(d.calls.filter(c => c[0] !== 'info').map(c => c[0] === 'logIn' ? c.join(' ') : c[0]), ['configure', `logIn ${ID2}`, 'restore']);
  // Started at launch, its first answer not in yet: the calls after that.
  const up = ({ sdk = {}, ...o } = {}) => { const d = device({ ...o, sdk: { info: () => new Promise(() => {}), ...sdk } }); d.u.start(); d.calls.length = 0; return d; };
  const has = up({ sdk: { logIn: info(true) } }); await has.u.adopted(ID2); eq([has.u.full(), has.calls.map(c => c[0])], [true, ['logIn']], 'the id has it: no restore');
  const web = up({ store: false, acc: { full: true } }); await web.u.adopted(ID2); eq(web.calls.map(c => c[0]), ['logIn'], 'the web sells by id: nothing to restore');
  const off = up({ acc: { full: true }, sdk: { logIn: fail } }); await off.u.adopted(ID2); eq(off.u.full(), true, 'offline: the cache');
  const wait = up({ ios: true, played: true, sdk: { logIn: info(false, String(FIRST_FREE_BUILD)) } }); eq(wait.u.full(), true); await wait.u.adopted(ID2); eq(wait.calls.map(c => c[0]), ['logIn'], 'open only while iOS waits: nothing bought, nothing to restore');
});

// App.tsx is React Native, so its wiring is read, not run.
test('App: every locked way in asks the gate, and pay already owed is not gated', () => {
  const app = readFileSync(new URL('../../App.tsx', import.meta.url), 'utf8');
  // The route moves only here. A place (a lesson, a scenario, a table, a match) opens inside the gate's own then; the rest
  // may skip the gate, as each leads to a menu, the paywall or the screen the paywall was opened from.
  const moves = {
    'goTo: any route, inside the gate': 'const goTo = (r: Route) => open(whatOf(r, set), () => setRoute(r));',
    'the daily table, inside the gate': "const playDay = (k: string) => open('daily', () => { setDay(k); setRoute({ at: 'daily' }); });",
    'a cup match, inside the gate': "playTour={() => open(whatOf({ at: 'tourMatch' }, set), () => { const tour = tourMatch(); if (tour) setRoute({ at: 'tourMatch', tour }); })}",
    'a stage, inside the gate (its lines are indented in the then)': /if \(st && payable\(stash\(\)\)\) open\(whatOf\(\{ at: 'stage', career: \{ stage: st \} \}, set\), \(\) => \{\n(?: {4}(?![^\n]*setRoute)[^\n]*\n)*? {4}setRoute\(\{ at: 'stage', /,
    'the sale: a table under a store paywall goes home': 'const from = sellFrom(route, native);\n    if (from !== route) { setRoute(from); at.current = from; }',
    "the sale: the app's own paywall": "if (w !== 'own') leave(w === 'bought'); else setRoute(gate.current.to);",
    'leave: closing the paywall, and only a buy goes on': 'const leave = (bought: boolean) => { setRoute(gate.current.to.back); if (bought) gate.current.then(); };',
    'a refund sends a locked menu home': 'const to = refunded(route, full); if (to !== route) setRoute(to);',
  };
  let rest = app;
  for (const [name, code] of Object.entries(moves)) { const cut = rest.replace(code, ''); assert.notEqual(cut, rest, `gone or changed: ${name}`); rest = cut; }
  eq(rest.split('\n').filter(l => l.includes('setRoute')).map(l => l.replace(/\[route, setRoute\] = useState<Route>/, '')).filter(l => l.includes('setRoute')), [], 'a move outside the gate');
  for (const l of app.split('\n').filter(l => l.includes('setDay(') && !l.includes('useState'))) assert.match(l, /open\(/, `setDay outside the gate: ${l.trim()}`);
  // Where closing the paywall leads, and what a buy goes on to, is set only here; the soft paywall is asked from two places.
  const gates = [
    "gate.current = { to: { at: 'paywall', back, what: 'won' }, then: () => {} }; wallUp('won');",
    'gate.current = { to: paywall(route, what), then };',
    "gate.current = { to: paywall(route), then: () => {} }; return wallUp('tap');",
    "gate.current = { to: paywall({ at: 'sandbox', bench: own }), then: () => {} }; wallUp('tap');",
    "gate.current = { to: { at: 'paywall', back: { at: 'home' } }, then: () => {} }; wallUp('won');",
  ];
  let left = app;
  for (const g of gates) { const cut = left.replace(g, ''); assert.notEqual(cut, left, `gone or changed: ${g}`); left = cut; }
  eq(left.split('\n').filter(l => l.includes('gate.current = ')), [], 'the gate set somewhere else');
  eq(rest.split('\n').filter(l => l.includes('gate.current.')), [], 'the gate read or changed outside the sale and leave');
  // The paywall names what its own route holds (c24ba6d): the result's key, whose gate above has no what, names nothing left from an older sale.
  assert.ok(app.includes("what={route.at === 'paywall' ? route.what : undefined}") && readFileSync(new URL('../ui/screens/Paywall.tsx', import.meta.url), 'utf8').includes('useState(() => named(what))'), 'the paywall is named by its route');
  eq(app.match(/soft\(\{[^)]*\)/g), ["soft({ at: 'ai' })", "soft({ at: 'home' })"], 'the soft paywall leads back to the rematch or to Home');
  assert.ok(app.includes("useState<Route>(() => CLIP || intro ? { at: 'ai' } : shelfLink ? { at: 'linked' } : checkoutLink.state === 'open' && !full ? (checkoutLink.state = 'buy', { at: 'paywall', back: { at: 'home' } }) : left ? { at: 'live', ...left } : { at: 'home' })"), 'the app starts on Home, the free first match, the table of a Shelf link (free), the paywall or the live match it was killed in');
  assert.ok(app.includes("const [left] = useState(() => (CLIP || locked('online', full) ? null : liveLeft()));"), 'and in that match only with the unlock');
  const opener = "const opener = useRef(!began && Platform.OS !== 'web' && !CLIP && firstRun() && !profileDamaged());", starts = "if (opener.current) { opener.current = false; if (route.at === 'home') playStage('garage-1'); }";
  assert.ok(app.includes(opener) && app.indexOf(opener) < app.indexOf('began = true'), 'a fresh phone opens on Career stage 1: once a launch, never on the web, in the App Clip or over a damaged save');
  assert.ok(app.includes(starts) && app.indexOf(starts) < app.indexOf('<StatusBar'), 'the stage opens while Root renders, so no menu is drawn or turns the screen first');
  assert.ok(readFileSync(new URL('../game/GameScreen.tsx', import.meta.url), 'utf8').includes('useEffect(() => { if (tour && !saved0) snap(); }, []);'), 'the table saves its try as it opens, which ends firstRun (progress.test.mjs): without it every launch opens the stage until the first shot');
  assert.ok(app.includes('Linking.getInitialURL().then(take, () => {})') && app.includes('if (link.code && !playing(route))'), 'a friend link that opened the app waits for that table: the code opens Friends at the next visit to Online');
  assert.ok(app.includes('wall={open} leave={leave}'), 'the menus get the gate itself');
  assert.match(app, /const open = [^]*?if \(!locked\(what, now\)\) return then\(\);\n[^]*?wallUp\('tap'\);/, 'the gate: a locked place opens the paywall instead');
  assert.match(app, /const go = \(to[^\n]*return wallUp\('tap'\); \} goTo\(\{ at: to \}\); \};/, 'go asks the gate');
  assert.match(app, /const startRun = [^]*?let ok = false;\s*open\('tour', \(\) => \{ ok = newCup\([^\n]*\n\s*return ok;/, 'a new cup asks the gate, and only opening the paywall starts nothing');
  assert.match(app, /useEffect\(\(\) => \{ if \(run\) payOut\(run\); \}, \[\]\)/, 'a crashed run is paid at launch, unlocked or not');
});

test('the web game opens Rookie to Pro; Legend, the Master and the Rival stay locked', () => {
  globalThis.document = {};
  try {
    for (const tier of [0, 1, 2, 3, 4]) eq(locked({ tier, game: 8 }, false), false, `tier ${tier}`);
    for (const tier of [5, 6, RIVAL]) eq(locked({ tier, game: 8 }, false), true, `tier ${tier}`);
    eq(locked({ game: 9 }, false), true, '9-ball stays locked');
  } finally { delete globalThis.document; }
});

// The week pass (Jack 2026-12-12): $0.99 for 7 days, a one-time purchase the stores cannot time, so the app ends it.
const T = Date.UTC(2026, 11, 12), DAY = 864e5, iso = t => new Date(t).toISOString();
const bought = (...ts) => ts.map(t => ({ productIdentifier: 'week_pass', purchaseDate: iso(t) }));
const withPass = (ts, at = T, on = false) => ({ ...info(on), nonSubscriptionTransactions: bought(...ts), requestDate: iso(at) });

test('a week pass ends 7 days after it was bought; a pass bought while one runs adds its 7 days to the end', () => {
  eq(passEnd(info(false)), 0, 'none bought');
  eq(passEnd(withPass([T])), T + WEEK);
  eq(passEnd(withPass([T + 2 * DAY, T])), T + 2 * WEEK, 'bought again on day 2: no paid day lost, in any order');
  eq(passEnd(withPass([T, T + 10 * DAY])), T + 10 * DAY + WEEK, 'bought again after the first ended: 7 days from then');
  eq(passEnd({ ...info(false), nonSubscriptionTransactions: [{ productIdentifier: 'full_unlock', purchaseDate: iso(T) }, { productIdentifier: 'week_pass', purchaseDate: 'x' }] }), 0, 'other products and bad dates do not count');
  eq(passEnd({ ...info(false), nonSubscriptionTransactions: [{ productIdentifier: 'week_pass:buy', purchaseDate: iso(T) }] }), T + WEEK, 'a Play id with its purchase option counts');
});

test('the week pass opens the whole game until it ends, then locks again; the unlock itself is never cached for it', async () => {
  const clock = { t: T + DAY }, d = device({ clock, sdk: { fresh: withPass([T + DAY], T + DAY) } });
  await d.u.start(); eq(d.u.full(), false);
  await d.u.refresh(); // RevenueCat's week pass screen sold it (walls.ts)
  eq([d.s.a.sync, d.s.pushes], [true, 1], 'a sale on RevenueCat’s screen turns sync on and pushes, as a Buy does');
  await d.u.refresh(); eq(d.s.pushes, 1, 'an answer that changes nothing pushes nothing');
  eq([d.u.full(), d.s.a.full, d.s.a.pass, d.u.pass()], [true, false, T + DAY + WEEK, { on: true, days: 7 }], 'open, the end kept apart from the unlock');
  clock.t = T + 7 * DAY + 1; eq(d.u.pass(), { on: true, days: 1 }, 'the last day says 1');
  clock.t = T + DAY + WEEK; d.u.tick();
  eq([d.u.full(), d.u.pass(), d.s.told.at(-1)], [false, { on: false, days: 0 }, false], 'ended: locked, and the app is told at the next check');
});

test('the week pass clock: a launch offline keeps it; a clock set back never stretches it; a refund ends it', async () => {
  const offline = device({ clock: { t: T + 3 * DAY }, acc: { pass: T + WEEK, seen: T }, sdk: { info: fail } });
  await offline.u.start(); eq(offline.u.full(), true, 'offline in the week: still open');
  const back = device({ clock: { t: T + DAY }, sdk: { info: withPass([T], T + 8 * DAY) } });
  await back.u.start(); eq(back.u.full(), false, 'the server said day 8: a device clock on day 1 does not reopen it');
  eq(back.s.a.seen, T + 8 * DAY, 'and the server time is kept for an offline launch');
  const refund = device({ clock: { t: T + DAY }, acc: { pass: T + WEEK }, sdk: { info: info(false) } });
  await refund.u.start(); eq([refund.u.full(), refund.s.a.pass, refund.u.pass()], [false, undefined, null], 'RevenueCat has no pass any more: locked, end dropped');
});

test('the week pass and the unlock: the unlock wins, a restore brings the pass back, a buyer of the unlock has no pass to show', async () => {
  const both = device({ clock: { t: T + DAY }, sdk: { info: withPass([T], T + DAY, true) } });
  await both.u.start(); eq([both.u.full(), both.u.pass()], [true, null]);
  const r = device({ clock: { t: T + DAY }, sdk: { restore: withPass([T], T + DAY) } });
  await r.u.start(); eq([await r.u.restore(), r.u.full()], ['pass', true], 'a restored pass in its week: the pass, not the unlock');
  const web = device({ key: '', store: false, clock: { t: T + DAY }, acc: { pass: T + WEEK } });
  eq(web.u.full(), false, 'no key: an edited pass end opens nothing');
});

test('offers by placement: the paywall asks RevenueCat for a placement by name, never an offering id', async () => {
  const d = device();
  await d.u.offer('upgrade'); await d.u.offer();
  eq(d.calls.filter(c => c[0] === 'offer'), [['offer', 'upgrade'], ['offer', undefined]]);
});

test('RevenueCat starts at the first call that needs it (the web starts it at the first shot): configured first, once', async () => {
  for (const [what, run] of [['offer', u => u.offer()], ['buy', u => u.buy({ price: '$4.99', pkg: 'lifetime' })], ['restore', u => u.restore()], ['adopted', u => u.adopted(ID2)], ['gifted', u => u.gifted()]]) {
    const d = device();
    eq(d.calls.length, 0, `${what}: nothing before`);
    await run(d.u); await d.u.start();
    eq([d.calls[0], d.calls.filter(c => c[0] === 'configure').length], [['configure', 'k', ID], 1], what);
  }
  const none = device({ key: '' }); await none.u.offer(); await none.u.restore(); eq(none.calls, [], 'no key: never');
});

test('a gift code before the first shot: an answer from before the grant never locks it again', async () => {
  let n = 0; const d = device({ sdk: { info: () => new Promise(r => setTimeout(() => r(info(false)), n++ ? 0 : 5)), fresh: info(false) } });
  await d.u.gifted(); await new Promise(r => setTimeout(r, 10));
  eq([d.u.full(), d.s.a.full], [true, true]);
  const shot = device({ sdk: { info: () => new Promise(r => setTimeout(() => r(info(false)), 5)), fresh: info(false) } });
  shot.u.start(); await shot.u.gifted(); await new Promise(r => setTimeout(r, 10)); // the first shot's answer still on its way
  eq(shot.u.full(), true, 'started before the gift, answered after it');
});

test('the web starts RevenueCat at the first shot, not at launch (App.tsx, GameScreen fire)', () => {
  const app = readFileSync(new URL('../../App.tsx', import.meta.url), 'utf8'), game = readFileSync(new URL('../game/GameScreen.tsx', import.meta.url), 'utf8');
  assert.match(app, /if \(Platform\.OS !== 'web'\) unlock\.start\(\)/);
  assert.match(game, /const fire = [^]*?setTimeout\(unlock\.start\)/);
});
