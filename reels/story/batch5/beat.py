"""The beat under a batch 5 reel, made in code from the app's own ball sounds (assets/sfx, KVV_Audio, CC BY 4.0) and plain synth tones: no AI music.
It starts again on its first beat at every cut, so the cuts land on it. Levels per shot: none, tick (a clock), low (pulse), full (everything), hold (a held breath before the shot)."""
import hashlib
import numpy as np
from reels.kit import sound as snd
SR = snd.SR
SCALES = {'minor': [0, 3, 5, 7, 10], 'dorian': [0, 2, 3, 7, 9], 'major': [0, 2, 4, 7, 9]}


def t_(d): return np.arange(int(d * SR)) / SR
def kick(): x = t_(0.28); return np.sin(2 * np.pi * (48 * x + 90 * 0.03 * (1 - np.exp(-x / 0.03)))) * np.exp(-x / 0.09) * np.minimum(1, x / 0.002)
def pluck(f, d=0.5): x = t_(d); return (np.sin(2 * np.pi * f * x + 1.8 * np.exp(-x / 0.03) * np.sin(2 * np.pi * 3.99 * f * x)) * np.exp(-x / 0.16) + 0.25 * np.sin(4 * np.pi * f * x) * np.exp(-x / 0.05)) * np.minimum(1, x / 0.002)
def bass(f, d): x = t_(d); e = np.minimum(1, x / 0.006) * np.minimum(1, (d - x) / 0.03); return np.tanh(1.6 * (np.sin(2 * np.pi * f * x) + 0.35 * np.sin(4 * np.pi * f * x))) * e
def pad(fs, d): x = t_(d); e = np.minimum(1, x / 0.3) * np.minimum(1, (d - x) / 0.2 + 1e-9); return sum(np.sin(2 * np.pi * f * x + 0.4 * np.sin(2 * np.pi * 0.7 * x)) + 0.5 * np.sin(2 * np.pi * f * 1.004 * x) for f in fs) / len(fs) * e
def norm(x, p=1.0): return x * p / (np.abs(x).max() + 1e-9)


def bed(parts, n, opt, seed):
    r = np.random.default_rng(int(hashlib.md5(seed.encode()).hexdigest()[:8], 16)); bpm = opt.get('bpm') or float(r.choice([96, 100, 104, 108, 112])); st = 60 / bpm / 4; sc = SCALES[opt.get('scale') or str(r.choice(['minor', 'dorian', 'minor', 'major']))]; root = 55 * 2 ** (int(r.integers(0, 7)) / 12)
    L, Rr = np.zeros(n + SR * 2), np.zeros(n + SR * 2); K = norm(kick(), 0.85); tick = norm(snd.app('tick-2')[:int(0.06 * SR)], 0.22); hat = norm(snd.bp(snd.app('tick-1')[:int(0.05 * SR)], 3000, 16000), 0.13); clap = norm(snd.app('cluster-4')[:int(0.16 * SR)], 0.34); wood = norm(snd.app('clack-2')[:int(0.12 * SR)], 0.18)
    prog = [[0, 0, 3, 4], [0, 2, 3, 0], [0, 4, 2, 3]][int(r.integers(0, 3))]; motif = [int(v) for v in r.permutation([0, 3, 6, 8, 11, 14])[:4]]; notes = [int(v) for v in r.integers(0, 5, 8)]
    f = lambda deg, o=0: root * 2 ** (o + (sc[deg % 5] + 12 * (deg // 5)) / 12)
    def put(t, x, g=1, p=0.0):
        i = int(t * SR)
        if 0 <= i < n: L[i:i + len(x)] += x[:len(L) - i] * g * (1 - max(0, p)); Rr[i:i + len(x)] += x[:len(L) - i] * g * (1 + min(0, p))
    for t0, d, lev in parts:
        if lev in ('none', 'hold'):
            if lev == 'hold' and d > 0.4: x = pad([f(0), f(2)], d) * np.linspace(0.2, 1, int(d * SR)) ** 2; put(t0, x, 0.10)
            continue
        for s in range(int(np.ceil(d / st - 1e-6))):
            t = t0 + s * st; b, bar = s % 16, s // 16; room = t0 + d - t
            if b == 0: put(t, pad([f(0, 1), f(2, 1)], min(st * 16 + 0.2, max(0.55, room))), 0.07)   # never silent between the hits
            if lev == 'tick':
                if b % 4 == 0: put(t, tick, 1, -0.2 if b % 8 else 0.2)
                if b in (0, 8) and room > 0.2: put(t, K, 0.5); put(t, bass(f(prog[bar % 4] if b == 0 else 0), min(st * 5, room)), 0.16)
                if b in motif[:2]: put(t, pluck(f(notes[motif.index(b)], 2)), 0.07, 0.3)
                continue
            if b in (0, 10) or (lev == 'full' and b in (0, 8)): put(t, K, 0.8 if lev == 'full' else 0.55)
            if b % 4 == 2: put(t, hat, 1, 0.3)
            if lev == 'full' and b % 2 == 1 and (s * 7) % 3: put(t, hat, 0.5, -0.3)
            if lev == 'full' and b in (4, 12): put(t, clap, 1)
            if lev == 'low' and b == 12: put(t, wood, 1, -0.25)
            deg = prog[bar % 4]
            if b in ((0, 6, 10) if lev == 'full' else (0,)): x = bass(f(deg), min(st * (4 if lev == 'full' else 7), max(0.06, room))); put(t, x, 0.26 if lev == 'full' else 0.18)
            if b in motif and (lev == 'full' or bar % 2 == 0): put(t, pluck(f(deg + notes[(bar * 4 + motif.index(b)) % 8], 2)), 0.16 if lev == 'full' else 0.09, 0.35 * (-1) ** motif.index(b))
    y = np.stack([L[:n], Rr[:n]], 1); return y * 10 ** (opt.get('db', -5) / 20)
