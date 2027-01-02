// The stage: the size the menus lay out for. On a web window bigger than an 852 x 430 (portrait 430 x 844) phone, that
// phone's room scaled up to cover it, so a desktop gets the roomiest phone layout and some height; width and height are in stage points. Native is always the window (scale 1).
const cent = (v: number) => Math.round(v * 100) / 100; // h / (h / 430) is 429.99999999999994 for many h: a >= 430 check would miss
export function stage(winW: number, winH: number, web: boolean) {
  const land = winW > winH, scale = !web ? 1 : Math.max(1, land ? Math.min(winW / 852, winH / 430) : Math.min(winW / 430, winH / 844));
  return { scale, width: cent(winW / scale), height: cent(winH / scale) };
}

// The letters of the strip's title (shell.tsx Strip) in a portrait window: 20 pt where the widest ("Legends Cup" with its trophy; "Send feedback" alone needs
// less room than that) fits beside two chips of five characters, at text 1. 227 = the gutters, the back chip, the chips, the trophy
// and the gaps, snug. At least 12 pt: a title that needs less (under 304 pt wide) is cut.
export const stripTitle = (width: number) => Math.max(12, Math.min(20, (width - 227) / 6.4)); // shortcut: larger system text cuts a long title, and at text 1.3 on a 320 pt wide phone a cup page's diamonds chip runs past the edge, give the title its own row when a player reports it

// A length in pt snapped to whole pixels, k = px per pt: equal lengths then draw equal, where a fraction would round to
// 14 or 15 px by where it falls.
export const snap = (len: number, k: number) => Math.max(1, Math.round(len * k)) / k;

// A portrait stage's room under its safe area: what a window this tall with no insets would have (the foot keeps 16 pt
// either way), so one measured threshold serves the web and a notched phone.
export const room = (height: number, top: number, bottom: number) => height - top - Math.max(bottom, 16) + 16;

// The body's height on a screen with a back key: under the strip (42 pt, portrait 40) and over the foot, the safe area or foot pt if that is more.
export const bodyH = (land: boolean, height: number, top: number, bottom: number, foot = 16) => height - top - (land ? 42 : 40) - Math.max(bottom, foot);

// The panel's width: at most 268 pt and 36% of the body in landscape (wide: 360 pt and 46%), the body's width in portrait.
// Taller than 400 pt, a landscape panel grows 1.2 pt a point, to 360 pt at most, leaving the choices 520 pt.
export function panelWidth(land: boolean, side: number, width: number, height: number, wide?: boolean) {
  const body = width - 2 * side, w = Math.min(wide ? 360 : 268, (wide ? 0.46 : 0.36) * body);
  return !land ? body : wide || height <= 400 ? w : Math.max(w, Math.min(w + (height - 400) * 1.2, 360, body - 16 - 520));
}

// A MiniTable's height at width w: the cloth and its frame.
export const miniH = (w: number) => w / 2 + Math.max(4, w * 0.06);

// Play's body (screens/Home.tsx): h = the height it lays out in, under the strip and 12 pt; in portrait the strip's second row
// (row pt) and its gap go too. lost = what the alert of a damaged save takes. least = the smallest body that holds its parts: a page shorter than that scrolls.
// flat: a short landscape phone (568x320, the Career's short step, #414): the rows a size down and the foot 8 pt, so the body fits under the strip with no scroll and the hero's key shows (#422)
export function homeSizes({ land, height, top, bottom, row, lost }: { land: boolean; height: number; top: number; bottom: number; row: number; lost: number }) {
  const flat = land && room(height, top, bottom) < 350, foot = flat ? 8 : 16, least = !land ? 470 : flat ? 258 : 280; // 258 = 320 pt less the strip, the foot and the top padding
  const free = bodyH(land, height, top, bottom, foot) - 12 - (land ? 0 : 8 + row) - lost;
  return { flat, foot, least, h: Math.max(least, free), scrolls: free < least };
}

