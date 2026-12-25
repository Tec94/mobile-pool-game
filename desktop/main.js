// Runout for the PC: one window around the live web game, which stays the only copy (checkout, sign-in and saves need its origin).
const { app, BrowserWindow, Menu, shell } = require('electron');
const { writeFileSync } = require('node:fs');
const { join } = require('node:path');
const route = require('./route.js');

const START = process.env.RUNOUT_URL || 'https://runout.win/play/', SMOKE = process.env.RUNOUT_SMOKE === '1';
const outside = url => shell.openExternal(url).catch(() => {});

app.userAgentFallback += ` RunoutDesktop/${app.getVersion()}`; // the web game reads this token
if (SMOKE) {
  app.userAgentFallback += ' headless'; // the site's bot filter (site/worker.js) matches it, so a smoke run is not counted as a player
  // CI has no GPU: Skia's WebGL runs on the CPU.
  app.commandLine.appendSwitch('use-angle', 'swiftshader');
  app.commandLine.appendSwitch('enable-unsafe-swiftshader');
  app.commandLine.appendSwitch('ignore-gpu-blocklist');
}

// For the popups too, or a link in one would open a bare window.
app.on('web-contents-created', (_, page) => page.setWindowOpenHandler(({ url }) => {
  const to = route(url, START);
  if (to === 'allow') return { action: 'allow' };
  if (to !== 'deny') outside(url); // the game's own pages too: the Terms link must not replace the game
  return { action: 'deny' };
}));

let win;
function open() {
  Menu.setApplicationMenu(null);
  win = new BrowserWindow({ width: 1280, height: 720, useContentSize: true, minWidth: 960, minHeight: 540, backgroundColor: '#101F1C', autoHideMenuBar: true, title: 'Runout', icon: join(__dirname, 'icon.png') });
  const page = win.webContents;
  win.on('closed', () => app.quit()); // a checkout popup left open would keep the app running
  win.on('page-title-updated', e => e.preventDefault()); // the page's own title is written for search results
  page.on('before-input-event', (e, k) => {
    if (k.type !== 'keyDown' || k.isAutoRepeat || !(k.key === 'F11' || (k.alt && k.key === 'Enter'))) return;
    e.preventDefault();
    win.setFullScreen(!win.isFullScreen());
  });
  const guard = e => {
    const to = route(e.url, START);
    if (!e.isMainFrame || to === 'same') return; // the checkout's frames (Stripe) go where they need
    e.preventDefault();
    if (to !== 'deny') outside(e.url);
  };
  page.on('will-navigate', guard);
  page.on('will-redirect', guard);
  page.on('did-fail-load', (_, code, why, url, main) => {
    if (!main || code === -3) return; // -3: a newer load replaced this one
    win.loadFile(join(__dirname, 'offline.html'), { query: { url: START } }).catch(() => {}).then(() => { if (SMOKE) setTimeout(done, 1000, why); }); // the picture shows the offline page
  });
  if (SMOKE) smoke(page);
  win.loadURL(START).catch(() => {}); // did-fail-load handles it
}

// RUNOUT_SMOKE=1: does the game draw its table? RUNOUT_SHOT=<path> also saves a picture of the window, the way to look at the packaged app in QA.
let ended = false;
const drawn = () => win.webContents.executeJavaScript('!!document.querySelector("canvas")').catch(() => false);
async function done(why) {
  if (ended) return;
  ended = true;
  if (!why && !await drawn()) why = 'canvas gone';
  try { if (process.env.RUNOUT_SHOT) writeFileSync(process.env.RUNOUT_SHOT, (await win.webContents.capturePage()).toPNG()); } catch (e) { why = [why, 'no picture: ' + e.message].filter(Boolean).join(', '); }
  console.log(why ? 'SMOKE fail ' + why : 'SMOKE ok');
  app.exit(why ? 1 : 0);
}
function smoke(page) {
  page.on('render-process-gone', (_, d) => { delete process.env.RUNOUT_SHOT; done('renderer gone: ' + d.reason); });
  const t0 = Date.now();
  const look = async () => {
    if (ended) return;
    if (await drawn()) return setTimeout(done, 3000); // the first frames
    if (Date.now() - t0 > 90_000) return done('no canvas in 90 s');
    setTimeout(look, 500);
  };
  look();
}

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => { if (win.isMinimized()) win.restore(); win.focus(); });
  app.whenReady().then(open);
}
