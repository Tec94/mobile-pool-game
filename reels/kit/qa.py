"""The QA gate (MOTION-SYSTEM.md 6.1) and `kit plan`. Each check returns (PASS | WARN | FAIL | SKIP, note). `plan` runs the
checks that need no render (timeline, camera, slab, text); `qa` runs all 30 on the rendered files in out/.
Ported from kit/qa_reel.py (1-3, 13, 16, 28, 29), the trial gates mixgate.py / gate.py / words.py (8-11), framelag.py (5)
and kit.py check_frame0 / check_ig_line / check_caps (15, 22, 25)."""
import functools, json, math, os, re, subprocess
from fractions import Fraction
import numpy as np
import cv2
from PIL import Image
from . import sound as S
from .camera import to_screen, band_ok, in_box, mask_alpha, mask_of, mask_left, WIDE_C, follows
from .motion import bf, read_time, clamp01, E_OUT
from .timeline import TEXPR
from .draw import hook_layout, cap_width, font
from .take import lag, judder, duplicates
from .tokens import (W, H, FPS, SR, GROUND, ZONES, SLAB, TEXT_Y, FELT, TYPE_FLOOR, SERIES_LEN, END_TAIL, END_REST, BANNED, PRICE_RE,
                     CLOSE_THUD, CLOSE_SILENCE, LOGO_AT, LUFS, LUFS_TOL, TP_MAX, TP_TARGET, VO_OVER_MUSIC, VO_OVER_SFX, CAM_SETTLE,
                     SCALE_MAX, SCALE_MAX_HIRES, WHIP_MIN_PX, WHIP_MIN_DS, BEAT_SAME_PX, BEAT_SAME_DS, BEAT_DIFF_PX, BEAT_DIFF_DS,
                     CUT_AFTER_CONTACT, REST_PX, STILL_RUN, STILL_PX, STILL_LV, KIT, MASK_X, MASK_Y, MASK_YB, MASK_RAMP, CLEAN_RAMP, LOGO, END_SHARE,
                     RATE_LIMITS, AIM_HOLD, CREEP_MAX, SLAM_DROP, CAP_IN, DIVE_DISC, RING_LEN, AIM_HOVER, FIRST_PAYOFF, QUIZ_STRIKE, GR_WARN, GR_MAX)

CLAIMS = os.path.join(KIT, 'claims.txt')
TOL = {'pocket': 0.5, 'thud': 0.5}                               # 4.2 onset tolerance (f); 1 f for every other sound


class Ctx:
    def __init__(self, reel, od=None, final=False):
        self.r, self.tl, self.cam, self.S, self.od, self.final = reel, reel.tl, reel.cam, reel.S, od, final
        self.stem = self.S['stem']; self.static = od is None
        self.mp4 = od and os.path.join(od, self.stem + '.mp4')
        m = self.S.get('music') or {}; self.locked = m.get('beat_locked', True) and bool(self.tl.bpm)
        self.template = self.S.get('template', 'runout'); self.template = (self.S.get('params') or {}).get('base', self.template) if self.template == 'hook' else self.template

    def p(self, ext): return os.path.join(self.od, self.stem + ext)

    @functools.cached_property
    def sound(self): return json.load(open(self.p('.sound.json')))
    @functools.cached_property
    def stems(self): return {k: S.load(self.p(f'.{k}.wav'), 2).mean(1) for k in ('voice', 'sfx', 'bed')}
    @functools.cached_property
    def words(self): return [tuple(w) for w in self.sound['words']]
    @functools.cached_property
    def music(self):
        m = self.S.get('music') or {}
        return S.beats(S.music_path(m['file'])) if m.get('file') else None

    @functools.cached_property
    def frames(self):
        """one pass over the reel at full size: gray 540x960 per frame plus the per-frame numbers the picture checks need"""
        tl, cam, r = self.tl, self.cam, self.r; N = r.N
        p = subprocess.Popen(['ffmpeg', '-v', 'error', '-i', self.mp4, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], stdout=subprocess.PIPE, bufsize=10 ** 8)
        G, luma, red_near, red_frac, sliver = [], [], [], [], []; f0 = f2 = None; end_img = None; n = W * H * 3; f = 0
        yy, xx = np.mgrid[0:H, 0:W]; gnd = np.array(GROUND, np.int16)
        while True:
            b = p.stdout.read(n)
            if len(b) < n: break
            a = np.frombuffer(b, np.uint8).reshape(H, W, 3); g = cv2.cvtColor(a, cv2.COLOR_RGB2GRAY)
            G.append(cv2.resize(g, (540, 960), interpolation=cv2.INTER_AREA)); luma.append(float(g.mean()))
            if f == 0: f0 = g.astype(np.int16)
            if f == 2: f2 = g.astype(np.int16)
            rn = rf = sv = 0
            if f < r.END:
                c = cam(f); red = (a[..., 0] > 170) & (a[..., 1] < 120) & (a[..., 2] < 120)
                if r.slab.pose(f): red[SLAB[1] - 70:SLAB[3] + 20, SLAB[0] - 40:SLAB[2] + 40] = False   # a red slab face is not app UI
                rf = float(red.mean())
                for k in range(6):
                    q = to_screen(c, tl.shots[tl.shot_at(f)].take.hole(k))
                    x0, y0, x1, y1 = int(max(0, q[0] - 80)), int(max(0, q[1] - 80)), int(min(W, q[0] + 80)), int(min(H, q[1] + 80))
                    if x1 > x0 and y1 > y0: rn += int((red[y0:y1, x0:x1] & ((xx[y0:y1, x0:x1] - q[0]) ** 2 + (yy[y0:y1, x0:x1] - q[1]) ** 2 < 6400)).sum())
                offs = cam.samples(f); cs = [cam(f + o) for o in offs]           # each blur sample carries its own masks: test the px all of them cover
                if min(cam.mask(f + o, x) for o, x in zip(offs, cs)) >= 1:
                    tk = tl.shots[tl.shot_at(f)].take; reg = np.logical_and.reduce([masked(x, yy, xx, tk, cam.clean is not None) for x in cs])
                    if cam.clean is not None:                         # chalk is drawn over the masks (howto-2's ring behind the rail, a side pocket's pot ring)
                        ink = np.zeros((H, W, 3), np.float32); r.marks.draw(ink, f, c, r.balls(f)); reg &= cv2.dilate(np.maximum(ink.max(2), ring_band(c, tl, f, yy, xx)), np.ones((17, 17))) == 0
                    if cam.dive and f >= cam.dive[0] + 1:             # the dive disc covers the masks too
                        o = to_screen(c, cam.dive[1]); rr = DIVE_DISC * c[0] * clamp01((f - cam.dive[0] - 1) / 3) + 4
                        reg &= (xx - o[0]) ** 2 + (yy - o[1]) ** 2 > rr * rr
                    reg[SLAB[1] - 70:SLAB[3] + 20, SLAB[0] - 40:SLAB[2] + 40] = False   # a flipping slab is up to ~37 px wider in perspective
                    for bx in self.hook_boxes(f): reg[int(bx[1]) - 12:int(bx[3]) + 12, int(bx[0]) - 12:int(bx[2]) + 12] = False
                    reg &= ~ring_band(c, tl, f, yy, xx)
                    sv = int((reg & (np.abs(a.astype(np.int16) - gnd).max(2) > 6)).sum())
            elif f == r.END: end_img = a.copy()
            red_near.append(rn); red_frac.append(rf); sliver.append(sv); f += 1
        p.wait()
        return dict(G=np.array(G), luma=np.array(luma), red_near=red_near, red_frac=red_frac, sliver=sliver,
                    f0f2=int((np.abs(f2 - f0) > 12).sum()) if f2 is not None else 0, end_img=end_img)

    def hook_boxes(self, f):
        h = self.r.hook
        if not h or (self.r.hook_exit is not None and f >= self.r.hook_exit + 5): return []
        return hook_layout(h)[3]

    @functools.cached_property
    def changed(self):
        """px changed (> 12 levels) between consecutive frames at 540x960 gray; changed[0] = 0"""
        G = self.frames['G'].astype(np.int16); return np.concatenate([[0], (np.abs(np.diff(G, axis=0)) > STILL_LV).sum((1, 2))])


def ffprobe(path):
    return json.loads(subprocess.run(['ffprobe', '-v', 'error', '-show_streams', '-show_format', '-of', 'json', path], capture_output=True, text=True).stdout)


