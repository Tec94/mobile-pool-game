"""Batch 5's reel builder: no voice. Real app takes, a camera, ball paths, big words, the app's own table sounds and a beat made of them.
A reel is one file, r/<stem>.py, with a dict R (README.md says what goes in it).
python -m reels.story.batch5.film <stem> [takes|draft|final|sheet|cover]   takes: film what changed. draft: half size, fast. final: full size + cover + checks."""
import concurrent.futures as cf, contextlib, fcntl, hashlib, importlib, json, os, re, subprocess, sys, time
import cv2, numpy as np
from PIL import Image, ImageDraw
from reels.kit import sound as snd
from reels.kit.draw import font
from reels.kit.take import Take, Reader
from reels.kit.tokens import FPS, GROUND, CHALK, INK
from ..maker.shots import keyed, line, touch
from ..maker.trail import COL, points
from .beat import bed

REPO = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..')); WORK = os.path.join(REPO, 'reels', 'work'); W, H = 1080, 1920
YEL = COL['yellow']; FULL = (540, 960, 1.0); TABLE = (431, 924, 1.2)           # cameras: the whole app screen; the table alone, edge to edge
APP = (0, 150, 862, 1740)
POCK = {0: (2.2352 * 0, 0), 1: (2.2352, 0), 2: (0, 1.1176), 3: (2.2352, 1.1176), 4: (1.1176, 0), 5: (1.1176, 1.1176)}
BASE = dict(game=8, hires=True, guide=True, pre=1.0, pull_s=0.5, post=0.6, max=14)
BANNED = r'\bfree\b(?! shot)|\$|£|€|\bprice|download|comment (a|b|c|yes|map)\b'


@contextlib.contextmanager
def slot(kind, n):
    """one of n places on this machine: several reels are made side by side, the film camera and the renderer are shared"""
    while True:
        for i in range(n):
            f = open(f'/tmp/b5-{kind}-{i}', 'w')
            try: fcntl.flock(f, fcntl.LOCK_EX | fcntl.LOCK_NB)
            except OSError: f.close(); continue
            try: yield
            finally: f.close(); time.sleep(1.5)                      # whoever waits looks every 0.3 s: let them in first
            return
        time.sleep(0.3)


# ---------------------------------------------------------------- takes
def capture(stem, name, spec):
    """films a take unless this very spec is filmed already; then its engine paths"""
    d = os.path.join(WORK, stem, 'takes'); os.makedirs(d, exist_ok=True); b = os.path.join(d, name); s = dict(BASE, **spec); s['rules'] = {'note': '', **s.get('rules', {})}
    key = hashlib.md5(json.dumps(s, sort_keys=True).encode()).hexdigest(); kp = b + '.key'
    if os.path.exists(kp) and open(kp).read() == key and os.path.exists(b + '.mp4'): return name, 'kept'
    json.dump(s, open(b + '.spec.json', 'w'))
    for go in range(2):
        with slot('cap', 3): r = subprocess.run(['node', 'reels/tools/capture.mjs', b + '.spec.json', b], cwd=REPO, capture_output=True, text=True, timeout=900)
        if r.returncode == 0: break
    if r.returncode or 'MISMATCH' in r.stdout: raise RuntimeError(f'{name}: {r.stdout[-400:]} {r.stderr[-600:]}')
    subprocess.run(['node', 'reels/tools/sweep.mjs', 'paths', b + '.spec.json', '--take', b + '.json', '--json', b + '.paths.json'], cwd=REPO, capture_output=True, check=True)
    open(kp, 'w').write(key); return name, ' '.join(l for l in r.stdout.splitlines() if ' pocket ' in l or 'frames' in l)


def takes(R, jobs=2):
    with cf.ThreadPoolExecutor(jobs) as ex:
        for n, m in ex.map(lambda kv: capture(R['stem'], *kv), R['takes'].items()): print('take', n, m, flush=True)


