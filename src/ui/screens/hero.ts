// The Home hero's sizes (Home.tsx), pure: its width from the body's, and its row of three keys. Play is the key that
// stretches: it keeps PLAY pt (its label is 66 pt wide), and the two side keys share the room left, up to their own widths.
const PAD = 12, GAP = 8, PLAY = 84; // the hero's padding and its row's gap (Home.tsx styles.hero, styles.pair)
const LABEL = 67 / 20; // "Career", the wider side label, is 67 pt wide at 20 pt: the web does not shrink a label to its key

// body = the room the hero and the tiles share (landscape: the measured row, so a rail beside it counts; portrait: the
// column). w = the hero's width; career, online = the side keys' widths; font = their label's size.
export function heroKeys(body: number, land: boolean) {
  const w = land ? Math.min(300, Math.max(240, 0.37 * body)) : body, share = (w - 2 * PAD - 2 * GAP - PLAY) / 2;
  const career = Math.min(land ? 86 : 100, share), online = Math.min(land ? 86 : 110, share);
  return { w, career, online, font: Math.min(20, Math.floor((Math.min(career, online) - 4) / LABEL)) };
}
