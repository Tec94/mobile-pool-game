"""The sound layer (MOTION-SYSTEM.md 4, P11): SFX bank (app samples first, then synths), the app's own take and gain
(a port of src/sound/mix.ts), event-to-sound placement on the timeline, VO with span ducking, music from any audio file,
the close, master to -14 LUFS / true peak <= -1 dBTP, stems, and `beats` (tempo, phase, bar starts, in-points)."""
import json, math, os, re, subprocess, tempfile, wave
import numpy as np
from .take import SND_EV
from .tokens import (SR, FPS, BUS, GAIN, WHOOSH_WHIP, WHOOSH_DIVE, CLOSE_THUD, CLOSE_SILENCE, LOGO_AT, LOGO_PEAK, THIN_BREAK, THIN_CLICK,
                     THIN_OTHER, POCKET_DUCK, POCKET_DUCK_LEN, POCKET_DUCK_PRE, POCKET_CLEAR, BED_CREST_DB, VO_CREST_DB, DEESS_DB, DEESS_SHARE, TAIL_RISE, LOGO_CREST_DB, MUSIC_UNDER_POCKET_DB, POCKET_FLOOR_DB, FLIP_UNDER_POCKET_DB, SCRATCH_UNDER_POCKET_DB, ONE_SHOT_UNDER_POCKET_DB, LUFS, TP_TARGET, ROOM_DB, BED_DB, DUCK_DB,
                     MUSIC_DIR, LOGO, CLOSE_THUD_SAMPLE, TICK_SAMPLE, KIT, SLAM_DROP)

APP_SFX = os.environ.get('RUNOUT_APP_SFX', os.path.join(os.path.dirname(os.path.dirname(KIT)), 'assets', 'sfx'))
rng = np.random.default_rng(7)


# ---------------------------------------------------------------- io and dsp (ed/sfx.py)
def load(path, ch=1):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', str(ch), '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    a = np.frombuffer(raw, np.float32).astype(np.float64); return a.reshape(-1, ch) if ch > 1 else a


def write_wav(path, y):
    y = np.asarray(y); y = y if y.ndim == 2 else y[:, None]
    with wave.open(path, 'wb') as f:
        f.setnchannels(y.shape[1]); f.setsampwidth(2); f.setframerate(SR); f.writeframes((np.clip(y, -1, 1) * 32767).astype(np.int16).tobytes())


def t_(d): return np.arange(int(d * SR)) / SR
def env(n, a=0.002, d=0.1): x = np.arange(n) / SR; return np.minimum(1, x / a) * np.exp(-x / d)
def bp(x, lo, hi):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); X[(f < lo) | (f > hi)] = 0; return np.fft.irfft(X, len(x))
def noise(n): return rng.standard_normal(n)
def truck(d=3.4, g=0.5):
    """a truck going by outside: a low rumble that swells and fades, its engine note falling as it passes"""
    x = t_(d); a = np.sin(np.pi * x / d) ** 2; f = 74 - 14 / (1 + np.exp(-(x - d / 2) * 4)); ph = 2 * np.pi * np.cumsum(f) / SR
    y = bp(np.random.default_rng(5).standard_normal(len(x)), 50, 420) * 0.9 + 0.5 * np.sin(ph) + 0.35 * np.sin(2 * ph) + 0.2 * np.sin(3 * ph); return g * a * y / np.abs(y * a).max()
def box(x, w):
    """centred moving average over w samples, O(N)"""
    w = max(1, int(w)); c = np.concatenate([[0.0], np.cumsum(x)]); n = len(x); h = w // 2
    lo = np.clip(np.arange(n) - h, 0, n); hi = np.clip(np.arange(n) - h + w, 0, n); return (c[hi] - c[lo]) / w
def db(x): return 20 * np.log10(np.sqrt(np.mean(np.asarray(x) ** 2)) + 1e-12)


# ---------------------------------------------------------------- synths
def rail(g=1.0):
    n = int(0.15 * SR); x = t_(0.15); return g * 0.8 * (np.sin(2 * np.pi * 140 * x) * env(n, 0.002, 0.04) + 0.3 * bp(noise(n), 100, 900) * env(n, 0.001, 0.02))