class T(Take):
    """a take whose moments have names: strike, rest, pot3, hit3 (ball 3's first touch), rail3; '#2' picks the second, '+0.4' or '-1' moves it (s of take)"""
    def __init__(self, *a):
        super().__init__(*a); d = round(86 / self.dt_ms) - 3      # the app shows a hit 86 ms of game time after its event: 3 frames at normal speed (the kit's lag), 11 at dt 8
        for e in self.events:
            if e['t'] in ('bb', 'rail', 'pocket') or e['t'] == 'snd' and e['k'] != 'cue': e['f'] += d

    def s(self, a):
        if not isinstance(a, str): return float(a)
        m = re.fullmatch(r'(strike|rest|end|pot|hit|rail)(\d*)(?:#(\d+))?([+-][\d.]+)?', a)
        if not m: raise ValueError(f'moment {a!r}')
        k, b, n, d = m.groups(); n = int(n or 1) - 1; d = float(d or 0)
        if k == 'rest': return self.rest / FPS + d
        if k == 'end': return (self.n - 1) / FPS + d
        if k == 'strike': return (self.ev('strike')['f'] - (not d)) / FPS + d      # bare strike: the last frame with the cue, the aim line and the full meter; the next one has none
        return self.ev({'pot': 'pocket', 'hit': 'bb', 'rail': 'rail'}[k], int(b) if b else None, n)['f'] / FPS + d


def hold(c, a, b, v): return (a + b) / 2 if v >= b - a else min(b - v / 2, max(a + v / 2, c))


def take(R, n): return T(os.path.join(WORK, R['stem'], 'takes', n))


# ---------------------------------------------------------------- words
def rich(text):
    """rows of (word, lit): *word* is lit"""
    rows = []
    for r in text.split('\n'):
        row, lit = [], False
        for w in r.split(' '):
            a = w.startswith('*'); lit = lit or a; row.append((w.strip('*') if a or w.endswith('*') else w, lit))
            if w.endswith('*'): lit = False
        rows.append(row)
    return rows


STYLE = {  # size, slab, default middle
    'hook': (96, True, (540, 560)), 'line': (68, False, (470, 1330)), 'big': (230, False, (540, 620)), 'mid': (104, False, (540, 620)), 'end': (88, True, (540, 700)), 'small': (46, False, (470, 1410))}


def fit(rows, size, wmax):
    while True:
        fn = font('display', size); sp = fn.getlength(' '); ws = [sum(fn.getlength(w) for w, _ in r) + sp * (len(r) - 1) for r in rows]
        if max(ws) <= wmax or size < 40: return fn, size, ws, sp
        size -= 2


