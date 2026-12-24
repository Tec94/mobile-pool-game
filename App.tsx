// The root: the menus (src/ui/Menus.tsx), or a table (src/game/GameScreen.tsx): a match, a lesson or a scenario.
// Root routes by state (screen) and keeps what outlives a table: the settings, the saves and their pay.
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AppState, BackHandler, Linking, Platform } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as ScreenOrientation from 'expo-screen-orientation';
import { initialWindowMetrics, SafeAreaProvider } from 'react-native-safe-area-context';
import { LESSON_PAY, LESSONS, PENCIL_AT } from './src/learn/lessons';
import { loadDone, saveDone } from './src/learn/save';
import { rng } from './src/ai/shot-ai';
import { type Pay } from './src/progress/pay';
import { medalOf, newRun, type Opts, type Run } from './src/tournament/bracket';
import { loadRun, saveRun } from './src/tournament/save';
import { tourMatch as tm } from './src/tournament/match';
import { award, careerDone, careerLive, cueDrop, damagedSaves, firstRun, keep, matchLeft, moveChalk, payRun, profile, profileDamaged, resetProfile, stash, unlockCue } from './src/progress';
import { followUp, leftRun, payable, picked, wallOf } from './src/career/progress';
import { stage as careerStage } from './src/career/stages';
import { starter } from './src/progress/profile';
import { dailyPay, lessonsPay, starsPay } from './src/progress/income';
import { lostLine, payFirst, payOnce, startAgain } from './src/saves';
import { clear, clearFeats, isOpen, SCENARIOS, type Scenario, starsFor, totalStars } from './src/scenarios/scenarios';
import { armChalk, chalkResult, dailyClear, dailyPick, dayKey, grantChalk, resumeDay, streak } from './src/daily/daily';
import { loadDaily, saveDaily } from './src/daily/save';
import { loadStars, saveStars } from './src/scenarios/save';
import { type CueId } from './src/progress/cues';
import { loadSettings, saveSettings } from './src/settings/save';
import * as sound from './src/sound/play';
import { RIVAL, type Settings } from './src/settings/settings';
import { useFontsReady } from './src/ui/fonts';
import { Menus, type Screen } from './src/ui/Menus';
import { newsAtBoot } from './src/ui/NewsCard';
import { Oops } from './src/ui/Oops';
import type { Tab } from './src/ui/TabNav';
import { checkoutLink, gated } from './src/ui/screens/Paywall';
import { softWall } from './src/ui/screens/gate';
import { CLIP, CLIP_TIER } from './src/clip';
import { atMenu, cloud, native, sell, tabOld, unlock } from './src/account/device';
import type { Kind } from './src/account/walls';
import { funnel } from './src/account/funnel';
import { rated } from './src/account/review';
import { codeOf } from './src/online/friends';
import { scoreCall, sendClears } from './src/online/device';
import type { Week } from './src/online/protocol';
import { type Shot } from './src/physics/engine';
import { freeMatch, locked, type What } from './src/account/unlock';
import { type Clear, Game, type TourMatch } from './src/game/GameScreen';
import type { CareerMatch } from './src/game/useCareerMatch';
import { Live } from './src/ui/screens/Live';

export default function App() {
  // The cloud save (src/account/sync.ts) pulls at launch and when the app comes back. Files it wrote remount Root, so
  // every useState below reads them again.
  // The unlock (src/account/unlock.ts) checks RevenueCat at launch and follows its updates (a purchase, a refund).
  const [pulls, setPulls] = useState(0), [full, setFull] = useState(unlock.full);
  useEffect(() => {
    cloud.onPulled(() => setPulls(n => n + 1)); cloud.wake(); sendClears(); // the board clears a lost connection put off
    // The web starts RevenueCat at the player's first shot (GameScreen's fire) or at the paywall, not here: a link
    // scanner or a visitor who leaves before playing is never one of its customers. The cached unlock holds until then.
    unlock.onChange(setFull); if (Platform.OS !== 'web') unlock.start();
    const sub = AppState.addEventListener('change', a => { if (a === 'active') cloud.wake(); });
    return () => sub.remove();
  }, []);
  const ready = useFontsReady();
  useLayoutEffect(() => { if (ready) funnel('load'); }, [ready]); // a layout effect: before the first match's (a passive one)
  if (!ready) return null;
  return <SafeAreaProvider initialMetrics={initialWindowMetrics}><Oops><Root key={pulls} full={full} /></Oops></SafeAreaProvider>;
}