def whoosh(d=0.3, g=1.0):
    n = int(d * SR); x = t_(d); nz = noise(n); out = np.zeros(n)
    for i, fc in enumerate(np.linspace(400, 2600, 9)): sl = slice(i * n // 9, (i + 1) * n // 9); out[sl] = bp(nz, fc * 0.7, fc * 1.3)[sl]
    out = g * 0.4 * out * np.sin(np.pi * x / d) ** 2
    e = np.sqrt(box(out ** 2, int(0.002 * SR))); i = int(np.argmax(e > 0.1 * e.max()))   # start at the 10% point, so the heard onset is on the cut (4.2)
    out = out[i:]; out[:int(0.003 * SR)] *= np.linspace(0, 1, int(0.003 * SR)); return out
def thud(g=1.0):
    n = int(0.3 * SR); x = t_(0.3); return g * 0.8 * np.sin(2 * np.pi * (70 + 40 * np.exp(-x / 0.02)) * x) * env(n, 0.002, 0.07)
def knock(g=1.0, k=1.0):
    d = 0.3 / k; n = int(d * SR); x = t_(d)
    return g * (np.sin(2 * np.pi * 210 * k * x) * env(n, 0.001, 0.05 / k) + 0.5 * np.sin(2 * np.pi * 330 * k * x) * env(n, 0.001, 0.035 / k) + 0.35 * bp(noise(n), 300 * k, 3000 * k) * env(n, 0.0003, 0.01 / k))
def tone(n, f, a, d): x = np.arange(n) / SR; return np.sin(2 * np.pi * f * x) * env(n, a, d)
def slam(g=1.0): return g * (thud(1.1)[:int(0.3 * SR)] + 0.35 * knock(1.0, 0.7)[:int(0.3 * SR)])
def flip(g=1.0):
    n = int(0.09 * SR); return g * 0.5 * (bp(noise(n), 1800, 7000) * env(n, 0.002, 0.02) + 0.4 * tone(n, 420, 0.001, 0.02))
def tap(g=1.0):
    n = int(0.05 * SR); x = t_(0.05); return g * 0.45 * (np.sin(2 * np.pi * 1900 * x) * env(n, 0.0003, 0.008) + 0.3 * bp(noise(n), 3000, 9000) * env(n, 0.0002, 0.003))
def scratch(d=0.12, g=1.0, lo=1500):
    """chalk: band-passed noise 1.5-6 kHz, attack 10 ms, decay 60 ms; length = the draw-on (min 0.12 s)"""
    n = int(max(0.12, d) * SR); x = bp(noise(n), lo, 6000) * env(n, 0.01, 0.06); return g * x / (np.abs(x).max() + 1e-12)   # peak = g (4.1: 0.35)


# ---------------------------------------------------------------- app samples and the app's mix (src/sound/mix.ts)
TAKES = {'cue': 3, 'clack': 5, 'cluster': 5, 'pocket': 5}
RANGE = {'cue': (0.15, 4.5), 'clack': (0.04, 4.5), 'cluster': (0.04, 4.5), 'pocket': (0.08, 3)}
SPAN = 30


def strength(k, v):
    lo, hi = RANGE[k]; return -1 if v < lo else min(1.0, math.log(v / lo) / math.log(hi / lo))


def hit(k, s, salt=0):
    """(take index 0.., gain) of a hit of strength s, as the app picks them"""
    n = TAKES[k]; band = min(n - 1, math.floor(s * n)); take = (band + 1 if band < n - 1 else band - 1) if salt & 1 else band
    return max(0, take), 10 ** (-SPAN * (1 - s) / 20)


def strike_hit(speed):
    s = strength('cue', speed); return None if s < 0 else hit('cue', s, 0)


_app = {}
def app(name):
    """an app sample (assets/sfx/<name>.wav) at 48 kHz, its lead-in trimmed to 2 ms before the first sample over 10% of peak"""
    if name not in _app:
        x = load(os.path.join(APP_SFX, name + '.wav')); i = int(np.argmax(np.abs(x) > 0.1 * np.abs(x).max()))
        _app[name] = x[max(0, i - int(0.002 * SR)):]
    return _app[name]


def close_thud(g=GAIN['thud']):
    s = app(CLOSE_THUD_SAMPLE)[:int(CLOSE_THUD * SR)].copy(); f = int(0.03 * SR); s[-f:] *= np.linspace(1, 0, f); return g * s


# ---------------------------------------------------------------- event -> sound (4.2)
def game_sounds(tl):
    """[(reel frame, kind, samples)] for the strike, clicks, rails and pots shown, from the take's `snd` events when it
    has them, else picked from the sidecar speeds with the app's rules (pockets at strength 0.8)"""
    out = []
    for k, s in enumerate(tl.shots):
        if s.d.get('mute'): continue                        # a replay under the voice
        tk = s.take; snd = [e for e in tk.events if e['t'] == 'snd']; engine = [e for e in tk.events if e['t'] in ('strike', 'bb', 'rail', 'pocket')]
        if snd:
            items = []
            for e in snd:
                cand = [x for x in engine if x['t'] == SND_EV[e['k']] and abs(x['frame'] - e['frame']) <= 2]
                f = min(cand, key=lambda x: abs(x['frame'] - e['frame']))['f'] if cand else e['f']
                items.append((f, e['k'], e['take'], e['gain']))
            items += [(x['f'], 'rail', None, 0.5 * min(1, 0.3 + x.get('v', 1) / 2)) for x in engine if x['t'] == 'rail']
        else:
            items = []
            for x in engine:
                if x['t'] == 'strike':
                    h = strike_hit(x.get('v', 2)); items += [(x['f'], 'cue', *h)] if h else []
                elif x['t'] == 'bb':
                    st = strength('clack', x.get('v', 1))
                    if st >= 0: items.append((x['f'], 'clack', *hit('clack', st, x.get('a', 0) + x.get('b', 0))))
                elif x['t'] == 'pocket' and x.get('a'): items.append((x['f'], 'pocket', *hit('pocket', 0.8, x['a'])))
                elif x['t'] == 'rail': items.append((x['f'], 'rail', None, 0.5 * min(1, 0.3 + x.get('v', 1) / 2)))
        for tf, kind, take, gain in items:
            f = s.reel(tf)
            if not (s.start <= f < s.cut) or f >= tl.END: continue
            x = rail() if kind == 'rail' else app(f'{kind}-{take + 1}') * BUS[kind]
            out.append((f, 'click' if kind in ('clack', 'cluster') else kind, x * gain))
    out.sort(key=lambda r: r[0]); keep, last = [], {}; brk = any((s.take.side.get('spec', {}).get('rules') or {}).get('phase') == 'break' for s in tl.shots)
    for f, kind, x in out:
        if brk and kind == 'rail' and any(0 < f - p <= 12 for p, k, _ in keep if k == 'pocket'): continue   # a break's rails crowd the pot
        if (f - last.get(kind, -1e9)) / FPS >= (THIN_BREAK if brk else THIN_CLICK if kind == 'click' else THIN_OTHER): keep.append((f, kind, x)); last[kind] = f
    return [(f, kind, before_pot(x, f, [p for p, k, _ in keep if k == 'pocket']) if kind == 'rail' else x) for f, kind, x in keep]


def before_pot(x, f, pots):
    """a rail hit on the way into a pocket ends 1 frame before the pot, so the pot keeps its own onset"""
    n = next((int((p - f - 1) / FPS * SR) for p in pots if 1.3 <= p - f <= 5), len(x)); x = x[:n].copy(); e = min(n, int(0.005 * SR)); x[len(x) - e:] *= np.linspace(1, 0, e); return x


def brand_sounds(reel):
    """slam, flip ticks, whooshes, scratches, countdown ticks, extras: [(reel frame, kind, samples)]"""
    tl, out = reel.tl, []
    for f, kind, fc in reel.slab.e:
        if kind == 'slam': out.append((f + SLAM_DROP, 'slam', slam(GAIN['slam'])))
        if kind == 'flip': out.append((f - 3, 'flip', flip(GAIN['flip'])))
    for st, tgt, how, kind in reel.cam.moves:
        if kind == 'whip': out.append((st, 'whoosh', whoosh(WHOOSH_WHIP, GAIN['whoosh_whip'])))
    if reel.cam.dive: out.append((reel.cam.dive[0], 'whoosh', whoosh(WHOOSH_DIVE, GAIN['whoosh_dive'])))
    from .draw import line_draw_s
    sc = [m for m in reel.marks.m if m['type'] in ('strike', 'line', 'answer', 'blocked')]
    for i, m in enumerate(sc):
        d = {'strike': 0.12, 'answer': 0.5, 'blocked': 0.2}.get(m['type']) or line_draw_s(m.get('len', 0))
        s = scratch(d, GAIN['scratch'], 1500 + 300 * (i % 3)); pan = (i % 3 - 1) * 0.3 if m['type'] == 'strike' else 0.0
        out.append((m['t0'], 'scratch', np.stack([s * (1 - max(pan, 0)), s * (1 + min(pan, 0))], 1)))
    for c in reel.S.get('caps', []):
        if len(c) > 3 and c[3].get('tick'): out.append((tl.frame(c[0]) + 1, 'tick', app(TICK_SAMPLE) * GAIN['tick']))
    synth = {'slam': slam, 'flip': flip, 'tap': tap, 'whoosh': whoosh, 'rail': rail, 'scratch': scratch, 'thud': thud}
    for t, kind, *g in reel.S.get('sfx', []):
        out.append((tl.frame(t), kind, synth[kind](g=g[0] if g else 1.0) if kind in synth else app(kind) * (g[0] if g else 1.0)))
    return out


# ---------------------------------------------------------------- VO
def vo_lines(reel):
    p = reel.S.get('vo')
    if not p: return []
    lines = json.load(open(os.path.join(reel.base, p))) if isinstance(p, str) else p
    for v in lines:
        v['path'] = os.path.join(reel.work, v.get('wav', f'vo/a_{v["n"]:02d}.wav')); v['t'] = reel.tl.frame(v['start']) / FPS
        v['x'] = load(v['path']) if os.path.exists(v['path']) else None
    return lines


def word_spans(path, x=None):
    """take-relative (word, a, b): union of <wav>.json and <wav>.scribe.json spans, trimmed to the 10 ms frames within
    40 dB of the take's loudest frame; without transcripts, one span over the speech"""
    x = load(path) if x is None else x; w = int(0.01 * SR)
    rms = np.array([np.sqrt(np.mean(x[i:i + w] ** 2)) + 1e-12 for i in range(0, max(1, len(x) - w + 1), w)]); thr = rms.max() * 10 ** (-2)
    stem = path[:-4]; js = [json.load(open(p)) for p in (stem + '.json', stem + '.scribe.json') if os.path.exists(p)]
    js = [j if isinstance(j, list) else j['words'] for j in js]
    if not js:
        on = np.flatnonzero(rms >= thr); return [('*', on[0] * 0.01, (on[-1] + 1) * 0.01)] if len(on) else []
    out = []
    for ws in zip(*js):
        a, b = min(q[1] for q in ws), min(max(q[2] for q in ws), len(x) / SR); f = np.arange(int(a / 0.01), max(int(a / 0.01) + 1, int(np.ceil(b / 0.01))))
        f = f[f < len(rms)]; on = f[rms[f] >= thr]
        if len(on): a, b = max(a, on[0] * 0.01), min(b, (on[-1] + 1) * 0.01)
        out.append((ws[0][0], round(float(a), 3), round(float(b), 3)))
    return out


def speech_span(x, db_under=40):
    w = int(0.01 * SR); e = np.sqrt(box(x ** 2, w)); on = np.flatnonzero(e > e.max() * 10 ** (-db_under / 20))
    return (on[0] / SR, on[-1] / SR) if len(on) else (0.0, len(x) / SR)


def span_duck(lines, n, close_i, pad=0.05, bridge=0.5, ramp=0.08):
    """0..1 duck depth: 1 across each line's speech span (+pad), 80 ms ramps outside, gaps under `bridge` held, a line
    with hold_tail held to the close (when it ends within 1.5 s of it)"""
    envl = np.zeros(n); r = int(ramp * SR); prev = None
    for v in sorted([v for v in lines if v['x'] is not None], key=lambda v: v['t']):
        a, b = speech_span(v['x']); i0 = max(0, int((v['t'] + a - pad) * SR)); i1 = min(n, int((v['t'] + b + pad) * SR))
        tail = v.get('hold_tail') and close_i - i1 <= 1.5 * SR
        if tail: i1 = close_i
        envl[i0:i1] = 1
        if prev is not None and 0 < i0 - prev < bridge * SR: envl[prev:i0] = 1
        prev = i1; envl[max(0, i0 - r):i0] = np.maximum(envl[max(0, i0 - r):i0], np.linspace(0, 1, i0 - max(0, i0 - r)))
        if not tail: j = min(n, i1 + r); envl[i1:j] = np.maximum(envl[i1:j], np.linspace(1, 0, j - i1))
    return envl


# ---------------------------------------------------------------- music
def music_path(name):
    """an audio file (any format ffmpeg reads): an absolute path, or a name under RUNOUT_MUSIC"""
    p = name if os.path.isabs(name) else os.path.join(os.environ.get('RUNOUT_MUSIC', MUSIC_DIR), name)
    if not os.path.exists(p): raise FileNotFoundError(f'music {name}: not found (set RUNOUT_MUSIC or give an absolute path)')
    return p


def music_bed(reel, n):
    """one continuous segment from the in-point, 30 ms fade ending on END; nothing under the close"""
    m = reel.S.get('music') or {}
    if not m.get('file'): return None
    song = load(music_path(m['file']), 2); i0 = int(m.get('in', 0) * SR); e = int(reel.END / FPS * SR)
    seg = song[i0:i0 + e].copy(); out = np.zeros((n, 2)); out[:len(seg)] = seg
    f = int(0.03 * SR); out[e - f:e] *= np.linspace(1, 0, f)[:, None]; out[e:] = 0
    return out * 10 ** (m.get('gain_db', 0) / 20)


# ---------------------------------------------------------------- the mix
class Mix:
    """stems (voice, sfx, bed) at pre-master level and the placement log"""
    def __init__(self, reel, with_music=True, bed_corr_db=0.0):
        global rng; rng = np.random.default_rng(7)               # per mix: two renders in one process match
        self.reel = reel; N = reel.N; n = int(N / FPS * SR); self.n = n; END = reel.END; close = END / FPS; ci = int(close * SR)
        voice, fx = np.zeros(n), np.zeros((n, 2)); self.placed = []; self.clips = []; self.lines = vo_lines(reel)
        lines = [v for v in self.lines if v['x'] is not None]
        if lines:
            common = 0.7 / max(np.abs(v['x']).max() for v in lines) if reel.S.get('vo_level', 'staged') == 'staged' else None
            for v in lines:
                a = v['x'] * (common if common else 0.7 / np.abs(v['x']).max()) * 10 ** (v.get('gain_db', 0) / 20); i = int(v['t'] * SR); voice[i:i + len(a)] += a[:n - i]
            voice = deess(voice); voice = crest(np.stack([voice, voice], 1), VO_CREST_DB)[:, 0]; voice *= 0.7 / np.abs(voice).max()   # takes peak ~20 dB over their body: the master limited them 7 dB
        self.words = [(v['n'], w, v['t'] + a, v['t'] + b) for v in lines for w, a, b in word_spans(v['path'], v['x'])]
        wdb = reel.S.get('sfx_word_db', -20)
        def place(f, kind, x):
            x = np.asarray(x); x = np.stack([x, x], 1) if x.ndim == 1 else x; i = int(round(f / FPS * SR))
            if i >= n: return
            if kind in ('click', 'rail', 'tick') and self.words:
                if any(a <= f / FPS < b for _, _, a, b in self.words): x = x * 10 ** (wdb / 20)   # by its onset: a tail into a word kept the d6 kiss clack at -20 dB
            fx[i:i + len(x)] += x[:n - i]; self.clips.append((f, kind, x[:n - i])); self.placed.append(dict(f=float(f), t=f / FPS, kind=kind, peak=float(np.abs(x).max()), len=len(x) / SR))
        self.game = game_sounds(reel.tl); brand = brand_sounds(reel); pk = lambda x: float(np.abs(x).max())
        pots = [(f, pk(x)) for f, kind, x in self.game if kind == 'pocket']
        if pots:                    # the pot is the payoff, VO or not: a quiet app pocket is raised to the loudest one and floored (Pilot 2 review L4, Pilot 1 d6 review)
            top = max(max(p for _, p in pots), 10 ** (POCKET_FLOOR_DB / 20)); pots = [(f, top) for f, _ in pots]   # and at least the floor
            self.game = [(f, kind, x * (top / pk(x)) if kind == 'pocket' else x) for f, kind, x in self.game]
        for i, (f, kind, x) in enumerate(brand):
            if kind == 'flip' and pots:     # the tick sits >= 12 dB under the drop of the pot it marks, else of the loudest pot
                pf, pp = min(pots, key=lambda q: abs(q[0] - f))
                cap = (pp if abs(pf - f) <= FPS / 2 else max(p for _, p in pots)) * 10 ** (-FLIP_UNDER_POCKET_DB / 20)
                if pk(x) > cap: brand[i] = (f, kind, x * (cap / pk(x)))
            if kind == 'scratch' and pots:  # a chalk draw-on stays under the payoff: >= 6 dB under the loudest pocket
                cap = max(p for _, p in pots) * 10 ** (-SCRATCH_UNDER_POCKET_DB / 20)
                if pk(x) > cap: brand[i] = (f, kind, x * (cap / pk(x)))
        pot = np.abs(voice).max() if lines else max(p for _, p in pots) if pots else 1e9   # the payoff: the voice, else the loudest pot
        top = pot * 10 ** (-ONE_SHOT_UNDER_POCKET_DB / 20); under = lambda x: x * (top / pk(x)) if pk(x) > top else x   # nothing else peaks over it
        for f, kind, x in self.game + brand: place(f, kind, x if kind == 'pocket' else under(x))
        if reel.end_on:                                          # the close: thud, silence, logo (none with "end": null)
            place(END, 'thud', under(close_thud()))
            lg = load(LOGO); lg = crest(np.stack([lg, lg], 1), LOGO_CREST_DB)[:, 0] if pots and not lines else lg   # denser: the old master's limiting made it loud
            lg = lg / np.abs(lg).max() * min(LOGO_PEAK, pot); i = int((close + LOGO_AT) * SR); voice[i:i + len(lg)] += lg[:n - i]   # alone after the close: up to the pot
            self.placed.append(dict(f=END + LOGO_AT * FPS, t=close + LOGO_AT, kind='logo', peak=min(LOGO_PEAK, pot), len=len(lg) / SR))
        bed = music_bed(reel, n) if with_music else None
        if bed is not None:
            if lines:
                m = reel.S['music']; d = span_duck(self.lines, n, ci, m.get('span_pad', 0.05), m.get('span_bridge', 0.5))
                ddb = m.get('duck_db', DUCK_DB) * d
                for d0, d1, dd in m.get('dips', []):
                    g = np.zeros(n); g[int(d0 * SR):int(d1 * SR)] = dd; ddb = ddb + box(g, int(0.02 * SR))
                raw = bed; bed = bed / (np.sqrt(np.mean(bed[:ci] ** 2)) + 1e-9) * 10 ** ((BED_DB - 3 + bed_corr_db) / 20) * (10 ** (ddb / 20))[:, None]
                end = max(v['t'] + speech_span(v['x'])[1] for v in lines) + m.get('span_pad', 0.05) + 0.08   # the last line's duck released
                i0 = int(end * SR); self.hold = (d < 0.05) & (np.arange(n) < min(ci, i0))
                if ci - i0 > 1.5 * SR and not d[i0:ci].any():   # voice-free to the close: the bed returns to the no-VO level
                    w = np.clip((np.arange(n) - i0) / (TAIL_RISE * SR), 0, 1)[:, None]; bed = bed * (1 - w) + self.pot_bed(raw) * w
            else: bed = self.pot_bed(bed); self.hold = None
        else: bed = np.zeros((n, 2)); self.hold = None
        room = np.zeros(n)
        if lines:
            room = bp(rng.standard_normal(n), 80, 2500); room *= 10 ** (reel.S.get('room_db', ROOM_DB) / 20) / (np.sqrt(np.mean(room ** 2)) + 1e-9)
        self.voice, self.fx, self.bed = voice + room, fx, bed
        self.silence = (int((close + CLOSE_THUD) * SR), int((close + CLOSE_SILENCE) * SR)) if reel.end_on else (n, n)

    def pot_bed(self, bed):
        """the no-VO bed: the pot is the payoff. The bed clears 4.5 dB under it at each pot (an early, deep duck) and never peaks over it"""
        n = len(bed); pk = max([p['peak'] for p in self.placed if p['kind'] == 'pocket'] or [BUS['pocket']])
        bed = crest(bed, BED_CREST_DB); duck, win = np.ones(n), np.zeros(n, bool)
        for f, kind, _ in self.game:
            if kind == 'pocket':
                h = int(POCKET_DUCK_PRE * SR); i = max(0, int(f / FPS * SR) - h); w = h + int(POCKET_DUCK_LEN * SR); seg = duck[i:i + w]
                r = np.concatenate([np.full(h, POCKET_DUCK), POCKET_DUCK + (1 - POCKET_DUCK) * np.linspace(0, 1, w - h)])[:len(seg)]
                duck[i:i + w] = np.minimum(seg, r); win[i:i + h + int(POCKET_CLEAR * SR)] = True
        bed = bed * box(duck, int(0.01 * SR))[:, None]; pko = lambda x: np.abs(x).max() + 1e-9
        return bed * min(pk * 10 ** (-MUSIC_UNDER_POCKET_DB / 20) / pko(bed[win] if win.any() else bed), pk / pko(bed))

    def total(self):
        y = np.stack([self.voice, self.voice], 1) + self.fx + self.bed; a, b = self.silence; y[a:b] = 0; return y


def deess(x, db=DEESS_DB):
    """x with its 7-16 kHz band held to `db` over x's RMS where it plays, in the 5 ms frames where that band holds over
    DEESS_SHARE of the energy (an /s/): a hot /s/ took 91% of its energy over 8 kHz to near full scale. Other consonants keep their band"""
    on = np.abs(x) > 1e-4
    if not on.any(): return x
    w = int(0.005 * SR); hf = bp(x, 7000, 16000); e2 = box(hf ** 2, w); e = np.sqrt(e2) + 1e-12
    g = np.where(e2 > DEESS_SHARE * box(x ** 2, w), np.minimum(1, np.sqrt(np.mean(x[on] ** 2)) * 10 ** (db / 20) / e), 1)
    return x + hf * box(g - 1, w)   # smooth the cut, not the gain: box pads with 0, i.e. no cut at the edges


def crest(x, db):
    """x with its peaks limited to `db` over its RMS where it plays, as it comes (one pass of a 1 ms lookahead limiter, delay
    compensated; the limiting lowers the RMS a little, so the crest after is a little more): a sparse
    track's transients sit up to ~19 dB over its body, and a bed set by its peak is then too quiet for the master"""
    on = np.abs(x).max(1) > 1e-4
    if not on.any(): return x
    pk = np.abs(x).max(); c = np.sqrt(np.mean(x[on] ** 2)) * 10 ** (db / 20)
    if pk <= c: return x
    with tempfile.TemporaryDirectory() as td:
        p = os.path.join(td, 'bed.wav'); write_wav(p, x * (0.5 / pk))
        y = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-af', f'alimiter=limit={0.5 * c / pk:.6f}:attack=1:release=50:level=false:latency=1',
                                          '-f', 'f32le', '-ac', '2', '-'], capture_output=True, check=True).stdout, np.float32).reshape(-1, 2)
    out = np.zeros_like(x); out[:min(len(y), len(x))] = y[:len(x)] * (pk / 0.5); return out


