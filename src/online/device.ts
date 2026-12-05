// The Online screen's device side: src/online/profile.ts and age.ts given the real files, fetch, account id and store.
import { useEffect, useRef, useState } from 'react';
import { AppState, Platform } from 'react-native';
import { BASE, cloud } from '../account/device';
import { loadJson, saveJson } from '../progress/save';
import { type Band, readBand } from './age';
import { type Act, friends, invite, invites, type Rules } from './friends';
import { type In, type Net, start, step } from './match';
import { GOLDEN, parse, PROTOCOL } from './protocol';
import { type Api, join as call, type Local, readLocal } from './profile';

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
export const join = (local: Local, name?: string) => call(api, cloud.account().id, local, name);
export const friendsCall = (act?: Act) => friends(api, cloud.account().id, act);
export const invitesCall = (decline?: string) => invites(api, cloud.account().id, decline);
export const inviteCall = (act: ({ to: string } & Rules) | { accept: string }) => invite(api, cloud.account().id, act);

// A live match's socket (#249) and its state (src/online/match.ts): net for the screen, feed for its own steps, now for
// the state between renders. The socket is opened again 3 s after it drops and when the app comes back to the front;
// the hello it opens with gets the whole match again. A close with 4400 is a refusal for good, also back in front: the
// error says why.
export function useNet(code: string) {
  const ref = useRef<Net | null>(null), [net, setNet] = useState(() => (ref.current = start({ t: 'hello', v: PROTOCOL, golden: GOLDEN, id: cloud.account().id })));
  const ws = useRef<WebSocket | null>(null);
  const feed = useRef((m: In) => { const r = step(ref.current!, m); ref.current = r.net; setNet(r.net); for (const x of r.send) if (ws.current?.readyState === WebSocket.OPEN) ws.current.send(JSON.stringify(x)); }).current;
  useEffect(() => {
    let live = true, again: ReturnType<typeof setTimeout> | undefined;
    const url = `${(BASE || `${location.protocol}//${location.host}`).replace(/^http/, 'ws')}/api/match?m=${code}`; // the web app: its own host
    const open = () => {
      const s = new WebSocket(url); ws.current = s;
      s.onopen = () => { feed({ t: 'open' }); s.send(JSON.stringify(ref.current!.hello)); };
      s.onmessage = e => { let m; try { m = parse(JSON.parse(String(e.data))); } catch { return; } if (typeof m !== 'string') feed(m); };
      s.onclose = e => { if (live && ws.current === s) { feed({ t: 'closed', code: e.code }); if (!ref.current!.stop) again = setTimeout(open, 3000); } };
    };
    open();
    // While the friend is not in, hello again now and then: the answer says if the invite was turned down or ran out.
    const ask = setInterval(() => { if (ref.current!.seat < 0 && ws.current?.readyState === WebSocket.OPEN) ws.current.send(JSON.stringify(ref.current!.hello)); }, 15000);
    const sub = AppState.addEventListener('change', a => { if (a === 'active' && !ref.current!.stop && ws.current?.readyState === WebSocket.CLOSED) { clearTimeout(again); open(); } });
    return () => { live = false; clearTimeout(again); clearInterval(ask); sub.remove(); ws.current?.close(); };
  }, [code]);
  return { net, feed, now: () => ref.current! };
}
export type Live = ReturnType<typeof useNet>;