const LOCKS = [ScreenOrientation.OrientationLock.DEFAULT, ScreenOrientation.OrientationLock.PORTRAIT_UP, ScreenOrientation.OrientationLock.LANDSCAPE];
const PLAY = ['match', 'ai', 'lesson', 'scenario', 'daily', 'tourMatch', 'live', 'week', 'quickAi', 'stage'] as const; // the screens that are a table, not a menu
const MENU_LOCKS = [ScreenOrientation.OrientationLock.LANDSCAPE, ScreenOrientation.OrientationLock.PORTRAIT_UP];

// The code of a runout.win/f/<code> link that opened the app (the web's /play/?f=<code>), until the Friends screen has it.
// Outside Root, which a cloud pull mounts again: the launch link is read once, and a code not yet taken survives.
const link = { code: '', read: false };
// A fresh web player's first match (Root): Rookie, 8-ball, one rack. Once a page load, for the same reason as link.
const FIRST = { tier: 0, aiGame: 8, aiRace: 1 } as const;
let began = false;

// QA only (a dev build, or the web build of scripts/qa-web.sh; never a release): ?loot=kit shows every loot mark instead.
const lootKit = (__DEV__ || process.env.EXPO_PUBLIC_QA === '1') && Platform.OS === 'web' && new URLSearchParams(location.search).get('loot') === 'kit';

