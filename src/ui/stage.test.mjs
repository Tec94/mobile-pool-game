// Run: npm test   (the stage the menus lay out for, and the panel's width on it)
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { SAY } from '../online/shelf.ts';
import { goalLine } from '../workshop/build.ts';
import { FIRST, SECOND, wordsOf } from '../workshop/names.ts';
import { linesOf, widthOf } from './letters.mjs';
import { answerH, benchSizes, bodyH, COUNT, dailySizes, FIT, fitGrid, homeSizes, KEY, ROW, learnRow, levelAt, listLinks, listNames, miniH, overflows, panelWidth, paySizes, room, setupSizes, snap, spread, stage, stretch, stripTitle, tabsH, tellRoom, tourSizes } from './stage.ts';
let n = 0; const ok = name => console.log(`ok ${++n} ${name}`);
const eq = (a, b, msg) => assert.deepStrictEqual(a, b, msg);

{ // the height decides the scale: never a hair under the base, so a >= 430 check holds
  for (let h = 431; h <= 2200; h++) {
    const s = stage(10000, h, true);
    assert.ok(s.height >= 430, `${h}: landscape stage ${s.height} tall`);
    assert.ok(Math.abs(s.height * s.scale - h) <= 0.01 * s.scale && Math.abs(s.width * s.scale - 10000) <= 0.01 * s.scale, `${h}: the stage covers the window`);
  }
  for (let h = 845; h <= 2200; h++) {
    const s = stage(Math.round(h * 0.6), h, true);
    assert.ok(s.height >= 844, `${h}: portrait stage ${s.height} tall`);
    assert.ok(Math.abs(s.height * s.scale - h) <= 0.01 * s.scale, `${h}: the portrait stage covers the window`);
  }
  eq(stage(2000, 864, true).height, 430, '2000 x 864: a 430 pt stage, not 429.99999999999994');
  ok('the height decides');
}
{ // a slider's handle under the finger: its centre on each step gives that step, on a short and a long track
  for (const bar of [154, 244]) for (let v = 0; v <= 10; v++) eq(levelAt(8 + v / 10 * (bar - 16), bar, 16), v, `${bar}: step ${v}`);
  eq([levelAt(-40, 154, 16), levelAt(0, 154, 16), levelAt(154, 154, 16), levelAt(206, 154, 16)], [0, 0, 10, 10], 'past an end is that end');
  ok('a slider');
}
{ // the width decides, and the edges
  for (let w = 853; w <= 3000; w += 7) {
    const s = stage(w, Math.round(w * 0.6), true);
    assert.ok(s.width >= 852 && Math.abs(s.width * s.scale - w) <= 0.01 * s.scale, `${w}: landscape stage ${s.width} wide`);
  }
  eq(stage(1280, 720, true), { scale: 1280 / 852, width: 852, height: 479.25 }, 'a 16:9 window: the width decides, 852 x 479');
  eq(stage(942, 558, true), { scale: 942 / 852, width: 852, height: 504.69 }, '942 x 558: 852 x 505');
  eq(stage(2000, 860, true), { scale: 2, width: 1000, height: 430 }, 'a very wide window: the height decides');
  eq(stage(852, 393, true), { scale: 1, width: 852, height: 393 }, 'a window below the base keeps scale 1');
  eq(stage(390, 844, true), { scale: 1, width: 390, height: 844 }, 'a portrait phone keeps scale 1');
  eq(stage(2000, 1200, false), { scale: 1, width: 2000, height: 1200 }, 'native is always the window');
  eq(stage(800, 800, true).scale, 1, 'a square window is portrait, shorter than 844: scale 1');
  ok('the width decides, native and small windows');
}
{ // the panel
  eq(panelWidth(false, 16, 390, 844), 358, 'portrait: the body\'s width');
  eq(panelWidth(true, 16, 667, 375), Math.min(268, 0.36 * 635), 'a short landscape phone: 36% of the body');
  eq(panelWidth(true, 16, 1000, 390), 268, 'capped at 268 pt');
  eq(panelWidth(true, 16, 1000, 390, true), 360, 'wide: capped at 360 pt');
  eq(panelWidth(true, 16, 667, 375, true), 0.46 * 635, 'wide: 46% of the body');
  eq(panelWidth(true, 16, 1000, 430, true), 360, 'wide never grows');
  eq(panelWidth(true, 16, 1000, 450), 268 + 50 * 1.2, 'taller than 400 pt: grows 1.2 pt a point');
  eq(panelWidth(true, 16, 1200, 600), 360, 'grows to 360 pt at most');
  eq(panelWidth(true, 16, 852, 600), 852 - 32 - 16 - 520, 'and leaves the choices 520 pt');
  eq(panelWidth(true, 16, 700, 600), 0.36 * 668, 'but never under its own width');
  ok('the panel');
}
{ // Play's body and the Daily Table's days from the window alone, against what the web build measured with onLayout before
  eq([bodyH(true, 393, 0, 0), bodyH(false, 844, 47, 34), bodyH(true, 320, 0, 0, 8)], [335, 723, 270], 'under the strip and over the foot');
  const home = (w, height, o) => homeSizes({ land: w > height, height, top: 0, bottom: 0, row: 30, lost: 0, ...o });
  eq([[852, 393], [667, 375], [640, 360], [568, 320]].map(([w, h]) => home(w, h).h), [323, 305, 290, 258], 'landscape');
  eq(home(568, 320), { flat: true, foot: 8, least: 258, h: 258, scrolls: false }, '568x320 is flat, and fits to the point');
  eq(home(360, 744), { flat: false, foot: 16, least: 470, h: 638, scrolls: false }, '360x800 over the tabs');
  eq(home(320, 512).h, 470, 'a body too short keeps its least height'); eq([home(320, 512).scrolls, home(640, 360, { lost: 11 }).scrolls, home(640, 360, { lost: 10 }).scrolls], [true, true, false], 'and scrolls');
  eq(home(360, 744, { row: 15 }).h, 653, 'a phone, whose second row is the XP line, has 15 pt more'); eq([home(640, 349).flat, home(640, 350).flat], [true, false], 'flat under 350 pt');
  const days = (w, height, weeks, chip = false, o = {}) => { const land = w > height; return dailySizes({ land, height, top: 0, bottom: 0, fs: 1, inner: panelWidth(land, 16, w, height) - 24, chip, weeks, ...o }); };
  for (const [w, h, end] of [[320, 568, 625], [360, 640, 575], [360, 800, 415], [375, 667, 557], [389, 844, 387], [640, 360, 710], [667, 375, 695], [852, 393, 677]]) assert.ok(Math.abs(days(w, h, 9, w < 430).end - end) < 0.5, `${w}x${h}: nine weeks open ${end} pt down, not ${days(w, h, 9, w < 430).end}`);
  for (const [w, h, rows, th, gap] of [[320, 568, 2, 93, 13], [360, 640, 2, 95, 20], [360, 800, 4, 92.5, 13], [375, 667, 3, 80.4, 13], [389, 844, 4, 95, 19], [852, 393, 1, 96, 13]]) {
    const d = days(w, h, 1); eq([d.rows, d.end], [rows, 0], `${w}x${h}: the rows of a new player, no scroll`); assert.ok(Math.abs(d.th - th) < 0.2 && Math.abs(d.gap - gap) < 0.2, `${w}x${h}: ${d.th} pt rows, ${d.gap} pt apart`);
  }
  assert.ok(Math.abs(days(390, 844, 9, true, { top: 47, bottom: 34 }).end - 453) < 0.5, 'a notched phone');
  eq(days(320, 568, 1, false, { top: 24, bottom: 48 }).pic, (0.6 * 444 - 136) / 0.56, 'a short phone: the table gives way, so the panel keeps to 60% of the body');
  eq(days(320, 568, 1, true, { top: 24, bottom: 48 }).pic, (0.6 * 444 - 148) / 0.56, 'the run chip takes 12 pt more of the 60%');
  assert.ok(Math.abs(days(360, 800, 1, false, { top: 24, bottom: 24, fs: 1.3 }).th - 82.94) < 0.01, 'at text 1.3 the panel head is taller, the rows lower');
  eq([days(852, 391, 3).end, days(852, 390, 3).end], [0, 26], 'over by 1 pt still fits, as Scroll counts it; by 2 it scrolls');
  assert.ok(Math.abs(days(400, 429, 9).end - 678.6) < 0.01 && Math.abs(days(400, 430, 9).end - 684.2) < 0.01, 'Play is 58 pt tall under 430 pt, else 64');
  ok('Play and the Daily Table');
}
{ // Learn where no grid fits: the strip stands from the first draw only where the tiles do overflow
  const row = (width, next) => learnRow(7, 150, 16, width, next); // 13 lessons, 1130 pt with the sides
  eq([row(852, 0), row(852, 5), row(852, 12), row(852, -1)], [{ x: 0, starts: 'more' }, { x: 158, starts: 'more' }, { x: 304, starts: 'end' }, { x: 0, starts: 'more' }], 'the next lesson in view, the end at most, all passed at the start');
  eq([row(1128, 12), row(1129, 12), row(1140, 12)], [{ x: 28, starts: 'end' }, { x: 0, starts: undefined }, { x: 0, starts: undefined }], 'rows that fit: no strip, no scroll');
  eq(row(360, 12), { x: 790, starts: 'end' }, '6 pt from the end counts as the end, as in Scroll');
  eq([overflows(5, 100, 13, 532, 20), overflows(5, 100, 13, 531, 20), overflows(5, 100, 13, 552, 0), overflows(5, 100, 13, 551, 0)], [false, true, false, true], 'five rows and four gaps, 552 pt');
  ok('Learn with no grid that fits');
}
{ eq([tabsH(9, 9), tabsH(9, 3), tabsH(10, 3)], [43, 139, 187], 'one row in landscape, rows of three in portrait'); ok('the pack tabs of Scenarios'); }
// how many lines words take in a box w wide: mins = the narrowest box, at text 1, that holds them on 1, 2, 3 or 4 lines (the game's fonts in a browser, as every width of words below)
const lines = (w, mins) => { const n = mins.findIndex(m => w >= m); return n < 0 ? 9 : n + 1; };
{ // the match setup: the parts fill the room and no more, at every window, text size and state
  const bad = [], nameOnly = [], wide = [];
  for (const [width, height, top = 0, sides = 0, bottom = 0] of [[852, 393], [844, 390, 0, 59, 21], [812, 375, 0, 50, 21], [667, 375], [640, 360], [640, 360, 0, 24, 0], [568, 320], [568, 320, 0, 59, 21], [568, 320, 24, 48, 0], [640, 360, 24, 48, 0], [430, 932], [393, 852, 59, 0, 34], [390, 844], [375, 667], [360, 800], [360, 640, 24, 0, 20], [360, 640, 24, 0, 48], [320, 568], [320, 568, 20], [320, 568, 24, 0, 48]])
    for (const fs of [1, 1.15, 1.3]) for (const quick of [true, false]) for (const chalk of quick ? [true, false] : [false]) {
      const land = width > height, side = Math.max(16, sides + 12), at = `${width}x${height} ${top}/${bottom} text ${fs} ${quick ? 'quick' : 'pass'}${chalk ? ' chalk' : ''}`;
      const s = setupSizes({ land, width, height, side, top, bottom, fs, panelW: panelWidth(land, side, width, height, !quick), quick, chalk });
      const col = (gap, parts) => parts.reduce((a, b) => a + b, 0) + gap * (parts.length - 1), is = (yes, msg) => yes || bad.push(`${at}: ${msg}`);
      const tableH = s.table ? miniH(s.table) : 0, small = s.row + 3; // a Rules or Chalk key with its lip
      const choices = col(s.gap, [KEY, small, ...(chalk && !s.together ? [small] : []), s.hand, ...(quick ? [s.detail] : [])]);
      const panel = 25 + col(s.pg, [s.headH, s.termsH, ...(land || s.table ? [tableH] : []), ...(quick ? [s.payH] : []), ...(land ? [s.cta] : [])]); // landscape keeps the table's box when it is empty
      is(Object.values(s).every(v => typeof v === 'boolean' || Number.isFinite(v)), 'a size is not a number');
      is(Math.abs((land ? choices : col(s.gap, [panel, choices, s.cta])) - s.room) < 0.01, `the choices take ${choices}, not the room`);
      if (land) is(panel <= s.room + 0.01, `the table runs ${(panel - s.room).toFixed(1)} pt past its box`);
      is(s.table >= 0 && s.table <= s.inner, `a table ${s.table} wide`);
      is(s.row >= (14.5 + 13) * fs && s.row + 3 + 8 >= 44, `a Rules or Chalk face ${s.row} tall`); // the line boxes of the chalk and its tip (the rules' two lines are 1.5 pt more, their letters are not); its lip and touch area
      if (!s.pays) nameOnly.push(at);
      is(s.hand >= (s.pays ? 13 + 33 * fs : 9 + 18 * fs) - 0.01, `a hand ${s.hand.toFixed(1)} tall, under a card's name${s.pays ? ', pay' : ''} and edges`);
      is(s.table === 0 || land || !quick || (s.pays && s.ball > 0), 'the table leaves no room for a card with its ball and pay');
      if (quick) {
        const about = lines((s.left - 28 - 31.6 * fs) / fs, [403, 224, 153, 117]); // the Rival's sentence beside "All 8 ›"
        if (about > s.aboutLines) wide.push(`${at}: sentence`);
        is(s.text >= 16 * s.aboutLines * fs && s.detail >= s.text + KEY, 'the detail does not hold its lines');
        const keys = s.together ? (s.close ? 78 : 106) + (42.5 + (s.bare ? 0 : 92) + (s.tip ? 147 : 93.5)) * fs : chalk ? 62 + 147 * fs : 0; // "Rules", the rules on two lines and "›"; the switch and its words
        is(keys <= s.left, `the Rules and Chalk keys need ${keys.toFixed(1)} of ${s.left.toFixed(1)}`);
        for (const [row, need] of [['Mood', 116 + 113.9 * fs], ['race', 177 + 70.6 * fs]]) if (need > s.left) wide.push(`${at}: ${row}`); // the three moods and Reset; the game keys, one with a lock, and the race's, without their captions
        const who = (89.9 + (s.vs ? 12.2 : 0)) * fs + (s.vs ? 16 : 8) + 32 * (s.you + s.foe); // "You", "vs", "Rival 6.5" and the balls
        is(who <= s.inner && s.headH >= Math.max(18 * fs, s.you || s.foe ? 26 : 0), `the head needs ${who.toFixed(1)} of ${s.inner.toFixed(1)}, and is ${s.headH} tall`);
        const pay = s.xpW + s.coinW + 2 * s.payGap + 13 + (s.pay2 ? 0 : 93.8 * fs); // the two columns and the coin, on one line after "Win, no fouls · ×2"
        is(s.xpW >= 53.3 * 1.05 * fs && s.coinW >= 33.6 * 1.05 * fs && ((pay <= s.inner + 0.01 && s.payGap >= 2) || (width === 568 && sides === 59 && fs === 1.3)), `the pay needs ${pay.toFixed(1)} of ${s.inner.toFixed(1)}`); // "8,640 XP" and "5,760", 5% wider; past the inner edge only in the window no phone has
        const card = 9 + (s.ball && s.ball + 4) + 18 * fs + (s.small ? 0 : 4 + 14 * fs) + (s.pays ? 4 + 15 * fs : 0); // edges and lip, ball, name, strength, pay
        is(57.6 * fs <= s.cardW - 8 && s.ball <= s.cardW - 8 && card <= Math.min(190, s.hand) + 0.01, `"Regular" and a ball of ${s.ball.toFixed(1)} in a card ${s.cardW} x ${s.hand.toFixed(1)}`);
      }
      if (!quick) { // "Montgomery Lee" is 110 pt at 13.5 pt: whole in its field, between the balls, the "vs" and their gaps
        const g = s.trim ? 4 : 8, field = (s.inner - (s.balls ? 2 * (26 + g) : 0) - (s.vs ? 12.2 * fs + g : 0) - g) / 2 - (s.trim ? 8 : 16) - 1, pt = s.nameSize * fs;
        is(field >= 110 * pt / 13.5 - 0.01, `a name of 14 letters needs ${(110 * pt / 13.5).toFixed(1)}, not ${field.toFixed(1)}`);
        is(pt >= (!sides ? 12 : width === 568 ? 9 : 11.8), `a name in letters of ${pt.toFixed(1)} pt`);
      }
      is(s.termsH >= 15 * [272, 174, 96].findIndex(w => (s.inner + 8) / fs >= w) * fs + 15 * fs - 0.01, 'the terms need more lines');
      if (!quick) is(s.rackBall >= 12 && 5 * s.rackBall + 10 <= (s.left - 8) / 2 && 4.47 * s.rackBall + 17 + 18 * fs <= Math.min(340, s.hand), `a rack of ${s.rackBall} pt balls`);
    }
  eq(bad, []);
  eq(wide, ['1.15 quick chalk: race', '1.15 quick: race', ...['quick chalk', 'quick'].flatMap(q => ['sentence', 'Mood', 'race'].map(row => `1.3 ${q}: ${row}`))].map(x => `568x320 0/21 text ${x}`), 'what does not fit the choices: only in a window no phone has');
  eq(nameOnly, ['568x320 0/21 text 1.3 quick chalk', '568x320 0/21 text 1.3 quick', '568x320 24/0 text 1.15 quick chalk', '568x320 24/0 text 1.15 quick', '568x320 24/0 text 1.3 quick chalk', '568x320 24/0 text 1.3 quick',
    '320x568 20/0 text 1.3 quick chalk', '320x568 24/48 text 1.3 quick chalk', '320x568 24/48 text 1.3 quick'], 'where a card has no room for its pay');
  ok('the match setup');
}
{ // what comes only where it fits: there wherever its words, as measured, leave it the room, and gone where they do not, at every width of a phone
  const bad = [];
  for (let width = 320; width <= 932; width++) for (const height of [width - 1, width + 1]) for (const fs of [1, 1.15, 1.3]) {
    const land = width > height, s = setupSizes({ land, width, height, side: 16, top: 0, bottom: 0, fs, panelW: panelWidth(land, 16, width, height), quick: true, chalk: true });
    const fits = { raceCap: 189 + 122.5 * fs, moodCap: 124 + 152.1 * fs, sheetBall: 196 + 92.4 * fs, ...(land && { tip: 78 + 189.5 * fs }) }; // the captions before their rows; "Rules ›" beside the switch with its longest words; "Regular" and its bars in half the sheet
    for (const [part, need] of Object.entries(fits)) if (s[part] ? need > s.left : need < s.left - 4) bad.push(`${width} wide, ${land ? 'landscape' : 'portrait'}, text ${fs}: ${part} needs ${need.toFixed(1)} of ${s.left.toFixed(1)}`);
  }
  eq(bad, []);
  ok('what comes only where it fits');
}
{ // the Tournament setup: no part over another at any window and text size. No size may depend on the players or the game, so the function does not take them.
  const WORDS = [214, 118, 87, 59], NOTE = [270, 135, 97, 74], DETAIL = [394, 214, 138, 113], bad = [], gone = {};
  for (const [width, height, top = 0, sides = 0, bottom = 0] of [[852, 393], [844, 390, 0, 59, 21], [812, 375, 0, 50, 21], [667, 375], [640, 360], [640, 360, 0, 24, 0], [568, 320], [568, 320, 0, 59, 21], [568, 320, 24, 48, 0], [640, 360, 24, 48, 0], [430, 932], [393, 852, 59, 0, 34], [390, 844], [375, 667], [360, 800], [360, 640, 24, 0, 20], [360, 640, 24, 0, 48], [320, 568], [320, 568, 24, 0, 48]])
    for (const fs of [1, 1.15, 1.3]) {
      const land = width > height, side = Math.max(16, sides + 12), at = `${width}x${height}${sides ? ` in ${sides}` : ''} ${top}/${bottom} text ${fs}`;
      const s = tourSizes({ land, width, height, side, top, bottom, fs, panelW: panelWidth(land, side, width, height) }), is = (yes, msg) => yes || bad.push(`${at}: ${msg}`);
      const col = (gap, parts) => { const p = parts.filter(h => h > 0); return p.reduce((a, b) => a + b, 0) + gap * (p.length - 1); };
      const nums = Object.entries(s).filter(([, v]) => typeof v === 'number'); nums.forEach(([k, v]) => is(Number.isFinite(v) && v >= 0, `${k} is ${v}`));
      // what each part needs in the panel's width, against the height it gets
      const chips = 2 * (30 + 34 * fs) + 4, noteW = s.beside ? s.inner - 8 - chips : s.inner, noteNeeds = s.note ? 15 * lines(noteW / fs, NOTE) * fs : 0, chipsNeed = chips <= s.inner ? 22 : 48;
      is(s.prizeH >= (s.beside ? Math.max(noteNeeds, chipsNeed) : col(4, [noteNeeds, chipsNeed])) - 0.01, `the prize needs more than ${s.prizeH}`);
      is(!s.words || s.wordsH >= 15 * lines(s.inner / fs, WORDS) * fs - 0.01, `the medals' words need more than ${s.wordsH}`);
      is(s.wonH >= Math.max(s.medal, s.wonText ? 15 * fs : 0) && 3 * s.medal + 10 + (s.wonText ? 5 + 67.2 * fs : 0) <= s.inner + 0.01, '"Medals won" and its trophies do not fit side by side');
      is(s.title * 6.56 * fs + (s.clock ? 10 + 42 * fs + (s.clock > 1 ? 19 : 0) : 0) <= s.inner && s.title * fs >= 11, `the cup's name at ${s.title.toFixed(1)}`);
      is(s.text >= 16 * lines(s.left / fs, DETAIL) * fs - 0.01, `the line under the cards needs more than ${s.text}`);
      // the panel's parts and gaps, in its room; the choices the same
      const medals = s.tree === 'beside' ? s.wordsH : s.wonH + (s.words ? s.wordsH + 2 : 0);
      const panel = 25 + col(s.pg, [s.headH, s.treeH, medals, s.prizeH, land ? s.cta : 0]), choices = col(s.gap, [KEY + (s.over ? 2 + 14 * fs : 0), s.row + 3, s.hand, s.text]);
      if (land) is(panel <= s.room + 0.01, `the panel runs ${(panel - s.room).toFixed(1)} pt past its room`);
      is(Math.abs((land ? choices : col(s.gap, [panel, choices, s.cta])) - s.room) < 0.01, `the choices take ${choices.toFixed(1)}, not the room`);
      is(s.hand >= 13 + 32 * fs - 0.01, `a hand ${s.hand.toFixed(1)} tall, under a card's name and strength`);
      is(s.nameSize * 4.13 * fs <= s.cardW - 8, 'a cup\'s name past its card');
      const rules = 64 + (s.show === 'rules' ? 0 : 8) + (74.9 + (s.show === 'rules' ? 0 : 38.2) + (s.show === 'name' ? 0 : 92)) * fs; // the game keys beside "Rules", the rules on two lines and "›"
      is(rules <= s.left, `the game and Rules keys need ${rules.toFixed(1)} of ${s.left.toFixed(1)}`);
      is(!s.level || 23 + 42.6 * fs <= s.cardW, `"Level 30" by the lock in a card ${s.cardW.toFixed(1)} wide`);
      is(s.cup <= s.cardW - 8 && 13 + (s.cup && s.cup + 4) + 32 * fs <= Math.min(260, s.hand) + 0.01, `a trophy of ${s.cup.toFixed(1)} in a card ${s.hand.toFixed(1)} tall`);
      is(s.tree ? s.treeH >= 22 + 15 * fs : s.treeH === 0, `a bracket ${s.treeH} tall`); // whole or not at all
      is((!s.tree || s.words) && (!s.words || s.note), 'the parts go out of order');
      const out = [!s.tree && 'bracket', !s.words && 'words', !s.note && 'note'].filter(Boolean).join(); if (out) gone[at] = out;
    }
  eq(bad, []);
  eq(gone, {
    '640x360 0/0 text 1.3': 'bracket', '640x360 in 24 0/0 text 1.3': 'bracket',
    '568x320 0/0 text 1.15': 'bracket', '568x320 0/0 text 1.3': 'bracket,words',
    '568x320 in 59 0/21 text 1': 'bracket,words', '568x320 in 59 0/21 text 1.15': 'bracket,words,note', '568x320 in 59 0/21 text 1.3': 'bracket,words,note',
    '360x640 24/48 text 1.3': 'bracket', '320x568 0/0 text 1.15': 'bracket', '320x568 0/0 text 1.3': 'bracket',
    '568x320 in 48 24/0 text 1': 'bracket,words', '568x320 in 48 24/0 text 1.15': 'bracket,words,note', '568x320 in 48 24/0 text 1.3': 'bracket,words,note',
    '640x360 in 48 24/0 text 1.3': 'bracket,words',
    '320x568 24/48 text 1': 'bracket', '320x568 24/48 text 1.15': 'bracket', '320x568 24/48 text 1.3': 'bracket,words',
  }, 'what has no room');
  ok('the Tournament setup');
}
{ // the grid (Learn: 13 lessons and the free table)
  const mini = w => w / 2 + Math.max(4, w * 0.06), lesson = t => 16 + mini(t - 16) + 7 + (t < 130 ? 33 : 37) + 5, table = t => 14 + mini(t - 14) + 6 + 20 + 5;
  const shape = g => g && `${g.cols}x${g.rows}`;
  eq(shape(fitGrid(14, 820, 323, 8, 13, lesson, 84)), '7x2', 'Learn on an 852 x 393 stage: 7 x 2');
  eq(shape(fitGrid(14, 820, 435, 8, 13, lesson, 84)), '5x3', 'Learn on an 852 x 505 stage: 5 x 3');
  eq(fitGrid(14, 635, 305, 8, 13, lesson, 84), null, 'Learn on a 667 x 375 phone: nothing fits, it scrolls sideways');
  eq(shape(fitGrid(12, 820, 268, 8, 13, table, 90)), '6x2', 'Scenarios on an 852 x 393 stage: 6 x 2');
  eq(shape(fitGrid(12, 820, 360, 8, 13, table, 90)), '4x3', 'a taller room: larger tiles in fewer columns');
  eq(fitGrid(12, 820, 360, 8, 13, table, 90, 6), { cols: 6, rows: 2, w: 130 }, 'unless six across fit at the full width');
  eq(fitGrid(12, 820, 200, 8, 13, table, 90, 6), fitGrid(12, 820, 200, 8, 13, table, 90), 'where they do not fit, the largest tiles as before');
  for (const [w, h] of [[820, 323], [820, 435], [358, 620], [1000, 300]]) {
    const g = fitGrid(14, w, h, 8, 13, lesson, 1);
    assert.ok(g.cols * g.w + (g.cols - 1) * 8 <= w && g.rows * lesson(g.w) + (g.rows - 1) * 13 <= h && g.cols * g.rows >= 14, `${w} x ${h}: the grid fits its room`);
  }
  ok('the grid');
}
{ // whole device pixels
  for (const k of [1, 2, 3, 942 / 852, 1280 / 852 * 2, 1.5 * 3]) for (const len of [2, 14.2, 16.3, 0.1]) {
    const v = snap(len, k), px = v * k;
    assert.ok(Math.abs(px - Math.round(px)) < 1e-9 && px >= 1 && (len * k < 1 || Math.abs(v - len) <= 0.5 / k), `${len} pt at ${k} px/pt: ${v}`);
  }
  eq([snap(14.2, 1), snap(14.2, 2), snap(14.2, 3)], [14, 14, 14 + 1 / 3], 'a 14.2 pt block: 14 px on a 1x screen, 28 on 2x, 43 on 3x');
  ok('whole device pixels');
}
{ // the rows take the spare height
  eq(stretch(323, 2, 118, 13, 160), { th: 147.5, gap: 20 }, 'Learn on an 852 x 393 stage: tiles a quarter taller, gaps 20 pt, 8 pt left below');
  eq(stretch(323, 2, 140, 13, 160), { th: 155, gap: 13 }, 'the room stops the tiles first');
  eq(stretch(400, 2, 150, 13, 160), { th: 160, gap: 20 }, 'never past max');
  eq(stretch(400, 2, 170, 13, 160).th, 170, 'never under the natural height');
  eq(stretch(300, 1, 100, 13), { th: 125, gap: 13 }, 'one row: no gap to grow');
  for (const [h, rows, t0] of [[323, 2, 118], [435, 3, 136], [354, 2, 110], [620, 4, 98]]) {
    const r = stretch(h, rows, t0, 13);
    assert.ok(rows * r.th + (rows - 1) * r.gap <= h + 1e-9 && r.gap <= 20 && r.th <= 1.25 * t0, `${h} pt, ${rows} rows: inside the room`);
  }
  ok('the rows take the spare height');
}
{ // the room under the safe area
  eq([room(844, 0, 0), room(844, 47, 34), room(812, 44, 34), room(800, 24, 0)], [844, 779, 750, 776], 'a bare window, an iPhone 14, an iPhone X, an Android with a status bar');
  ok('the room under the safe area');
}
{ // the spare height spreads above, between and under the rows
  eq(spread(323, 2, 118, 13, 160), { th: 155, gap: 13, top: 0 }, 'Learn on an 852 x 393 stage: the tiles take it all');
  eq(spread(400, 2, 118, 13, 160), { th: 160, gap: 13 + 67 / 3, top: 67 / 3 }, 'tiles to max, then three even spaces');
  eq(spread(600, 2, 110, 13, 137.5), { th: 137.5, gap: 40, top: 27 }, 'each space 40 pt at most with the gap; the rest goes below');
  eq(spread(200, 2, 110, 13, 160).th, 110, 'never under the natural height');
  for (const [h, rows, t0, max] of [[323, 2, 118, 160], [435, 3, 110, 137.5], [504, 2, 110, 137.5], [620, 1, 98, 160]]) {
    const r = spread(h, rows, t0, 13, max);
    assert.ok(r.top + rows * r.th + (rows - 1) * r.gap <= h + 1e-9 && r.gap <= 40 && r.th <= max && r.top >= 0, `${h} pt, ${rows} rows: inside the room`);
  }
  ok('the spare height spreads');
}
{ // the pay table at a match's end: every row whole with the largest sums, and unchanged where there is room
  eq(paySizes(342, 1, '72', '48', 9, false), { gap: 6, cell: 74, name: 74, size: 24 }, '390 wide, a small win: the full sizes');
  eq(paySizes(272, 1, '72', '48', 9, false).size, 24, '320 wide, a small win: the full letters');
  const WORDS = { 'Match win': 60.5, Match: 37.3 }, CHIP = 42.6, big = { 2: 30.2, 5: 65.5, 6: 80.6 }, small = { 2: 15.6, 5: 34.9, 6: 42.7 }; // measured widths, by the letters of a number
  for (const w of [256, 272, 312, 327, 342, 345, 364]) for (const fs of [1, 1.15, 1.3]) for (const twice of [false, true]) for (const word in WORDS) for (const [xp, coins] of [['72', '48'], ['8,640', '5,760'], ['24,464', '12,320']]) { // 8,640 and 5,760: a Masters win with a chalk; the last: five racks of the best shots on top
    const s = paySizes(w, fs, xp, coins, word.length, twice), n = Math.max(xp.length, coins.length), at = `${w} pt, text ${fs}, ${word}, ${xp}${twice ? ', chalk' : ''}`, nums = 2 * s.cell + 40 + 5 * s.gap;
    assert.ok(Math.max(s.name, WORDS[word] * fs) + (twice ? CHIP + s.gap : 0) + nums <= w + 0.01, `${at}: a row runs past its edge`);
    assert.ok(big[n] * s.size / 24 <= s.cell, `${at}: the total is wider than its column`);
    if (w >= 272 || fs === 1 || n < 6) assert.ok(small[n] <= s.cell, `${at}: a row's number is wider than its column`);
  }
  const near = (v, want, msg) => assert.ok(Math.abs(v - want) < 0.01, `${msg}: ${v}, not ${want}`), max = (w, xp = '8,640', coins = '5,760') => paySizes(w, 1, xp, coins, 9, true);
  near(max(272).cell, 54.9, 'a chalk win at 320 wide: the column'); near(max(272).size, 19.24, 'its total'); near(max(272, '24,464', '12,320').size, 15.69, 'five figures at 320 wide');
  eq(max(364, '24,464', '12,320').size, 24, '852 wide: full letters'); eq(paySizes(364, 1, '24,464', '12,320', 9, false).cell, 93, '852 wide: the full column');
  eq([max(280).gap, max(290).gap, max(300).gap], [3, 4.5, 6], 'the gap opens from 3 to 6 pt');
  for (const [xp, coins] of [['72', '48'], ['8,640', '5,760'], ['24,464', '12,320']]) for (const fs of [1, 1.3]) for (const twice of [false, true]) for (let w = 257; w <= 400; w++)
    assert.ok(paySizes(w, fs, xp, coins, 9, twice).size >= paySizes(w - 1, fs, xp, coins, 9, twice).size, `${w} pt, ${xp}: a wider row never has a smaller total`);
  for (let w = 0; w <= 1000; w++) { const s = paySizes(w, 1.3, '24,464', '12,320', 9, true); assert.ok(s.size >= 1 && s.cell >= 1 && s.name >= 0, `${w} pt: every size is positive (Android throws on a font size under 1)`); }
  ok('the pay table');
}
{ // the strip's title beside two chips of five characters
  eq([stripTitle(360), stripTitle(389)], [20, 20], 'full letters from 360 wide');
  assert.ok(Math.abs(stripTitle(320) - 14.53) < 0.01 && stripTitle(355) === 20 && stripTitle(354) < 20, `14.53 pt at 320 wide, full from 355: ${stripTitle(320)}, ${stripTitle(355)}`);
  for (let w = 0; w <= 1000; w++) assert.ok(stripTitle(w) >= 12, `${w} wide: never under 12 pt (Android throws on a font size under 1)`);
  const TITLES = { 'Send feedback': 148.5, Leaderboards: 137.5, 'Pass and play': 136.3, 'Career · done': 130.8 }, CUPS = { 'Legends Cup': 126.1 }; // at 20 pt
  for (const width of [320, 340, 360, 375]) for (const [t, w, extra] of [...Object.entries(TITLES).map(([t, w]) => [t, w, 0]), ...Object.entries(CUPS).map(([t, w]) => [t, w, 24 + 5])])
    assert.ok(w * stripTitle(width) / 20 + extra <= width - 32 - 30 - 2 * 60.5 - 3 * 5, `${width} wide: ${t}`);
  ok('the strip title');
}
{ // Settings as one list: a name and its keys on one line
  const L = { Off: 19.5, 'Only the 8-ball': 88.1, 'Every shot': 62.2, '8-ball only': 63.1, 'Every ball': 57.2, Auto: 28.8, Landscape: 65.5, Portrait: 46.2, Colours: 46.7, 'One colour': 65.3 }; // measured at text size 1
  const ROWS = [['Every shot', 'Only the 8-ball'], ['Off', '8-ball only', 'Every ball'], ['Auto', 'Landscape', 'Portrait'], ['Colours', 'One colour']];
  for (let w = 320; w <= 430; w++) for (const fs of [0.82, 0.85, 0.88, 0.94, 1, 1.15, 1.3]) {
    const { snug, name } = listNames(w - 32, fs), at = `${w} wide, text ${fs}`;
    for (const r of ROWS) assert.ok(name + r.reduce((a, k) => a + Math.max(36, L[k] * fs + (snug ? 8 : 16)), 4 * (r.length - 1)) <= w - 32, `${at}: ${r} run past the edge`);
    assert.ok(name >= 47.4 * fs && name <= 111, `${at}: the longest word of a name beside keys or a bar, "sounds"`);
  }
  eq([listNames(288, 1), listNames(328, 1), listNames(343, 1), listNames(358, 1.3)], [{ snug: true, name: 105 }, { snug: false, name: 111 }, { snug: false, name: 111 }, { snug: false, name: 111 }], 'snug at 320 wide; as before from 360, and at 390 with the largest text');
  eq(listNames(328, 1.15), { snug: true, name: 111 }, 'snug, and the names never wider than before');
  assert.ok(listNames(100, 1.3).name === 60, 'never a negative width');
  ok('the names of the settings list');
}
{ // the links of that list: three on the web, a fourth ("Rate") on the phones
  const W = { 3: 154.8, 4: 187.1 }, NAME = 52.9; // measured at text size 1
  for (let w = 320; w <= 430; w++) for (const fs of [0.82, 0.85, 0.88, 0.94, 1, 1.118, 1.15, 1.235, 1.3]) for (const n of [3, 4]) {
    const { spread, grow } = listLinks(w - 32, fs, n), k = Math.min(fs, grow), at = `${w} wide, text ${fs}, ${n} links`;
    assert.ok((spread ? NAME * fs + 8 + 7.9 * (n - 1) : 111 + 16 * (n - 1)) + W[n] * k <= w - 32 + 0.5, `${at}: past the edge`);
    assert.ok(grow <= 1.3, `${at}: never over the cap of every label`);
    assert.ok(spread || k === fs, `${at}: beside the 111 pt name the links have the full text size`);
  }
  const at = (w, fs, n) => { const { spread, grow } = listLinks(w - 32, fs, n); return [spread, grow >= fs]; };
  eq([at(320, 1, 3), at(360, 1.15, 3), at(360, 1, 4), at(375, 1, 4), at(379, 1, 4), at(390, 1.3, 4), at(320, 1.3, 4)],
    [[true, true], [false, true], [true, true], [true, true], [false, true], [true, true], [true, false]], 'spread where they do not fit, and at 320 wide the largest text is held');
  eq(listLinks(428, 2, 4).grow, 1.3, '460 wide, system text 2: the cap');
  eq(+listLinks(328, 1.3, 4).grow.toFixed(3), 1.214, '360 wide, the largest text: as far as four links fit');
  eq(listLinks(344, 1.3, 4).grow, 1.3, '376 wide: the full text size');
  assert.ok(listLinks(100, 1.3, 4).grow === 1, 'never under text size 1');
  ok('the links of the settings list');
}
{ // the Workshop: 12 cards with nothing cut and nothing that scrolls, at every window of its spec and at the largest text
  assert.ok(ROW >= 44 && ROW >= KEY, 'on a phone a key takes no touch outside its row: a row of keys is 44 pt or more');
  for (const [w, h, top, bottom] of [[320, 568, 20, 0], [320, 568, 0, 0], [375, 667, 20, 0], [390, 844, 47, 34], [430, 932, 59, 34], [640, 360, 0, 0], [667, 375, 0, 0], [852, 393, 0, 21], [852, 480, 0, 0]]) for (const fs of [1, 1.3]) for (const n of [0, 1, 5, 12]) for (const [keys, lines] of [[1, 1], [1, 2], [2, 2], [2, 3]]) {
    const land = w > h, side = 16, panelW = panelWidth(land, side, w, h), z = benchSizes({ land, width: w, height: h, side, top, bottom, fs, panelW, n, keys, lines }), at = `${w}x${h}, text ${fs}, ${n} tables, ${keys} rows of keys`, words = 22 + 16 * lines;
    const rows = Math.min(z.per / z.cols, Math.ceil(n / z.cols)), grid = rows * (z.cardH + 8) - 8, left = land ? w - 2 * side - panelW - 16 : w - 2 * side;
    assert.ok(z.cols * z.cardW + (z.cols - 1) * 8 <= left, `${at}: cards wider than their room`);
    assert.ok(z.cardW - 16 >= 88 * Math.min(1, fs), `${at}: a card of ${z.cardW}`);
    const strip = land ? ROW - 32 : 0; // the row of the keys of the pages makes Learn's 32 pt strip taller, with one page too: nothing moves when more tables come
    if (land) { const none = benchSizes({ land, width: w, height: h, side, top, bottom, fs, panelW, n: 0, keys, lines }); eq([z.lead, z.body, z.pic], [none.lead, none.body, none.pic], `${at}: the list moves the screen when it comes`); }
    assert.ok(z.lead + keys * (ROW + 5) + Math.max(0, grid) + (z.pageKeys ? 2 + ROW : 0) + (land ? 0 : 12 + z.panelH) <= bodyH(land, h, top, bottom) - strip + 0.01, `${at}: taller than the body`);
    assert.strictEqual(z.gridH, z.pageKeys ? z.per / z.cols * (z.cardH + 8) - 8 : 0, `${at}: the keys under the cards move up on a page with fewer rows`);
    assert.ok(z.lead + strip >= 8, `${at}: the keys touch the strip`);
    assert.ok(z.per * z.pages >= n && (z.pages - 1) * z.per < Math.max(1, n), `${at}: every table is on a page`);
    if (n > 1) assert.ok(z.per >= 2, at); if (z.pages > 1 && !land) assert.ok(z.pageKeys, `${at}: no keys for its pages`); if (z.pages === 1) assert.ok(!z.pageKeys, at);
    if (land) assert.ok(z.pic > 90 && 29 + words * fs + 24 + 46 + 46 + miniH(z.pic) <= z.body + 1, `${at}: the panel, with a picture of ${z.pic}`);
  }
  // Nothing a player reads ends in "…": how small the widest texts get to stay on their line, at every size (1280x800 is drawn as 852 x 532.5).
  const names = FIRST.flatMap((_, a) => SECOND.map((_, b) => wordsOf([a, b]))), maker = 'W'.repeat(16), widest = (all, font) => all.reduce((x, y) => (widthOf(y, font, 1) > widthOf(x, font, 1) ? y : x));
  const goals = [0, 1].flatMap(kind => Array.from({ length: 9 }, (_, k) => goalLine({ kind, ball: 15, shots: k + 1 }))), name = widest(names, 'display'), lines = widest([...goals, 'Reported · Par 9', `By ${maker}`, 'Waiting for a look'], 'semi');
  for (const [w, h] of [[320, 568], [390, 844], [667, 375], [852, 393], [852, 532.5]]) for (const fs of [1, 1.3]) {
    const land = w > h, panelW = panelWidth(land, 16, w, h), z = benchSizes({ land, width: w, height: h, side: 16, top: 0, bottom: 0, fs, panelW, n: 12, keys: 1, lines: 2 }), card = z.cardW - 8, panel = panelW - 24 - (land ? 0 : 84 + 8), at = `${w}x${h}, text ${fs}`;
    const size = (text, font, pt, room, least) => { const part = room / widthOf(text, font, pt * fs); assert.ok(part >= FIT, `${at}: "${text}" at ${part.toFixed(2)} of its size`); assert.ok(Math.min(1, part) * pt * fs >= least, `${at}: "${text}" at ${(part * pt * fs).toFixed(1)} pt`); };
    size(name, 'display', 14, card, 12); size(name, 'display', 18, panel, 18); size(lines, 'semi', 13, panel, 9);
    size(`Par 9 · By ${maker}`, 'semi', 11, card, 4.8); size('Par 9 · By Maximum Velocity', 'semi', 11, card, 7.8); size('Reported · Par 9', 'semi', 11, card, 11); size(`Par 9 · By ${maker}`, 'semi', 13, panel, 7.8); // sixteen W, and a wide name of words
    assert.ok(widthOf(SAY.look, 'semi', 13 * fs) <= panelW - 24, `${at}: "${SAY.look}"`);
    assert.ok(linesOf(`Removed from the Shelf. ${SAY.ask}`, 'semi', 13 * fs, panel) <= 3, `${at}: the words of a removed table`);
    const key = (land ? (panelW - 24 - 8) / 2 : (panelW - 24 - 16) / 3) - 8; for (const text of ['Take off the Shelf', SAY.sure, 'Tap again to remove', 'Tap again to remove.', 'Edit a copy', 'Copy link']) assert.ok(linesOf(text, 'bold', 13, key) <= 2 && text.split(' ').every(x => widthOf(x, 'bold', 13) <= key), `${at}: the key "${text}"`);
  }
  const grid = readFileSync(new URL('./CardGrid.tsx', import.meta.url), 'utf8'), own = readFileSync(new URL('./BenchCards.tsx', import.meta.url), 'utf8'), once = (src, line, why) => assert.strictEqual(src.split(line).length - 1, 1, why);
  once(grid, "tabs: { flexDirection: 'row', alignItems: 'center', gap: 8, height: ROW }", 'a tab key has its 44 pt touch inside its own row');
  once(grid, 'extra={land && <View style={styles.turn}>{!none && pages > 1 && turn}</View>}', 'the strip has the row of the page keys from the first frame');
  for (const fs of [1, 1.3]) for (const p of [1, 9, 88]) assert.ok(widthOf(`${p} / ${p}+`, 'semi', 12 * fs) <= COUNT * fs, `text ${fs}: "${p} / ${p}+" moves the keys beside it`);
  once(grid, 'style={[styles.count, { minWidth: COUNT * fs }]}', 'the count has that room'); once(grid, 'style={[styles.grid, { minHeight: gridH }]}', 'a page with fewer rows has the room of a full one');
  // On one row the tabs stand at its start and the keys at its end, so the Waiting tab moves none of them; with it they still fit.
  const key = (text, fs) => Math.max(56, 20 + widthOf(text, 'bold', 13) * fs);
  for (const [w, h] of [[852, 393], [852, 532.5]]) for (const fs of [1, 1.3]) assert.ok(['Yours', 'Shelf', 'Waiting', 'New table', 'Open a code'].reduce((sum, t) => sum + key(t, fs) + 8, -8) <= w - 32 - panelWidth(true, 16, w, h) - 16, `${w}x${h}, text ${fs}: the keys over the cards`);
  once(grid, '{one && top && <View style={[styles.tabs, styles.end]}>{top}</View>}', 'the keys at the end'); once(grid, "end: { marginLeft: 'auto' }", 'of the row');
  once(grid, '(panel.lines.length > 1 || lines < 2 ? <FitTxt key={i} style={styles.line}>', 'only a line that stands alone may wrap: a long name has no place to break');
  // The Share sheet: under its keys one room, as tall as the longest answer, so no key moves when words show. In landscape at the largest text all of it fits: its head, the words of the name, the two words, Copy code, Post and the room; under them its 16 pt of padding may go.
  const line = (text, fs, room = 300) => 17 * fs * linesOf(text, 'semi', 13 * fs, room), refusals = [`${SAY.locked} ${SAY.signin}`, `${SAY.locked} ${SAY.ask}`, SAY.proof, SAY.young, SAY.banned, SAY.gone, SAY.same, SAY.removed, SAY.full, SAY.day, SAY.failed, SAY.plays], plain = ['', 'Code copied.', 'The code could not be copied.', 'A ball sits in a wall or a post.', 'A track ends where a ball cannot lie.', 'Not saved'];
  for (const room of [288, 300, 343, 358, 398]) for (const fs of [1, 1.3]) for (const post of [true, false]) for (const say of post ? [...plain, ...refusals] : plain) assert.ok((say && line(say, fs, room)) <= answerH(fs, post), `${room} wide, text ${fs}: "${say}" would move the keys`);
  eq(answerH(1, false), 34, 'with no key to post, a line of room to spare');
  for (const [h, bottom] of [[393, 21], [375, 0], [360, 0]]) for (const fs of [1, 1.3]) for (const under of [46 + 10 + answerH(fs, true), line(SAY.phone, fs) + 10 + answerH(fs, false)]) { const all = 10 + KEY + 10 + line('The name: tap a word for the next one.', fs) + 10 + 47 + 10 + 46 + 10 + under; assert.ok(all <= h - bottom, `${h} tall, text ${fs}: the sheet ends at ${all}`); }
  once(own, "{post.line}\n      <View style={{ minHeight: answerH(fs, !!post.under) }}>{!words && post.under}<Txt accessibilityRole=\"alert\" style={styles.say}>{words}</Txt></View>\n    </Sheet>", 'the answer stands in place of the line under Post, in its room');
  const per = (w, h) => benchSizes({ land: w > h, width: w, height: h, side: 16, top: 0, bottom: 0, fs: 1, panelW: panelWidth(w > h, 16, w, h), n: 12, keys: 1, lines: 1 }).per;
  eq([per(320, 568), per(375, 667), per(390, 844), per(640, 360), per(852, 430)], [4, 9, 12, 6, 8]);
  ok('the Workshop');
}
{ // the opponent's card keeps the room of the longest line a style says, as far as it has it
  const TELL = [[168, 89, 58], [200, 105, 70], [198, 107, 75], [200, 108, 89], [256, 132, 88]]; // the width each line of TELL needs on 1, 2 and 3 lines, measured in the web build at text 1
  // The card's height without that text, from its parts: the lip and padding, the chips, two gaps, the opponent (a tag, the name, the nickname, the bars, four gaps of 3), Play.
  const bare = (land, height, fs, w) => 5 + 24 + (10 + 16 * fs) + 24 + (land ? 0 : 12) + (14 * (w < 102 * fs ? 2 : 1) + 30 + 18) * fs + 12 + 5 + 7.2 + (height >= 430 ? 64 : 58);
  for (const [width, height, top, bottom] of [[320, 568, 0, 0], [360, 640, 0, 0], [360, 800, 24, 24], [375, 667, 20, 0], [389, 844, 0, 0], [390, 844, 47, 34], [393, 851, 48, 24], [393, 852, 59, 34], [430, 932, 59, 34], [568, 320, 0, 0], [640, 360, 0, 0], [667, 375, 0, 0], [852, 393, 0, 21], [852, 430, 0, 0]]) for (const fs of [0.85, 1, 1.15, 1.3]) {
    const land = width > height, side = 16, inner = land ? panelWidth(land, side, width, height) : width - 2 * side;
    for (const w of land ? [inner - 102] : [inner - 98, inner - 110]) {
      const kept = tellRoom({ land, height, top, bottom, fs, w }), at = `${width}x${height}, text ${fs}, ${w} wide`;
      const most = Math.max(...TELL.map(t => t.findIndex(n => w >= n * fs) + 1 || 3)) * 15 * fs, room = (height - top - (land ? 42 : 40) - Math.max(bottom, 16) - 12) * (land ? 1 : 0.6) - bare(land, height, fs, w);
      assert.ok(kept <= most + 0.01, `${at}: more than the longest line needs`);
      assert.ok(kept === 0 || kept <= room + 0.3, `${at}: the card is taller than its room`);
      assert.ok(kept >= most - 0.01 || kept + 15 * fs > room - 0.3, `${at}: room for one more line is left out`);
      if (fs === 1 && height > 320) assert.ok(Math.abs(kept - most) < 0.01, `${at}: a tap on another player moves nothing at text 1`);
    }
  }
  eq([tellRoom({ land: false, height: 844, top: 0, bottom: 0, fs: 1, w: 247 }), tellRoom({ land: false, height: 844, top: 0, bottom: 0, fs: 1, w: 256 }), tellRoom({ land: true, height: 375, top: 0, bottom: 0, fs: 1, w: 131 }), tellRoom({ land: true, height: 360, top: 0, bottom: 0, fs: 1.3, w: 117 })], [30, 15, 45, 19.5], 'two lines on a phone, one where it fits, three on a narrow panel, one with the largest text on a short window');
  const lines = (w, height = 844, land = false) => tellRoom({ land, height, top: 0, bottom: 0, fs: 1, w }) / 15;
  eq([lines(255.9), lines(132), lines(131.9)], [2, 2, 3], 'the widths at which the longest line wraps once more');
  eq([lines(200, 520), lines(200, 519)], [2, 1], 'portrait: the shortest window with room for both lines, and 1 pt under it');
  eq([lines(103, 307, true), lines(103, 308, true)], [0, 1], 'landscape: the shortest window with room for a line, the tag on one line from 102 pt on');
  eq([429, 430].map(height => tellRoom({ land: true, height, top: 0, bottom: 0, fs: 2, w: 200 })), [30, 0], 'the taller Play from 430 pt on takes the last line');
  eq([[0, 0], [10, 0], [0, 34]].map(([top, bottom]) => tellRoom({ land: false, height: 520, top, bottom, fs: 1, w: 200 })), [30, 15, 15], 'a safe area at the top or the foot takes a line');
  ok('the room of what an opponent does');
}
