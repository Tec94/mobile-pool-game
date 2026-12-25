import { PaintStyle, Skia, StrokeCap, StrokeJoin } from '@shopify/react-native-skia';
import { Image, Platform } from 'react-native';
import type { StyleId } from '../ai/styles';
import { stage } from './stage';

// Small marks drawn from SVG paths (tournament mock, /mnt/project-files/tournament/mock): the AI styles, a lock, a
// clock, the trophy. Drawn once per mark, colour and size on an offscreen Skia surface and shown as an image, as
// CuePicture does: a canvas each would want a GL context each. A part is [path, stroke width]; 0 = filled.
type Part = [string, number];
const ring = (x: number, y: number, r: number) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;
export const GLYPHS: Record<StyleId | 'lock' | 'clock' | 'back' | 'play' | 'pause' | 'rank' | 'board', Part[]> = { // a 14 x 14 box
  banker: [['M2 2.4 6.4 10.6 11.6 3', 1.8], ['M8 4.3 11.7 2.9 11.6 6.9', 1.8], ['M1.2 12.7h11.6', 1.8]],
  spin: [[ring(7, 7, 5.6), 1.7], [ring(9.1, 5, 2.1), 0]],
  wall: [['M7 .9 12.4 2.8v4.3c0 3-2.2 5-5.4 6-3.2-1-5.4-3-5.4-6V2.8z', 0]],
  gun: [[ring(7, 7, 3.9), 1.6], ['M7 .9v3.2M7 9.9v3.2M.9 7h3.2M9.9 7h3.2', 1.6], [ring(7, 7, 1.1), 0]],
  closer: [['M3 1.3v11.5', 1.9], ['M3 2h9.2L9.7 5.2 12.2 8.4H3z', 0]],
  lock: [['M3 6.5h8v6.5H3z', 0], ['M4.8 6.5V4.6a2.2 2.2 0 0 1 4.4 0v1.9', 1.6]],
  clock: [[ring(7, 7, 5.6), 1.6], ['M7 4v3.3l2.2 1.4', 1.6]],
  back: [['M9.3 2.4 4.7 7l4.6 4.6', 2.2]], // its ink (round caps) spans 3.6 to 10.4: centred in the box
  rank: [['M2.6 7.4 7 3l4.4 4.4', 2], ['M2.6 12 7 7.6l4.4 4.4', 2]],
  board: [['M.8 7.5h3.8V13H.8z', 0], ['M5.1 2h3.8v11H5.1z', 0], ['M9.4 9.5h3.8V13H9.4z', 0]],
  pause: [['M4.4 3v8M9.6 3v8', 2.4]],
  play: [['M3.4 2.2v9.6L11.6 7z', 1.4], ['M3.4 2.2v9.6L11.6 7z', 0]],
};
// The trophy, in a 48 x 48 box: drawn twice, the lip colour 2 pt down and right, the face over it.
const CUP = 'M12 5h24v11a12 12 0 0 1-24 0zM12 8H5.5v3.5A8 8 0 0 0 13.5 19.5v-3.6A4.4 4.4 0 0 1 9.1 11.6h2.9zM36 8h6.5v3.5a8 8 0 0 1-8 8v-3.6a4.4 4.4 0 0 0 4.4-4.3H36zM21 27h6v7h-6zM14 34h20v6H14z';
// Medal colours [face, lip]: none, bronze, silver, gold.
export const MEDALS = [['#EEF2EA33', '#0000'], ['#C8763A', '#8E4F22'], ['#C9D0CF', '#8C9594'], ['#F2C230', '#B8901A']] as const;

// px per pt: 3 on a phone; on the web the stage's scale times the screen's (a 1.7x stage on a 2x screen wants 4), at most 8
const pics = new Map<string, string>(), density = () => Platform.OS !== 'web' ? 3 : Math.min(8, Math.max(3, Math.ceil(window.devicePixelRatio * stage(window.innerWidth, window.innerHeight, true).scale)));
// box x bh: the path box, drawn size pt wide, from y down (an SVG viewBox 0 y box bh); a shift is both ways (a number)
// or [dx, dy]. The loot marks use it too.
export function draw(key: string, size: number, box: number, parts: [string, number, string, (number | readonly [number, number])?][], bh = box, y = 0) {
  const DPR = density(); key += ` ${DPR}`;
  let uri = pics.get(key);
  if (uri) return uri;
  const surface = Skia.Surface.Make(Math.ceil(size * DPR), Math.ceil(size * bh / box * DPR));
  if (!surface) return null;
  const c = surface.getCanvas();
  c.scale((size * DPR) / box, (size * DPR) / box); c.translate(0, -y);
  for (const [d, stroke, color, shift = 0] of parts) {
    const path = Skia.Path.MakeFromSVGString(d), paint = Skia.Paint();
    if (!path) continue;
    paint.setAntiAlias(true); paint.setColor(Skia.Color(color));
    if (stroke) { paint.setStyle(PaintStyle.Stroke); paint.setStrokeWidth(stroke); paint.setStrokeCap(StrokeCap.Round); paint.setStrokeJoin(StrokeJoin.Round); }
    c.save(); if (typeof shift === 'number') c.translate(shift, shift); else c.translate(...shift); c.drawPath(path, paint); c.restore();
  }
  const img = surface.makeImageSnapshot();
  pics.set(key, uri = `data:image/png;base64,${img.encodeToBase64()}`);
  img.dispose(); surface.dispose(); // the web's CanvasKit objects are not garbage collected: free them, the data URI is all we keep
  return uri;
}

export function Glyph({ id, size = 14, color }: { id: keyof typeof GLYPHS; size?: number; color: string }) {
  const uri = draw(`${id} ${size} ${color}`, size, 14, GLYPHS[id].map(([d, w]) => [d, w, color]));
  return uri ? <Image source={{ uri }} style={{ width: size, height: size }} /> : null;
}
export function Trophy({ medal, size }: { medal: number; size: number }) {
  const [face, lip] = MEDALS[medal], uri = draw(`cup ${medal} ${size}`, size, 48, [[CUP, 0, lip, 2], [CUP, 0, face]]);
  return uri ? <Image source={{ uri }} style={{ width: size, height: size }} accessibilityIgnoresInvertColors /> : null;
}