def measure(path, af=''):
    """(integrated LUFS, true peak dBTP), unrounded, from ffmpeg ebur128"""
    r = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', path, '-af', (af + ',' if af else '') + 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr
    return float(re.findall(r'I:\s+(-?[\d.]+) LUFS', r)[-1]), float(re.findall(r'Peak:\s+(-?[\d.inf]+) dBFS', r)[-1])


LIM0 = 0.84                                                     # the limiter's first ceiling (-1.5 dBFS)


def master(y, out, vid=None, target=LUFS, tp_max=TP_TARGET):
    """gain to -14 LUFS, alimiter (1 ms / 40 ms), AAC 320k (muxed with vid when given); lowers the ceiling until the final
    file's true peak is within 0.6 dB under the -1.2 dBTP target (QA 3 passes <= -1.0 but warns above -1.2). Returns (LUFS, dBTP, gain dB
    from the pre-master mix to the final file, the limiter's largest gain reduction in dB)."""
    tmp = out + '.mix.wav'; k = 0.5 / (np.abs(y).max() + 1e-9); write_wav(tmp, y * k)
    g = target - measure(tmp)[0]; lim = LIM0; I2 = TP = None; off = 0.0     # off: encoded minus pre-encode loudness, one target for both
    for it in range(24):
        af = f'volume={g:.3f}dB,alimiter=limit={lim:.4f}:attack=1:release=40:level=false,aresample=48000'
        I, _ = measure(tmp, af)
        if abs(I + off - target) > 0.2: g += target - off - I; continue
        cmd = ['ffmpeg', '-v', 'error', '-y'] + (['-i', vid] if vid else []) + ['-i', tmp, '-af', af] + \
              (['-map', '0:v', '-map', '1:a', '-c:v', 'copy'] if vid else []) + ['-c:a', 'aac', '-b:a', '320k', '-ar', '48000', '-ac', '2', '-movflags', '+faststart', out]
        subprocess.run(cmd, check=True)
        I2, TP = measure(out); off = I2 - I
        if TP <= tp_max and abs(I2 - target) <= 0.5 and (TP >= tp_max - 0.6 or lim >= LIM0 or it >= 16):
            os.remove(tmp); return I2, TP, 20 * math.log10(k) + g, max(0.0, g + 20 * math.log10(0.5 / lim))   # the mix peaks at 0.5 before the gain
        lim = min(LIM0, lim * 10 ** ((tp_max - 0.2 - TP) / 20))   # down on an overshoot, and back up when the peak has more room than it needs
        g += target - I2
    raise RuntimeError(f'master did not converge: {I2} LUFS, TP {TP}')


