// The screens around a match, one file each in src/ui/screens: home, the shop, the setup of quick match and pass and play,
// settings, the account and sign-in, cues, learn, the Workshop, scenarios, the Daily Table, the tournament, online and the paywall. This file only routes.
// Home (Play), Cues and the Shop are the three tabs (TabNav.tsx).
import type { What } from '../account/unlock';
import type { Bench } from '../game/useSandbox';
import type { Daily } from '../daily/daily';
import type { Stars } from '../scenarios/scenarios';
import type { Week } from '../online/protocol';
import type { Settings } from '../settings/settings';
import { FeedbackPage } from './FeedbackPage';
import { newsShut } from './NewsCard';
import { Account } from './screens/Account';
import { Cues } from './screens/Cues';
import { Career } from './screens/Career';
import { Calendar } from './screens/Daily';
import { Home } from './screens/Home';
import { Learn } from './screens/Learn';
import { Linked } from './screens/Linked';
import { Online } from './screens/Online';
import { Paywall } from './screens/Paywall';
import { Scenarios } from './screens/Scenarios';
import { SettingsPage } from './screens/SettingsPage';
import { Shop } from './screens/Shop';
import { SignIn } from './screens/SignIn';
import { Setup } from './screens/Setup';
import { Tournament, type TourProps } from './screens/Tournament';
import { Workshop } from './screens/Workshop';
import { type Tab, Tabs } from './TabNav';

export type Screen = 'home' | 'settings' | 'account' | 'signin' | 'cues' | 'learn' | 'workshop' | 'scenarios' | 'calendar' | 'setup' | 'pass' | 'tour' | 'paywall' | 'online' | 'career' | 'shop' | 'feedback' | 'newsFeedback' | 'linked'; // linked = the table of a runout.win/t/ link is on its way; setup = quick match, pass = pass and play; feedback = the feedback page from Settings, newsFeedback = the same page from the What's New card
// match = pass and play, ai = quick match against the AI
export interface Props { set: Settings; change: (s: Partial<Settings>) => void; go: (to: Screen | 'match' | 'ai') => void }
export interface WorkshopProps { bench: (table: Bench) => void } // to a Workshop table
export interface LearnProps { done: string[]; learn: (lesson: number) => void }
export interface ScenarioProps { stars: Stars; play: (scenario: number) => void }
// unread = the alert for saved files that could not be read and are kept ('' = none); startFresh = the player chose to start again over them;
// diamondsOnly = the stash is damaged and the profile is not, so Start again keeps the coins, XP and cues
export interface SaveProps { unread: string; startFresh: () => void; diamondsOnly: boolean }
// full = the unlock (or purchases off); wall = open what, or the paywall when it is locked; leave = the paywall closes (bought: go on to what was opened)
export interface UnlockProps { full: boolean; wall: (what: What, then: () => void) => void; leave: (bought: boolean) => void }
export interface DailyProps { daily: Daily; today: string; day: string; playDay: (day: string) => void; arm: (on: boolean) => void }


// link = the friend code a runout.win/f/ link opened the app with ('' = none); took = the Friends screen has it; live = play a live match by its code;
// playStage = play a Career stage by its id (src/career/stages.ts), at the spot picked on a Getting Weight stage, or pick its match up;
// playWeek = open the weekly table; weekly = Online opens on the Weekly board (the weekly table was just left); quickAi = play a queue's unrated AI match, in its game;
// stowChalk = the Shop opened a case: the Fresh Chalk it gave moves to the daily save; tab = the tab last on show (App.tsx), where Settings goes back to;
// what = the locked thing the paywall names (src/route.ts Paywall); shelf = the table a link opened the game with (src/online/shelf.ts linkOf)
type All = Props & LearnProps & WorkshopProps & ScenarioProps & DailyProps & TourProps & SaveProps & UnlockProps & { link: string; took: () => void; live: (code: string, friend?: boolean, stakes?: number) => void; playWeek: (w: Week) => void; weekly: boolean; cupped: boolean; quickAi: (game?: 8 | 9) => void; stowChalk: () => void; playStage: (id: string, spot?: number) => void; screen: Screen; tab: Tab; what?: What; shelf: string };
export function Menus(p: All) {
  const { screen, set, change, go, done, learn, stars, play, daily, today, day, playDay, arm, run, unread, startFresh, diamondsOnly, full, wall, leave } = p;
  if (screen === 'tour') return <Tournament {...p} />;
  if (screen === 'settings') return <SettingsPage set={set} change={change} go={go} back={() => go(p.tab)} />;
  if (screen === 'feedback') return <FeedbackPage at="settings" back={() => go('settings')} />;
  if (screen === 'newsFeedback') return <FeedbackPage at="news" back={sent => { if (sent) newsShut(); go('home'); }} />; // not sent: the card is there again
  if (screen === 'account') return <Account go={go} />;
  if (screen === 'signin') return <SignIn back={() => go('account')} />;
  if (screen === 'paywall') return <Paywall go={go} leave={leave} full={full} what={p.what} />;
  if (screen === 'setup' || screen === 'pass') return <Setup mode={screen === 'setup' ? 'quick' : 'pass'} set={set} change={change} go={go} daily={daily} arm={arm} full={full} wall={wall} />;
  if (screen === 'online') return <Online go={go} link={p.link} took={p.took} live={p.live} playWeek={p.playWeek} weekly={p.weekly} cupped={p.cupped} quickAi={p.quickAi} />;
  if (screen === 'career') return <Career go={go} full={full} wall={wall} playStage={p.playStage} />;
  if (screen === 'learn') return <Learn go={go} done={done} learn={learn} full={full} />;
  if (screen === 'workshop') return <Workshop go={go} bench={p.bench} />;
  if (screen === 'linked') return <Linked go={go} bench={p.bench} link={p.shelf} />;
  if (screen === 'scenarios') return <Scenarios go={go} stars={stars} play={play} />;
  if (screen === 'calendar') return <Calendar go={go} daily={daily} today={today} day={day} playDay={playDay} />;
  return <Tabs tab={p.tab} go={go}>
    {screen === 'cues' ? <Cues go={go} done={done} /> : screen === 'shop' ? <Shop go={go} stowChalk={p.stowChalk} />
      : <Home set={set} change={change} go={go} done={done} learn={learn} stars={stars} play={play} daily={daily} today={today} playDay={playDay} arm={arm} run={run} unread={unread} startFresh={startFresh} diamondsOnly={diamondsOnly} full={full} wall={wall} playStage={p.playStage} stowChalk={p.stowChalk} />}
  </Tabs>;
}
