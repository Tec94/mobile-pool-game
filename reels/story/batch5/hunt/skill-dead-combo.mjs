// A touching pair pointed at a pocket: how far may the cue ball's hit be off and the front ball still drop? node skill-dead-combo.mjs [gapToPocket] [power]
import { go, D, HOLES, R } from './kit_b.mjs';
const [d = '0.3', power = '0.45', k = '5', tilt = '0'] = process.argv.slice(2), h = HOLES[k];
// the line comes in at `tilt` degrees off square to the side pocket
const t = [-135, -45, 135, 45, -90, 90][k] + +tilt, u = [Math.cos(t * D), Math.sin(t * D)], f = [h[0] - u[0] * d, h[1] - u[1] * d], b = [f[0] - u[0] * 2 * R, f[1] - u[1] * 2 * R];
for (let w = -75; w <= 75; w += 15) { // where on the back ball the cue ball arrives: degrees round it from dead behind
  let s = ''; for (let c = -60; c <= 60; c += 15) { // cut: the cue ball's own line against the line to the back ball's centre
    const g = [b[0] - 2 * R * Math.cos((t + w) * D), b[1] - 2 * R * Math.sin((t + w) * D)], a = t + w + c, q = [g[0] - 0.35 * Math.cos(a * D), g[1] - 0.35 * Math.sin(a * D)];
    const r = go({ 0: q, 4: f, 6: b }, a, +power); s += (r.first !== 6 ? ' x' : r.pots.some((p) => p.ball === 4 && p.k === +k) ? (r.scratch ? ' s' : r.pots.length > 1 ? ' 2' : ' O') : ' .');
  } console.log(String(w).padStart(4), s);
}