def onset(x, t, L, tol, lo=0.0):
    """first sample (s) in [max(t - tol, lo), t + L] where the 2 ms envelope rises 10% of the sound's peak over the level before it"""
    e = np.sqrt(S.box(x ** 2, int(0.002 * SR))); i0 = max(0, int((t - tol - 0.003) * SR), int(lo * SR)); i1 = min(len(e), int((t + min(L, 0.3)) * SR) + 1)
    seg = e[i0:i1]
    if not len(seg): return None
    base = e[i0]; pk = seg.max()
    if pk - base < 1e-5: return None
    return (i0 + int(np.argmax(seg > base + 0.1 * (pk - base)))) / SR


def dbs(x): return 20 * np.log10(np.sqrt(np.mean(np.asarray(x) ** 2)) + 1e-12)


def wins(X, Y, a, b):
    """min over 100 ms windows (10 ms hop) inside [a, b] of dB(X) - dB(Y)"""
    out = 99.0
    for c in (np.arange(a, b, 0.01) if b - a > 0.01 else [a]):
        i0, i1 = int(max(c - 0.05, a) * SR), int(min(c + 0.05, b) * SR)
        if i1 > i0: out = min(out, dbs(X[i0:i1]) - dbs(Y[i0:i1]))
    return out


def moves_px(tk, tf0, tf1, hidden=lambda p: False):
    """largest world-px move of any ball on the table (and not hidden) between take frames tf0 and tf1"""
    a, b = tk.balls_at(tf0), tk.balls_at(tf1)
    return max([math.dist(a[k], b[k]) for k in a if k in b and a[k] and b[k] and not hidden(b[k])] or [0.0])


def on_beat(f, bpm, half=True):
    n = round(f / (60 / bpm * FPS) * (2 if half else 1)) / (2 if half else 1)
    return min(abs(f - bf(m, bpm)) for m in (n - (0.5 if half else 1), n, n + (0.5 if half else 1))), n


def texts(c):
    """every text the reel shows or says: (where, text)"""
    out = [('hook', l) for l in (c.r.hook or {}).get('lines', [])]
    for f, kind, fc in c.r.slab.e:
        if fc: out += [('slab', fc.tag), ('slab', fc.h), ('slab', fc.sub)]
    out += [('mark', m['text']) for m in c.r.marks.m if m.get('text')]
    out += [('caption', ''.join(p[0] for p in cap['parts'])) for cap in c.r.caps] + [('end', l) for l in c.r.end_lines]
    out += [('vo', v.get('text', '')) for v in (S.vo_lines(c.r) if c.S.get('vo') else [])]
    out += [('close', l) for l in (c.r.cl or {}).get('lines', [])]
    return [(k, t.replace('\n', ' ')) for k, t in out if t]


def claims():
    allowed, words = [], []
    sec = None
    for line in open(CLAIMS):
        line = line.strip()
        if not line or line.startswith('#'): continue
        if line.endswith(':'): sec = line[:-1]; continue
        (allowed if sec == 'allowed' else words).append(line.lower())
    return allowed, words


# ================================================================ checks: (n, name, static?, fn)
def c1(c):
    p = ffprobe(c.mp4); v = next(s for s in p['streams'] if s['codec_type'] == 'video'); a = next((s for s in p['streams'] if s['codec_type'] == 'audio'), None)
    bad = [x for x in [f'{v["width"]}x{v["height"]}' if (v['width'], v['height']) != (W, H) else '', '' if float(Fraction(v['r_frame_rate'])) == FPS else v['r_frame_rate'],
                       '' if v['codec_name'] == 'h264' else v['codec_name'], '' if v.get('pix_fmt') == 'yuv420p' else v.get('pix_fmt'),
                       'no audio' if not a else ('' if a['codec_name'] == 'aac' and a['sample_rate'] == '48000' else f'{a["codec_name"]} {a["sample_rate"]}')] if x]
    head = open(c.mp4, 'rb').read(1 << 20); mo, md = head.find(b'moov'), head.find(b'mdat')
    if not (mo != -1 and (md == -1 or mo < md)): bad.append('no faststart')
    return ('FAIL' if bad else 'PASS'), ', '.join(bad) or '1080x1920 30 fps h264 yuv420p, AAC 48 kHz, faststart'


def c2(c):
    lo, hi = SERIES_LEN.get(c.template, (10, 22)); N, END = c.r.N, c.r.END; bad = []
    d = (N if c.r.end_on else END + END_TAIL) / FPS      # the window counts an end card: a reel with "end": null is measured as if it had one
    tail = END_TAIL if c.r.end_on else round(c.r.cl['dur'] * FPS) if c.r.cl else 0
    if not lo <= d <= hi: bad.append(f'{d:.2f} s outside {lo}-{hi} s')
    if N != END + tail: bad.append(f'N {N} != END + {tail}')
    if c.r.end_on and c.template in END_SHARE and (N - END) / N > END_SHARE[c.template] + 1e-9: bad.append(f'end card {(N - END) / N:.0%} of the reel (max {END_SHARE[c.template]:.0%})')
    if not c.static:
        n = int(ffprobe(c.mp4)['streams'][0].get('nb_frames', 0))
        if n and n != N: bad.append(f'file has {n} frames, timeline {N}')
    return ('FAIL' if bad else 'PASS'), '; '.join(bad) or f'{d:.2f} s ({N} f), END {END}'


def c3(c):
    I, TP = S.measure(c.mp4)
    st = 'FAIL' if abs(I - LUFS) > LUFS_TOL or TP > TP_MAX else ('WARN' if TP > TP_TARGET else 'PASS')
    return st, f'{I} LUFS, true peak {TP} dBTP'


def c4(c):
    x = c.stems['sfx']; bad, masked, n, worst = [], [], 0, 0.0; ts = sorted(p['t'] for p in c.sound['placed'] if p['kind'] != 'logo')
    e = np.sqrt(S.box(x ** 2, int(0.002 * SR)))
    gain = 10 ** (c.sound['master']['main']['gain_db'] / 20)                # placed peaks are pre-master; the stems are at final-file gain
    for p in c.sound['placed']:
        if p['kind'] == 'logo': continue
        nxt = next((t for t in ts if t > p['t'] + 1e-6), 1e9); prv = max((t for t in ts if t < p['t'] - 1e-6), default=-1.0)
        lo = prv + 0.008                                                       # past the previous sound's rising edge (2 ms box + attack)
        tol = TOL.get(p['kind'], 1.0) / FPS; i0 = int((p['t'] - tol - 0.003) * SR)
        i0 = max(i0, int(lo * SR)); under = e[max(0, i0 - int(0.02 * SR)):i0 + 1].max(initial=0) > 0.5 * p['peak'] * gain
        if under:                                                             # under a louder tail: no onset to hear; listed in the note
            masked.append(f'{p["kind"]} f{p["f"]:.0f}'); continue
        # the window ends half the 2 ms envelope box before the next sound, so its rising edge does not set the threshold
        t = onset(x, p['t'], min(p['len'], nxt - p['t'] - 0.001), tol, lo); n += 1
        if t is None: bad.append(f'{p["kind"]} f{p["f"]:.1f}: no onset'); continue
        d = t - p['t']; worst = max(worst, abs(d) * FPS)
        if abs(d) > tol + 0.5 / SR: bad.append(f'{p["kind"]} f{p["f"]:.1f} heard {d * FPS:+.2f} f')
    pots = [m for m in masked if m.startswith('pocket')]                      # a pot sound is never skipped in silence
    st = 'FAIL' if bad else 'WARN' if pots else 'PASS'
    return st, '; '.join(bad[:6]) or (f'pot sound not measured (under a louder tail): {", ".join(pots)}; ' if pots else '') + \
        f'{n} sounds, worst {worst:.2f} f off' + (f'; under a louder tail: {", ".join(masked)}' if masked else '')


def c5(c):
    bad, rows = [], []
    for name, tk in c.r.takes.items():
        try: m = lag(tk)
        except ValueError as e: bad.append(str(e)); continue
        used = {k: tk.lag[k] for k in ('strike', 'pocket')}
        rows.append(f'{name} strike {m["strike_exact"]:+.2f} pocket {m["pocket_exact"]} (used {used["strike"]}/{used["pocket"]}, fit {m["fit_rms_px"]} px)')
        if m['strike'] != used['strike'] or (m['pocket_exact'] and m['pocket'] != used['pocket']): bad.append(f'{name}: measured {m["strike"]}/{m["pocket"]}, used {used["strike"]}/{used["pocket"]} (run kit lag)')
    return ('FAIL' if bad else 'PASS'), '; '.join(bad + rows)


