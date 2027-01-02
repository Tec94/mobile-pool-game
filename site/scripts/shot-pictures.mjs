// The preview picture of each shot (public/shot/<id>.jpg, 1200 x 630): the page's own table, close on the balls and the
// pocket, no words: what the link opens on. Run it after a change to a shot or to the table: node scripts/shot-pictures.mjs <url of
// the running site>. The window is a third of the picture, as the table draws its balls larger in a small one. It needs Playwright, which is not a dependency of the site.
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { HOLES } from '../../src/physics/engine.ts';
import { RAIL } from '../../src/render/table.ts';
import { SHOTS } from '../src/shots.mjs';

const { chromium } = createRequire(import.meta.url)('playwright'), at = process.argv[2], Z = 3, W = 1200 / Z, H = 630 / Z, TW = 2.5152, TH = 1.3976, browser = await chromium.launch();
for (const s of SHOTS) {
  const on = [s.cue, ...s.balls.map(b => b.slice(1)), HOLES[s.goal.pocket]], page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: Z, bypassCSP: true });
  const span = k => { const v = on.map(p => p[k]), lo = Math.min(...v) - 0.28, hi = Math.max(...v) + 0.28; return [(lo + hi) / 2, hi - lo]; };
  const [cx, w] = span(0), [cy, h] = span(1), px = Math.max(H / TH, Math.min(W / w, H / h)), keep = (mid, view, full) => (full < view ? (view - full) / 2 : Math.min(0, Math.max(view - full, view / 2 - mid))); // px a metre; the table never leaves a gap it need not
  const left = keep((RAIL + cx) * px, W, TW * px), top = keep((TH - RAIL - cy) * px, H, TH * px);
  await page.goto(`${at}/shot/${s.id}`, { waitUntil: 'networkidle' });
  await page.addStyleTag({ content: `body > *, .wrap > :not(.rig) { display: none !important; } main.wrap { display: block !important; position: fixed; inset: 0; width: auto; padding: 0 !important; overflow: hidden; background: #0E1B19; } .shot .rig { position: absolute; width: ${TW * px}px; left: ${left}px; top: ${top}px; }` });
  await page.waitForTimeout(1900);
  await page.screenshot({ path: fileURLToPath(new URL(`../public/shot/${s.id}.jpg`, import.meta.url)), type: 'jpeg', quality: 88 });
}
await browser.close();
