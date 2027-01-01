// The Online screen's device side: src/online/profile.ts and age.ts given the real files, fetch, account id and store.
import { useEffect, useRef, useState } from 'react';
import { AppState, Platform } from 'react-native';
import { BASE, cloud } from '../account/device';
import { MOVED } from '../account/signin';
import { dropJson, loadJson, saveJson } from '../progress/save';
import { profile } from '../progress';
import { featCount } from '../progress/profile';
import { board, type Clear, pend, readPending, report, sendAll, week } from './boards';
import { dayKey } from '../daily/daily';
import { type Band, readBand } from './age';
import { type Act, cups, type CupAct, friends, games, invite, invites, push, report as reportPlayer, type Rules } from './friends';
import { asking, type In, type Net, PONG_MS, rejoin, start, step } from './match';
import { type In as QueueIn, type Search, start as search, step as searchStep } from './queue';
import { type Board, GOLDEN, parse, PROTOCOL, TERMS, type View } from './protocol';
import { type Api, DELETED, join as call, type Local, readLocal } from './profile';

export const loadLocal = () => readLocal(JSON.parse(loadJson('online') ?? 'null'));
// Per device and not progress (mark false: never synced): a failed save only asks the terms or the age again next time.
export const saveLocal = (l: Local) => saveJson('online', l, false);
// expo-age-range is loaded only here, when the age step runs: a missing or broken native module (the App Clip links it
// too) is an unknown band, so the birth year is asked, and never a crash at launch.
export async function storeBand(): Promise<Band> {
  try {
    const { requestAgeSignalsAccessAsync: access, requestAgeRangeAsync: range } = require('expo-age-range') as typeof import('expo-age-range');
    return await readBand(Platform.OS, Platform.Version, { access, range });
  } catch { return 'unknown'; }
}
// called through a wrapper: the browser's fetch throws "Illegal invocation" with another this
const api: Api = { fetch: (url, init) => fetch(url, init), base: BASE };
// agreed = the player tapped I agree on this visit: only then does a deleted account (#259) send again.
export const join = async (local: Local, name?: string, agreed = false) => {
  const again = agreed && !!cloud.account().deleted, r = await call(api, cloud.account().id, local, name, again);
  // Dropped at a sign-in (Online and Account then ask to sign in), or deleted (signed out, the terms asked again).
  cloud.heard(r === MOVED || r === DELETED ? 410 : typeof r === 'string' ? 0 : 200, r === DELETED && 'deleted', again);
  return r;
};
export const friendsCall = (act?: Act) => friends(api, cloud.account().id, act);
export const invitesCall = (decline?: string) => invites(api, cloud.account().id, decline);
export const inviteCall = (act: ({ to: string } & Rules) | { accept: string }) => invite(api, cloud.account().id, act);
export const gamesCall = () => games(api, cloud.account().id);
export const cupsCall = (act?: CupAct) => cups(api, cloud.account().id, act);
// Push for invites and turn-by-turn games (#254), asked when Friends opens with a friend in the list, or when the player
// sends or takes a turn-by-turn invite, never at launch. expo-notifications is loaded only here, as expo-age-range is: no
// native module (the web, the App Clip, an old build) is no push, never a crash. Once a launch (asked: a player who said
// no is not asked again each time Friends opens), again only after an error; the token is sent then, as it can change
// between launches, and the server keeps a player's 5 newest. Android 13 shows the permission prompt only once the app
// has a channel.
let asked = false;
export async function pushOn() {
  if ((Platform.OS !== 'ios' && Platform.OS !== 'android') || asked) return;
  asked = true;
  try {
    const N = require('expo-notifications') as typeof import('expo-notifications');
    if (Platform.OS === 'android') await N.setNotificationChannelAsync('default', { name: 'Your turn', importance: N.AndroidImportance.DEFAULT });
    if (!(await N.requestPermissionsAsync()).granted) return;
    const projectId = require('expo-constants').default.expoConfig?.extra?.eas?.projectId;
    if (await push(api, cloud.account().id, (await N.getExpoPushTokenAsync({ projectId })).data, Platform.OS) !== true) asked = false; // not kept: sent again next time
  } catch { asked = false; } // no token (offline): asked again next time; the Games list still shows whose turn it is
}
// shortcut: tapping a push opens the app, not the game (its data has the match code); route it to the Live screen with
// addNotificationResponseReceivedListener in App.tsx when players ask for it.
export const reportCall = (pid: string) => reportPlayer(api, cloud.account().id, pid);
export const blockCall = (pid: string) => friendsCall({ block: pid });