def words(im, text, style, at=None, size=None, u=1.0, a=1.0, lit=YEL, slab=None):
    """draws text on an RGBA image; u: s since it came on (it settles from 1.12 to 1 in 0.13 s), a: opacity. Returns its box"""
    sz, sl, mid = STYLE[style]; sl = sl if slab is None else slab; x, y = at or mid; rows = rich(text); fn, sz, ws, sp = fit(rows, size or sz, 900 if sl else 960)
    lh = sz * 1.08; h = lh * len(rows); w = max(ws); px, py = sz * 0.42, sz * 0.34; bw, bh = int(w + 2 * px + 40), int(h + 2 * py + 40); lay = Image.new('RGBA', (bw, bh)); d = ImageDraw.Draw(lay)
    if sl: d.rounded_rectangle((20, 20, bw - 20, bh - 20), sz * 0.3, fill=INK + (238,))
    for i, r in enumerate(rows):
        cx = (bw - ws[i]) / 2; cy = 20 + py + lh * (i + 0.5)
        for t, l in r: d.text((cx, cy), t, font=fn, fill=(lit if l else CHALK) + (255,), anchor='lm', **({} if sl else dict(stroke_width=max(6, sz // 11), stroke_fill=GROUND + (255,)))); cx += fn.getlength(t) + sp
    k = 1 + 0.12 * max(0, 1 - u / 0.13) ** 2
    if k > 1.002: lay = lay.resize((int(bw * k), int(bh * k)), Image.BICUBIC)
    if a < 1: lay.putalpha(lay.getchannel('A').point(lambda v: int(v * a)))
    x0, y0 = int(x - lay.width / 2), int(y - lay.height / 2); im.alpha_composite(lay, (max(0, x0), max(0, y0)), (max(0, -x0), max(0, -y0))); return (x - bw / 2, y - bh / 2, x + bw / 2, y + bh / 2)


def chip(d, xy, k, on, u=1, r=None):
    x, y = xy; r = (r or (60 if on else 48)) * (1 + 0.3 * max(0, 1 - u / 0.15)); d.ellipse((x - r, y - r, x + r, y + r), fill=(YEL if on else (238, 242, 234)) + (255,), outline=GROUND + (255,), width=6); d.text((x, y), k, font=font('display', round(r * 1.25)), fill=GROUND + (255,), anchor='mm')


HOLE = [(798, 1614), (798, 234), (90, 1614), (90, 234), (819, 924), (69, 924)]      # the pockets as the app draws them, screen px


def spin(img, p, r, side, e, col, w):
    """an arc at the side of a ball at p, its arrow along the travel (e > 0) or against it; longer = more spin"""
    h = np.radians(75) * min(1, abs(e)) * (1 if e > 0 else -1); a = side + np.linspace(h, -h, 40); P = np.stack([p[0] + r * np.cos(a), p[1] + r * np.sin(a)], 1)
    t = np.array([np.sin(a[-1]), -np.cos(a[-1])]) * (1 if e > 0 else -1); n = np.array([-t[1], t[0]]); k = r * 0.3; H = np.array([P[-1] + t * k * 1.5, P[-1] + n * k, P[-1] - n * k])
    for c, m in ((GROUND, w * 2), (col, w)): cv2.polylines(img, [(P * 16).astype(np.int32)], False, tuple(map(int, c)), m, cv2.LINE_AA, 4); cv2.fillPoly(img, [(H * 16).astype(np.int32)], tuple(map(int, c)), cv2.LINE_AA, 4); cv2.polylines(img, [(H * 16).astype(np.int32)], True, tuple(map(int, c)), max(1, m - w), cv2.LINE_AA, 4) if m > w else None


# ---------------------------------------------------------------- one shot of the film
class Seg:
    """d: t take, T [(s out, moment), ...], cam, trails, ghosts, dashes, marks, chips, lit, say, labels, tag, taps, dim, hud, zoom; see README.md"""
    def __init__(self, R, d):
        self.d = d; self.t = t = take(R, d['t']); self.K = [(o, t.s(m)) for o, m in d['T']]; self.dur = self.K[-1][0]; self.n = round(self.dur * FPS)
        o, m = zip(*self.K); self.mono = all(b >= a for a, b in zip(m, m[1:]))
        for a, b in zip(self.K, self.K[1:]):
            if b[0] < a[0]: raise ValueError(f'{d["t"]}: out times go back {d["T"]}')
        if max(m) > t.n / FPS + 0.05 or min(m) < 0: raise ValueError(f'{d["t"]}: {self.K} leaves the take (0 to {t.n / FPS:.2f} s)')
        self.say = [(self.o(x[0]), self.dur if x[1] is None else self.o(x[1]), x[2], x[3] if len(x) > 3 else 'line', x[4] if len(x) > 4 else {}) for x in d.get('say', [])]
        for a, b, x, st, _ in self.say:
            need = 0.25 + 0.24 * len(re.findall(r"[\w']+", x))
            if b - a < need - 0.01 and st != 'big': print(f'  ! {d["t"]}: {x!r} is up {b - a:.2f} s, a reader needs {need:.2f}')

    def o(self, x):
        """s out in this shot; '@moment' = when the picture shows it"""
        if not (isinstance(x, str) and x.startswith('@')): return float(x)
        m, _, off = x[1:].partition('~'); s = self.t.s(m)                            # '@pot3~+0.2': 0.2 s of film after it
        for (a, ta), (b, tb) in zip(self.K, self.K[1:]):
            if min(ta, tb) - 1e-6 <= s <= max(ta, tb) + 1e-6 and b > a and ta != tb: return a + (b - a) * (s - ta) / (tb - ta) + float(off or 0)
        raise ValueError(f'{self.d["t"]}: {x} ({s:.2f} s) is not in the film {self.K}')

    def tf(self, s):
        """take frame (float) at s out, and the take s per film s there"""
        for (a, ta), (b, tb) in zip(self.K, self.K[1:]):
            if s < b - 1e-6 and b > a: return min(self.t.n - 1, (ta + (tb - ta) * (s - a) / (b - a)) * FPS), (tb - ta) / (b - a)
        return min(self.t.n - 1, self.K[-1][1] * FPS), 0

    def sounds(self):
        """[(s out, name, gain)] of the app's own sounds, where the picture shows them"""
        out = []; cap = self.d.get('snd', 0)
        for e in self.t.events:
            rail = e['t'] == 'rail' and e.get('v', 0) >= 0.3                    # the app has no cushion sound: the kit's own, as loud as the ball is fast
            if not rail and (e['t'] != 'snd' or e['k'] not in ('cue', 'clack', 'cluster', 'pocket')): continue
            s = e['f'] / FPS
            for (a, ta), (b, tb) in zip(self.K, self.K[1:]):
                if b > a and ta <= s < tb:
                    slow = (tb - ta) / (b - a)
                    if rail: out.append((a + (b - a) * (s - ta) / (tb - ta), 'rail', min(1, 0.45 + 0.2 * e['v']) * 10 ** (cap / 20), 'rail', slow)); break
                    out.append((a + (b - a) * (s - ta) / (tb - ta), f"{e['k']}-{min(snd.TAKES[e['k']], (e['take'] or 0) + 1)}", e['gain'] * 10 ** (cap / 20), e['k'], slow)); break
        return out

    def render(self, out, half=False):
        d, t = self.d, self.t; rd = Reader(t); k = t.sc; q = 0.5 if half else 1; OW, OH = int(W * q), int(H * q); fol = None; cam = d.get('cam', FULL)
        enc = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{OW}x{OH}', '-r', str(FPS), '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20' if half else '11', '-pix_fmt', 'yuv420p', out], stdin=subprocess.PIPE)
        gh = []; self.cov = {}
        rk = d.get('rack'); rk = rk if rk is None or isinstance(rk, tuple) else (rk, 12, 143); r2 = Reader(t); top = r2.get(round(t.rest) + 4)[:round(rk[2] * k)].copy() if rk else None; r2.close()     # the app's own score row after the shot: the app shows it only when every ball has stopped; 9-ball: ('@pot9~+0.2', 165, 219) takes the ball row instead
        for g in d.get('ghosts', ()): tk = take(self.R, g[0]); gh.append((points(tk, str(g[1]), (tk.s(g[3]) * FPS if len(g) > 3 else tk.rest)), COL[g[2]]))
        for i in range(self.n):
            s = i / FPS; tf, rate = self.tf(s); im = rd.get(round(tf))
            if top is not None and s >= self.o(rk[0]): im = im.copy(); a, b = round(rk[1] * k), round(rk[2] * k); im[a:b] = top[a:b]      # the cards only: the next cue sticks out above and below them
            if isinstance(cam, dict):
                b = cam.get('box', (300, 480, 560, 1400)); z = float(keyed([(self.o(r[0]), r[1]) for r in cam['z']], s)[0]) if isinstance(cam['z'], list) else cam['z']
                p = np.clip(t.ball_at(str(cam['ball']), tf), b[:2], b[2:]); fol = p if fol is None else fol + (p - fol) * cam.get('lag', 0.16); cx, cy = fol
            elif isinstance(cam, tuple): cx, cy, z = cam
            else: cx, cy, z = keyed([(self.o(r[0]), *(r[1] if len(r) == 2 else r[1:])) for r in cam], s)
            hud = 1.0 if d.get('hud') == 'keep' else d.get('hud', True) and min(1.0, max(0.0, 1 - (z - (1.08 if d.get('loose') else 1)) / 0.1))               # the app's own controls fade as the camera leaves them
            if z > 1.001 and not d.get('loose'): cx, cy = hold(cx, 0, 862, W / z), hold(cy, 150, 1700, H / z)   # the view stays on the table
            if hud < 1:
                im = im.copy(); x0, y0, x1, y1 = (round(v * k) for v in APP)
                for c in (np.s_[:y0], np.s_[y1:], np.s_[:, x1:]): im[c] = (im[c] * hud + np.array(GROUND) * (1 - hud)).astype(np.uint8)
            if 'only' in d: m = np.zeros(im.shape[:2], np.uint8); x, y, r = (round(v * k) for v in d['only']); cv2.circle(m, (x, y), r, 255, -1, cv2.LINE_AA); m = m[..., None] / 255.0; im = (im * m + np.array(GROUND) * (1 - m)).astype(np.uint8)      # (x, y, r) in screen px: one round control, all else blank
            jolt = d.get('jolt') and s - self.o(d['jolt']); jolt = 9 * np.sin(jolt * 70) * np.exp(-jolt * 14) if jolt is not None and jolt is not False and 0 <= jolt < 0.4 else 0
            A = np.float32([[z / k * q, 0, (W / 2 - cx * z) * q], [0, z / k * q, (H / 2 - cy * z + jolt) * q]]); scr = lambda p: (np.array(p, float) - (cx, cy)) * z + (W / 2, H / 2 + jolt)
            img = cv2.warpAffine(im, A, (OW, OH), flags=cv2.INTER_LINEAR if half else cv2.INTER_LANCZOS4 if z > k else cv2.INTER_AREA, borderValue=GROUND); clear = img; w = max(2, round((5 + 1.6 * z) * q)); sc = lambda p: scr(p) * q
            any_ = False
            for x in d.get('dashes', ()):
                if len(x) < 4 or s >= self.o(x[3]): img = line(img, [sc(t.m2w(*x[0])), sc(t.m2w(*x[1]))], COL[x[2]], max(2, round(x[4] * q)) if len(x) > 4 else max(2, w - int(3 * q)), len(x) < 5); any_ = True
            for p, c in gh: img = line(img, sc(p), c, w, a=0.85); any_ = True
            for x in d.get('marks', ()):
                if s >= self.o(x[2]): u, v = sc(t.m2w(*x[0])); cv2.circle(img, (int(u * 16), int(v * 16)), int(t.ball_r * z * q * 16), COL[x[1]], max(2, w - 3), cv2.LINE_AA, 4)
            for b, c in d.get('trails', ()):
                p = points(t, str(b), tf); img = line(img, sc(p) if len(p) else [], COL[c], w); any_ = True
            if any_ and t.paths:                                           # every ball stays on top of the lines
                img = img.copy() if img is clear else img
                for b, p in t.balls_at(tf).items():                        # only the small square round each ball is worked on: 5x faster than the whole frame
                    u, v = sc(p); r = t.ball_r * z * q * 1.06; n = int(r) + 3; x0, y0 = int(u) - n, int(v) - n; X0, Y0, X1, Y1 = max(0, x0), max(0, y0), min(OW, x0 + 2 * n), min(OH, y0 + 2 * n)
                    if X1 <= X0 or Y1 <= Y0: continue
                    m = np.zeros((2 * n, 2 * n), np.uint8); cv2.circle(m, (int((u - x0) * 16), int((v - y0) * 16)), int(r * 16), 255, -1, cv2.LINE_AA, 4); m = m[Y0 - y0:Y1 - y0, X0 - x0:X1 - x0, None] / 255.0
                    img[Y0:Y1, X0:X1] = (clear[Y0:Y1, X0:X1] * m + img[Y0:Y1, X0:X1] * (1 - m)).astype(np.uint8)
            for b, keys, c in d.get('spins', ()):                          # (ball, [(s of play after the strike, roll), ...], (colour back, colour forward)): a curved arrow beside the ball; roll -1 spins back, 0 slides, 1 rolls
                e = float(np.interp((tf - t.strike0 - t.lag['strike']) / t.fpt, *zip(*keys))); u, v = np.subtract(t.ball_at(str(b), tf + 1), t.ball_at(str(b), tf - 1))
                if abs(e) > 0.12 and (u or v): img = img.copy() if img is clear else img; spin(img, sc(t.ball_at(str(b), tf)), t.ball_r * z * q * 1.6, np.arctan2(v, u) + np.pi / 2, e, COL[c[e > 0]], w)
            dm = d.get('dim', 1.0); dm = float(keyed([(self.o(r[0]), r[1]) for r in dm], s)[0]) if isinstance(dm, list) else dm
            if dm < 1: img = (img * dm + np.array(GROUND) * (1 - dm)).astype(np.uint8)
            for p, t0 in d.get('taps', ()): img = touch(img, sc(t.m2w(*p)), s - self.o(t0))
            for x in d.get('rings', ()):                                   # (point or ball, colour, from, until): a ring that lands on it
                a, b = self.o(x[2]), self.dur if x[3] is None else self.o(x[3])
                if a <= s < b: pk = isinstance(x[0], str) and x[0][0] == 'P'; p = sc(HOLE[int(x[0][1])] if pk else t.ball_at(str(x[0]), tf) if not isinstance(x[0], tuple) else t.m2w(*x[0])); r = (t.ball_r * (2.1 + 0.3 * np.sin(9 * (s - a)) + 2.5 * max(0, 1 - (s - a) / 0.2 if a > 0 or self.i else 0)) if not isinstance(x[0], tuple) and not pk else 46 + 5 * np.sin(9 * (s - a)) + 60 * max(0, 1 - (s - a) / 0.2 if a > 0 or self.i else 0)) * z * q; img = img.copy(); cv2.circle(img, tuple(int(v * 16) for v in p), int(r * 16), COL[x[1]], max(2, int(7 * q)), cv2.LINE_AA, 4)
            if d.get('say') or d.get('chips') or d.get('labels') or d.get('count') or d.get('draw') or self.over:
                lay = Image.new('RGBA', (W, H)); dr = ImageDraw.Draw(lay)
                for c in d.get('chips', ()):                               # (letter, pocket or table point, (lit from, until) ..., dx, dy)
                    xy = scr(t.m2w(*(POCK[c[1]] if isinstance(c[1], int) else c[1]))) + np.array(c[3] if len(c) > 3 else (0, 0)); lit = [(self.o(a), self.dur if b is None else self.o(b)) for a, b in (c[2] if len(c) > 2 else ())]; on = [a for a, b in lit if a <= s < b]; chip(dr, xy, c[0], bool(on), s - on[0] if on else 1)
                for x in d.get('labels', ()):                              # (text, table point, colour, from, until, size)
                    a, b = self.o(x[3]), self.dur if len(x) < 5 or x[4] is None else self.o(x[4])
                    if a <= s < b: sz = x[5] if len(x) > 5 else 52; dr.text(tuple(scr(t.m2w(*x[1]))), x[0], font=font('display', round(sz * (1 + 0.25 * max(0, 1 - (s - a) / 0.12)))), fill=COL[x[2]] + (255,), stroke_width=7, stroke_fill=GROUND + (255,), anchor='mm')
                if d.get('count'):                                         # {'at': (x, y), 'keys': [(from, text), ...], 'name': small word over it}: a counter that ticks
                    c = d['count']; on = [(self.o(a), x) for a, x in c['keys'] if self.o(a) <= s]; 
                    if on:
                        a, x = on[-1]; X, Y = c.get('at', (540, 620)); z0 = c.get('size', 150); u = s - a; f = font('display', round(z0 * (1 + 0.18 * max(0, 1 - u / 0.15))))
                        dr.text((X, Y), x, font=f, fill=(YEL if c.get('lit', True) else CHALK) + (255,), stroke_width=10, stroke_fill=GROUND + (255,), anchor='mm')
                        if c.get('name'): dr.text((X, Y - z0 * 0.72), c['name'], font=font('display', 46), fill=CHALK + (255,), stroke_width=7, stroke_fill=GROUND + (255,), anchor='mm')
                hid = []
                for a, b, x, st, kw in self.say:
                    if a <= s < b: bx = words(lay, x, st, u=s - a if a > 0 or self.i else 1, a=1, **kw); hid.append((x, bx[0] + 26, bx[1] + 26, bx[2] - 26, bx[3] - 26))
                if half and i % 3 == 0:                                    # words or a chip on a ball: say so (drafts only)
                    for c in d.get('chips', ()): u, v = scr(t.m2w(*(POCK[c[1]] if isinstance(c[1], int) else c[1]))) + np.array(c[3] if len(c) > 3 else (0, 0)); hid.append(('chip ' + c[0], u - 40, v - 40, u + 40, v + 40))
                    for b, p in t.balls_at(tf).items():
                        u, v = scr(p); r = t.ball_r * z * 0.7
                        for x, x0, y0, x1, y1 in hid:
                            if x0 - r < u < x1 + r and y0 - r < v < y1 + r: self.cov.setdefault((x, b), [s, s])[1] = s
                for f in d.get('draw', ()): f(lay, s)                      # the recipe's own drawing: f(RGBA 1080x1920 layer, s of this shot)
                for f in self.over: f(lay, self.t0 + s)
                if half: lay = lay.resize((OW, OH), Image.BILINEAR)
                bb = lay.getbbox()                                         # blend the words' own box, not the frame
                if bb:
                    o = np.asarray(lay.crop(bb)).astype(np.uint16); al = o[..., 3:]; img = img.copy() if not img.flags.writeable or img is clear else img; x0, y0, x1, y1 = bb; img[y0:y1, x0:x1] = ((o[..., :3] * al + img[y0:y1, x0:x1] * (255 - al) + 127) // 255).astype(np.uint8)
            enc.stdin.write(img.tobytes())
        enc.stdin.close(); rd.close(); assert enc.wait() == 0, out


SND = {f[:-4] for f in os.listdir(os.path.join(REPO, 'assets', 'sfx')) if f.endswith('.wav')}


def segs(R):
    out, t0 = [], 0.0; over = []
    if R.get('_line'):                                                    # the last export's line (close or profile), 2 s or to the end, where the reel left room
        a, y = R['line']; tx = R['_line']; over = [lambda im, s: a <= s < a + R.get('_line_s', 99) and words(im, tx, 'line', at=(500, y), size=60, u=s - a)]
    for i, d in enumerate(R['film']): g = Seg(R, d); g.R, g.i, g.t0, g.over = R, i, t0, over; t0 += g.n / FPS; out.append(g)
    return out, t0


# ---------------------------------------------------------------- sound
def mix(R, S, dur, vid, out):
    n = int(dur * snd.SR); fx = np.zeros(n); loud = []; last = {}
    for g in S:
        for s, name, gain, kind, slow in sorted(g.sounds()):
            t = g.t0 + s
            if t - last.get(kind, -9) < (0.03 if kind != 'pocket' else 0.05): continue
            last[kind] = t; x = snd.rail(gain) if kind == 'rail' else snd.app(name) * snd.BUS[kind] * gain
            if kind == 'rail': x = x * (0.34 * gain / np.abs(x).max())
            if kind == 'clack': x = x * max(1, 0.34 / np.abs(x).max())
            if kind == 'pocket': x = x * max(1, 0.5 / np.abs(x).max()); loud.append(t)
            if kind == 'cue': x = x * max(1, 0.3 / np.abs(x).max())
            if slow < 0.7: x = np.interp(np.arange(0, len(x), 0.72), np.arange(len(x)), x)     # slow motion: the same hit, lower
            i = int(t * snd.SR); fx[i:i + len(x)] += x[:max(0, n - i)]
        for s, name, db in g.d.get('sfx', ()):
            x = (snd.app(name) if name in SND else getattr(snd, name)()) * 10 ** (db / 20); i = int((g.t0 + g.o(s)) * snd.SR); x = x[:max(0, n - i)]; fx[i:i + len(x)] += x
        for c in (g.d.get('count') or {}).get('keys', ())[1 if g.i == 0 else 0:]:
            x = snd.app('tick-1') * 0.25; i = int((g.t0 + g.o(c[0])) * snd.SR); x = x[:max(0, n - i)]; fx[i:i + len(x)] += x
    b = bed([(g.t0, g.n / FPS, g.d.get('beat', 'low')) for g in S], n, R.get('bed', {}), R['stem']); duck = np.ones(n)
    for t in loud: i = int((t - 0.04) * snd.SR); j = i + int(0.4 * snd.SR); duck[max(0, i):j] = np.minimum(duck[max(0, i):j], np.linspace(0.45, 1, j - i)[max(0, -i):][:len(duck[max(0, i):j])])
    y = np.stack([fx, fx], 1) + b * snd.box(duck, int(0.01 * snd.SR))[:, None]; f = int(0.02 * snd.SR); y[-f:] *= np.linspace(1, 0, f)[:, None]
    return snd.master(y, out, vid)


# ---------------------------------------------------------------- the run
PIC = '882304ed1e7e83a3f5c56331bf926610'        # the drawing code's version: change it when an edit changes the picture of a reel that exists


def shot_key(R, g, half):
    """what a shot's picture depends on: a shot that did not change is not drawn again (sound and beat do not count)"""
    tk = {n: open(os.path.join(WORK, R['stem'], 'takes', n + '.key')).read() for n in R['takes']}; no = ('beat', 'sfx', 'snd')
    late = (g.t0, R['line'], R['_line'], R.get('_line_s')) if R.get('_line') and g.t0 + g.n / FPS > R['line'][0] else None
    return hashlib.md5(json.dumps([PIC, half, g.i == 0, {k: v for k, v in g.d.items() if k not in no}, tk, late, *(['cue'] if "'strike'" in str(g.d) else [])], sort_keys=True, default=str).encode()).hexdigest()


def build(R, half=False, line=None):
    S, dur = segs(R); d = os.path.join(WORK, R['stem'], 'draft' if half else 'final'); os.makedirs(d, exist_ok=True); cl = [os.path.join(d, f's{i:02d}.mp4') for i in range(len(S))]
    pid = []
    for i in range(0, len(S)):                                            # a process a shot, three at a time (ffmpeg takes the rest)
        while len(pid) >= int(os.environ.get('JOBS', 3)): _wait(pid)
        p = os.fork()
        if not p:
            try:
                g = S[i]; kp = cl[i] + '.key'; key = shot_key(R, g, half); old = json.load(open(kp)) if os.path.exists(kp) and os.path.exists(cl[i]) else {}
                if old.get('key') != key:
                    if os.path.exists(kp): os.remove(kp)
                    with slot('draw', 3): g.render(cl[i], half)
                    old = dict(key=key, cov=[[x, str(b), a, e] for (x, b), (a, e) in g.cov.items()]); json.dump(old, open(kp, 'w'))
                for x, b, a, e in old['cov']: print(f'  ! covers: shot {i} {x!r} on ball {b}, {g.t0 + a:.1f} to {g.t0 + e:.1f} s', flush=True)
                os._exit(0)
            except BaseException as e: print('shot', i, repr(e), flush=True); import traceback; traceback.print_exc(); os._exit(1)
        pid.append(p)
    while pid: _wait(pid)
    ls = os.path.join(d, 'list.txt'); open(ls, 'w').write(''.join(f"file '{c}'\n" for c in cl)); vid = os.path.join(d, 'picture.mp4')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', ls, *(['-c', 'copy'] if half else ['-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-maxrate', '18M', '-bufsize', '24M', '-pix_fmt', 'yuv420p', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-r', str(FPS)]), vid], check=True)
    out = os.path.join(WORK, R['stem'], R['stem'] + ('.draft' if half else '') + ('.' + line if line else '') + '.mp4'); I, TP, *_ = mix(R, S, dur, vid, out); print(f'{out} {dur:.1f} s, {I:.1f} LUFS, {TP:.1f} dBTP'); return out


def _wait(pid):
    p, st = os.wait(); pid.remove(p)
    if st: raise SystemExit('a shot failed')


def sheet(R, half=True, step=None):
    """a contact sheet of the draft (or final), a frame every `step` s, with its time"""
    v = os.path.join(WORK, R['stem'], R['stem'] + ('.draft' if half else '') + '.mp4'); dur = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', v], capture_output=True, text=True).stdout); n = 18; step = step or dur / n; n = min(36, int(np.ceil(dur / step)))
    out = v[:-4] + '.sheet.jpg'; subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', v, '-vf', f"fps=1/{step:.4f}:round=up,scale=300:-2,drawtext=text='%{{pts\\:flt}}':x=6:y=6:fontsize=20:fontcolor=yellow:box=1:boxcolor=black,tile=9x{int(np.ceil(n / 9))}", '-frames:v', '1', out], check=True); print(out); return out


def cover(R):
    """the cover JPEG (1080x1920, words inside the 3:4 grid crop): a frame of the film without its words, and the cover's own"""
    c = R['cover']; S, _ = segs(dict(R, film=[dict(g, say=(), count=None) for g in R['film']])); g = S[c.get('shot', 0)]; g.say = []; g.over = []
    tmp = os.path.join(WORK, R['stem'], 'cover.mp4'); s = g.o(c.get('at', 0)); n0 = g.n; d2 = dict(g.d); i = min(n0 - 1, round(s * FPS)); g.n = i + 1; g.render(tmp); im = os.path.join(WORK, R['stem'], 'cover.png')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-sseof', '-0.2', '-i', tmp, '-update', '1', im], check=True); p = Image.open(im).convert('RGBA'); words(p, c['text'], 'hook', at=c.get('xy', (540, 620)), size=c.get('size', 116)); out = os.path.join(WORK, R['stem'], R['stem'] + '.jpg'); p.convert('RGB').save(out, quality=93); print(out); return out


def words_ok(R):
    bad = []; tx = [x[2] for g in R['film'] for x in g.get('say', ())] + [R['caption'], R['comment'], R['cover']['text']]
    for x in tx:
        if re.search(BANNED, x.replace('$', '') if R.get('money') else x, re.I): bad.append(x)            # money: a bet or a cue's price in a story, never the app's
        if '\u2014' in x: bad.append('em dash: ' + x)
    if not R['caption'].rstrip().split('\n#')[0].rstrip().endswith('Runout: play it on iPhone. Link in bio.'): bad.append('the caption must end with the standard line before its hashtags')
    if len(re.findall(r'#\w', R['caption'])) > 5: bad.append('over 5 hashtags')
    return bad


def main():
    stem, what = sys.argv[1], (sys.argv[2:] or ['draft'])[0]; R = importlib.import_module(f'reels.story.batch5.r.{stem.replace("-", "_")}').R; R['stem'] = stem; bad = words_ok(R)
    if bad: raise SystemExit('words: ' + ' | '.join(bad))
    if what == 'cover': return cover(R)
    if what == 'sheet': return sheet(R, '--final' not in sys.argv)
    os.makedirs(os.path.join(WORK, stem), exist_ok=True); lk = open(os.path.join(WORK, stem, 'lock'), 'w'); fcntl.flock(lk, fcntl.LOCK_EX)   # one run of a reel at a time
    takes(R, int(os.environ.get('CAPS', 2)))
    if what == 'takes': return
    if what == 'draft': build(R, True); sheet(R)
    elif what == 'line':                                                  # python -m ...film <stem> line "Play it on iPhone.\nLink in bio.": a passed reel again, with that line in its last seconds
        R['_line'] = sys.argv[3].replace('\\n', '\n'); assert not words_ok(dict(R, comment=sys.argv[3])), 'words'; build(R, line='line')
    else:
        build(R); sheet(R, False); cover(R)
        from .check import check
        check(R)


if __name__ == '__main__': main()
