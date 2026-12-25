// The web demo's entry (scripts/demo-web.mjs): CanvasKit loads first, as Skia on the web draws with it.
import { registerRootComponent } from 'expo';
import { LoadSkiaWeb } from '@shopify/react-native-skia/lib/module/web';
import { zoomPage } from './zoom';
import { deviceOf, funnel } from '../src/account/funnel';

zoomPage(); // a desktop window draws the match at a big phone's proportions

// A visit that starts here (runout.win/play/?ref=hl-play, or the bio's utm_source) keeps its source for the waitlist page,
// which reads this tab's first ref (site/src/join.mjs firstRef).
try {
  const q = new URLSearchParams(location.search), ref = (q.get('ref') || q.get('utm_source') || '').slice(0, 40);
  if (ref && !sessionStorage.getItem('ref')) sessionStorage.setItem('ref', ref);
} catch {} // storage blocked: the page counts the visit as play

funnel('boot', deviceOf(navigator.userAgent, matchMedia('(pointer: fine)').matches)); // the JavaScript runs: a boot with no load after it left while CanvasKit downloaded
LoadSkiaWeb({ locateFile: (f: string) => '/play/' + f }).then(() => registerRootComponent(require('../App').default), () => {
  // No WebAssembly or WebGL here (an old phone, Lockdown Mode, a failed download): say so, in place of the loading mark.
  const root = document.getElementById('root')!;
  root.innerHTML = '<p class="fail">This browser cannot draw the table. <a href="/">Back to Runout</a></p>';
});