// The Daily Table (screens/Daily.tsx), weeks = the weeks of days it has. pic = in portrait its table's width, no wider than lets the panel (136 pt without
// the table, 12 more with the run's chip) keep to its 60% of the body; rows = in portrait up to four weeks, as many as fit; th, gap = a row's height and the
// space between rows; end = the offset that shows the last row, where the rows do not all fit (0 = they do). inner = the panel's width inside.
export function dailySizes({ land, height, top, bottom, fs, inner, chip, weeks }: { land: boolean; height: number; top: number; bottom: number; fs: number; inner: number; chip: boolean; weeks: number }) {
  const body = bodyH(land, height, top, bottom) - 12, pic = Math.min(inner, (0.6 * body - 136 - (chip ? 12 : 0)) / 0.56);
  const panel = 24 + Math.max(20 * fs, chip ? 32 : 0) + 16 + miniH(pic) + (height >= 430 ? 64 : 58) + 5; // its padding, head, gaps, table, Play and lip
  const box = land ? body : body - 16 - panel, room = box - 8; // the days' box, and less their padding
  const rows = land ? weeks : Math.max(weeks, Math.min(4, Math.floor((room + 13) / (76 + 13)))), t0 = land ? 96 : 76, least = rows * t0 + (rows - 1) * 13;
  const { th, gap } = !land && room >= least ? stretch(room, rows, t0, 13) : { th: t0, gap: 13 };
  return { pic, rows, th, gap, end: least > room + 1 ? least - room + 24 : 0 }; // 24 = the strip of Scroll's own key
}