// A socket not open by then is let go and a new one opened: a connect that gets no answer has no end of its own on Android,
// and takes a minute or more elsewhere. Android's close() of a socket that still connects does nothing, so one let go is
// closed when it opens (onopen).
// shortcut: on a network where the handshake always takes longer than this, no socket ever opens; double it at each try if
// players there report that they never connect.
const OPEN_MS = 10_000;

let back: ReturnType<typeof rejoin> = null; // the match this start of the app goes back to (liveLeft)

// A live match's socket (#249) and its state (src/online/match.ts): net for the screen, feed for its own steps, now for
// the state between renders. The socket is opened again 3 s after it drops and when the app comes back to the front;
// the hello it opens with gets the whole match again. A close with 4400 is a refusal for good, also back in front: the
// error says why. A 'ping' when the socket opens, every 15 s and back in front (the server's runtime answers 'pong') finds a
// socket that died with no close, as on a network change or while in the background: no pong in 3 s, it counts as dropped
// (match.ts beat). The opponent's aim (up to 10 a second) renders nothing: the screen reads it from now(), told by aimed.
// from = what App.tsx needs to open this match again (liveLeft), kept on the phone while it is on. A shot not ruled in
// 1 s is kept at once: an app killed on a dead network sends it at the next start, so it is not lost, nor taken again.
// rejoined = this start of the app went back to this match: the table screen pays what ended meanwhile (useLiveMatch.ts).
// Not in the first minute of a match gone back to: a crash in it must lead to Home, not into the match at every start.
export function useNet(code: string, from: { friend: boolean; again?: boolean; stakes?: number }) {
  const left = back?.code === code ? back : null;
  const ref = useRef<Net | null>(null), [net, setNet] = useState(() => (ref.current = start({ t: 'hello', v: PROTOCOL, golden: GOLDEN, id: cloud.account().id }, left?.steps)));
  const ws = useRef<WebSocket | null>(null), aimed = useRef(() => {}), kept = useRef(0), quiet = useRef(left ? Date.now() + 60_000 : 0), owed = useRef<ReturnType<typeof setTimeout>>(undefined);
  const save = (n: Net) => {
    if (Platform.OS === 'web' || n.async || n.end || Date.now() < quiet.current) return;
    kept.current = Date.now(); saveJson('live', { code, friend: from.friend, again: from.again, stakes: from.stakes, steps: n.steps.slice(n.official!.n), at: kept.current }, false);
  };
  const keep = (n: Net) => { if (n.end && (n.end.why !== 'played' || n.shown === n.steps.length)) dropJson('live'); else if (Date.now() - kept.current > 60_000) save(n); }; // a match played out stays until its last shot is ruled on the screen, which pays it
  const feed = useRef((m: In) => {
    const was = ref.current, r = step(was!, m); ref.current = r.net;
    if (r.net !== was) { if (m.t === 'aim') aimed.current(); else setNet(r.net); if (r.net.steps !== was!.steps || r.net.end !== was!.end || (r.net.end && r.net.shown !== was!.shown)) keep(r.net); } // an aim heard renders nothing; the player's own, and a dropped one, change nothing
    for (const x of r.send) if (ws.current?.readyState === WebSocket.OPEN) ws.current.send(JSON.stringify(x));
    if (m.t === 'mine') { clearTimeout(owed.current); owed.current = setTimeout(() => { const n = ref.current!; if (n.official && n.steps.length > n.official.n) save(n); }, 1000); }
    return r;
  }).current;
  useEffect(() => {
    let live = true, again: ReturnType<typeof setTimeout> | undefined, check: ReturnType<typeof setTimeout> | undefined;
    const url = `${(BASE || `${location.protocol}//${location.host}`).replace(/^http/, 'ws')}/api/match?m=${code}`; // the web app: its own host
    const lost = (s: WebSocket, code: number) => { if (live && ws.current === s) { feed({ t: 'closed', code }); if (!ref.current!.stop) again = setTimeout(open, 3000); } };
    const open = () => {
      const s = new WebSocket(url); ws.current = s;
      setTimeout(() => { if (s.readyState === WebSocket.CONNECTING) { lost(s, 1006); ws.current = null; s.close(); } }, OPEN_MS);
      s.onopen = () => { if (!live || ws.current !== s) return s.close(); feed({ t: 'open' }); s.send(JSON.stringify(ref.current!.hello)); beat(); };
      s.onmessage = e => { if (!live || ws.current !== s) return; if (e.data === 'pong') return void feed({ t: 'pong' }); let m; try { m = parse(JSON.parse(String(e.data))); } catch { return; } if (typeof m !== 'string' && m.t !== 'say') feed(m); }; // say: the player's own kind
      s.onclose = e => lost(s, e.code);
    };
    open();
    const ask = setInterval(() => { if (asking(ref.current!) && ws.current?.readyState === WebSocket.OPEN) ws.current.send(JSON.stringify(ref.current!.hello)); }, 15000);
    function beat(fresh?: true) { // a dead socket's close can take minutes: it is let go now, and a new one opened
      const s = ws.current;
      if (s?.readyState !== WebSocket.OPEN) return;
      const r = feed({ t: 'beat', at: Date.now(), fresh });
      if (r.beat === 'ping') s.send('ping'); else if (r.beat === 'lost') { lost(s, 1006); ws.current = null; s.close(); }
    }
    const beats = setInterval(beat, 15000);
    const sub = AppState.addEventListener('change', a => {
      if (a !== 'active' || ref.current!.stop) return;
      if (ws.current?.readyState === WebSocket.CLOSED) { clearTimeout(again); open(); }
      else { beat(true); clearTimeout(check); check = setTimeout(beat, PONG_MS); } // a socket that died in the background: no pong by then
    });
    return () => { live = false; clearTimeout(again); clearTimeout(check); clearTimeout(owed.current); clearInterval(ask); clearInterval(beats); sub.remove(); ws.current?.close(); dropJson('live'); };
  }, [code]);
  return { net, feed, now: () => ref.current!, aimed, code, rejoined: !!left };
}
export type Live = ReturnType<typeof useNet>;
// The live match this app was killed in (by the system, a crash or the player), for App.tsx to open again at launch. Taken
// once, so an app that dies on the way in starts at Home the next time.
// shortcut: phones only, as the tabs of a browser share the file; keep it in sessionStorage there if players reload a match.
export const liveLeft = () => { back = rejoin(JSON.parse(loadJson('live') ?? 'null'), Date.now()); dropJson('live'); return back; };