def render_audio(reel, vid, od):
    """the final mp4 (+ -nomusic.mp4 with VO), stems at final-file gain, and the placement log"""
    stem = reel.S['stem']; rep = {}; corr = 0.0
    for tag, wm in (('', True), ('-nomusic', False)):
        if tag and not reel.S.get('vo'): continue
        mx = Mix(reel, wm, corr); out = os.path.join(od, stem + tag + '.mp4'); I, TP, g, gr = master(mx.total(), out, vid)
        if wm and mx.hold is not None and mx.hold.any():   # VO reels: the bed's voice-free level in the final file to -23 dBFS RMS
            for _ in range(2):
                lv = db(mx.bed[mx.hold]) + g
                if abs(lv - BED_DB) <= 1: break
                corr += BED_DB - lv; mx = Mix(reel, wm, corr); I, TP, g, gr = master(mx.total(), out, vid)
        rep[tag or 'main'] = dict(file=out, lufs=I, true_peak=TP, gain_db=g, gr_db=round(gr, 2))
        if wm:
            k = 10 ** (g / 20)
            for name, x in (('voice', mx.voice), ('sfx', mx.fx), ('bed', mx.bed)): write_wav(os.path.join(od, f'{stem}.{name}.wav'), np.asarray(x) * k)
            json.dump(dict(placed=mx.placed, words=mx.words, silence=[s / SR for s in mx.silence], master=rep, bed_corr_db=corr),
                      open(os.path.join(od, stem + '.sound.json'), 'w'), indent=1, default=float)
    return rep