const NAME = 110; // a player's name of 14 ordinary letters at 13.5 pt ("Bartholomew Jr" is 101, "Montgomery Lee" 110)
// shortcut: a wider name scrolls in its field (fourteen "W" are 205 pt); measure the names typed when players ask for it
// The sizes of the match setup (screens/Setup.tsx) from the window alone, so nothing there moves on a tap. top, bottom = the safe area; panelW = its panel.
// room = the body under the strip (42 pt, portrait 40) and over the foot; left = the choices' width; inner = the panel's.
export const KEY = 37; // a key and its lip
export const ROW = 44; // a row of such keys: on a phone a key's touch (Btn hitSlop) ends where its row does
export const COUNT = 48; // the room of "88 / 88+" between the keys of the pages of the Workshop, so they stay when a page or the + comes or goes
export const FIT = 0.4; // how far a line of the Workshop may shrink to fit (FitTxt in slab.tsx): sixteen W of a maker's name on the narrowest card
const rulesH = (fs: number) => Math.max(34, 27.5 * fs); // the Rules key's face, and the Chalk key's: two small lines (at text 1.3 a line box is 1 pt past it, its letters are not)
export function setupSizes({ land, width, height, side, top, bottom, fs, panelW, quick, chalk }: { land: boolean; width: number; height: number; side: number; top: number; bottom: number; fs: number; panelW: number; quick: boolean; chalk: boolean }) {
  const inner = panelW - 24, left = width - 2 * side - (land ? panelW + 16 : 0);
  const foot = Math.max(bottom, 16), above = land ? 12 : 8, room = height - top - (land ? 42 : 40) - above - foot, tight = room < (land ? 270 : 640), cta = height >= 430 ? 64 : 58;
  const aboutLines = left < 28 + 257 * fs ? 3 : 2, row = rulesH(fs), text = Math.max(34, 16 * aboutLines * fs); // aboutLines = the Rival's sentence (402 pt long) beside the "All 8" key; row = the Rules and Chalk faces; text = the detail's
  const slim = inner < 240 * fs, termLines = inner + 8 < 176 * fs ? 3 : inner < 300 * fs ? 2 : 1, pay2 = inner < 236 * fs; // the head has no centre for "vs"; the longest terms ("8-ball · Race to 5 · Call every shot · Bank every ball") and the Masters' pay with chalk need two lines, the terms, which stand 4 pt out on each side and break after a dot only, on a 568 pt wide phone with larger text three
  // What comes only where it fits: raceCap = "Race to" before the race's keys, which then stand 8 apart (4 without it: the game's keys end 6 before them); moodCap = "Mood" before the moods; sheetBall = a ball before "Regular" and its bars in the sheet of the opponents.
  const raceCap = !quick || left >= 203 + 118 * fs, moodCap = left >= 124 + 154 * fs, sheetBall = left >= 196 + 93 * fs;
  const xpW = 56 * fs, coinW = 36 * fs, payGap = Math.max(0, Math.min(4, (inner - xpW - coinW - 13) / 2)); // the pay's two columns, as wide as the Masters' with chalk and 5% for a phone that sets it wider, and the space before the second and the coin
  const headH = quick ? Math.max(26, 18 * fs) : 34, termsH = 15 * termLines * fs, payH = quick ? (pay2 ? 32 : 16) * fs : 0;
  // Quick match's head: a ball beside a name only where the widest name, "Rival 6.5", stays whole, and "vs" the same.
  const foe = inner >= 48 + 103 * fs, you = inner >= Math.max(200, 80 + 103 * fs);
  // The two name fields: the first of these that shows NAME whole: the balls, "vs" and the full space; less space; no balls; both; no "vs" too. Where none does, the letters are as large as it takes.
  const fieldW = ([balls, vs, trim]: boolean[]) => { const g = trim ? 4 : 8; return (inner - (balls ? 52 + 2 * g : 0) - (vs ? 13 * fs + g : 0) - g) / 2 - (trim ? 8 : 16) - 1; };
  const head = [[true, true, false], [true, true, true], [false, true, false], [false, true, true], [false, false, true]], [balls, both, trim] = head.find(h => fieldW(h) >= NAME * fs) ?? head[4];
  const nameSize = 13.5 / fs * Math.min(fs, fieldW([balls, both, trim]) / NAME); // before the system text size
  const vs = quick ? inner >= 16 + 103 * fs : both;
  // At a gap g and with n rows for the Rules and Chalk keys: pg = the panel's own; panelH = the panel less its table (padding, lip, head, terms, pay, gaps and, in landscape, Play); about = the detail; freeAt = the cards', in portrait with the table.
  const pgAt = (g: number) => Math.min(8, g), about = (g: number) => (quick ? text + Math.min(6, g) + KEY : 0);
  const panelAt = (g: number) => 25 + headH + termsH + payH + (land ? cta : 0) + pgAt(g) * (2 + (quick ? 1 : 0) + (land ? 1 : 0));
  const freeAt = (g: number, n: number) => room - KEY - n * (row + 3) - about(g) - (land ? 0 : panelAt(g) + cta) - g * (n + (quick ? 2 : 1) + (land ? 0 : 2));
  // together = the Chalk key stands beside the Rules key: in landscape, and in portrait where a row of its own would leave a card less than its name (320 x 568 over a 48 pt navigation bar with larger text).
  // Beside it: bare = the rules do not fit whole on two lines, so the Rules key has its name only and the panel's terms say the rules; close = less space in the two keys; tip = room for the Chalk key's second line, and for "win pays" in its first, which is as wide.
  const together = chalk && (land || freeAt(4, 2) + pgAt(4) < 9 + 18 * fs), rows = chalk && !together ? 2 : 1, bare = together && left < 108 + 280 * fs, close = together && left < 106 + 191 * fs, tip = !together || left >= 78 + 191 * fs;
  // least = a card's name and pay in its edges: every gap closes to 4 pt before the hand is under it.
  const least = 13 + 33 * fs, wish = tight ? 6 : land ? 8 : 10, gap = freeAt(wish, rows) < least ? 4 : wish, pg = pgAt(gap), panelH = panelAt(gap), free = freeAt(gap, rows), detail = about(gap);
  // The table takes what the panel (portrait: a hand of full cards) leaves, as miniH the other way round; under 60 pt wide its rack would run over the rail, so it is not drawn (0), and in portrait its gap goes to the hand too.
  const tableH = land ? room - panelH : free - Math.max(quick ? 110 : 150, 0.45 * free), wide = Math.min(inner, 2 * (tableH - 4), tableH / 0.56), table = wide < 60 ? 0 : wide, hand = land ? free : table ? free - miniH(table) : free + pg;
  const pays = hand >= least, small = hand < 76 + 47 * (fs - 1) + 26, cardW = small ? Math.max(78, 64 * fs) : 90; // small = no room under the name: the ball, the name and the pay (a lock in its place); no pays = no room for the pay too (a phone 320 pt wide with larger text): the name alone
  const spare = Math.min(small ? 28 : 44, small ? hand - 21 - 33 * fs : hand - 29 - 47 * fs), ball = spare < 14 ? 0 : spare; // under 14 pt a card has no ball (0)
  const rackBall = Math.max(0, Math.floor(Math.min(28, ((left - 8) / 2 - 24) / 5, (hand - 33 - 20 * fs) / 4.5)));
  return { inner, left, foot, above, room, gap, cta, row, together, bare, close, tip, raceCap, moodCap, sheetBall, xpW, coinW, payGap, text, you, foe, balls, vs, trim, nameSize, aboutLines, detail, slim, termLines, pay2, headH, termsH, payH, pg, table, hand, pays, small, cardW, ball, rackBall };
}