def c6(c):
    if not c.tl.bpm: return 'SKIP', 'no beat grid'
    bad, rows = [], []
    for f, k, e in c.tl.pots():
        if f >= c.r.END or c.tl.shots[k].d.get('mute'): continue
        d, n = on_beat(f, c.tl.bpm); rows.append(f'ball {e["a"]} f{f:.1f} b{n:g} ({d:+.1f})')
        if d > 1: bad.append(f'ball {e["a"]} pot f{f:.1f} is {d:.1f} f off b{n:g}')
        if not c.static and c.music:
            m = c.S['music']; ts = m.get('in', 0) + n * 60 / c.tl.bpm; on = c.music['onsets']
            gap = float(np.min(np.abs(on - ts))) if len(on) else 1
            if gap > 0.020: bad.append(f'b{n:g}: nearest music onset {gap * 1000:.0f} ms from the grid')
    st = ('FAIL' if c.locked else 'WARN') if bad else 'PASS'
    return st, '; '.join(bad) or ', '.join(rows)


def c7(c):
    m = c.S.get('music') or {}
    if not m.get('file') or not c.tl.bpm: return 'SKIP', 'no music grid'
    b = c.music; on = b['onsets']; inp = m.get('in', 0); bs = 60 / c.tl.bpm; bad = []
    g = float(np.min(np.abs(on - inp))) if len(on) else 1
    if g > 0.015: bad.append(f'in-point {inp} s is {g * 1000:.0f} ms from an onset')
    bar_gap = min([abs(t - inp) for t in b.get('bars', [])] or [1])
    unsure = []; clear = b.get('bar_margin', 1) >= 0.15                       # bar start not clear: a WARN even when locked
    if bar_gap > 0.015: (bad if clear else unsure).append(f'in-point not on a detected bar start ({bar_gap * 1000:.0f} ms)'
                                                          + ('' if clear else f', bar start not clear (margin {b["bar_margin"]:.0%})'))
    used = c.r.END / FPS; err = [float(np.min(np.abs(on - (inp + n * bs)))) for n in range(0, int(used / bs) + 1, 8)]
    hit = [e for e in err if e <= 0.060]                                       # no onset within 60 ms: a rest in the music, not drift (as beats())
    drift = max(hit) if hit else 0
    if drift > 0.020: bad.append(f'drift {drift * 1000:.0f} ms (onset vs every 8th beat: {[round(e * 1000) for e in hit]})')
    # the floor under the rest filter, FAIL also when not beat-locked: a wrong grid is not a rest
    wrong = []; near = [float(np.min(np.abs(on - (inp + n * bs)))) <= 0.060 for n in range(int(used / bs) + 1)]
    if sum(near) < len(near) / 2: wrong.append(f'only {sum(near)} of {len(near)} beats have an onset within 60 ms')
    tb = min((b['bpm'] * k for k in (0.5, 1, 2)), key=lambda t: abs(t - c.tl.bpm)) if b.get('bpm') else None   # beats() may read double or half tempo (R2-4)
    off = abs(60 / c.tl.bpm - 60 / tb) * used / bs if b.get('stable') and tb else 0
    if off > 0.020: wrong.append(f'spec {c.tl.bpm} BPM vs track {tb:g} BPM: {off * 1000:.0f} ms apart by END')
    note = f'kit beats: {b.get("bpm")} BPM, stable {b.get("stable")}; spec {c.tl.bpm}'
    return ('FAIL' if wrong or (bad and c.locked) else 'WARN' if bad or unsure else 'PASS'), '; '.join(wrong + bad + unsure + [note])


def _vo(c): return bool(c.S.get('vo')) and bool(c.words)


def c8(c):
    if not _vo(c): return 'PASS', 'no VO'
    V, B = c.stems['voice'], c.stems['bed']; bad = []; worst = (99, '')
    for n, w, a, b in c.words:
        d = dbs(V[int(a * SR):int(b * SR)]) - dbs(B[int(a * SR):int(b * SR)]); m = wins(V, B, a, b)
        worst = min(worst, (min(d, m), f'VO {n} "{w}"'))
        if d < VO_OVER_MUSIC or m < VO_OVER_MUSIC: bad.append(f'VO {n} "{w}" {d:.1f} dB (window {m:.1f})')
    return ('FAIL' if bad else 'PASS'), '; '.join(bad[:6]) or f'worst {worst[0]:.1f} dB ({worst[1]})'


def c9(c):
    if not _vo(c): return 'PASS', 'no VO'
    V, X = c.stems['voice'], c.stems['sfx']; bad = []; lines = {}
    for n, w, a, b in c.words: lines[n] = (min(a, lines.get(n, (a, b))[0]), max(b, lines.get(n, (a, b))[1]))
    for p in c.sound['placed']:
        t0, t1 = p['t'], p['t'] + p['len']
        if p['kind'] in ('click', 'rail', 'tick'):
            for n, w, a, b in c.words:
                if a <= t0 < b:
                    d = dbs(V[int(a * SR):int(b * SR)]) - dbs(X[int(a * SR):int(b * SR)])
                    if d < VO_OVER_SFX: bad.append(f'{p["kind"]} {t0:.2f} s in VO {n} "{w}": {d:.1f} dB')
        if p['kind'] in ('pocket', 'flip', 'slam', 'thud'):
            inl = [n for n, (a, b) in lines.items() if a < t1 and t0 < b]
            if inl: bad.append(f'{p["kind"]} {t0:.2f} s inside VO {inl}')
    strikes = sorted(p['t'] for p in c.sound['placed'] if p['kind'] == 'cue')
    for n, (a, b) in lines.items():
        nxt = [t for t in strikes if t > a]
        if nxt and nxt[0] < b + 0.1: bad.append(f'strike {nxt[0]:.2f} s in or 0.1 s after VO {n} ({a:.2f}-{b:.2f} s)')
    return ('FAIL' if bad else 'PASS'), '; '.join(bad[:6]) or 'no sound inside a word over its limit'


def c10(c):
    if not c.S.get('vo'): return 'PASS', 'no VO'
    bad = []
    for v in S.vo_lines(c.r):
        if v['x'] is None: bad.append(f'VO {v["n"]}: {v["path"]} missing'); continue
        x = v['x']; pk = np.abs(x).max()
        if max(abs(x[0]), abs(x[-1])) > pk * 0.01: bad.append(f'VO {v["n"]}: edge sample over -40 dB re peak')
        a, b = S.speech_span(x); pace = len(v.get('text', '').split()) / max(b - a, 1e-3)
        if pace > 4.5: bad.append(f'VO {v["n"]}: {pace:.2f} words/s')
    return ('FAIL' if bad else 'PASS'), '; '.join(bad) or 'edges and pace in limits'


