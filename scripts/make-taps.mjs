// Writes the tap and tick sounds (assets/sfx/tap-*.wav, tick-*.wav): made here, not recorded, so they carry no licence.
// A tap is a short knock on wood: two decaying partials and a puff of filtered noise, about 40 ms, dry and low.
// A tick is the same, smaller, higher and shorter. Same output every run. Usage: node scripts/make-taps.mjs
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';

const SR = 44100, out = join(import.meta.dirname, '..', 'assets', 'sfx');
let seed = 1; const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff) * 2 - 1;
// f = partials [hz, level, decay ms], noise = [level, decay ms, lowpass 0..1], ms = length, peak = 0..1
function knock({ f, noise: [nl, nd, lp], ms, peak }) {
  const n = Math.round(SR * ms / 1000), x = new Float64Array(n); let lo = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR, att = Math.min(1, i / (SR * 0.0008)); // 0.8 ms attack: no click from a hard start
    let s = 0; for (const [hz, l, d] of f) s += l * Math.sin(2 * Math.PI * hz * t) * Math.exp(-t * 1000 / d);
    lo += lp * (rnd() - lo); s += nl * lo * Math.exp(-t * 1000 / nd);
    x[i] = s * att * (i > n - SR * 0.004 ? (n - i) / (SR * 0.004) : 1); // 4 ms fade out
  }
  const m = x.reduce((a, v) => Math.max(a, Math.abs(v)), 0);
  return x.map(v => v / m * peak);
}
function wav(name, x) {
  const b = Buffer.alloc(44 + 2 * x.length);
  b.write('RIFF', 0); b.writeUInt32LE(36 + 2 * x.length, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(SR, 24); b.writeUInt32LE(2 * SR, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(2 * x.length, 40);
  x.forEach((v, i) => b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, v)) * 32767), 44 + 2 * i));
  writeFileSync(join(out, name), b);
}
wav('tap-1.wav', knock({ f: [[620, 1, 14], [1480, 0.45, 7]], noise: [0.5, 3, 0.35], ms: 45, peak: 0.7 }));
wav('tap-2.wav', knock({ f: [[560, 1, 15], [1390, 0.4, 8]], noise: [0.5, 3, 0.3], ms: 45, peak: 0.7 }));
wav('tick-1.wav', knock({ f: [[1850, 1, 5], [3900, 0.3, 2.5]], noise: [0.35, 1.5, 0.5], ms: 22, peak: 0.5 }));
wav('tick-2.wav', knock({ f: [[1720, 1, 5], [3650, 0.3, 2.5]], noise: [0.35, 1.5, 0.5], ms: 22, peak: 0.5 }));
wav('tick-firm.wav', knock({ f: [[980, 1, 16], [2300, 0.5, 7]], noise: [0.6, 3, 0.45], ms: 50, peak: 0.85 })); // 100% power