// The sizes of the Tournament setup (screens/Tournament.tsx), as setupSizes: from the window alone, whatever the cup, the players or the game.
// A low panel gives way in this order until its parts fit: every gap closes to 4 pt, the bracket goes beside "Medals won", the bracket goes,
// what the medals are for (words) goes, the prize's note goes. A part goes whole; a screen reader still gets its words.
export function tourSizes({ land, width, height, side, top, bottom, fs, panelW }: { land: boolean; width: number; height: number; side: number; top: number; bottom: number; fs: number; panelW: number }) {
  const inner = panelW - 24, left = width - 2 * side - (land ? panelW + 16 : 0), lines = (w: number, mins: number[]) => 1 + mins.filter(m => w < m * fs).length; // mins = the width that holds a text on 1, 2, 3 lines, at text 1
  const foot = Math.max(bottom, 16), above = land ? 12 : 8, room = height - top - (land ? 42 : 40) - above - foot, tight = room < (land ? 270 : 640), cta = height >= 430 ? 64 : 58;
  // The choices: over = "Players" and "Best of" stand over their keys; text = the line under the cards, a closed cup's or the longer alert that a pay was not saved (397 pt on one line); show = what the Rules key beside the game keys has room for.
  const over = left < 222 + 104 * fs, row = rulesH(fs), text = 16 * Math.max(2, lines(left, [396, 216, 140])) * fs, keyW = left - 44 - 71 * fs, show = keyW >= 36 + 136 * fs ? undefined : keyW >= 28 + 98 * fs ? 'rules' as const : 'name' as const;
  const cardW = (left - 24) / 4, nameSize = Math.min(15, (cardW - 8) / (4.2 * fs)), level = cardW >= 24 + 43 * fs; // nameSize = "Legends" on one line; level = room for "Level 30" by the lock
  // The panel's parts. title = the cup's name beside the minutes: clock = 2 with their mark, 1 without, 0 none (the line under the cards says them).
  const by = inner - 10 - 43 * fs, clock = by - 19 >= 14 * 6.7 * fs ? 2 : by >= 11 * 6.7 * fs ? 1 : 0, title = Math.min(20, (clock ? by - 19 * (clock - 1) : inner) / (6.7 * fs)), headH = 24 * fs;
  const trophy = Math.min(20, (inner - 15 - 68 * fs) / 3), wonText = trophy >= 12, medal = wonText ? trophy : 20, wonH = Math.max(20, 15 * fs), wordsH = 15 * lines(inner, [216, 120, 89]) * fs;
  const chips = 2 * (30 + 34 * fs) + 4, chipsH = chips <= inner ? 22 : 48, beside = inner - 8 - chips >= 137 * fs, noteH = 15 * lines(beside ? inner - 8 - chips : inner, [272, 137, 99]) * fs, prizeAt = (note: boolean) => (!note ? chipsH : beside ? Math.max(noteH, chipsH) : noteH + 4 + chipsH);
  const pgAt = (g: number) => Math.min(tight ? 4 : 8, g), rest = (words: boolean, note: boolean, g: number) => 25 + headH + wonH + (words ? wordsH + 2 : 0) + prizeAt(note) + (land ? cta : 0) + pgAt(g) * (land ? 3 : 2); // the panel without its bracket
  const fixed = (g: number) => KEY + (over ? 2 + 14 * fs : 0) + row + 3 + text + 3 * g, least = 13 + 32 * fs; // the choices without the cards; least = a card's name and strength in its edges
  const spare = (words: boolean, note: boolean, g: number) => room - rest(words, note, g) - (land ? 0 : fixed(g) + cta + 2 * g + least), wish = tight ? 6 : land ? 8 : 10;
  const gap = spare(true, true, wish) < 0 || (land && room - fixed(wish) < least) ? 4 : wish, pg = pgAt(gap), words = spare(true, true, gap) >= 0, note = words || spare(false, true, gap) >= 0;
  // The bracket takes what is left, in portrait after a hand of full cards; beside = the medals' column (70 pt, or its words) and 75 pt for itself.
  const free = room - rest(words, note, gap) - (land ? 0 : fixed(gap) + cta + 2 * gap), pic = Math.max(0, (land ? free : Math.min(0.5 * inner, free - Math.max(100, 0.45 * free))) - pg), low = 22 + 15 * fs;
  const besideH = pic + wonH + 2, tree = !words ? undefined : pic >= Math.max(40, low) ? 'over' as const : wonText && besideH >= low && inner >= 85 + Math.max(70, 68 * fs) ? 'beside' as const : undefined, treeH = tree === 'over' ? pic : tree ? besideH : 0;
  const panelH = rest(words, note, gap) + (tree ? pic + pg : 0), hand = room - fixed(gap) - (land ? 0 : panelH + cta + 2 * gap);
  const cup = Math.min(60, cardW - 16, hand - 21 - 34 * fs);
  return { inner, left, foot, above, room, gap, pg, cta, over, row, text, show, headH, title, clock, medal, wonText, wonH, words, wordsH, note, beside, noteH, prizeH: prizeAt(note), tree, treeH, hand, cardW, nameSize, level, cup: cup < 14 ? 0 : cup };
}

