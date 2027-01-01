// The website's Career, Setup, Cues and Shop plates (site/public/shots): the app's screens as the store captures seed them, with
// no status bar, no header and no tab bar, saved as WebP. Needs web.sh's build served on ${PORT:-8765} and Python's PIL.
// Usage: PORT=8765 NODE_PATH=$(npm root -g) node store/capture/site.mjs <out-dir>   (prints each plate's size for index.html)
import { execFileSync } from 'node:child_process';
import { chromium, open, PROFILE, SETTINGS } from './lib.mjs';
globalThis.INS = '0,0,0,0';
const out = process.argv[2]; if (!out) throw new Error('usage: site.mjs <out-dir>');
const tap = (p, label) => p.locator(`[aria-label^="${label}"]`).first().click();
const WEBP = 'import sys, io; from PIL import Image; i = Image.open(io.BytesIO(sys.stdin.buffer.read())).convert("RGB"); i.save(sys.argv[1], quality=82, method=6); print(sys.argv[1], *i.size)';
const career = p => tap(p, 'Career: all stages'), setup = p => tap(p, 'Change match setup'), shop = p => p.getByRole('tab', { name: /^Shop/ }).click();
// The Banker can level up: its key lit. Its row goes to the top of the list, so no card is cut there.
const cues = async p => {
  await p.getByRole('tab', { name: /^Cues/ }).click(); await p.waitForTimeout(1500); await tap(p, 'Banker,'); await p.waitForTimeout(800);
  await p.locator('[aria-label^="Banker,"]').first().evaluate(e => { let s = e; while (s.scrollHeight <= s.clientHeight + 1 || !/auto|scroll/.test(getComputedStyle(s).overflowY)) s = s.parentElement; s.scrollTop += e.getBoundingClientRect().top - s.getBoundingClientRect().top - 16; });
};
// Each: the file, the screen (points) and the part of it to keep. A short phone for the tall Career and Shop: a taller one leaves their cards half empty.
// Career is cut after the list of venues: the page names them in words. It and the tall Setup end over the
// Play key: on a phone it would stand as large as a real key, just over the page's own.
const SHOTS = [
  ['setup-wide', setup, [852, 393], { x: 0, y: 44, width: 852, height: 340 }],
  ['setup-tall', setup, [390, 700], { x: 0, y: 40, width: 390, height: 540 }],
  ['career-wide', career, [852, 393], { x: 152, y: 44, width: 692, height: 340 }],
  ['career-tall', career, [390, 650], { x: 0, y: 104, width: 390, height: 446 }],
  ['cues-wide', cues, [852, 393], { x: 74, y: 44, width: 778, height: 340 }],
  ['cues-tall', cues, [390, 844], { x: 0, y: 68, width: 390, height: 710 }],
  ['shop-wide', shop, [852, 393], { x: 74, y: 44, width: 778, height: 340 }],
  ['shop-tall', shop, [390, 700], { x: 0, y: 66, width: 390, height: 570 }],
];
const b = await chromium.launch();
for (const [name, steps, [w, h], clip] of SHOTS) {
  const p = await open(b, w, h, { 'profile.json': PROFILE, 'settings.json': SETTINGS }, 2); await steps(p); await p.waitForTimeout(1500);
  process.stdout.write(execFileSync('python3', ['-c', WEBP, `${out}/${name}.webp`], { input: await p.screenshot({ clip }) })); await p.close();
}
await b.close();
