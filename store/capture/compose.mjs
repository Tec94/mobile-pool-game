// Compose the store screenshots from raw captures of the web build (run.sh makes them and calls this).
// Usage: node store/capture/compose.mjs <raw-dir> <out-dir>
// <raw-dir>/69/<slide>.png: 440x956 pt at 3x (1320x2868). The set is drawn as one wide page (a slide per screen width)
// so the chalk shot line and the balls on the slide edges run on from slide to slide, then cut into slides.
// <out-dir> gets <size>/NN-<slide>.png and preview-<size>.png (the slides at 300 px wide, as in a search result).
import { chromium } from './lib.mjs';
import { mkdirSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

const [raw, out] = process.argv.slice(2).map(p => resolve(p));
const font = f => pathToFileURL(resolve(import.meta.dirname, '../../node_modules/@expo-google-fonts', f)).href;
const SIZES = { 69: [1320, 2868], 63: [1206, 2622], play: [1080, 1920] }; // play = Google Play phone (no more than 2:1)
const INK = '#16191A', CHALK = '#EEF2EA', GROUND = '#101F1C', FELT = '#27504A';
// slide (its raw capture's name), ball (its number and colour: the set is a 9-ball runout, 1 to 9), headline lines, the line
// under it. The first two show the game being played (Apple: the app in use).
// Claims only what the build ships (store/listing.md): 3 Career chapters of 10 stages, 25 cues (the Heirloom comes later).
// No Shop or case slide: beside 'No coin packs' its coin prices read as a cash shop. The description has the cases.
const SLIDES = [
  ['play', 1, '#F2C230', ['Real pool.', 'No ads.'], 'No coin packs. Pay once.'],
  ['spin', 2, '#4B98EE', ['Bend the', 'cue ball.'], 'Massé, jump, draw, spin.'],
  ['career', 3, '#E0483C', ['Beat every', 'boss.'], '3 venues, 30 stages.'], // names the 3: the map's keys 4 to 6 are 'Coming soon'
  ['cues', 4, '#8448C8', ['Level up', 'your cues.'], '25 cues, won by playing.'],
  ['stars', 5, '#EC7428', ['108 shot', 'puzzles.'], 'Banks to trick shots.'],
  ['tour', 6, '#3FBF7F', ['Win the', 'cup.'], '4 knockout tournaments.'],
  ['ai', 7, '#A8323F', ['Pick your', 'opponent.'], '7 AI levels and a Rival.'], // the Setup screen: it shows the choice, not the AI at the table
  ['online', 8, INK, ['Climb the', 'ranks.'], 'Ranked play, equal cues.'],
  ['own', 9, '#F2C230', ['Play first.', 'Pay once.'], 'Unlocks it all.'], // not 'No subscription': the week pass is one by Apple's product type
];
// The line under the headline is level with the balls of the shot: the share of its slide's width it may take between them
// (the cue ball on the first slide, the 9 and the pocket on the last, a join ball on the right edge of the others).
const ROOM = i => (i === SLIDES.length - 1 ? 0.54 : 0.7);
// the brand kit's text rule: ink on a light face, chalk on a dark one
const lum = h => { const [r, g, b] = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };

// A pool ball, d px across: solid, or the 9's white with a band (stripe), shaded as a sphere.
const ball = (n, col, d, stripe = n > 8) => `<div class="ball" style="${n === 8 ? `outline:${d * 0.03}px solid ${CHALK};outline-offset:-1px;` : ''}width:${d}px;height:${d}px;background:${stripe
  ? `linear-gradient(${col},${col}) center/100% 52% no-repeat,#F6F4EC` : n ? col : '#F6F4EC'}">${n ? `<b style="font-size:${d * 0.3}px;width:${d * 0.5}px;height:${d * 0.5}px">${n}</b>` : ''}</div>`;

function page(W, H) {
  const k = W / 1320, N = SLIDES.length;
  // each slide is filled with its ball's colour; the headline sits on it, the phone runs off the bottom edge
  const top = 790 * k, sw = Math.min(0.84 * W, (H - top) / 0.85 / (2868 / 1320)), sh = sw * 2868 / 1320, bez = 0.02 * W, pt = sw / 440;
  // the shot: one chalk line across the set between the words and the phones, from the cue ball on the first slide
  // through a ball on each slide edge (the ball of the slide before it) into the side pocket on the last slide's edge
  const D = 150 * k, y0 = 682 * k, wave = 26 * k, lean = 0.5 * D; // each join ball sits whole on its own slide
  const pts = [[0.08 * W, y0 + 8 * k], ...SLIDES.slice(0, N - 1).map((s, i) => [(i + 1) * W - lean, y0 + (i % 2 ? wave : -wave)]), [N * W - 130 * k, y0 - wave - 16 * k]]; // the pocket, whole, near the last slide's edge
  const fill = col => (col === INK ? '#1C2122' : col);
  const head = ([, , col, lines, line], i) => {
    const fg = lum(fill(col)) > 0.4 ? INK : CHALK;
    return `<div class="bg" style="left:${i * W}px;width:${W}px;background:${fill(col)}"></div>
      <div class="head" style="left:${i * W}px;width:${W}px;top:${84 * k}px;color:${fg}"><h1>${lines.map(l => `<span>${l}</span>`).join('<br>')}</h1><p><span>${line}</span></p></div>`;
  };
  const phone = ([name], i) => {
    const turn = i === N - 1 ? 0 : i % 2 ? -22 : 22; // in pairs, facing each other; the last stands upright
    return `<div class="phone${SLIDES[i][2] === INK ? ' rim' : ''}" style="left:${i * W + (W - sw) / 2 - bez + Math.sign(turn) * 36 * k}px;top:${top + (i % 2 ? 40 * k : 0)}px;width:${sw + 2 * bez}px;height:${sh + 2 * bez}px;border-radius:${55 * pt + bez}px;
      transform:perspective(${3600 * k}px) rotateY(${turn}deg) rotateZ(${Math.sign(-turn) * 2.5}deg)">
      <div class="screen" style="inset:${bez}px;border-radius:${55 * pt}px;background-image:url('${pathToFileURL(`${raw}/69/${name}.png`).href}')">
        <div class="bar" style="height:${62 * pt}px;font-size:${17 * pt}px;padding:0 ${34 * pt}px 0 ${44 * pt}px">
          <span>9:41</span><i style="width:${126 * pt}px;height:${37 * pt}px;top:${11 * pt}px"></i>
          <span class="sig" style="gap:${1.8 * pt}px;margin-left:auto;margin-right:${7 * pt}px">${[4, 6.6, 9.2, 11.8].map(h => `<u style="width:${3.2 * pt}px;height:${h * pt}px;border-radius:${pt}px"></u>`).join('')}</span><span class="bat" style="width:${26 * pt}px;height:${13 * pt}px;border-width:${1.3 * pt}px;border-radius:${4 * pt}px"><u style="border-radius:${2.5 * pt}px"></u></span>
        </div></div></div>`;
  };
  const [px, py] = pts.at(-1);
  return `<!doctype html><meta charset="utf-8"><style>
    @font-face { font-family: BS; src: url('${font('bricolage-grotesque/600SemiBold/BricolageGrotesque_600SemiBold.ttf')}'); }
    @font-face { font-family: B; src: url('${font('bricolage-grotesque/800ExtraBold/BricolageGrotesque_800ExtraBold.ttf')}'); }
    @font-face { font-family: I; font-weight: 600; src: url('${font('instrument-sans/600SemiBold/InstrumentSans_600SemiBold.ttf')}'); }
    @font-face { font-family: I; font-weight: 700; src: url('${font('instrument-sans/700Bold/InstrumentSans_700Bold.ttf')}'); }
    * { margin: 0; box-sizing: border-box; }
    body { width: ${N * W}px; height: ${H}px; position: relative; overflow: hidden; background: ${GROUND}; }
    .bg { position: absolute; top: 0; height: ${H}px; }
    .head { position: absolute; text-align: center; }
    h1 { font: 800 ${148 * k}px/0.94 B; letter-spacing: -0.02em; } h1 span { display: inline-block; }
    .head p { margin-top: ${26 * k}px; font: 600 ${86 * k}px/1.1 BS; } .head p span { display: inline-block; white-space: nowrap; }
    .phone { position: absolute; background: #07090A; box-shadow: 0 0 0 ${3 * k}px rgba(255,255,255,.18), 0 ${50 * k}px ${90 * k}px rgba(0,0,0,.45); z-index: 2; } .rim { box-shadow: 0 0 0 ${3 * k}px rgba(238,242,234,.5), 0 0 ${70 * k}px rgba(238,242,234,.16); }
    .screen { position: absolute; background-size: cover; overflow: hidden; }
    .bar { position: absolute; left: 0; right: 0; top: 0; display: flex; align-items: center; justify-content: space-between; font: 700 1px I; color: ${CHALK}; }
    .bar i { position: absolute; left: 50%; transform: translateX(-50%); background: #000; border-radius: 99px; }
    .sig { display: flex; align-items: flex-end; } .sig u { background: ${CHALK}; }
    .bat { border: solid ${CHALK}; padding: 2px; display: flex; } .bat u { flex: 1; background: ${CHALK}; }
    .ball { position: relative; border-radius: 50%; display: grid; place-items: center; flex: none; overflow: hidden; }
    .ball::after { content: ''; position: absolute; inset: 0; border-radius: 50%; background: radial-gradient(circle at 34% 30%, rgba(255,255,255,.55), rgba(255,255,255,0) 30%), radial-gradient(circle at 50% 50%, rgba(0,0,0,0) 55%, rgba(0,0,0,.42) 100%); }
    .ball b { display: grid; place-items: center; border-radius: 50%; background: #F6F4EC; color: ${INK}; font: 800 1px B; z-index: 1; }
    .on { position: absolute; z-index: 4; filter: drop-shadow(0 ${10 * k}px ${12 * k}px rgba(0,0,0,.35)); }
    .pocket { position: absolute; z-index: 3; border-radius: 50%; background: radial-gradient(#000 58%, #0B1413); box-shadow: 0 0 0 ${16 * k}px ${FELT}, 0 0 0 ${30 * k}px #A8743F; }
    svg { position: absolute; inset: 0; z-index: 3; }
  </style>
  ${SLIDES.map(head).join('')}${SLIDES.map(phone).join('')}
  <div class="pocket" style="left:${px - 80 * k}px;top:${py - 80 * k}px;width:${160 * k}px;height:${160 * k}px"></div>
  <svg width="${N * W}" height="${H}"><filter id="chalk" filterUnits="userSpaceOnUse" x="0" y="${y0 - 100 * k}" width="${N * W}" height="${200 * k}"><feTurbulence type="fractalNoise" baseFrequency="1.6" numOctaves="1" result="n"/>
    <feColorMatrix in="n" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 -0.5 1.1"/><feComposite in="SourceGraphic" operator="in"/></filter>
    ${[[INK, 50, ' stroke-opacity=".22"'], [CHALK, 44, ' filter="url(#chalk)"']].map(([c, w, more]) => // an ink edge under the chalk: the line reads on the yellow slides too
      `<path d="M${pts.slice(0, -1).map(p => p.join(' ')).join(' L')} L${px - 60 * k} ${py}" fill="none" stroke="${c}" stroke-width="${w * k}" stroke-linecap="round" stroke-linejoin="round"${more}/>`).join('')}</svg>
  <div class="on" style="left:${pts[0][0] - D / 2}px;top:${pts[0][1] - D / 2}px">${ball(0, '', D)}</div>
  ${pts.slice(1, -1).map(([x, y], i) => `<div class="on" style="left:${x - D / 2}px;top:${y - D / 2}px">${ball(i + 1, SLIDES[i][2] === INK ? '#2A2E2F' : SLIDES[i][2], D)}</div>`).join('')}
  <div class="on" style="left:${px - 60 * k - D / 2}px;top:${py - D / 2}px">${ball(9, '#F2C230', D)}</div>`;
}

const b = await chromium.launch();
for (const [size, [W, H]] of Object.entries(SIZES)) {
  mkdirSync(`${out}/${size}`, { recursive: true });
  const p = await b.newPage({ viewport: { width: W * SLIDES.length, height: H } });
  const html = `${raw}/set-${size}.html`; writeFileSync(html, page(W, H));
  await p.goto(pathToFileURL(html).href); await p.evaluate(() => document.fonts.ready);
  // one headline size for the whole set: the largest at which every line fits 86% of a slide, capped
  const low = await p.evaluate(([W, k, room]) => {
    const spans = [...document.querySelectorAll('h1 span')], f = 148 * k;
    const size = Math.min(232 * k, ...spans.map(s => f * 0.86 * W / s.offsetWidth));
    document.querySelectorAll('h1').forEach(h => (h.style.fontSize = `${size}px`));
    const subs = [...document.querySelectorAll('.head p span')], g = 86 * k; // the line under it: one size, each in its room
    const sub = Math.min(g, ...subs.map((s, i) => g * room[i] * W / s.offsetWidth));
    document.querySelectorAll('.head p').forEach(p => (p.style.fontSize = `${sub}px`));
    return Math.max(...[...document.querySelectorAll('.head')].map(h => h.getBoundingClientRect().bottom)) / k;
  }, [W, W / 1320, SLIDES.map((s, i) => ROOM(i))]);
  if (low > 624) throw new Error(`${size}: the words end at ${low}, into the shot line`); // the line's top is at 634 on a high ball
  await p.waitForTimeout(500);
  for (const [i, [name]] of SLIDES.entries())
    await p.screenshot({ path: `${out}/${size}/${String(i + 1).padStart(2, '0')}-${name}.png`, clip: { x: i * W, y: 0, width: W, height: H } });
  // the contact sheet: each slide 300 px wide with a 12 px gap, on the store's white
  const pw = 300, ph = Math.round(pw * H / W);
  await p.setViewportSize({ width: (pw + 12) * SLIDES.length - 12, height: ph });
  writeFileSync(`${raw}/sheet-${size}.html`, `<body style="margin:0;background:#fff;display:flex;gap:12px">${SLIDES.map((s, i) => `<img width=${pw} height=${ph} src="${pathToFileURL(`${out}/${size}/${String(i + 1).padStart(2, "0")}-${s[0]}.png`).href}">`).join("")}`);
  await p.goto(pathToFileURL(`${raw}/sheet-${size}.html`).href); await p.waitForTimeout(300);
  await p.screenshot({ path: `${out}/preview-${size}.png` });
  await p.close();
}
await b.close();