// The room on the opponent's card (screens/Tournament.tsx) for what a style says (../tournament/bracket.ts TELL), in a text w wide: the lines of
// the longest, kept for every player, so a tap on another one moves nothing. Never more than the card has room for over its keys.
// shortcut: 256 and 132 are where the web build wraps the longest line, a phone's text may wrap elsewhere: measure on a device when a tap moves the card there
// shortcut: a text the kept room is too short for still grows the card (a portrait window under about 520 pt tall, 560 at text 1.3, or a landscape one of 568 x 320), let the card scroll when a player reports it
export function tellRoom({ land, height, top, bottom, fs, w }: { land: boolean; height: number; top: number; bottom: number; fs: number; w: number }) {
  const card = (bodyH(land, height, top, bottom) - 12) * (land ? 1 : 0.6); // shell.tsx Split
  const rest = (land ? 87 : 99) + (height >= 430 ? 64 : 58) + (78 + (w < 102 * fs ? 14 : 0)) * fs; // the card without it: 102 = "Next opponent" on one line
  return 15 * fs * Math.max(0, Math.min(w >= 256 * fs ? 1 : w >= 132 * fs ? 2 : 3, Math.floor((card - rest) / (15 * fs))));
}

// The pay table of a match's end (MatchHud.tsx Results) in rows w wide. xp, coins = the totals as shown ("8,640"); label = the longest row name's
// letters; twice = a row has the "x2" chip. Every row and the total share the two number columns, cell wide each. Where w is short the names lose
// their spare width first (name), then the columns, then the total's letters (size), so the last coin stays in its row.
export function paySizes(w: number, fs: number, xp: string, coins: string, label: number, twice: boolean) {
  const n = Math.max(xp.length, coins.length), gap = Math.max(3, Math.min(6, 0.15 * (w - 260))), chip = twice ? 43 + gap : 0, rest = w - chip - 40 - 5 * gap; // 40 = the two marks
  const cell = Math.max(1, Math.min(Math.max(74, 15.5 * n), (rest - 6.8 * Math.max(5.5, label) * fs) / 2)), figures = 15.5 * n - (n > 4 ? 9 : 0); // at 24 pt; a comma is 9 pt less than a figure. 5.5 = "Match", wide for its five letters. At least 1: Android throws on a font size under 1
  // shortcut: on a 568 pt wide landscape phone with a chalk and larger text, a five-figure total is under 13 pt (text 1.3) and one row of 10,000 or more is up to 5 pt wider than its column (from text 1.14), stack the rows when a player reports it
  return { gap, cell, name: Math.max(0, Math.min(74, rest - 2 * cell)), size: Math.max(1, Math.min(24, 24 * cell / figures)) };
}