// The screen on show and the settings. A match reads its setup when it starts.
function Root({ full }: { full: boolean }) {
  if (lootKit) { const { Gallery } = require('./src/ui/loot/Gallery') as typeof import('./src/ui/loot/Gallery'); return <Gallery />; } // the same on every render, so the hooks below keep their order
  useState(newsAtBoot); // What's New: decided before any play (NewsCard.tsx)
  // The web game's welcome gift, once per save (profile.ts starter).
  useState(() => { if (Platform.OS === 'web' && !CLIP && !profile().starter) keep(starter(profile())); });
  // A fresh player (progress.ts firstRun: no XP and no Career try yet) who opens /play/ without ?checkout starts in that
  // match, calling only the 8 as the App Clip does, and goes on to the menus after it. The saved settings stay as they are.
  const [intro, setIntro] = useState<Partial<Settings> | null>(() => {
    const on = !began && Platform.OS === 'web' && !checkoutLink.state && firstRun(); began = true;
    return on ? { ...FIRST, callAll: false } : null;
  });
  // The App Clip plays one quick match against the Regular tier, calling only the 8, and has no menus.
  const [set, setSet] = useState((): Settings => CLIP ? { ...loadSettings(), tier: CLIP_TIER, aiGame: 8, aiRace: 1, callAll: false } : freeMatch(loadSettings(), full)), [screen, show] = useState<Screen | typeof PLAY[number]>(() => CLIP || intro ? 'ai' : checkoutLink.state === 'open' && !full ? (checkoutLink.state = 'buy', 'paywall') : 'home'); // runout.win's Buy starts on the paywall
  useEffect(() => { if (screen !== 'ai') setIntro(null); }, [screen]);
  // A match against the AI starts (no won) or ends: the web funnel's step. At its end a rematch of the first calls as the
  // player set it, and the apps may ask for a rating (review.ts).
  // The soft paywall (docs/conversion-review.md): a quick-match win by a player without the unlock (nudge: the session's
  // first, then every third) shows the paywall as the player leaves the result, by Rematch or Menu, never over it.
  const [wall] = useState(softWall);
  const soft = (back: Screen | typeof PLAY[number]) => {
    if (!wall.due(full)) return false;
    gate.current = { back, then: () => {} }; gated.what = 'won'; wallUp('won');
    return true;
  };
  const played = (won?: boolean) => {
    funnel(won === undefined ? 'match' : won ? 'win' : 'loss');
    if (won === undefined) { soft('ai'); return; }
    if (won && !full && !CLIP && screen === 'ai') wall.won();
    setIntro(f => f && FIRST); rated(won, Platform.OS);
  };
  useEffect(() => { if (screen === 'paywall') funnel('paywall'); }, [screen]);
  // The free slice: a locked place opens the paywall instead, and a purchase goes on to it (then); back = the menu to
  // leave the paywall to. Nothing here stops pay already owed (the tournament's below, at launch).
  const gate = useRef({ back: 'home' as Screen | typeof PLAY[number], then: () => {} });
  // On iOS and Android RevenueCat's own paywall opens over the screen (src/account/walls.ts), and closing it is leaving
  // the paywall; else, or when it cannot sell, the app's paywall screen. A table under it (a rematch just started) goes
  // first, as the paywall screen took its place before: nothing plays behind it, and closing it starts the match afresh.
  // One at a time (a double tap). Its answer can come late (no offering cached, a slow store): a screen the player went
  // to by then (a match started) is never replaced by the paywall.
  const selling = useRef(false), at = useRef(screen); at.current = screen;
  const wallUp = (kind: Kind) => {
    if (selling.current) return;
    selling.current = true;
    const from = native && (PLAY as readonly string[]).includes(screen) ? 'home' : screen;
    if (from !== screen) { show(from); at.current = from; } // not left to the next render: the answer can come first
    sell(kind, () => at.current === from).then(w => {
      if (at.current !== from) return;
      if (w !== 'own') leave(w === 'bought'); else show('paywall');
    }).finally(() => { selling.current = false; });
  };
  // A week pass may have ended since the last menu: the gate asks the clock (and tells App) before it opens anything.
  const open = (what: What, then: () => void) => {
    const now = unlock.full(); if (now !== full) unlock.tick();
    if (!locked(what, now)) return then();
    gate.current = { back: screen === 'lesson' ? 'learn' : (PLAY as readonly string[]).includes(screen) || screen === 'paywall' ? 'home' : screen as Screen, then };
    gated.what = what; // the paywall names it
    wallUp('tap');
  };
  const tab = useRef<Tab>('home'); if (screen === 'home' || screen === 'cues' || screen === 'shop') tab.current = screen; // the tab last on show: Settings, which every tab opens, goes back to it
  // The paywall asked for by name (Home's Unlock key, and its week pass line, for the upgrade): the screen a locked tile opens, and it leads back to where it was asked.
  const go = (to: Screen | typeof PLAY[number]) => { if (to === 'paywall') { gate.current = { back: screen as Screen, then: () => {} }; gated.what = undefined; return wallUp('tap'); } open(to === 'ai' ? { tier: set.tier, game: set.aiGame } : to, () => show(to)); };
  const leave = (bought: boolean) => { show(gate.current.back); if (bought) gate.current.then(); };
  // A quick match result offers the whole game to a player without it, as the web's old one-match demo did: the paywall, then Home.
  const more = !full ? () => { wall.shown(); gate.current = { back: 'home', then: () => {} }; wallUp('won'); } : undefined;
  const [learnFile] = useState(loadDone), [done, setDone] = useState(learnFile.data), [lesson, setLesson] = useState(0);
  const learn = (i: number) => open({ lesson: i }, () => { setLesson(i); show('lesson'); });
  const [starFile] = useState(loadStars), [stars, setStars] = useState(starFile.data), [scen, setScen] = useState(0);
  // A damaged lessons or stars file is not saved over (no pay, as for a failed save) until the player starts again on Home.
  const [hurt, setHurt] = useState({ learn: learnFile.damaged, stars: starFile.damaged });
  // Lessons or stars started again while the profile is kept pay nothing (Profile.repaid): the profile has their pay.
  // done and stars are empty in memory while their file is damaged.
  const startFresh = () => setHurt(startAgain(hurt, damagedSaves(), { reset: resetProfile, learn: () => saveDone([]), stars: () => saveStars({}),
    mark: k => { const p = profile(); return keep({ ...p, repaid: [...new Set([...(p.repaid ?? []), ...k])] }); } }));
  const repaid = (k: 'learn' | 'stars') => !!profile().repaid?.includes(k);
  const play = (i: number) => open('scenario', () => { setScen(i); show('scenario'); });
  // A scenario cleared: its new stars pay once, and only when saved; a first clear also counts toward the feats.
  // shortcut: tries start again when the scenario is left, so the par star can be retried from 1; keep them per table if that matters.
  const cleared = (s: Scenario, tries: number, guideOff: boolean, shot: Shot): Clear => {
    scoreCall({ scen: s.id, cue: profile().cue, shot }); // every clear: the board counts each table once, and old clears get on it this way
    const had = stars[s.id] ?? 0, c = clear(s, had, tries, guideOff, profile().cue);
    if (!c.n) return { ...c, saved: true };
    const now = { ...stars, [s.id]: c.bits };
    if (hurt.stars || profileDamaged()) return { ...c, saved: false }; // unsaved stars stay unearned, so a later clear pays them
    // The pay goes in one profile save with a first clear's feats and the stars' diamonds (income.ts starsPay); stars started again (repaid) are saved and pay nothing.
    const free = repaid('stars'), r = payOnce(now, stars, saveStars, () => (free ? null : award(c.pay, profile().cue, p => (had ? p : clearFeats(p, s)), undefined, undefined, starsPay(stash(), totalStars(stars), totalStars(now))))); // the scenario played the player's own cue
    setStars(r.hold);
    return !r.saved ? { ...c, saved: false } : free ? { ...c, pay: { xp: 0, coins: 0 }, saved: true } : { ...c, saved: true, gained: r.gained! };
  };
  // The Daily Table. today is read at launch and again each time the app comes back, which a phone does for days.
  const [today, setToday] = useState(() => dayKey(new Date())), [day, setDay] = useState(today);
  const dayHurt = useRef(false); // the daily file was damaged at launch: the resume grant does not save over it
  const [daily, setDaily] = useState(() => { const { daily: d, damaged } = loadDaily(today), g = grantChalk(d, today); dayHurt.current = damaged; if (g !== d && !damaged) saveDaily(g); return damaged ? g : moveChalk(g, saveDaily); }); // and the Fresh Chalk a case gave
  useEffect(() => {
    const sub = AppState.addEventListener('change', a => {
      if (a !== 'active') return;
      const k = dayKey(new Date()), r = resumeDay(daily, k, dayHurt.current, saveDaily), g = dayHurt.current ? r : moveChalk(r, saveDaily);
      setToday(k); if (g !== daily) setDaily(g);
    });
    return () => sub.remove();
  }, [daily]);
  // The Shop opened a case: the Fresh Chalk it gave moves to the daily save now, as at launch, so Setup shows it at once.
  const stowChalk = () => { if (dayHurt.current) return; const g = moveChalk(daily, saveDaily); if (g !== daily) setDaily(g); };
  const playDay = (k: string) => open('daily', () => { setDay(k); show('daily'); });
  const arm = (on: boolean) => { const g = armChalk(daily, on); if (g !== daily && saveDaily(g)) setDaily(g); };
  // A quick match ended: an armed charge pays the match pay again on a win, only when its spending is saved. unchalk
  // gives the charge back when the doubled pay could not be saved (spent = the state before the spend).
  const spent = useRef<typeof daily | null>(null);
  const chalk = (won: boolean, m: Pay): Pay => { const r = chalkResult(daily, won, m); if (r.state === daily || profileDamaged() || !saveDaily(r.state)) return { xp: 0, coins: 0 }; spent.current = daily; setDaily(r.state); return r.extra; };
  const unchalk = () => { const d = spent.current; spent.current = null; if (d && saveDaily(d)) setDaily(d); };
  const dayScen = SCENARIOS[dailyPick(day, SCENARIOS)];
  const dayCleared = (tries: number, guideOff: boolean, shot: Shot): Clear => { // like cleared: pay only what was saved
    scoreCall({ daily: day, tz: -new Date().getTimezoneOffset(), cue: profile().cue, shot });
    const c = dailyClear(daily.stars[day] ?? 0, starsFor(dayScen, tries, guideOff));
    if (!c.n) return { ...c, saved: true };
    const now = { ...daily, stars: { ...daily.stars, [day]: c.bits } };
    if (profileDamaged() || !saveDaily(now)) return { ...c, saved: false };
    // the daily table played the player's own cue; today's table pays its diamonds with it (income.ts dailyPay)
    const k = dayKey(new Date()), gained = award(c.pay, profile().cue, undefined, undefined, undefined, dailyPay(stash(), day, k, !!(c.bits & ~(daily.stars[day] ?? 0) & 1), streak(daily.stars, k).best));
    if (!gained.saved) { if (!saveDaily(daily)) setDaily(now); return { ...c, saved: false }; }
    setDaily(now);
    return { ...c, saved: true, gained };
  };
  const nextScen = SCENARIOS[scen + 1]?.pack === SCENARIOS[scen].pack && isOpen(scen + 1, stars, profile().xp);
  // A lesson passed for the first time pays once and counts toward the Surveyor.
  const pass = (id: string): (Pay & { gained?: ReturnType<typeof award> }) | null => { // the pay and the award with its drops (income.ts lessonsPay), when saved; lessons started again (repaid) pay nothing
    if (done.includes(id)) return null;
    const now = LESSONS.map(l => l.id).filter(k => k === id || done.includes(k));
    if (hurt.learn || profileDamaged()) return null;
    // held only once the pass and its pay are saved; the 10th pays an owned Surveyor its pieces in the same save
    const free = repaid('learn'), r = payOnce(now, done, saveDone, () => (free ? null : award(LESSON_PAY, undefined, undefined, now.length >= PENCIL_AT && done.length < PENCIL_AT ? ['surveyor'] : [], undefined, lessonsPay(stash(), done.length, now.length))));
    setDone(r.hold);
    const had = profile().owned.includes('surveyor'), sv = r.saved && now.length >= PENCIL_AT && unlockCue('surveyor') && !had; // the Surveyor this pass unlocked: a cue drop on the card
    return r.saved ? (free ? { xp: 0, coins: 0 } : { ...LESSON_PAY, gained: sv ? { ...r.gained!, drops: [cueDrop('surveyor'), ...r.gained!.drops] } : r.gained! }) : null;
  };
  // The tournament run (src/tournament): in a ref too, since a match saves it after every shot without a render.
  const [loaded] = useState(loadRun), [run, setRun] = useState(loaded.run), runRef = useRef(run);
  // The run moves on in memory even if the save fails: disk keeps the match before its result, and a relaunch plays
  // the saved shot again to the same result, so nothing is lost and the pay goes out then.
  const putRun = (r: Run | null) => { runRef.current = r; setRun(r); return saveRun(r); };
  // The next run's seed comes from the last run's (kept on disk until a new one starts), so abandoning a field and
  // starting again cannot re-roll it. Only the first run, or one after a damaged save, is random.
  // Anything the old run still owes is paid first: once the new run is saved, the old one's pay mark no longer matches.
  // false = no new run started: that pay was not saved, or it is locked (a refund on the screen) and the paywall is up,
  // which starts it after a buy.
  const startRun = (o: Opts) => {
    let ok = false;
    open('tour', () => {
      const old = runRef.current;
      ok = payFirst(old && payOut(old), () => putRun(newRun(o, Math.floor((old ? rng(old.seed + 1)() : Math.random()) * 2 ** 31))));
    });
    return ok;
  };
  // The run's pay goes out after the run is saved, marked paid in the same profile save (payRun): a crash pays the rest
  // at the next launch, and nothing twice. The run's medal goes in that save too.
  const payOut = (r: Run, cue?: CueId) => payRun({ seed: r.seed, earned: r.earned, medal: medalOf(r) ? [r.opts.cup, medalOf(r)] : null }, cue);
  useEffect(() => { if (run) payOut(run); }, []); // at launch: anything a crash left unpaid, as XP with no play pieces (the cue played is not known)
  const tourMatch = () => tm({ get: () => runRef.current, put: putRun, pay: payOut, keep: (x) => { runRef.current = x; saveRun(x); } });
  // The weekly table (src/online/week.ts), opened from the Boards screen with the week the server gave.
  const [week, setWeek] = useState<Week | null>(null);
  const playWeek = (w: Week) => open('week', () => { setWeek(w); show('week'); });
  const [weekly, setWeekly] = useState(false); // left the weekly table: Online opens on the Weekly board, until Online is left
  useEffect(() => { if (screen !== 'online') setWeekly(false); }, [screen]);
  const match = useRef<TourMatch | undefined>(undefined); // fixed while the match screen is up: the run changes under it
  // A Career stage's match (src/career, src/game/useCareerMatch.ts), fixed while its table is up, as a cup match is: the
  // match in play of that stage is picked up, saved in the stash at every strike, and its try is paid by careerDone.
  // A chapter outside the free slice opens the paywall, and no stage starts while the stash waits for its first pull
  // (career/progress.ts payable). tries = a new table for each start. A strike's save that fails is
  // not held back: the next strike saves the table again, and the pay at the end checks its own save. On the web a tab
  // whose files are old (the other /play tab saved since: account/tab.ts) saves no strike: each would write its old stash
  // over what the other tab saved (a cue level-up, an opened case).
  // shortcut: that tab's pay at the end of the match still writes its old stash, as every match's pay in a stale tab does; read the stash again before a pay, or lock the second tab, if players keep /play open in two windows.
  // A run stage's try left after a shot (career/progress.ts leftRun) ends where its last strike saved it, before any stage's
  // new try: a pass when its score had reached the target (its pass pay), else a failed try paying nothing (leftTry).
  // One match or run in play for the whole Career (stash.career.live): while a match is, another stage's key reads "Resume
  // stage n first" and goes to it (Career.tsx, resumeFirst), so only the dev list starts another stage over it.
  // shortcut: the dev list's Play on another stage starts a new table, and its first save (a match's before its break, a run's at its first strike) replaces what was in play, with no fail counted and a match's shot pay gone; dev builds only.
  const career = useRef<CareerMatch | undefined>(undefined), [tries, setTries] = useState(0);
  // pick = the spot picked on a Getting Weight stage (0 full, 1 half, 2 even): a match in play goes on at its own spot.
  const playStage = (id: string, pick = 0) => { const st = careerStage(id); if (st && payable(stash())) open(wallOf(st), () => {
    const left = leftRun(stash().career.live, careerStage); // a run left after a shot, of this stage or another, ends first
    // Its pay not saved: no new try over it (payFirst's rule), so the next Play counts it again.
    // shortcut: the key does nothing then and says nothing, as the save rarely fails; show a line if players report a dead key.
    if (left && !careerDone(left.id, left.bits, left.pay).saved) return;
    const live = picked(stash().career.live, st), spot = live ? live.spot ?? 0 : pick;
    career.current = { stage: st, spot, live, save: l => !tabOld() && careerLive({ ...l, id, ...(st.play.kind === 'match' && st.play.spots && { spot }) }), done: (bits, pay, cue) => careerDone(id, bits, pay, cue), home: () => go('home'), next: () => { const to = followUp(stash().career, id, unlock.full(), careerStage); return to ? () => playStage(to) : null; }, beaten: Object.keys(stash().career.stars).filter(b => stash().career.stars[b] & 1) }; // beaten: the stages passed (Vesper's pick card offers the bosses among them)
    setTries(n => n + 1); show('stage');
  }); };
  const change = (p: Partial<Settings>) => setSet(s => ({ ...s, ...p }));
  const playing = (PLAY as readonly string[]).includes(screen);
  // A refund on a menu: a locked saved opponent or 9-ball falls back to Rookie and 8-ball, and a locked menu goes home
  // (never under a match in play).
  useEffect(() => {
    if (CLIP || playing) return;
    if (freeMatch(set, full) !== set) setSet(s => freeMatch(s, full));
    if (locked(screen, full)) show('home');
  }, [full, playing, screen]);
  const first = useRef(true);
  useEffect(() => { if (first.current) first.current = false; else saveSettings(set); }, [set]);
  useEffect(() => sound.set({ table: set.table, taps: set.taps, mute: set.mute }), [set.table, set.taps, set.mute]);
  useEffect(() => { if (done.length >= PENCIL_AT) unlockCue('surveyor'); }, []); // also at launch: lessons passed before cues existed still count
  useEffect(matchLeft, []); // the app was closed in a match that counts for the Unbeaten streak: a loss, as leaving it is
  // The lock follows the place: the menus are one way up (settings.menus), a match, lesson or table its own (settings.orient).
  useEffect(() => atMenu(!playing), [playing]); // the cloud save pushes and pulls only from a menu: a pushed open match would be scored as left
  useEffect(() => { ScreenOrientation.lockAsync(playing ? LOCKS[set.orient] : MENU_LOCKS[set.menus]).catch(() => {}); }, [playing, set.orient, set.menus]);
  // A friend link opens Online, which shows Friends with the code once the unlock and the first run are done. Never in a
  // match: the code waits for the next visit to Online.
  const [friend, setFriend] = useState(link.code), took = () => {
    link.code = ''; setFriend('');
    if (Platform.OS !== 'web') return; // the web's ?f=<code> leaves the address, so a reload does not open Friends with it again
    const u = new URL(location.href); u.searchParams.delete('f'); history.replaceState(history.state, '', u.href);
  };
  const [live, setLive] = useState(''), [mate, setMate] = useState(true), [stakes, setStakes] = useState<number>(), playLive = (code: string, friend = true, cup?: number) => open('online', () => { setLive(code); setMate(friend); setStakes(cup); show('live'); }); // a live match by its code: a friend's (#249), else the quick queue's (#255); cup = a friend cup's round stakes (#262)
  const [cupped, setCupped] = useState(false); // left a friend cup's match: Online opens on Cups, until Online is left
  useEffect(() => { if (screen !== 'online') setCupped(false); }, [screen]);
  const [aiOf, setAiOf] = useState<8 | 9>(8), playQuickAi = (game: 8 | 9 = 8) => open('online', () => { setAiOf(game); show('quickAi'); }); // a queue's AI match, in the queue's game (#255, #264)
  const latest = useRef({ go, playing, screen }); latest.current = { go, playing, screen };
  useEffect(() => {
    if (CLIP) return;
    const open = () => { if (link.code && !latest.current.playing) latest.current.go('online'); };
    const take = (url?: string | null) => { const c = url && codeOf(url); if (c) { link.code = c; setFriend(c); open(); } };
    if (link.read) open(); else { link.read = true; Linking.getInitialURL().then(take, () => {}); }
    const sub = Linking.addEventListener('url', e => take(e.url));
    return () => sub.remove();
  }, []);
  useEffect(() => { // Android back: from Cues or the Shop to Play. A page with a back chip takes it itself (shell.tsx Shell), so this one is added once: the last added runs first
    const sub = BackHandler.addEventListener('hardwareBackPress', () => { const { go, playing, screen } = latest.current; if (screen !== 'home' && !playing) { go('home'); return true; } return false; });
    return () => sub.remove();
  }, []);
  return <>
    <StatusBar style="light" />
    {screen === 'match' || screen === 'ai' ? <Game key={screen} set={{ ...set, ...intro }} change={change} ai={screen === 'ai' ? intro?.tier ?? set.tier : -1} chalk={screen === 'ai' ? chalk : undefined} unchalk={unchalk} onMore={screen === 'ai' ? more : undefined} onMatch={screen === 'ai' ? played : undefined} onQuit={() => soft('home') || go('home')} />
      : screen === 'lesson' ? <Game key={lesson} set={set} change={change} lesson={lesson} fresh={!done.includes(LESSONS[lesson].id)} onPass={pass} onNext={() => learn(lesson + 1)} onQuit={() => go('learn')} />
      : screen === 'scenario' ? <Game key={`s${scen}`} set={set} change={change} scen={SCENARIOS[scen]} onClear={(t, off, shot) => cleared(SCENARIOS[scen], t, off, shot)} onNext={nextScen ? () => play(scen + 1) : undefined} onQuit={() => go('scenarios')} />
      : screen === 'tourMatch' && match.current ? <Game key="tour" set={set} change={change} tour={match.current} onMatch={played} onQuit={() => { setRun(runRef.current); go('tour'); }} />
      : screen === 'stage' && career.current ? <Game key={`stage${tries}`} set={set} change={change} career={career.current} onMatch={played} onQuit={() => go('career')} />
      : screen === 'week' && week ? <Game key="week" set={set} change={change} week={{ week: week.week, seed: week.seed, done: (plays, pts) => scoreCall({ week: week.week, plays }, pts) }} onQuit={() => { setWeekly(true); go('online'); }} />
      : screen === 'live' ? <Live key={live} code={live} friend={mate} stakes={stakes} set={set} change={change} onQuit={() => { if (stakes) setCupped(true); go('online'); }} />
      // The quick queue's rules, against the player's quick match tier. Not the Rival: its rating moves with each match.
      : screen === 'quickAi' ? <Game key="quickAi" set={{ ...set, aiGame: aiOf, aiRace: 1, callAll: true }} change={change} ai={set.tier === RIVAL ? 2 : set.tier} unrated onMatch={played} onQuit={() => go('online')} />
      : screen === 'daily' ? <Game key={`d${day}`} set={set} change={change} scen={dayScen} back="Daily Table" onClear={dayCleared} onQuit={() => go('calendar')} />
      : <Menus screen={screen === 'tourMatch' ? 'tour' : screen === 'week' ? 'online' : screen === 'stage' ? 'career' : screen} set={set} change={change} go={go} done={done} learn={learn} stars={stars} play={play} daily={daily} today={today} day={day} playDay={playDay} arm={arm} run={run} unread={lostLine(damagedSaves(), hurt.learn, hurt.stars)} diamondsOnly={!damagedSaves().profile && damagedSaves().stash} startFresh={startFresh} damaged={loaded.damaged} startRun={startRun} abandon={() => tourMatch()?.forfeit()} playTour={() => open('tourMatch', () => { match.current = tourMatch(); if (match.current) show('tourMatch'); })} full={full} wall={open} leave={leave} link={friend} took={took} live={playLive} playWeek={playWeek} weekly={weekly} cupped={cupped} quickAi={playQuickAi} playStage={playStage} stowChalk={stowChalk} tab={tab.current} />}
  </>;
}