# ---------------------------------------------------------------- beats (P11)
def onset_env(x, hop=0.005, win=0.01):
    """half-wave rectified difference of the trailing 10 ms RMS (dB), 5 ms hop: a click lifts the frame it enters"""
    h, w = int(hop * SR), int(win * SR); e = np.sqrt(box(x ** 2, w)); e = np.concatenate([np.zeros(w // 2), e[:len(e) - w // 2]])[::h]; d = np.diff(20 * np.log10(e + 1e-6), prepend=0)
    return np.maximum(d, 0), e


def onsets(x, hop=0.005):
    """onset times (s): local maxima of the novelty over mean + 2 sd, 50 ms apart; full band and kick band (< 150 Hz)"""
    out = []; e = np.sqrt(box(x ** 2, int(0.002 * SR)))
    for y in (x, bp(x, 20, 150)):
        nov, _ = onset_env(y, hop); thr = nov.mean() + 2 * nov.std(); r = int(0.05 / hop); got = []
        for i in np.flatnonzero(nov > thr):
            if nov[i] == nov[max(0, i - r):i + r + 1].max() and (not got or i - got[-1] > r): got.append(i)
        for i in got:   # to the sample, on the full band: walking back from the peak, the last rise past 10% of the way up
            # from the background (the highest level 20-10 ms before the novelty frame: a sustained pad ripples over its minimum)
            a, b = max(0, int((i * hop - 0.02) * SR)), min(len(e), int((i * hop + 0.02) * SR)); seg = e[a:b]; m = int(0.01 * SR)
            if len(seg) <= m: continue
            bg = seg[:m].max(); k = m + int(np.argmax(seg[m:]))
            if seg[k] <= bg: continue                                                   # no rise over the level before it
            out.append((a + np.flatnonzero(seg[:k + 1] <= bg + 0.1 * (seg[k] - bg))[-1] + 1) / SR)
    out = np.sort(np.array(out, float))
    return out[np.concatenate([[True], np.diff(out) > 0.025])] if len(out) else out      # one onset per hit across the two bands


def comb(on, w, period, tol=0.025, step=0.001):
    """(score, phase): the phase whose grid collects the most onset strength, each onset weighted by (1 - d / tol)+.
    Non-negative, so an off-beat onset adds nothing to the true phase and nothing is subtracted from it."""
    ph = np.arange(0, period, step); d = np.abs((on[:, None] - ph[None, :] + period / 2) % period - period / 2)
    s = (w[:, None] * np.clip(1 - d / tol, 0, None)).sum(0); i = int(np.argmax(s)); return float(s[i]), float(ph[i])


def beats(path_or_x, hop=0.005):
    """tempo (BPM, 3 decimals), first beat (s), bar phase, bar starts, in-point candidates, drift and stability"""
    x = load(path_or_x) if isinstance(path_or_x, str) else path_or_x
    on = onsets(x, hop)
    if len(on) < 8: return dict(bpm=None, stable=False, note='too few onsets')
    e = np.sqrt(box(x ** 2, int(0.01 * SR)))
    w = np.array([e[int(t * SR):int((t + 0.03) * SR)].max(initial=0) for t in on])         # onset strength: peak level after it
    # tempo and phase together: the 70-160 BPM grid (0.5 ms steps) that collects the most onset strength
    best = max((comb(on, w, p) + (p,) for p in np.arange(60 / 160, 60 / 70, 0.0005)), key=lambda r: r[0])
    ph, period = best[1], best[2]
    for _ in range(3):   # least squares through the onsets that sit on the grid
        k = np.round((on - ph) / period); near = np.abs(on - (ph + k * period)) < 0.035
        if near.sum() < 4: break
        A = np.stack([np.ones(near.sum()), k[near]], 1); ph, period = np.linalg.lstsq(A, on[near], rcond=None)[0]
    first = ph % period; nb = int((len(x) / SR - first) / period)
    grid = first + np.arange(nb) * period
    # the bar's first beat carries the loudest hit: the mean full-band peak level in the 50 ms after each beat, per phase
    # (the low band alone can be flat across the beats when the kick plays every beat; Pilot 2 review P2)
    pk = [e[min(len(e) - 1, int(t * SR)):int((t + 0.05) * SR)].max(initial=0) for t in grid]
    energy = [np.mean(pk[p::4]) for p in range(4)]; bar = int(np.argmax(energy))
    e2, e1 = sorted(energy)[-2:]; margin = (e1 - e2) / (e2 + 1e-12)          # the bar start is a guess when the best phase is not clearly ahead
    bars = grid[bar::4]
    # drift: the 90th percentile over every beat that has an onset within 60 ms, so a beat without one (a break, a
    # syncopated bar) does not read as drift; stable also needs an onset on >= 60% of the beats
    err = np.array([np.min(np.abs(on - t)) for t in grid]); hit = err < 0.060
    drift = float(np.percentile(err[hit], 90)) if hit.any() else 1.0
    stable = bool(hit.mean() >= 0.6 and drift <= 0.020)
    cands = [round(float(t), 3) for t in bars if np.min(np.abs(on - t)) <= 0.015][:12]
    return dict(bpm=round(60 / period, 3), beat_s=round(period, 5), first=round(float(first), 4), bar_phase=bar, bar_margin=round(float(margin), 3),
                bars=[round(float(t), 3) for t in bars], in_points=cands, drift_ms=round(drift * 1000, 1), stable=stable, onsets=on)