// Settings as one list: the width of its names, beside keys that must stay on one line. 111 pt where the widest group fits
// next to it (three keys: 141 pt of letters at text size 1, 56 pt of padding and gaps). Else snug: the keys have 4 pt at
// their sides, not 8 (121 pt of letters and 62 pt round them, "Off" at its 36 pt), and the names have the rest, on two lines at a larger text.
export function listNames(body: number, fs: number) {
  const snug = body - 111 < 141 * Math.max(1, fs) + 56; // "Off" does not get narrower with a small text
  return { snug, name: snug ? Math.max(60, Math.min(111, body - 121 * fs - 62)) : 111 }; // shortcut: under 309 pt wide the keys at text 1.3 run past the edge, stack them when a phone that narrow counts
}

// The links of that list, n of them: 187 pt of letters at text size 1 with "Rate" (the phones), 155 without. spread = they do not fit
// beside a 111 pt name with 16 pt gaps, so "Support" (53 pt) takes its own width and they share the rest; grow = the largest text
// size that then leaves 8 pt before each. shortcut: four links stop at text size 1 at 320 pt wide, 1.21 at 360 and 1.3 from 376, give them their own row if a player reports it
export function listLinks(body: number, fs: number, n: number) {
  const w = n > 3 ? 187 : 155;
  return { spread: body - 111 < w * fs + 16 * (n - 1), grow: Math.max(1, Math.min(1.3, (body - 53 * fs - 8 * n) / w)) };
}

// The largest tiles that put n in a w x h room with no scroll. Per column count, a tile is as wide as the row allows,
// or as its rows allow down (th(width) = a tile's height), whichever is less; the widest wins, floored to 0.01 pt so
// a row never wraps on a fraction. null = no layout fits a tile min pt wide. wide = a column count kept at the row's
// full width whenever its rows fit, before larger tiles in fewer columns.
export function fitGrid(n: number, w: number, h: number, colGap: number, rowGap: number, th: (w: number) => number, min: number, wide?: number) {
  if (wide) { const rows = Math.ceil(n / wide), t = Math.floor(((w - (wide - 1) * colGap) / wide) * 100) / 100; if (t >= min && rows * th(t) + (rows - 1) * rowGap <= h) return { cols: wide, rows, w: t }; }
  let best: { cols: number; rows: number; w: number } | null = null;
  for (let cols = 1; cols <= n; cols++) {
    const rows = Math.ceil(n / cols), fits = (t: number) => rows * th(t) + (rows - 1) * rowGap <= h;
    let lo = 0, hi = (w - (cols - 1) * colGap) / cols;
    if (!fits(hi)) { for (let k = 0; k < 40; k++) { const m = (lo + hi) / 2; if (fits(m)) lo = m; else hi = m; } hi = lo; }
    const t = Math.floor(hi * 100) / 100;
    if (t >= min && (!best || t > best.w)) best = { cols, rows, w: t };
  }
  return best;
}

// A fitted grid's rows in a room h tall: each tile grows from its natural height t0 by up to a quarter (max at most),
// then the row gaps from gap up to 20 pt; what is left goes below.
export function stretch(h: number, rows: number, t0: number, gap: number, max = Infinity) {
  const th = Math.max(t0, Math.min(1.25 * t0, max, (h - (rows - 1) * gap) / rows));
  return { th, gap: rows > 1 ? Math.max(gap, Math.min(20, (h - rows * th) / (rows - 1))) : gap };
}

// A fitted grid's rows in a room h tall: each tile grows from its natural height t0 up to max, then the spare spreads
// evenly above the rows (top), between them and under them, each space at most 40 pt with the gap; the rest goes below.
export function spread(h: number, rows: number, t0: number, gap: number, max: number) {
  const th = Math.max(t0, Math.min(max, (h - (rows - 1) * gap) / rows)), top = Math.max(0, Math.min(40 - gap, (h - rows * th - (rows - 1) * gap) / (rows + 1)));
  return { th, gap: gap + top, top };
}

