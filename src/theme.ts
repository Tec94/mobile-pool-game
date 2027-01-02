// Quiet Slate palette.
export const C = { ground: '#101F1C', frame: '#D9A866', sight: '#16302B', pocket: '#08100E', chalk: '#EEF2EA', accent: '#5B93F0', ink: '#16191A',
  white: '#F6F4EC', shade: '#06120F', warn: '#EF6B5E', panel: '#16302B', // white = the cue ball and stripes (warmer than chalk, which is for lines and text); shade = ball shadows;
  // warn = a shot that loses the cue ball; panel = sheets over the ground
  call: '#F2463A', // the called pocket: a red that holds on the black of the hole, apart from warn
  hazard: '#8A918D', // a hazard ball (Career's Hazard Balls): a grey apart from the slate cloth and from every ball's colour
  // The hand design: menus sit on a darker ground. Gold is for XP and coins only; blue for Fresh Chalk and the Daily ball only.
  menu: '#0E1B19', gold: '#F2C230', blue: '#4B98EE', keyOff: '#EEF2EA1C',
  keyLock: '#EEF2EA0D', lockText: 0.6 }; // a locked key: a fainter face, and its text (what opens it) at 60% chalk, 5.7 : 1 on that face
// Loot rarity, 0 to 3: [face, lip] and the text on the face (the loot kit's kit.mjs). Colour is never
// the only sign: a slot also names the tier, and a drop's tile shows it as four cue points, tier + 1 filled. Legendary is red-orange, clear of the gold of coins and XP.
export const RARITY = [
  { name: 'Common', face: '#8FA39D', lip: '#5E726C', ink: C.ink }, { name: 'Rare', face: '#3FBF7F', lip: '#2A8C5A', ink: C.ink },
  { name: 'Epic', face: '#8448C8', lip: '#5A2B93', ink: C.chalk }, { name: 'Legendary', face: '#E8552B', lip: '#A83A16', ink: C.ink },
] as const;
export const BALLS = ['#F2C230', '#4B98EE', '#E0483C', '#8448C8', '#EC7428', '#3FBF7F', '#A8323F', '#16191A']; // balls 1 to 8; 9 to 15 repeat 1 to 7 as stripes
// Cloths the player can choose between: slate is the default, blue is the approved option. The maple frame stays.
export const CLOTHS = [{ name: 'Slate', felt: '#27504A', cushion: '#1C3A35' }, { name: 'Blue', felt: '#25485A', cushion: '#1B3542' }];

// A slab's colours: [face, lip]. Cream = the thing you press to go, and the player to shoot; dark = secondary, locked, missed.
export type Paint = readonly [string, string];
export const CREAM: Paint = ['#EFE6D2', '#B9AD92'], DARK: Paint = ['#1B3530', '#0A1513'];
export const SECOND: Paint = ['#324A44', DARK[1]]; // the second button of a card or the results: a dark slab a step lighter than the card, so its face shows on it (keyOff's colour over DARK)
export const SEAL: Paint = ['#B8312A', '#7A1A15']; // the Chinese Masters' chip: seal red, so the meme tier reads as off the ladder
export const FOUL = { dark: '#F08377', cream: SEAL[0] }; // foul text and a clock's last seconds, by the face under them: 5.1 : 1 on DARK, 4.8 : 1 on CREAM (the three-ball red is 3.2 on either)
// Each mode takes its ball's colour. Quick match is cream.
export const MODE = { daily: ['#4B98EE', '#2A69B8'], scenarios: ['#E0483C', '#A52B22'], learn: ['#8448C8', '#5A2B93'], pass: ['#EC7428', '#B04F12'], cues: ['#3FBF7F', '#2A8C5A'], tour: ['#A8323F', '#74202A'], online: ['#2FA7A0', '#1E7A75'] } satisfies Record<string, Paint>;
// Text on a face: ink on light faces (cream, daily, pass, cues), chalk on scenarios, learn, tournament and dark.
// By the face, so a mixed paint (a dark face on a learn lip) reads right too.
export const inkOn = (p: Paint) => ([MODE.scenarios[0], MODE.learn[0], MODE.tour[0], DARK[0]].includes(p[0]) ? C.chalk : C.ink);

// A locked mode's paint: 45% of its colour over the menu ground, so chalk text on it keeps about 7 : 1 (6.99 on Online).
const over = (hex: string) => '#' + [1, 3, 5].map(i => Math.round(0.45 * parseInt(hex.slice(i, i + 2), 16) + 0.55 * parseInt(C.menu.slice(i, i + 2), 16)).toString(16).padStart(2, '0')).join('');
export const dim = ([face, lip]: Paint): Paint => [over(face), over(lip)];

// One family name per face, so no fontWeight is ever needed: the names are the PostScript names, which iOS finds in the
// embedded files; app.json gives Android the same names, and src/ui/fonts.web.ts loads them on the web.
export const FONT = { display: 'BricolageGrotesque-ExtraBold', semi: 'InstrumentSans-SemiBold', bold: 'InstrumentSans-Bold' };