def buzz_frames(x):
    """the stub-voice detector (trial gate.py): 80 ms frames with >= 95% of their energy on a 120 / 135 / 150 Hz comb;
    returns runs of >= 3 flagged frames"""
    n = int(0.08 * SR); f = np.fft.rfftfreq(n, 1 / SR); at = []; win = np.hanning(n); pk = np.abs(x).max() + 1e-9
    comb = [np.any([np.abs(f - k * f0) <= 15 for k in range(1, 6)], 0) for f0 in (120, 135, 150)]
    for i in range(0, len(x) - n, n // 2):
        fr = x[i:i + n]
        if np.sqrt(np.mean(fr ** 2)) < pk * 0.01: continue
        P = np.abs(np.fft.rfft(fr * win)) ** 2
        if max(P[cb].sum() for cb in comb) / P.sum() >= 0.95: at.append(i / SR)
    runs, cur = [], []
    for t in at:
        if cur and t - cur[-1] > 0.041: runs.append(cur); cur = []
        cur.append(t)
    if cur: runs.append(cur)
    return [r for r in runs if len(r) >= 3]


def c11(c):
    if not c.S.get('vo'): return 'PASS', 'no VO'
    bad = []
    runs = buzz_frames(c.stems['voice'])
    if runs: bad.append(f'{len(runs)} buzz runs (stub VO) from {runs[0][0]:.2f} s')
    if c.final and c.S.get('vo_stub'): bad.append('vo_stub is set')
    return ('FAIL' if bad else 'PASS'), '; '.join(bad) or 'no stub buzz'


def c12(c):
    END = c.r.END / FPS; bad = []; y = S.load(c.mp4, 2).mean(1)
    if c.r.end_on: note = close_sound(c, END, y, bad)
    else:
        note = 'no end card: no thud, silence or logo'; xs = sorted({p['kind'] for p in c.sound['placed'] if p['kind'] in ('thud', 'logo')})
        if xs: bad.append(f'{xs} placed with no end card')
    ext = len(y) / SR - c.r.N / FPS                                           # the file's audio: to the last frame plus at most one AAC frame
    if not -0.001 <= ext <= 0.025: bad.append(f'audio ends {ext * 1000:+.0f} ms from the last frame (0 to +25 ms)')
    after = np.abs(c.stems['bed'][int((END + 0.001) * SR):]).max() if len(c.stems['bed']) > END * SR else 0
    if after > 1e-4: bad.append('music after END')
    return ('FAIL' if bad else 'PASS'), '; '.join(bad) or note


def close_sound(c, END, y, bad):
    """the end card's sound (4.5): the thud on END, the silence, the logo, the 0.5 s tail; problems go to bad"""
    th = [p for p in c.sound['placed'] if p['kind'] == 'thud']
    t = onset(c.stems['sfx'], END, 0.25, 0.5 / FPS) if th else None
    if t is None or abs(t - END) > 0.5 / FPS + 1e-4: bad.append(f'thud onset {t}')
    a, b = int((END + CLOSE_THUD + 0.01) * SR), int((END + CLOSE_SILENCE - 0.01) * SR)
    sil = 20 * np.log10(np.abs(y[a:b]).max() + 1e-12)
    if sil > -70: bad.append(f'close silence peak {sil:.1f} dBFS')
    lg = onset(c.stems['voice'], END + LOGO_AT, 0.3, 1 / FPS)
    if lg is None or abs(lg - END - LOGO_AT) > 1 / FPS: bad.append(f'logo onset {lg}')
    # the logo's last sound from the placement log and the logo file: the voice stem also holds VO room tone to the end
    lo = next(p for p in c.sound['placed'] if p['kind'] == 'logo'); x = S.load(LOGO)
    last = lo['t'] + np.flatnonzero(np.abs(x) > np.abs(x).max() * 10 ** (-60 / 20))[-1] / SR
    tail = c.r.N / FPS - last   # on the timeline: the AAC end padding (0-20 ms, by frame count) is not the reel's
    if not 0.50 <= tail <= 0.60: bad.append(f'file ends {tail:.2f} s after the logo')
    return None if bad else f'thud {(t - END) * FPS:+.2f} f, silence {sil:.0f} dBFS, logo {(lg - END - LOGO_AT) * FPS:+.2f} f, tail {tail:.2f} s'


def c13(c):
    r = subprocess.run(['ffmpeg', '-hide_banner', '-i', c.mp4, '-af', 'silencedetect=n=-45dB:d=0.3', '-vn', '-f', 'null', '-'], capture_output=True, text=True).stderr
    st = [float(x) for x in re.findall(r'silence_start: ([\d.]+)', r)]; en = [float(x) for x in re.findall(r'silence_end: ([\d.]+)', r)] + [c.r.N / FPS] * len(st)
    END, N = c.r.END / FPS, c.r.N / FPS
    close = lambda a, b: (abs(a - END - CLOSE_THUD) <= 0.05 and b - a <= 0.4) or (a > END + LOGO_AT and b >= N - 0.05) if c.r.end_on \
        else a >= END - 0.05 and b >= N - 0.05   # the gap before the logo, the 0.5 s after it (QA 12); with no end card the music stops on END
    bad = [f'{a:.2f}-{b:.2f} s' for a, b in zip(st, en) if not close(a, b)]
    return ('FAIL' if bad else 'PASS'), ('silence ' + ', '.join(bad)) if bad else 'no 0.3 s under -45 dBFS but the close'


def c14(c):
    j = (c.S.get('music') or {}).get('joins', [])
    bad = [f'join at {x.get("at")}: overlap {x.get("overlap", 0)} s' for x in j if x.get('overlap', 0) < 0.04]
    return ('FAIL' if bad else 'PASS'), '; '.join(bad) or ('one continuous segment' if not j else f'{len(j)} joins >= 40 ms')


def aim_dwells(tk):
    """frames the pre-roll aim dwells on each option: the key segments of the take spec's `aims` that move <= AIM_HOVER deg
    (a live dwell hovers on the option, so no hook frame is a copy)"""
    sp = tk.mp4[:-4] + '.spec.json'
    aims = json.load(open(sp)).get('aims') if os.path.exists(sp) else None
    return [round((b[0] - a[0]) * FPS) for a, b in zip(aims, aims[1:]) if abs(b[1] - a[1]) <= AIM_HOVER] if aims else []


def ghost_ratio(g, g_next):
    """detail (Laplacian energy) of a cut frame against the frame after it, at 540x960, rows 280-750 (screen y 560-1500,
    under the slab): a double exposure of two framings keeps about half the detail of one sharp frame"""
    hf = lambda x: float((cv2.Laplacian(np.asarray(x, np.float32)[280:750], cv2.CV_32F) ** 2).mean())
    return hf(g) / max(hf(g_next), 1e-6)


def ring_band(c, tl, f, yy, xx):
    """screen px of the kit's pot rings at f (P5: radius 30 + 60 E-out(u), 12 px wide, 9 f): the ring is drawn over the
    world masks, so a ring by a pocket next to a mask is not an app UI sliver"""
    band = np.zeros(yy.shape, bool)
    for P, k, e in tl.pots():
        P = round(P)
        if not P <= f < P + RING_LEN: continue
        q = to_screen(c, tl.shots[k].take.hole(e['pocket'])); r = 30 + 60 * E_OUT((f - P) / RING_LEN)
        band |= np.abs(np.hypot(xx - q[0], yy - q[1]) - r) <= 6 + 4      # half the stroke + antialiasing
    return band


def masked(c, yy, xx, tk=None, clean=False):
    """screen px fully under a world mask of take tk at camera c: past the ramp + 8 px (one codec transform block rings next to the ramp)"""
    mx, my, mb = mask_of(tk); x1, y1 = to_screen(c, (mx, my)); y2 = to_screen(c, (mx, mb))[1]; m = (CLEAN_RAMP if clean else MASK_RAMP) + 8
    return (yy < y1 - m) | (yy > y2 + m) | (xx > x1 + m) | (clean and xx < to_screen(c, (mask_left(tk), my))[0] - m)


def cut_diff(c, f):
    """px changed (> STILL_LV) from f - 1 to f at 540x960, outside both frames' masks: a mask edge that sweeps in a zoom is not a cut pop"""
    G = c.frames['G']; d = np.abs(G[f].astype(np.int16) - G[f - 1]) > STILL_LV
    for g in (f - 1, f):
        cm = c.cam(g)
        if mask_alpha(cm) > 0:
            tl = getattr(c, 'tl', None); mx, my, mb = mask_of(tl.shots[tl.shot_at(g)].take if tl else None); x1, y1 = to_screen(cm, (mx, my)); y2 = to_screen(cm, (mx, mb))[1]
            d[:max(0, math.ceil(y1 / 2))] = False; d[max(0, int(y2 / 2)):] = False; d[:, max(0, int(x1 / 2)):] = False
    return int(d.sum())


def c15(c):
    tl, r, bad, warn = c.tl, c.r, [], []
    if (c.S.get('hook') or {}).get('open') != 'close_pull' and np.abs(c.cam(0) - WIDE_C).max() > 1e-6: bad.append('f0 camera is not wide')
    if r.slab.t0() is not None and r.slab.t0() <= 0: bad.append('slab on f0')
    if r.hook:
        sz, floor, rows, boxes = hook_layout(r.hook)
        if sz < floor: bad.append(f'hook {sz} px under its floor {floor}')
        nw = len(' '.join(r.hook['lines']).split()); most = 2 if nw <= 4 else 4
        if len(rows) > most: bad.append(f'hook of {nw} words on {len(rows)} lines (max {most})')
        for bx in boxes:
            if bx[1] < TEXT_Y[0] or bx[3] > TEXT_Y[1]: bad.append(f'hook box {[round(v) for v in bx]} outside y 270-1500')
            if bx[0] < FELT[0] or bx[2] > FELT[2]: bad.append(f'hook box {[round(v) for v in bx]} off the felt (x {FELT[0]}-{FELT[2]})')
        ex = r.hook_exit if r.hook_exit is not None else r.END
        for f in range(0, min(ex, r.END), 2):
            k, tf = tl.take_at(f); c_ = c.cam(f)
            for bid, p in tl.shots[k].take.balls_at(tf).items():
                q = to_screen(c_, p); rr = 17.2 * c_[0]
                for bx in boxes:
                    if math.hypot(max(bx[0] - q[0], 0, q[0] - bx[2]), max(bx[1] - q[1], 0, q[1] - bx[3])) < 36 + rr: bad.append(f'hook within 36 px of ball {bid} at f{f}'); break
                else: continue
                break
            else: continue
            break
    st = tl.frame('strike', 0); pots = [f for f, k, e in tl.pots()]
    if c.template == 'runout' and (st > 24 or not pots or pots[0] > 48): bad.append(f'first action: strike f{st:.0f}, pot f{pots[0] if pots else None}')
    if c.template == 'tip' and st > 3.5 * FPS: bad.append(f'first strike f{st:.0f} after 3.5 s')
    if c.template == 'quiz':
        k = next((j for j, s in enumerate(tl.shots) if s.d.get('answer')), 0); sa = tl.frame('strike', k)
        lo, hi = QUIZ_STRIKE
        if not lo * FPS - 1e-6 <= sa <= hi * FPS + 1e-6: bad.append(f'answer strike f{sa:.0f} ({sa / FPS:.2f} s) outside {lo}-{hi} s')
        dw = aim_dwells(tl.shots[0].take)
        if not dw: warn.append('no aim dwells in the take spec: the no-spoiler check did not run')
        elif max(dw) - min(dw) > 6: bad.append(f'aim dwells {dw} f: not the same +-3 f (a spoiler)')
    if not c.static:
        fr = c.frames
        if fr['luma'][0] < 16: bad.append(f'f0 mean luma {fr["luma"][0]:.1f}')
        if fr['f0f2'] < 300: bad.append(f'f0 to f2: {fr["f0f2"]} px changed (< 300)')
        low = [f for f in range(1, 16) if c.changed[f] * 4 < 50]
        if low: bad.append(f'no change at f{low}')
        if c.template == 'quiz':
            still = [f for f in range(1, min(73, r.END)) if c.changed[f] < STILL_PX]
            if still: bad.append(f'quiz aim not moving at f{still[:6]}')
        if fr['red_near'][0] > 120: bad.append(f'{fr["red_near"][0]} red px by a pocket on f0')
    return ('FAIL' if bad else 'WARN' if warn else 'PASS'), '; '.join(bad + warn) or 'wide, hook in place, moving, first action in time'


def content_changed(G, cam, end):
    """px changed (> STILL_LV) from f - 1 to f at 540x960 both on screen and with f - 1 warped into f's camera:
    a creep or camera move alone is no change; the slab, text and chalk (screen layers) and the balls (world) are"""
    out = [0]
    for f in range(1, len(G)):
        d = np.abs(G[f].astype(np.int16) - G[f - 1]) > STILL_LV
        if f < end and np.abs(np.subtract(cam(f), cam(f - 1))).max() > 1e-9:
            (sa, xa, ya), (sb, xb, yb) = cam(f - 1), cam(f); k = sb / sa
            M = np.float32([[k, 0, (1 - k) * W / 4 + sb * (xa - xb) / 2], [0, k, (1 - k) * H / 4 + sb * (ya - yb) / 2]])
            a, b = (cv2.GaussianBlur(x, (0, 0), 0.7) for x in (G[f - 1], G[f]))   # the resample rings on sharp edges stay under STILL_LV (<= 5 px on a rest hold)
            w = cv2.warpAffine(a, M, (540, 960), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
            inside = cv2.erode(cv2.warpAffine(np.ones_like(a), M, (540, 960), flags=cv2.INTER_NEAREST), np.ones((5, 5), np.uint8), borderType=cv2.BORDER_CONSTANT, borderValue=0) > 0   # px the camera brings in (and the blur's edge) are not content
            d &= inside & (np.abs(b.astype(np.int16) - w) > STILL_LV)
        out.append(int(d.sum()))
    return out


def still_runs(c):
    ch = content_changed(c.frames['G'], c.cam, c.r.END); runs, cur = [], 0
    for f in range(1, c.r.END):
        cur = cur + 1 if ch[f] < STILL_PX else 0
        if cur: runs.append((cur, f - cur + 1))
    return runs


def c16(c):
    runs = still_runs(c); best = max(runs or [(0, 0)])
    return ('FAIL' if best[0] > STILL_RUN else 'PASS'), f'longest still run {best[0]} f (from f{best[1]})'


def c17(c):
    tl, bad = c.tl, []
    held = {f for s in tl.shots for f in s.held()}
    for f in range(1, c.r.END - 4 if c.cam.dive else c.r.END):                 # END - 4 on: the dive disc and the Ground lerp hide the table
        k0, a = tl.take_at(f - 1); k1, b = tl.take_at(f)
        if k0 != k1 or f in held: continue
        tk = tl.shots[k1].take
        if round(a) == round(b) and b > a: bad.append(f'take frame {round(b)} repeats at f{f}')
        under = lambda p, cf=c.cam(f), sl=c.r.slab.pose(f): bool(sl) and in_box(cf, p, SLAB)   # a ball under the slab does not show its move
        if moves_px(tk, a, b, under) > 1 and c.changed[f] < 20: bad.append(f'f{f} equals f{f - 1} while a ball moves')
    for name, tk in c.r.takes.items():
        win = [(s.tf(s.start), s.tf(s.cut - 1)) for s in tl.shots if s.d['take'] == name]
        d = [k for k in duplicates(tk) if any(a - 1 <= k <= b + 1 for a, b in win)]
        if d: bad.append(f'take {name} duplicates frames {d[:6]} in motion')
    return ('FAIL' if bad else 'PASS'), '; '.join(bad[:6]) or 'no repeat in motion'


def c18(c):
    bad, rows = [], []
    for name, tk in c.r.takes.items():
        try: j, n = judder(tk)
        except ValueError as e: bad.append(f'{name}: {e}'); continue
        rows.append(f'{name} {len(j)}/{n}')
        if j: bad.append(f'{name}: {len(j)} of {n} moving frames off > 15% (worst {max(j, key=lambda r: abs(r[1] - r[2]))})')
    return ('FAIL' if bad else 'PASS'), '; '.join(bad) or 'judder ' + ', '.join(rows)


def c19(c):
    tl, bad, rows = c.tl, [], []
    for k, s in enumerate(tl.shots[:-1]):
        if s.type not in ('whip', 'match'): continue
        n = tl.shots[k + 1]; a = s.take.balls_at(s.tf(s.cut - 1)); b = n.take.balls_at(n.tf(s.cut))
        jump = max([math.dist(a[x], b[x]) for x in a if x in b] or [0.0]); lim = 2.0 if s.type == 'whip' else 0.5
        missing = sorted(set(a) ^ set(b)); rows.append(f'f{s.cut} {s.type} {jump:.2f} px')
        if jump > lim or missing: bad.append(f'cut f{s.cut}: jump {jump:.2f} px (max {lim})' + (f', balls {missing} on one side only' if missing else ''))
        if not c.static:
            n_ = len(c.frames['G']); side = [cut_diff(c, f) for f in list(range(s.cut - 4, s.cut)) + list(range(s.cut + 1, s.cut + 5)) if 0 < f < n_]
            med = float(np.median(side)) if side else 0; d = cut_diff(c, s.cut)
            if med > 0 and d > 2.0 * med: bad.append(f'cut f{s.cut}: diff spike {d / med:.1f}x')
    return ('FAIL' if bad else 'PASS'), '; '.join(bad) or ', '.join(rows) or 'no whip or match cut'


def c20(c):
    tl, cam, bad = c.tl, c.cam, []
    words = c.words if (not c.static and c.S.get('vo')) else []
    for k, s in enumerate(tl.shots):
        if s.type not in ('whip', 'match', 'beat', 'end'): bad.append(f'{s.id}: cut type {s.type}'); continue
        f = s.cut
        if s.type in ('beat', 'end'):
            if not tl.bpm or on_beat(f, tl.bpm, half=False)[0] > 0: bad.append(f'{s.id}: {s.type} cut f{f} not on a beat frame')
        if s.type in ('whip', 'match') and k + 1 < len(tl.shots):
            a, b = cam.base(f - 3), cam.frames[k + 1]; tr = math.dist(to_screen(a, (b[1], b[2])), (W / 2, H / 2)); ds = abs(b[0] / a[0] - 1)
            if s.type == 'whip' and tr < WHIP_MIN_PX and ds < WHIP_MIN_DS: bad.append(f'{s.id}: whip travels {tr:.0f} px / {ds:.1%} (a match cut)')
            if s.type == 'match' and (tr >= WHIP_MIN_PX or ds >= WHIP_MIN_DS): bad.append(f'{s.id}: match cut moves the camera {tr:.0f} px / {ds:.1%}')
        if s.type == 'beat' and k + 1 < len(tl.shots):
            a, b = cam.base(f - 1), cam.base(f); tr = math.dist((a[1], a[2]), (b[1], b[2])) * b[0]; ds = abs(b[0] / a[0] - 1)
            same = tr <= BEAT_SAME_PX and ds <= BEAT_SAME_DS; diff = tr >= BEAT_DIFF_PX or ds >= BEAT_DIFF_DS
            fr = tl.shots[k + 1].d.get('frame')
            if isinstance(fr, dict) and 'same' in fr and not same: bad.append(f'{s.id}: "same" beat cut moves the camera {tr:.1f} px / {ds:.2%}')
            elif not (same or diff): bad.append(f'{s.id}: beat cut camera change {tr:.0f} px / {ds:.1%} (a small reset)')
        mv = moves_px(s.take, s.tf(f - 1), s.tf(f))                                   # the step the cut frame replaces
        if s.type != 'end' and mv > REST_PX: bad.append(f'{s.id}: cut f{f} while a ball moves {mv:.2f} px/f')
        hit = [e['t'] for ff, kk, e in tl.events(('bb', 'rail', 'pocket', 'strike')) if kk == k and f - CUT_AFTER_CONTACT <= ff < f]
        if hit and s.type != 'end': bad.append(f'{s.id}: cut f{f} within {CUT_AFTER_CONTACT} f after {hit}')
        if any(a * FPS < f < b * FPS for _, _, a, b in words): bad.append(f'{s.id}: cut f{f} inside a VO word')
    early, warn = aim_holds(c); bad += timeline_rules(c) + early
    st = 'FAIL' if bad else ('WARN' if warn else 'PASS')
    return st, '; '.join(bad + warn) or ', '.join(f'{s.type} f{s.cut}' for s in tl.shots)


def caused(x):
    """1.6: a time that starts motion names its cause: a beat, a take event, or f0 (never a bare frame or second)"""
    m = TEXPR.match(str(x).replace(' ', '')) if not isinstance(x, (int, float)) else None
    if m is None: return x == 0
    body = m.group('body')
    if body[0] == 'f' and body[1:2].isdigit(): return float(body[1:]) == 0
    return not body[0].isdigit()


def timeline_rules(c):
    """3.3 and P10 limits that need no render: rate, hit-stop, the take window, and the cause of every start"""
    tl, S_, bad = c.tl, c.S, []
    for s in tl.shots:
        if not RATE_LIMITS[0] <= s.rate <= RATE_LIMITS[1]: bad.append(f'{s.id}: rate {s.rate} outside {RATE_LIMITS[0]}-{RATE_LIMITS[1]}')
        hs = s.d.get('hit_stop')
        if hs and not re.match(r'(bb|strike)\b', hs['at']): bad.append(f'{s.id}: hit-stop on {hs["at"]} (only a strike or a ball-ball contact)')
        a, b = s.tf(s.start), s.tf(s.cut - 1)
        if a < -1e-6 or b > s.take.n - 1 + 1e-6: bad.append(f'{s.id}: shows take frames {a:.0f}-{b:.0f}, the take has 0-{s.take.n - 1}')
    n = sum(1 for s in tl.shots if s.d.get('hit_stop'))
    if n > 2: bad.append(f'{n} hit-stops in the reel (max 2)')
    starts = [(f'slab {e["in"]}', e['at']) for e in S_.get('slab', [])] + [(f'mark {m["type"]}', m.get('t0', 'f0')) for m in S_.get('marks', [])]
    starts += [(f'caption {cap[2]}', cap[0]) for cap in S_.get('caps', [])]
    for s in tl.shots:
        starts += [(f'{s.id} cut', s.d['cut']['at'])] + [(f'{s.id} follow', fo.get('at', 'strike+3f')) for fo in follows(s.d)]
        starts += [(f'{s.id} pull-out', s.d['pull_out'])] if s.d.get('pull_out') else []
    bad += [f'{what} at {x!r} has no cause (a beat or a take event)' for what, x in starts if not caused(x)]
    return bad


def aim_holds(c):
    """3.3: >= 12 settled frames before each strike after the first. (bad, warn): a strike while the camera still moves
    (hold < 0) fails; 0 to 11 f warns (the launch reel holds 4-11 f, CHANGES.md)"""
    tl, bad, warn = c.tl, [], []
    for k, s in enumerate(tl.shots[1:], 1):
        st = tl.frame('strike', k)
        if st < s.start: continue                           # a replay that joins the take after its strike has no aim
        mv = [m[0] + CAM_SETTLE for m in c.cam.moves if m[2] == 'spring' and m[3] != 'match' and m[0] < st]   # a match cut's move is hidden by the cut
        hold = st - max([s.start] + mv)
        if hold < 0: bad.append(f'{s.id}: strike {-hold:.0f} f before the camera settles')
        elif hold < AIM_HOLD: warn.append(f'{s.id}: aim hold {hold:.0f} f before the strike (min {AIM_HOLD})')
    return bad, warn


def c21(c):
    cam, tl, bad = c.cam, c.tl, []
    sp = [m for m in cam.moves if m[2] == 'spring']
    for j, (st, tgt, how, kind) in enumerate(sp):
        nxt = [m[0] for m in cam.moves if m[0] > st]
        if nxt and nxt[0] - st < CAM_SETTLE: bad.append(f'{kind} f{st:.0f}: next move {nxt[0] - st:.0f} f later (< {CAM_SETTLE})')
        a = cam.base(st - 1e-6) if st > 0 else cam.c0; v = np.array(to_screen(a, (tgt[1], tgt[2]))) - (W / 2, H / 2); trav = float(np.linalg.norm(v))
        end = min(nxt[0] if nxt else st + 60, st + 60)
        for f in np.arange(st, end, 0.5):
            d = np.array(to_screen(cam.base(f), (tgt[1], tgt[2]))) - (W / 2, H / 2)
            if trav > 1e-6 and -np.dot(d, v) / trav > max(1.0, 0.002 * trav): bad.append(f'{kind} f{st:.0f}: overshoot at f{f:g}'); break
        lim = max(2.0, 0.003 * trav)                       # P3: 2 px for travel <= 600 px; S-cam leaves 0.2% of a longer travel
        if (not nxt or nxt[0] >= st + CAM_SETTLE) and math.dist(to_screen(cam.base(st + CAM_SETTLE), (tgt[1], tgt[2])), (W / 2, H / 2)) > lim:
            bad.append(f'{kind} f{st:.0f}: not within {lim:.1f} px by +{CAM_SETTLE}')
    for a, b, amt in cam.creeps:
        if amt > CREEP_MAX + 1e-9: bad.append(f'creep f{a:.0f}-f{b:.0f}: {amt:.1%} (max {CREEP_MAX:.0%})')
    for k, fr in enumerate(cam.frames + [m[1] for m in cam.moves if m[3] == 'follow']):
        lim = SCALE_MAX_HIRES if cam.hires(min(k, len(tl.shots) - 1)) else SCALE_MAX
        if fr[0] > lim + 1e-9: bad.append(f'framing {k}: s {fr[0]:.3f} > {lim}')
        if fr[0] > 1 + 1e-9 and not band_ok(fr): bad.append(f'framing {k}: slab-band rule broken')
    return ('FAIL' if bad else 'PASS'), '; '.join(bad[:6]) or f'{len(sp)} moves settle in time, no overshoot, framings in limits'


def _zone_ok(bx):
    x0, y0, x1, y1 = bx
    return y0 >= TEXT_Y[0] and y1 <= TEXT_Y[1] and not (x1 > ZONES[2][0] and y1 > ZONES[2][1])


def c22(c):
    tl, cam, r, bad = c.tl, c.cam, c.r, []
    for bx in (hook_layout(r.hook)[3] if r.hook else []):
        if not _zone_ok(bx): bad.append(f'hook box {[round(v) for v in bx]}')
    for cap in r.caps:
        w = cap_width(cap['parts'], cap['size']); x, y = cap['at']; hh = 40 * cap['size'] / 63
        if not _zone_ok((x - w / 2, y - hh, x + w / 2, y + hh)): bad.append(f'caption {cap["parts"]}')
    for m in r.marks.m:
        if m['type'] not in ('letter', 'text', 'ring', 'zone', 'spot', 'spin'): continue
        for f in range(m['t0'], min(m['t1'], r.END, int(cam.dive[0]) if cam.dive else r.END), 3):
            q = to_screen(cam(f), m['xy']); sz = m.get('size', 129); s = cam(f)[0]
            ry = (sz * 0.6 if m['type'] in ('letter', 'text') else 40) * s
            rx = max(ry, font('hand', sz).getlength(m['text']) / 2 * s) if m['type'] in ('letter', 'text') else ry
            if not _zone_ok((q[0] - rx, q[1] - ry, q[0] + rx, q[1] + ry)): bad.append(f'mark {m["type"]} {m.get("text", "")!r} at f{f}'); break
    for b in (r.close_card(1.0)[1] if r.cl else []):
        if not _zone_ok(b[1:]): bad.append(f'close row {[round(v) for v in b[1:]]}')
    moving = [(st, st + CAM_SETTLE) for st, _, how, _ in cam.moves if how == 'spring']
    dive = cam.dive[0] if cam.dive else r.END
    for P, k, e in tl.pots():
        s = tl.shots[k]; st = tl.frame('strike', k); tk = s.take
        bb = [x for x in tk.events if x['t'] == 'bb' and int(e['a']) in (x.get('a'), x.get('b')) and s.reel(x['f']) >= s.start][:1]   # only a contact the shot shows
        fo = tl.frame(follows(s.d)[0].get('at', 'strike+3f'), k) + CAM_SETTLE if follows(s.d) else None
        hit = next((s.reel(x['f']) for x in tk.events if x['t'] == 'bb' and 0 in (x.get('a'), x.get('b'))), st)
        for f in range(max(s.start, math.floor(st - 12)), min(s.cut, math.ceil(P + 9) + 1, dive)):
            if any(a <= f < b for a, b in moving): continue
            cc = cam.base(f); q = tk.ball_at(str(e['a']), s.tf(f))
            if fo is not None and f < fo: pts = [('cue ball', tk.ball_at('0', s.tf(f)))] if s.start <= st and f <= hit else []    # P4: the aim framing up to the hit, the follow brings the rest
            else:
                pts = [('pocket', tk.hole(e['pocket']))] + ([('contact', tk.m2w(bb[0]['x'], bb[0]['y']))] if bb else [])
                if f < P and q: pts.append((f'ball {e["a"]}', q))
            out = [n for n, p in pts if not in_box(cc, p)]
            if out: bad.append(f'{s.id} f{f}: {", ".join(out)} outside BOX'); break
    return ('FAIL' if bad else 'PASS'), '; '.join(bad[:6]) or 'text, marks and the active ball, pocket and contact in their zones'


def c23(c):
    r, bad = c.r, []
    if r.hook and hook_layout(r.hook)[0] < TYPE_FLOOR: bad.append('hook type under 42 px')
    for m in r.marks.m:
        if m['type'] in ('letter', 'text') and m.get('size', 129) * c.cam(m['t0'])[0] < TYPE_FLOOR: bad.append(f'mark {m["text"]!r} under 42 px')
    ents = r.slab.e + [(r.END, 'end', None)]
    for k, (f, kind, fc) in enumerate(r.slab.e):
        if fc is None or kind == 'out': continue
        nx = ents[k + 1]; tail = 1 if nx[1] == 'out' else 0      # an exit starts flat (0 deg) on its own frame
        if fc.sub and (kind == 'swap' or nx[1] == 'swap'):       # a sub-line next to a swap is read on its own, from its own frame
            sn = read_time(fc.sub) * FPS
            if nx[0] - f + tail < sn - 1e-6: bad.append(f'slab sub {fc.sub!r} up {nx[0] - f + tail} f < {sn:.0f}')
        if nx[1] == 'swap': continue                             # the tag and headline are read with the swapped face
        j = k
        while ents[j][1] == 'swap': j -= 1                       # a swap keeps the tag and headline: they have been up since the flip
        need = max(1.6, read_time(' '.join(x for x in (fc.tag, fc.h, fc.sub) if x))) * FPS
        up = nx[0] - ents[j][0] + tail
        if up < need - 1e-6: bad.append(f'slab "{fc.h}" up {up} f < {need:.0f}')
    for cap in r.caps:                                   # P9: one line, <= 4 words, <= 372 px, up for its read time
        txt = ''.join(p[0] for p in cap['parts']); w = cap_width(cap['parts'], cap['size'])
        if len(txt.split()) > 4 or w > 372: bad.append(f'caption {txt!r}: {len(txt.split())} words, {w:.0f} px (max 4, 372)')
        if not cap['tick'] and cap['t1'] - cap['t0'] - CAP_IN < read_time(txt) * FPS - 1e-6:   # a countdown digit is a beat clock, not a read
            bad.append(f'caption {txt!r} at rest {cap["t1"] - cap["t0"] - CAP_IN} f < {read_time(txt) * FPS:.0f}')
    allowed, cw = claims(); low = lambda s: s.lower()
    for where, t in texts(c):                            # the close card is the reel's one CTA: it may name the store ("iPhone"), not a price
        if any(b in low(t) for b in BANNED) and where != 'close' or re.search(PRICE_RE, low(t)): bad.append(f'banned string in {where}: {t!r}')
        if where == 'close': continue                    # the close card's words are the brief's ("Play it on iPhone."): no claims.txt check
        rest = low(t)
        for a in allowed: rest = rest.replace(a, ' ')
        if any(w in rest for w in cw): bad.append(f'claim not in claims.txt ({where}): {t!r}')
    starts = sorted([(f, 's') for f, kind, fc in r.slab.e if fc] + [(m['t0'], 'm') for m in r.marks.m if m['type'] in ('text', 'letter')])
    cause = {round(f) for f, _, _ in c.tl.pots()} | ({bf(n, c.tl.bpm) for n in range(64)} if c.tl.bpm else set())
    for (a, ka), (b, kb) in zip(starts, starts[1:]):
        if ka != kb and b - a < 6 and a not in cause: bad.append(f'slab and felt text start {b - a} f apart at f{a}')   # 3.5, except on a pot or beat
    return ('FAIL' if bad else 'PASS'), '; '.join(bad[:6]) or 'sizes, read times and strings in limits'


def c24(c):
    s = c.frames['sliver']; bad = [(f, n) for f, n in enumerate(s) if n > 0]
    return ('FAIL' if bad else 'PASS'), f'{len(bad)} frames with non-Ground px in the masks, worst {max(bad, key=lambda x: x[1])}' if bad else 'no mask sliver'


def c25(c):
    tl, bad = c.tl, []
    if c.template in ('quiz', 'tip'):                        # a runout's first shot shows the real app under its slab by design
        up = [f for f in range(c.r.END) if c.r.slab.pose(f) and f >= c.r.slab.t0() + SLAM_DROP and c.cam.mask(f, c.cam(f)) < 1]
        if up: bad.append(f'app controls show beside the slab on {len(up)} f from f{up[0]} (set "clean": true)')
    for k, s in enumerate(tl.shots):
        for e in s.take.events:
            if e['t'] == 'ui' and e['frame'] > 0 and s.start <= math.ceil(s.reel(e['f']) - 1e-6) < s.cut: bad.append(f'{s.id}: app UI "{e.get("text", "")[:30]}" at f{s.reel(e["f"]):.0f}')
    if not c.static:
        fr = c.frames; held = {f for n, st in still_runs(c) if n >= 15 for f in range(st, st + n)}
        for f in sorted({0} | held):
            if fr['red_near'][f] > 120: bad.append(f'{fr["red_near"][f]} red px by a pocket at f{f}')
        if c.cam.dive:
            worst = max(fr['red_frac'][int(c.cam.dive[0]):c.r.END] or [0])
            if worst > 0.005: bad.append(f'dive red {worst:.2%}')
    return ('FAIL' if bad else 'PASS'), '; '.join(bad[:6]) or 'no app UI, no red marker'


def c26(c):
    sl, bad = c.r.slab, []
    for f, kind, fc in sl.e:
        if kind == 'slam':
            p0, p3 = sl.pose(f), sl.pose(f + SLAM_DROP)
            if not (p0 and abs(p0[1] + 60) < 1e-6 and p3 and abs(p3[1]) < 1e-6 and abs(p3[2] - 0.93) < 1e-6): bad.append(f'slam f{f}')
        if kind == 'flip':
            rot = [sl.pose(f + d) and sl.pose(f + d)[3] for d in (-3, -2, -1, 0, 1, 2)]
            if rot != [0, 30, 60, None, -60, -30]: bad.append(f'flip f{f}: {rot}')
    return ('FAIL' if bad else 'PASS'), '; '.join(bad) or f'{len(sl.e)} slab entries per P6, P7'


def c27(c):
    if not c.r.end_on: return 'SKIP', 'no end card ("end": null)'
    fr, bad = c.frames, []
    if fr['end_img'] is None or np.abs(fr['end_img'].astype(np.int16) - np.array(GROUND)).max() < 50: bad.append('end card not visible on END')
    moved = [(f, int(c.changed[f])) for f in range(c.r.END + END_REST + 1, c.r.N) if c.changed[f] > 0.001 * 540 * 960]   # h264 settles a few px after a change
    if moved: bad.append(f'end card moves after END + {END_REST}: {moved[:6]}')
    man = json.load(open(c.p('.manifest.json')))['end']['lines']
    if man != list((c.S.get('end') or {}).get('lines', man)): bad.append(f'end lines {man}')
    return ('FAIL' if bad else 'PASS'), '; '.join(bad) or 'visible on END, at rest from END + 26, lines match'


def c28(c):
    y = c.frames['luma']; d = np.diff(y); big = np.flatnonzero(np.abs(d) > 0.10 * 255)
    worst = max((int(((big >= i) & (big < i + FPS)).sum()) for i in big), default=0)
    return ('FAIL' if worst > 2 else 'PASS'), f'max {worst} big luma swings in 1 s'


def c29(c):
    fr, bad = c.frames, []
    dark = [f for f in range(c.r.END - 4 if c.cam.dive else c.r.END) if fr['luma'][f] < 16]   # END - 4..END - 1: the pocket-black disc fills the frame by design (dive)
    if dark: bad.append(f'dark frames {dark[:8]}')
    G = fr['G']; gl = 0.299 * GROUND[0] + 0.587 * GROUND[1] + 0.114 * GROUND[2]
    blank = [f for f in range(c.r.END, len(G)) if np.abs(G[f].astype(np.float32) - gl).max() <= 2]
    if blank: bad.append(f'blank Ground frames {blank[:8]}')
    return ('FAIL' if bad else 'PASS'), '; '.join(bad) or 'none'


def c30(c):
    p = os.path.join(c.od, 'cover.png')
    if not os.path.exists(p): return ('FAIL' if c.final else 'WARN'), 'no cover.png (kit cover)'
    im = Image.open(p); bad = []
    if im.size != (1080, 1440): bad.append(f'size {im.size}')
    meta = json.load(open(os.path.join(c.od, 'cover.json')))
    if meta['hook_w'] > 900: bad.append(f'hook {meta["hook_w"]:.0f} px wide')
    px = np.asarray(im.convert('RGB'))[50 + 125, 48 + 984 - 20].astype(int)
    if np.abs(px - meta['band_fill']).max() > 3: bad.append(f'band colour {px.tolist()}')
    return ('FAIL' if bad else 'PASS'), '; '.join(bad) or 'cover per the brand kit'


def c31(c):
    """3.4 first payoff per series: runout first pot, quiz answer pot, tip first strike and fix (last shot) pot"""
    tl, t, lim = c.tl, c.template, FIRST_PAYOFF.get(c.template)
    if lim is None: return 'PASS', f'no first-payoff row for {t}'
    pots = tl.pots(); s = lambda f: f / FPS
    if t == 'quiz':
        k = next((j for j, sh in enumerate(tl.shots) if sh.d.get('answer')), 0); P = [f for f, kk, e in pots if kk == k]
        got = [('answer pot', s(P[0]) if P else None, lim)]
    elif t == 'tip':
        P = [f for f, kk, e in pots if kk == len(tl.shots) - 1]
        got = [('first strike', s(tl.frame('strike', 0)), lim[0]), ('fix pot', s(P[0]) if P else None, lim[1])]
    else: got = [('first pot', s(min(f for f, _, _ in pots)) if pots else None, lim)]
    bad = [f'{n} {"missing" if v is None else f"{v:.2f} s"} > {m} s' for n, v, m in got if v is None or v > m + 1e-6]
    return ('FAIL' if bad else 'PASS'), '; '.join(bad) or ', '.join(f'{n} {v:.2f} s <= {m} s' for n, v, m in got)


def c32(c):
    """cut frames: no camera blur sub-frame crosses a cut, and no cut frame is a double exposure (detail >= 0.8 of the next frame)"""
    tl, cam, bad, note = c.tl, c.cam, [], []
    for s in tl.shots[1:]:
        C = s.start
        for f in (C - 1, C):
            if any((f < C) != (f + o < C) for o in cam.samples(f)): bad.append(f'blur at f{f} samples across the cut at f{C}')
        if not c.static and C + 1 < c.r.END:
            q = ghost_ratio(c.frames['G'][C], c.frames['G'][C + 1])
            if q < 0.8: bad.append(f'f{C} keeps {q:.2f} of the next frame\'s detail (a double exposure)')
            a, b = cam.base(C - 1), cam.base(C)
            if math.dist(a[1:], b[1:]) * b[0] > BEAT_SAME_PX or abs(b[0] / a[0] - 1) > BEAT_SAME_DS: note.append(f'camera changes at the {s.id} cut f{C}')
    return ('FAIL' if bad else 'PASS'), '; '.join(bad + note) or 'cut frames sharp, camera identical across each cut'


def c33(c):
    """the master limiter's largest gain reduction (render_audio records it): more squashes the pocket, slam and thud"""
    gr = c.sound['master']['main'].get('gr_db')
    if gr is None: return 'FAIL', 'no gr_db in the sound log: render again'
    st = 'FAIL' if gr > GR_MAX else 'WARN' if gr > GR_WARN else 'PASS'
    return st, f'limiter gain reduction {gr:.1f} dB at most (warn > {GR_WARN:g}, fail > {GR_MAX:g})'


CHECKS = [(1, 'Format', False, c1), (2, 'Length', True, c2), (3, 'Loudness', False, c3), (4, 'A/V sync, sound', False, c4),
          (5, 'A/V sync, picture', False, c5), (6, 'Pots on beats', True, c6), (7, 'Beat grid', False, c7), (8, 'VO over music', False, c8),
          (9, 'Sound in words', False, c9), (10, 'VO edges and pace', True, c10), (11, 'No stub VO', False, c11), (12, 'Close', False, c12),
          (13, 'Dropouts', False, c13), (14, 'Music joins', True, c14), (15, 'Frame 0', True, c15), (16, 'Dead air', False, c16),
          (17, 'Duplicate frame in motion', False, c17), (18, 'Capture judder', False, c18), (19, 'Ball jump across cuts', True, c19),
          (20, 'Cut causes', True, c20), (21, 'Camera', True, c21), (22, 'Safe zones', True, c22), (23, 'Type and read time', True, c23),
          (24, 'Mask slivers', False, c24), (25, 'App UI leaks', True, c25), (26, 'Slab motion', True, c26), (27, 'End card', False, c27),
          (28, 'Flashing', False, c28), (29, 'Black or blank', False, c29), (30, 'Cover', False, c30),
          (31, 'First payoff', True, c31), (32, 'Cut frames', True, c32), (33, 'Limiter', False, c33)]


def run(reel, od=None, final=False, only=None):
    """[(n, name, status, note)]; od None = plan (static checks only)"""
    c = Ctx(reel, od, final); out = []
    for n, name, static, fn in CHECKS:
        if only and n not in only: continue
        if od is None and not static: continue
        try: st, note = fn(c)
        except Exception as e: st, note = 'FAIL', f'check error: {type(e).__name__}: {e}'
        out.append((n, name, st, note))
    reel.close(); return out


def write(res, od, stem):
    json.dump([dict(n=n, check=k, status=s, note=t) for n, k, s, t in res], open(os.path.join(od, 'qa.json'), 'w'), indent=1)
    with open(os.path.join(od, 'qa.md'), 'w') as f:
        f.write(f'# QA {stem}\n\n| # | Check | Result | Note |\n|---|---|---|---|\n')
        for n, k, s, t in res: f.write(f'| {n} | {k} | {s} | {t.replace("|", "/")} |\n')
        f.write(f'\n{sum(s == "FAIL" for _, _, s, _ in res)} FAIL, {sum(s == "WARN" for _, _, s, _ in res)} WARN\n')