// The pack tabs of Scenarios, perRow in a row: each 40 pt and its 3 pt lip, 5 pt apart.
export const tabsH = (packs: number, perRow: number) => 48 * Math.ceil(packs / perRow) - 5;

// Do rows tiles, each th pt tall and gap apart, overflow a room by more than slack pt?
export const overflows = (rows: number, th: number, gap: number, room: number, slack: number) => rows * (th + gap) - gap > room + slack;

// Learn's two rows of cols tiles w wide (screens/Learn.tsx): x = the offset they open at, the next lesson in the second column in view, at the end at most
// (beside them stands the 26 pt strip of Scroll's own key); starts = Scroll's, which says more over 6 pt from the end, undefined where they fit the width.
export function learnRow(cols: number, w: number, side: number, width: number, next: number) {
  const long = cols * (w + 8) - 8 + 2 * side, end = long - (width - 26);
  if (long <= width + 1) return { x: 0, starts: undefined };
  const x = Math.max(0, Math.min(end, (Math.floor(Math.max(0, next) / 2) - 1) * (w + 8)));
  return { x, starts: end - x > 6 ? 'more' as const : 'end' as const };
}

// A slider's value, 0 to 10, for a finger at x on a bar pt track: the centre of its handle (grip pt wide) goes to the finger, and past an end is that end.
export const levelAt = (x: number, bar: number, grip: number) => Math.max(0, Math.min(10, Math.round((x - grip / 2) / (bar - grip) * 10)));

// The room under the keys of the Share sheet (BenchCards.tsx) for the line under Post and the answer in its place: three lines hold
// the longest refusal of a post, two every other answer, so no key moves when words show.
export const answerH = (fs: number, post: boolean) => 17 * fs * (post ? 3 : 2);

// The Workshop (screens/Workshop.tsx) with n tables: its cards under a row of keys, as many as fit, the rest on pages; the
// panel beside them, in portrait under them (panelH tall, its picture small beside the name). A card = its picture, a name and a line, and its slab.
// pageKeys = the keys of the pages stand under the cards (landscape has them in the strip, 12 pt taller for them with one page too, so nothing moves when more tables come); gridH = the room of the cards over them, a full page's on each page; lead = the space over the first row, whose keys stand 3.5 pt inside it; keys = the rows of keys over the cards (the Shelf's tabs are one); lines = the lines under the panel's name; pic = the panel's picture, pt wide.
export function benchSizes({ land, width, height, side, top, bottom, fs, panelW, n, keys, lines }: { land: boolean; width: number; height: number; side: number; top: number; bottom: number; fs: number; panelW: number; n: number; keys: number; lines: number }) {
  const words = (22 + 16 * lines) * fs, all = bodyH(land, height, top, bottom), left = width - 2 * side - (land ? panelW + 16 : 0), panelH = Math.max(miniH(84), words) + 83, under = keys * (ROW + 5) + (land ? 0 : panelH + 12), lead = land ? 0 : 8;
  const cols = Math.max(2, Math.floor((left + 8) / (104 * fs + 8))), cardW = Math.floor((left - (cols - 1) * 8) / cols), cardH = Math.ceil(27 + miniH(cardW - 16) + 31 * fs);
  const rows = (room: number) => Math.max(1, Math.floor((room + 8) / (cardH + 8))), turns = n > cols * rows(all - 8 - under), pageKeys = turns && !land;
  const body = all - lead - (land ? ROW - 32 : 0), h = body - under, per = cols * rows(pageKeys ? h - ROW - 2 : h);
  const spare = body - 29 - words - 24 - 46 - 46; // landscape: the panel's room for its picture, less its padding and lip, its words, three gaps, a row of keys and Edit
  return { cols, per, pages: Math.ceil(n / per), cardW, cardH, pageKeys, gridH: pageKeys ? per / cols * (cardH + 8) - 8 : 0, panelH, lead, body, h, pic: land ? Math.floor(Math.min(panelW - 24, spare / 0.56)) : 84 };
}