// The quick queue's socket (#255) and its search (src/online/queue.ts): q for the screen, ai for the player's tap on the
// AI match. The socket is opened again 3 s after it drops, while the search is on and not refused for good (4400), and
// closed once the AI match starts. In the background the app leaves the queue (a match found then would wait on a player
// not there) and searches again back in front; the server keeps the wait. A 'ping' every 15 s keeps the queue server
// counting the app as live (worker.js Queue), and finds a socket that died with no close (a network change): no pong by
// the next ping, it counts as dropped. A tick every second moves the search's clock. ranked = the game of the ranked
// queue to search (8 #256, 9 #264); 0 = the quick queue.
export function useQueue(ranked: 0 | 8 | 9 = 0) {
  const ref = useRef<Search | null>(null), [q, setQ] = useState(() => (ref.current = search({ t: 'hello', v: PROTOCOL, golden: GOLDEN, id: cloud.account().id }, Date.now())));
  const ws = useRef<WebSocket | null>(null);
  const feed = useRef((m: QueueIn) => {
    const r = searchStep(ref.current!, m); ref.current = r.q; setQ(r.q);
    for (const x of r.send) if (ws.current?.readyState === WebSocket.OPEN) ws.current.send(JSON.stringify(x));
    if (r.q.phase === 'ai') ws.current?.close(); // no answer to the leave: out of the queue all the same
  }).current;
  useEffect(() => {
    let live = true, away = false, owed = false, again: ReturnType<typeof setTimeout> | undefined; // owed: a ping not answered yet
    const url = `${(BASE || `${location.protocol}//${location.host}`).replace(/^http/, 'ws')}/api/queue${ranked ? `?q=${ranked === 9 ? 'ranked9' : 'ranked'}` : ''}`; // the web app: its own host
    const lost = (s: WebSocket, code: number) => {
      if (!live || ws.current !== s) return;
      feed({ t: 'closed', code });
      if (!ref.current!.stop && ref.current!.phase === 'search' && !away) again = setTimeout(open, 3000);
    };
    const open = () => {
      const s = new WebSocket(url); ws.current = s; owed = false;
      setTimeout(() => { if (s.readyState === WebSocket.CONNECTING) { lost(s, 1006); ws.current = null; s.close(); } }, OPEN_MS);
      s.onopen = () => { if (!live || away || ws.current !== s) return s.close(); feed({ t: 'open' }); };
      s.onmessage = e => { if (ws.current !== s) return; if (e.data === 'pong') return void (owed = false); let m; try { m = parse(JSON.parse(String(e.data))); } catch { return; } if (typeof m !== 'string') feed(m); };
      s.onclose = e => lost(s, e.code);
    };
    open();
    const sub = AppState.addEventListener('change', a => {
      if (ref.current!.phase !== 'search' || ref.current!.stop) return;
      if (a === 'active' && away) { away = false; clearTimeout(again); open(); }
      else if (a === 'background' && !away) {
        away = true; clearTimeout(again);
        if (ws.current?.readyState === WebSocket.OPEN) ws.current.send(JSON.stringify({ t: 'leave' })); else ws.current?.close(); // left: the server closes it
      }
    });
    const tick = setInterval(() => feed({ t: 'tick', at: Date.now() }), 1000);
    const ping = setInterval(() => {
      const s = ws.current;
      if (s?.readyState !== WebSocket.OPEN) return;
      if (owed) { lost(s, 1006); ws.current = null; s.close(); } else { owed = true; s.send('ping'); } // a dead socket's close can take minutes
    }, 15000);
    return () => { live = false; clearTimeout(again); clearInterval(tick); clearInterval(ping); sub.remove(); ws.current?.close(); };
  }, []);
  return { q, ai: () => feed({ t: 'ai', at: Date.now() }) };
}
export const boardCall = (b: Board, view: View, n: number, last?: true) => board(api, cloud.account().id, b, view, n, last);
export const weekCall = () => week(api, cloud.account().id);
// Sent only once the player has set up online on this device, and never awaited.
const online = () => loadLocal().terms === TERMS;
// The clears not yet answered (boards.ts Pending), kept like online.json: per device, never synced. A clear that cannot
// be saved is sent once, as it is.
const loadPending = () => readPending(JSON.parse(loadJson('boards') ?? 'null'));
let line = Promise.resolve();
// Sends the pending clears (boards.ts sendAll): at launch (App.tsx), after a clear, and when the Boards screen opens.
// A push is owed while the save syncs and has changed since the last one (src/account/sync.ts).
export const sendClears = () => {
  line = line.then(() => { const a = cloud.account(); return sendAll(api, a.id, dayKey(new Date()), a.sync && a.dirty, loadPending, p => { saveJson('boards', p, false); }); }).catch(() => {});
};
// A Daily or scenario clear, or a weekly visit with its score (App.tsx): kept until the server answers it, so no
// connection only puts it off.
export const scoreCall = (s: Clear, pts?: number) => {
  if (!online()) return;
  if (saveJson('boards', pend(loadPending(), s, pts), false)) sendClears(); else report(api, cloud.account().id, s);
};
// The AI cups won (a gold is the title, src/tournament/bracket.ts medalOf) and the Unbeaten streak, as this save has them:
// the feat's count, since the game keeps no streak past the feat's 5. Sent each time the Boards screen opens, so a lost one is not kept.
export const reportSelf = () => { const p = profile(); if (online()) report(api, cloud.account().id, { cups: p.trophies.filter(m => m === 3).length, unbeaten: featCount(p, 'unbeaten') }); };
