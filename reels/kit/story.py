"""Story reels (template "story", MOTION-SYSTEM.md 5.5): narrated micro-fiction over stills and game clips, no end card.
The VO drives the clock: every time in the spec is a word of it ("l3" = line 3's first word, "l3.w2" its third word,
"l3.end" its last word's end, "+0.3" an offset), resolved from the whisper word timings (`kit words`). Until the VO exists
the words are estimated at 165 wpm, so `plan` and `stills` work on a script alone. Layers: the plate (scenes with their
move, vignette and grain) and the overlay (captions, the counter, the closing question), which export-edit writes apart."""
import difflib, functools, json, math, os, re, subprocess, sys
import numpy as np
import cv2
from PIL import Image, ImageDraw
from . import sound as S
from .draw import font, grain
from .motion import spring, clamp01
from .render import REPO, to8
from .tokens import (W, H, FPS, SR, CHALK, GROUND, RED, BALL_COLOUR, hexrgb, S_POP, CAP_IN, ZONES, BANNED, PRICE_RE,
                     LUFS, LUFS_TOL, TP_MAX, VO_OVER_MUSIC, VO_CREST_DB)

YELLOW = hexrgb(BALL_COLOUR[1])
KEYS = {'kit', 'stem', 'template', 'lines', 'vo', 'words', 'scenes', 'hud', 'hl', 'question', 'tail', 'music', 'sfx', 'cover', 'ig_caption', 'notes'}
SCENE_KEYS = {'id', 'at', 'move', 'src', 'in', 'rate', 'grade', 'focus', 'zoom', 'prompt', 'game', 'note', 'hud', 'cap_y'}   # hud: false hides the counter; cap_y moves the caption
MOVES = ('push', 'pull', 'pan_l', 'pan_r', 'up', 'down', 'still', 'shake')
SYNTH = {'thud': S.thud, 'whoosh': S.whoosh, 'knock': S.knock, 'tap': S.tap, 'rail': S.rail, 'slam': S.slam, 'flip': S.flip}
CTA_RE = r'runout\.win|link in (the |my )?bio|app ?store|play ?store|free match|' + '|'.join(map(re.escape, BANNED))
TX = re.compile(r'^l(\d+)(?:\.w(\d+)|\.(end))?([+-]\d*\.?\d+)?$')
WPM_EST, LINE_GAP_EST = 165, 0.3
CAP = dict(words=3, chars=22, size=92, cx=480, cy=1180, maxw=760, stroke=10)       # cx + maxw/2 stays left of the action column
HUD = dict(x=64, y=300, label=40, num=112, gap=150, box=0.5)                     # box: alpha of the dark plate behind the counters
HUD_GAME = dict(hold=1.6, fade=0.25)                                              # on a game scene the HUD shows only for hold s after a tick
SCRIM = dict(y0=1000, y1=1360, peak=0.45)                                         # dark band behind the captions, over every scene
Q = dict(cy=860, size=86, maxw=920, dim=0.55)
BED_UNDER_VO_DB, BED_GAP_LIFT_DB, GAP_S, FADE_S = -14.0, 5.0, 0.6, 0.12


def norm(s): return re.sub(r'[^a-z0-9]', '', s.lower())
def is_story(path):
    p = os.path.join(path, 'reel.json') if os.path.isdir(path) else path
    return json.load(open(p)).get('template') == 'story'


def heard_words(path):
    """[(word, a, b)] from whisper-cli -ojf -ml 1 -sow output, or a plain [[word, a, b], ...] list"""
    d = json.load(open(path))
    if isinstance(d, list): return [(str(w), float(a), float(b)) for w, a, b in d]
    return [(s['text'].strip(), s['offsets']['from'] / 1000, s['offsets']['to'] / 1000) for s in d['transcription']
            if s['text'].strip() and not s['text'].strip().startswith('[')]


def align(lines, heard):
    """the script's words timed by the heard words: a character-level match of the two (whisper splits, merges and
    respells words; "412" may come back as "four twelve"); a word with no matched character is placed between its
    neighbours. Returns ([[(word, a, b)] per line], share of the script's characters matched)"""
    spans, s = [], ''
    for li, ln in enumerate(lines):
        for w in ln.split(): n = norm(w); spans.append((li, w, len(s), len(s) + len(n))); s += n
    hs, ht = '', []
    for w, a, b in heard:
        n = norm(w); hs += n; ht += [(a + (b - a) * i / len(n), a + (b - a) * (i + 1) / len(n)) for i in range(len(n))]
    t = {}
    for blk in difflib.SequenceMatcher(None, s, hs, autojunk=False).get_matching_blocks():
        for k in range(blk.size): t[blk.a + k] = ht[blk.b + k]
    timed = [[min(t[i][0] for i in range(a, b) if i in t), max(t[i][1] for i in range(a, b) if i in t)] if any(i in t for i in range(a, b)) else None for _, _, a, b in spans]
    i = 0
    while i < len(timed):                                                # a run of unheard words shares the gap evenly
        if timed[i] is not None: i += 1; continue
        j = i
        while j < len(timed) and timed[j] is None: j += 1
        lo = timed[i - 1][1] if i else 0.0; hi = max(lo, timed[j][0] if j < len(timed) else lo + 0.3 * (j - i)); d = (hi - lo) / (j - i)
        for k in range(i, j): timed[k] = [lo + d * (k - i), lo + d * (k - i + 1)]
        i = j
    out = [[] for _ in lines]
    for (li, w, _, _), (a, b) in zip(spans, timed): out[li].append((w, a, b))
    return out, (len(t) / len(s) if s else 1.0)


def voiced_end(st, a, b):
    """the end of the voice between a and b - 0.05 s: the last 10 ms frame within 30 dB of the loudest (whisper word ends run on
    into the pause after the word by 0.3-0.6 s); b when there is no VO"""
    if st.est: return b
    x = S.load(st.vo); x = (x.mean(1) if x.ndim > 1 else x)[int(a * SR):int((b - 0.05) * SR)]; h = SR // 100   # -0.05: the next word can start a hair early
    r = np.array([np.sqrt(np.mean(x[i:i + h] ** 2)) for i in range(0, len(x) - h + 1, h)])
    if not len(r) or r.max() <= 0: return b
    on = np.nonzero(r >= r.max() * 10 ** (-30 / 20))[0]; return min(b, a + (on[-1] + 1) * h / SR)


def estimate(lines):
    """words at WPM_EST, LINE_GAP_EST between lines: the clock before the VO exists"""
    out, t, d = [], 0.1, 60.0 / WPM_EST
    for ln in lines:
        row = []
        for w in ln.split(): row.append((w, t, t + d * 0.9)); t += d
        out.append(row); t += LINE_GAP_EST
    return out


def chunks(words, stop_line=None):
    """captions: never across a line, broken after punctuation, each phrase cut into the fewest even pieces of up to CAP
    words / chars ("You're on the eight." reads "You're on / the eight.", not "You're on the / eight."); [(t0, t1, [words])]"""
    out = []
    for li, row in enumerate(words):
        if stop_line is not None and li >= stop_line: break
        ph, cur = [], []
        for w in row:
            cur.append(w)
            if re.search(r'[.,!?;:\u2014-]$', w[0]): ph.append(cur); cur = []
        if cur: ph.append(cur)
        for p in ph:
            k = -(-len(p) // CAP['words'])
            while True:
                q, r = divmod(len(p), k); n = [q + (j >= k - r) for j in range(k)]; cut = [p[sum(n[:i]):sum(n[:i + 1])] for i in range(k)]   # longer pieces last
                if k >= len(p) or all(len(' '.join(x[0] for x in c)) <= CAP['chars'] for c in cut): break
                k += 1
            out += cut
    res = []
    for i, c in enumerate(out):
        nxt = out[i + 1][0][1] if i + 1 < len(out) else None
        t1 = nxt if nxt is not None and nxt - c[-1][2] < GAP_S else c[-1][2] + 0.25
        res.append((c[0][1], t1, [x[0] for x in c]))
    return res


def q_rows(words, fits):
    """question card rows: one if it fits, else two broken by sense (after a comma, before "or") when the short row is
    at least 40% of the long one, else the most even two; greedy rows only if no two-row split fits"""
    if fits(' '.join(words)): return [words]
    two = [(words[:i], words[i:]) for i in range(1, len(words)) if fits(' '.join(words[:i])) and fits(' '.join(words[i:]))]
    if not two:
        rows, cur = [], []
        for w in words:
            if cur and not fits(' '.join(cur + [w])): rows.append(cur); cur = []
            cur.append(w)
        return rows + [cur]
    even = lambda ab: min(len(' '.join(ab[0])), len(' '.join(ab[1]))) / max(len(' '.join(ab[0])), len(' '.join(ab[1])))
    sense = [ab for ab in two if (re.search(r'[,;:]$', ab[0][-1]) or ab[1][0].lower() == 'or') and even(ab) >= 0.4]
    return list(max(sense or two, key=lambda ab: (bool(re.search(r'[,;:]$', ab[0][-1])), even(ab), -len(ab[0]))))


@functools.lru_cache(64)
def clip_len(path):
    return float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path], capture_output=True, text=True).stdout.strip() or 'inf')


@functools.lru_cache(4)
def scrim(cy=None):
    """the dark band behind the captions, centred on cy (the default caption row when None)"""
    y = np.arange(H, dtype=np.float32); m = (SCRIM['y0'] + SCRIM['y1']) / 2 if cy is None else cy
    a = np.clip(1 - np.abs(y - m) / ((SCRIM['y1'] - SCRIM['y0']) / 2), 0, 1) * SCRIM['peak'] * 255
    im = np.zeros((H, W, 4), np.uint8); im[..., 3] = a[:, None].astype(np.uint8); return Image.fromarray(im, 'RGBA')


@functools.lru_cache(1)
def vignette():
    y, x = np.mgrid[0:H, 0:W].astype(np.float32); r = np.sqrt(((x - W / 2) / (W / 2)) ** 2 + ((y - H / 2) / (H / 2)) ** 2)
    return (1 - 0.32 * np.clip((r - 0.55) / 0.85, 0, 1) ** 1.6)[..., None]


class Story:
    def __init__(self, spec, base='.', work=None):
        bad = set(spec) - KEYS
        if bad: raise ValueError(f'unknown spec keys {sorted(bad)}')
        for d in spec['scenes']:
            if set(d) - SCENE_KEYS: raise ValueError(f'scene {d.get("id")}: unknown keys {sorted(set(d) - SCENE_KEYS)}')
            if d.get('move', 'still') not in MOVES: raise ValueError(f'scene {d.get("id")}: move {d["move"]!r} not one of {MOVES}')
        self.S, self.base = spec, base
        self.work = work or os.path.join(REPO, 'reels', 'work', spec['stem'])
        self.lines = spec['lines']; self.vo = self.path(spec.get('vo', 'vo.mp3')); wj = self.path(spec.get('words', 'words.json'))
        self.est = not (os.path.exists(self.vo) and os.path.exists(wj))
        self.words, self.match = (estimate(self.lines), None) if self.est else align(self.lines, heard_words(wj))
        self.END = self.words[-1][-1][2] + float(spec.get('tail', 1.5)); self.N = math.ceil(self.END * FPS)
        q = spec.get('question')
        self.q_line = len(self.lines) - 1 if q and norm(self.lines[-1]) == norm(q) else None
        self.q_t = (self.words[self.q_line][0][1] if self.q_line is not None else self.END - 1.5) if q else None
        self.caps = chunks(self.words, self.q_line)
        self.hl = {norm(w) for w in spec.get('hl', [])}
        sc = sorted(({**d, 't0': self.t(d['at'])} for d in spec['scenes']), key=lambda d: d['t0'])
        sc[0]['t0'] = 0.0
        for d in sc: d['f0'] = round(d['t0'] * FPS)
        for d, nx in zip(sc, sc[1:] + [None]): d['f1'] = nx['f0'] if nx else self.N
        self.scenes = sc
        h = spec.get('hud') or {}
        self.hud = [(h['label'], [(self.t(a), v) for a, v in h['steps']], YELLOW, self.t(h['freeze']) if h.get('freeze') else None)] if h else []
        if h.get('second'):
            s2 = h['second']; self.hud.append((s2['label'], [(self.t(a), v) for a, v in s2['steps']], RED if s2.get('color', 'red') == 'red' else YELLOW, None))
        self._rd = None

    def path(self, p): return p if os.path.isabs(p) else os.path.join(self.work, p)

    def t(self, x):
        """seconds of a time expression (or a number)"""
        if isinstance(x, (int, float)): return float(x)
        m = TX.match(str(x).strip())
        if not m: raise ValueError(f'time {x!r}: use a number, lN, lN.wM or lN.end, with an optional +s/-s')
        li = int(m[1])
        if li >= len(self.words) or (m[2] and int(m[2]) >= len(self.words[li])): raise ValueError(f'time {x!r}: no such line or word')
        row = self.words[li]; t = row[-1][2] if m[3] else row[int(m[2])][1] if m[2] else row[0][1]
        return t + float(m[4] or 0)

    def scene_at(self, f): return next(d for d in reversed(self.scenes) if d['f0'] <= f)

    def hud_alpha(self, f):
        """1 on a drawn scene; on a game scene, 1 only for HUD_GAME['hold'] s after a counter ticks, so the HUD never covers the shot"""
        d = self.scene_at(f)
        if d.get('hud') is False: return 0.0
        if not d.get('game'): return 1.0
        t = f / FPS; ticks = [a for _, st, _, _ in self.hud for a, _ in st if a <= t]
        return clamp01((HUD_GAME['hold'] + HUD_GAME['fade'] - (t - max(ticks))) / HUD_GAME['fade']) if ticks else 0.0

    # ------------------------------------------------------------ plate
    @functools.lru_cache(32)
    def image(self, src):
        return cv2.cvtColor(cv2.imread(self.path(src), cv2.IMREAD_COLOR), cv2.COLOR_BGR2RGB).astype(np.float32)

    def clip_frame(self, d, f):
        """the scene's clip at f, cover-fit, read in order from one ffmpeg pipe (a jump reopens it); holds its last frame"""
        k = f - d['f0']; rd = self._rd
        if not rd or rd[0] is not d or rd[1] != k:
            if rd: rd[2].kill()
            r = float(d.get('rate', 1.0)); ss = min(float(d.get('in', 0)) + k * r / FPS, clip_len(self.path(d['src'])) - 0.1)   # a jump past the end reads the last frames
            p = subprocess.Popen(['ffmpeg', '-v', 'error', '-ss', f'{max(0.0, ss):.3f}', '-i', self.path(d['src']), '-vf',
                                  f'setpts=PTS/{r},scale={W}:{H}:force_original_aspect_ratio=increase,crop={W}:{H},fps={FPS}', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], stdout=subprocess.PIPE)
            rd = self._rd = [d, k, p, None]
        b = rd[2].stdout.read(W * H * 3)
        if len(b) == W * H * 3: rd[3] = np.frombuffer(b, np.uint8).reshape(H, W, 3).astype(np.float32)
        rd[1] += 1
        if rd[3] is None: raise ValueError(f'scene {d["id"]}: no frames in {d["src"]}')
        return rd[3]

    def close(self):
        if self._rd: self._rd[2].kill(); self._rd = None

    def plate(self, f):
        d = self.scene_at(f); u = clamp01((f - d['f0']) / max(1, d['f1'] - d['f0'] - 1)); mv = d.get('move', 'still')
        if not d.get('src'): return self.placeholder(d)
        img = self.clip_frame(d, f) if d['src'].lower().endswith(('.mp4', '.mov', '.webm')) else self.image(d['src'])
        ih, iw = img.shape[:2]; s0 = max(W / iw, H / ih)
        z, dx, dy = {'push': (1 + 0.08 * u, 0, 0), 'pull': (1.08 - 0.08 * u, 0, 0), 'pan_l': (1.1, 40 - 80 * u, 0), 'pan_r': (1.1, -40 + 80 * u, 0),
                     'up': (1.1, 0, 60 - 120 * u), 'down': (1.1, 0, -60 + 120 * u), 'still': (1.02 + 0.01 * u, 0, 0),
                     'shake': (1.06, 7 * math.sin(f * 1.9) * math.cos(f * 0.7), 6 * math.sin(f * 2.3 + 1))}[mv]
        z *= float(d.get('zoom', 1.0))                    # zoom > 1 crops into a clip (e.g. past the app's top bar)
        fx, fy = d.get('focus', [0.5, 0.5]) if mv in ('push', 'pull', 'still') else (0.5, 0.5)
        P = np.array([(fx - 0.5) * iw * s0 + W / 2, (fy - 0.5) * ih * s0 + H / 2])
        A = s0 * z; b = (np.array([W / 2, H / 2]) - np.array([iw / 2, ih / 2]) * s0 - P) * z + P + (dx, dy)
        out = cv2.warpAffine(img, np.float32([[A, 0, b[0]], [0, A, b[1]]]), (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
        if d.get('grade') == 'mono': out = out * 0.15 + out.mean(2, keepdims=True) * np.float32([0.88, 0.86, 0.82])   # a flashback
        out = out * vignette(); g = grain()[..., None]; return out * (0.94 + 0.06 * g)

    def placeholder(self, d):
        """a scene with no picture yet: its id and prompt on Ground"""
        im = Image.new('RGB', (W, H), GROUND); dr = ImageDraw.Draw(im); fn = font('body', 40); y = 700
        dr.text((80, 600), f'{d["id"]} {"GAME" if d.get("game") else "STILL"} ({d.get("move", "still")})', font=font('display', 64), fill=YELLOW)
        txt = d.get('game') or d.get('prompt') or ''
        words, line = txt.split(), ''
        for w in words:
            if fn.getlength(line + ' ' + w) > W - 160: dr.text((80, y), line, font=fn, fill=CHALK); y += 52; line = w
            else: line = (line + ' ' + w).strip()
        dr.text((80, y), line, font=fn, fill=CHALK); return np.asarray(im, np.float32)

    # ------------------------------------------------------------ overlay
    def caption_at(self, f):
        t = f / FPS
        for t0, t1, ws in self.caps:
            if t0 <= t < t1: return t0, ws
        return None

    def overlay(self, f):
        """the text layer at f: RGBA (straight alpha), and the boxes it drew [(kind, x0, y0, x1, y1)]"""
        cy = self.scene_at(f).get('cap_y'); im = scrim(cy).copy(); t = f / FPS; boxes = []; cy = cy or CAP['cy']
        qd = self.q_t is not None and t >= self.q_t
        if qd:
            k = clamp01((t - self.q_t) / 0.25); im = Image.alpha_composite(im, Image.new('RGBA', (W, H), (0, 0, 0, round(255 * Q['dim'] * k))))
        ha = self.hud_alpha(f); top = im
        if ha < 1: im = Image.new('RGBA', (W, H), (0, 0, 0, 0))   # the HUD draws on its own layer, faded in below
        dr = ImageDraw.Draw(im)
        rows = [i for i, (_, st, _, _) in enumerate(self.hud) if st[0][0] <= t]   # the plate grows as rows go live
        if ha > 0 and rows:
            w = max(font('body', HUD['label']).getlength(l.upper()) for l, *_ in self.hud)
            dr.rounded_rectangle((HUD['x'] - 16, HUD['y'] - 16, max(620, HUD['x'] + w + 28), HUD['y'] + rows[-1] * HUD['gap'] + 170), 24, fill=(0, 0, 0, round(255 * HUD['box'])))
        for i, (label, steps, col, frz) in enumerate(self.hud):
            live = [(a, v) for a, v in steps if a <= t and (frz is None or a <= frz)]
            if not live or ha == 0: continue
            a, v = live[-1]; y = HUD['y'] + i * HUD['gap']; num = f'{v:,}' if isinstance(v, int) else str(v)
            sc = 1.25 - 0.25 * spring(t - a, *S_POP) if a > steps[0][0] or i else 1.0
            if frz is not None and t >= frz: col = tuple(round(c * 0.55 + 40) for c in CHALK)
            dr.text((HUD['x'] + 4, y), label.upper(), font=font('body', HUD['label']), fill=CHALK + (255,), stroke_width=4, stroke_fill=GROUND + (255,), anchor='la')
            fn = font('display', round(HUD['num'] * sc)); dr.text((HUD['x'], y + 40), num, font=fn, fill=col + (255,), stroke_width=8, stroke_fill=GROUND + (255,), anchor='la')
            bb = dr.textbbox((HUD['x'], y + 40), num, font=font('display', HUD['num']), anchor='la', stroke_width=8)
            boxes.append(('hud', HUD['x'], y, max(bb[2], HUD['x'] + font('body', HUD['label']).getlength(label.upper())), bb[3]))
        if ha < 1:
            hl = np.asarray(im).copy(); hl[..., 3] = (hl[..., 3] * ha).astype(np.uint8)
            im = Image.alpha_composite(top, Image.fromarray(hl)); dr = ImageDraw.Draw(im)
        c = None if qd else self.caption_at(f)
        if c:
            t0, ws = c; dt = t - t0; sc = 0.9 + 0.1 * spring(dt, *S_POP); al = clamp01((f - round(t0 * FPS) + 1) / CAP_IN)
            size = CAP['size']; txt = ' '.join(ws).upper()
            while font('display', size).getlength(txt) > CAP['maxw'] and size > 48: size -= 4
            fn = font('display', round(size * sc)); x = CAP['cx'] - fn.getlength(txt) / 2
            for w in ws:
                s = w.upper() + ' '; col = YELLOW if norm(w) in self.hl else CHALK
                dr.text((x, cy), s, font=fn, fill=col + (round(255 * al),), stroke_width=CAP['stroke'], stroke_fill=GROUND + (round(255 * al),), anchor='lm'); x += fn.getlength(s)
            fw = font('display', size).getlength(txt); boxes.append(('caption', CAP['cx'] - fw / 2 - CAP['stroke'], cy - size * 0.6, CAP['cx'] + fw / 2 + CAP['stroke'], cy + size * 0.6))
        if qd:
            k = spring(t - self.q_t, *S_POP); fn = font('display', Q['size'])
            rows = q_rows(self.S['question'].split(), lambda s: fn.getlength(s) <= Q['maxw']); lh = Q['size'] * 1.12; y = Q['cy'] - lh * (len(rows) - 1) / 2 + 30 * (1 - k)
            for ri, row in enumerate(rows):
                txt = ' '.join(row); x = W / 2 - fn.getlength(txt) / 2
                for wi, w in enumerate(row):
                    last = ri == len(rows) - 1 and wi == len(row) - 1; col = YELLOW if last else CHALK
                    dr.text((x, y), w + ' ', font=fn, fill=col + (round(255 * clamp01(k * 1.5)),), stroke_width=8, stroke_fill=GROUND + (round(255 * clamp01(k * 1.5)),), anchor='lm'); x += fn.getlength(w + ' ')
                boxes.append(('question', W / 2 - fn.getlength(txt) / 2 - 8, y - Q['size'] * 0.6, W / 2 + fn.getlength(txt) / 2 + 8, y + Q['size'] * 0.6)); y += lh
        return np.asarray(im, np.float32), boxes

    def frame(self, f, layer='all'):
        if layer == 'over': return self.overlay(f)[0]
        p = self.plate(f)
        if layer == 'plate': return p
        o = self.overlay(f)[0]; a = o[..., 3:] / 255.0; return p * (1 - a) + o[..., :3] * a

    # ------------------------------------------------------------ sound
    def mix(self):
        """(stereo mix, stems dict voice/music/sfx, report) before the master"""
        n = int((self.N / FPS) * SR); spans = [(int(r[0][1] * SR), int(r[-1][2] * SR)) for r in self.words]
        voice = np.zeros(n)
        if not self.est:
            v = S.load(self.vo); v = S.deess(v); v = S.crest(np.stack([v, v], 1), VO_CREST_DB)[:, 0]; v *= 0.7 / (np.abs(v).max() + 1e-9); voice[:min(n, len(v))] = v[:n]
        speak = np.zeros(n, bool)
        for a, b in spans: speak[a:b] = True
        rms = lambda x, m: 20 * math.log10(np.sqrt(np.mean(x[m] ** 2)) + 1e-12) if m.any() else -120.0
        music = np.zeros((n, 2)); m = self.S.get('music')
        if m:
            x = S.load(S.music_path(m['file']), 2)[int(float(m.get('in', 0)) * SR):]
            k = min(SR, len(x) // 4); w = np.sqrt(np.linspace(0, 1, k))[:, None]
            while len(x) < n: x = np.concatenate([x[:-k], x[-k:] * w[::-1] + x[:k] * w, x[k:]])   # loop a short bed with an equal-power crossfade
            music[:] = x[:n]
            vdb = rms(voice, speak) if not self.est else -20.0
            g = 10 ** ((vdb + BED_UNDER_VO_DB + float(m.get('gain_db', 0)) - rms(music.mean(1), speak if speak.any() else np.ones(n, bool))) / 20)
            env = np.where(speak, 1.0, 10 ** (BED_GAP_LIFT_DB / 20))
            gaps = np.diff(np.r_[0, speak.astype(int), 0])
            short = np.zeros(n, bool)                                        # gaps under GAP_S keep the under-VO level
            for a, b in zip(np.where(gaps == -1)[0][:-1], np.where(gaps == 1)[0][1:]):
                if (b - a) / SR < GAP_S: short[a:b] = True
            env[short] = 1.0
            for a, b in m.get('out', []): env[int(self.t(a) * SR):int(self.t(b) * SR)] = 10 ** (-40 / 20)
            k = int(FADE_S * SR); env = np.convolve(env, np.ones(k) / k, mode='same')
            env[:int(0.3 * SR)] *= np.linspace(0, 1, int(0.3 * SR)); fo = int(0.8 * SR); env[-fo:] *= np.linspace(1, 0, fo)
            music *= (g * env)[:, None]
        fx = np.zeros(n); placed = []
        for at, kind, gdb in self.S.get('sfx', []):
            s = SYNTH[kind]() if kind in SYNTH else S.app(kind); i = int(self.t(at) * SR); s = s[:max(0, n - i)] * 10 ** (gdb / 20); fx[i:i + len(s)] += s; placed.append((kind, round(self.t(at), 3)))
        room = S.bp(np.random.default_rng(7).standard_normal(n), 80, 2500); room *= 10 ** (S.ROOM_DB / 20) / (np.sqrt(np.mean(room ** 2)) + 1e-9)   # no digital silence
        y = np.stack([voice + room, voice + room], 1) + music + fx[:, None]
        mus_db = rms(music.mean(1), speak); rep = dict(vo_over_music_db=round(rms(voice, speak) - mus_db, 1) if m and not self.est else None, placed=placed)
        return y, dict(voice=voice, music=music, sfx=fx), rep

    # ------------------------------------------------------------ outputs
    def render(self, od):
        stem = self.S['stem']; vid = os.path.join(od, stem + '.video.mp4'); out = os.path.join(od, stem + '.mp4')
        enc = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
                                '-c:v', 'libx264', '-preset', 'medium', '-crf', '15', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', vid], stdin=subprocess.PIPE)
        try:
            for f in range(self.N): enc.stdin.write(to8(self.frame(f)).tobytes())
        except BaseException:
            enc.kill(); enc.wait(); self.close()
            if os.path.exists(vid): os.remove(vid)
            raise
        enc.stdin.close(); enc.wait(); self.close()
        y, _, rep = self.mix()
        try: I, TP, g, gr = S.master(y, out, vid)
        finally: os.remove(vid)
        rep.update(file=out, lufs=I, true_peak=TP, gain_db=g, gr_db=round(gr, 2), estimated_words=self.est)
        json.dump(rep, open(os.path.join(od, stem + '.sound.json'), 'w'), indent=1, default=float)
        json.dump(dict(words=self.words, captions=self.caps, scenes=[{k: d[k] for k in ('id', 'f0', 'f1', 'src', 'move') if k in d} for d in self.scenes], N=self.N),
                  open(os.path.join(od, stem + '.timeline.json'), 'w'), indent=1, default=float)
        return rep

    def stills(self, frames, out):
        ps = []
        for f in frames: p = f'{out}-f{f:04d}.png'; Image.fromarray(to8(self.frame(f))).save(p); ps.append(p)
        self.close(); return ps

    def sheet_frames(self):
        fs = {0, self.N - 1}
        for d in self.scenes: fs |= {d['f0'], min(self.N - 1, d['f0'] + 8)}
        if self.q_t is not None: fs.add(min(self.N - 1, round(self.q_t * FPS) + 15))
        return sorted(fs)

    def sheet(self, out, cols=6):
        fs = self.sheet_frames(); tiles = [(f, Image.fromarray(to8(self.frame(f))).resize((270, 480), Image.LANCZOS)) for f in fs]; self.close()
        rows = -(-len(tiles) // cols); sh = Image.new('RGB', (cols * 270, rows * 510), GROUND); d = ImageDraw.Draw(sh)
        for i, (f, tl) in enumerate(tiles):
            sh.paste(tl, ((i % cols) * 270, (i // cols) * 510)); d.text(((i % cols) * 270 + 8, (i // cols) * 510 + 484), f'f{f} {f / FPS:.1f}s', font=font('body', 20), fill=CHALK)
        sh.save(out); return out

    def cover(self, od):
        c = self.S.get('cover') or {}; f = min(self.N - 1, round(self.t(c.get('at', 0.0)) * FPS))
        if c.get('src'):   # its own still, cover-fit
            p = self.image(c['src']); s0 = max(W / p.shape[1], H / p.shape[0]); p = cv2.resize(p, (round(p.shape[1] * s0), round(p.shape[0] * s0)), interpolation=cv2.INTER_AREA)
            y0, x0 = (p.shape[0] - H) // 2, (p.shape[1] - W) // 2; p = p[y0:y0 + H, x0:x0 + W]
        else: p = self.plate(f)
        self.close(); im = Image.fromarray(to8(p * 0.8)).convert('RGBA'); dr = ImageDraw.Draw(im); txt = c.get('text', '').upper(); size = 132
        rows = txt.split(' / ') if txt else []; fits = lambda rs, sz: font('display', sz).getlength(max(rs, key=len)) <= 700   # centred, clear of the IG action column (x 940)
        if len(rows) == 1 and ' ' in txt and not fits(rows, 96):   # one long line: two balanced rows, not one small line
            ws = txt.split(); k = min(range(1, len(ws)), key=lambda i: abs(len(' '.join(ws[:i])) - len(' '.join(ws[i:])))); rows = [' '.join(ws[:k]), ' '.join(ws[k:])]
        while rows and not fits(rows, size) and size > 60: size -= 6
        y = H / 2 - (len(rows) - 1) * size * 0.55
        for r in rows:
            dr.text((W / 2, y), r, font=font('display', size), fill=YELLOW + (255,) if r is rows[-1] else CHALK + (255,), stroke_width=10, stroke_fill=GROUND + (255,), anchor='mm'); y += size * 1.1
        out = os.path.join(od, self.S['stem'] + '-cover.png'); im.convert('RGB').save(out); return out


# ---------------------------------------------------------------- QA (MOTION-SYSTEM.md 5.5)
def texts(st):
    s = st.S; h = s.get('hud') or {}
    return [('line', l) for l in st.lines] + [('hud', h.get('label', '')), ('hud', (h.get('second') or {}).get('label', '')), ('question', s.get('question', '')),
                                             ('ig_caption', s.get('ig_caption', '')), ('cover', (s.get('cover') or {}).get('text', ''))]


def qa(st, od=None):
    """[(n, check, status, note)]; od None = plan (no render checks)"""
    s, res = st.S, []
    def add(n, name, ok, note, warn=False): res.append((n, name, 'PASS' if ok else ('WARN' if warn else 'FAIL'), note))
    miss = [d['id'] for d in st.scenes if not d.get('src') or not os.path.exists(st.path(d['src']))]
    add(1, 'scene media', not miss, f'missing: {", ".join(miss)}' if miss else f'{len(st.scenes)} scenes', warn=od is None)
    if st.est: add(2, 'vo words', False, 'no vo/words yet: times estimated at 165 wpm', warn=od is None)
    else: add(2, 'vo words', st.match >= 0.9, f'{st.match:.0%} of the script matched by whisper', warn=st.match >= 0.75)
    add(3, 'duration 15-90 s', 15 <= st.END <= 90, f'{st.END:.1f} s')
    fw = st.words[0][0][1]; add(4, 'first word <= 0.35 s', fw <= 0.35, f'{fw:.2f} s')
    he = voiced_end(st, *st.words[0][-1][1:]); add(5, 'hook done <= 2.2 s', he <= 2.2, f'line 0 voice ends {he:.2f} s, {len(st.lines[0].split())} words', warn=he <= 3.0)
    ln = [(d['f1'] - d['f0']) / FPS for d in st.scenes]
    add(6, 'scene pace', max(ln) <= 5.0 and min(ln) >= 0.5 and sum(ln) / len(ln) <= 3.0, f'mean {sum(ln) / len(ln):.2f} s, max {max(ln):.2f} s, min {min(ln):.2f} s',
        warn=max(ln) <= 6.0 and min(ln) >= 0.4)
    bad = [' '.join(w) for a, b, w in st.caps if len(w) > CAP['words'] or len(' '.join(w)) > CAP['chars']]
    short = [' '.join(w) for a, b, w in st.caps if b - a < 0.25]
    add(7, 'captions', not bad and not short, (f'too long: {bad} ' if bad else '') + (f'under 0.25 s: {short}' if short else f'{len(st.caps)} chunks'), warn=not bad)
    hit = set()
    for f in sorted({0, st.N - 1} | {round(a * FPS) for a, _, _ in st.caps} | {round(st.q_t * FPS) + 20 if st.q_t else 0} | {round(a * FPS) + 3 for _, sp, _, _ in st.hud for a, _ in sp}):
        for kind, x0, y0, x1, y1 in st.overlay(min(f, st.N - 1))[1]:
            for zx0, zy0, zx1, zy1 in ZONES:
                if x0 < zx1 and x1 > zx0 and y0 < zy1 and y1 > zy0: hit.add(f'{kind} f{f}')
    add(8, 'text in safe zones', not hit, ', '.join(sorted(hit)[:6]) if hit else 'clear of IG UI and the action column')
    cta = [f'{k}: {re.search(CTA_RE, v, re.I)[0]}' for k, v in texts(st) if re.search(CTA_RE, v, re.I)] + [f'{k}: price' for k, v in texts(st) if re.search(PRICE_RE, v, re.I)]
    add(9, 'no CTA, app or price', not cta, '; '.join(cta) or 'story only')
    gaps = [(round(b[1] - a[2], 2), a[0]) for a, b in zip([w for r in st.words for w in r], [w for r in st.words for w in r][1:]) if b[1] - a[2] > 1.2]
    add(10, 'no dead air > 1.2 s', not gaps, f'{gaps}' if gaps else 'ok', warn=True)
    cap = (s.get('ig_caption') or '').strip(); q = s.get('question', '')
    add(11, 'ig caption ends on question', bool(cap) and norm(cap.splitlines()[-1]) .startswith(norm(q)[:20]) if q else bool(cap), f'last line: {cap.splitlines()[-1] if cap else "(none)"}', warn=True)
    if od:
        mp4 = os.path.join(od, s['stem'] + '.mp4'); snd = os.path.join(od, s['stem'] + '.sound.json')
        if not os.path.exists(mp4): add(12, 'render', False, f'{mp4} missing'); return res
        pr = json.loads(subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-count_frames', '-show_entries', 'stream=width,height,r_frame_rate,nb_read_frames', '-of', 'json', mp4],
                                       capture_output=True, text=True).stdout)['streams'][0]
        ok = (pr['width'], pr['height'], pr['r_frame_rate']) == (W, H, f'{FPS}/1') and abs(int(pr['nb_read_frames']) - st.N) <= 1
        add(12, 'render format', ok, f'{pr["width"]}x{pr["height"]} {pr["r_frame_rate"]} {pr["nb_read_frames"]} f (want {st.N})')
        I, TP = S.measure(mp4); add(13, 'loudness', abs(I - LUFS) <= LUFS_TOL and TP <= TP_MAX, f'{I:.1f} LUFS, {TP:.1f} dBTP')
        r = json.load(open(snd)) if os.path.exists(snd) else {}; vm = r.get('vo_over_music_db')
        add(14, f'VO over music >= {VO_OVER_MUSIC:g} dB', vm is None or vm >= VO_OVER_MUSIC, 'no music' if vm is None else f'{vm} dB')
    return res


def whisper(audio, out=None):
    """word timings of audio with whisper.cpp (WHISPER_CLI, WHISPER_MODEL): writes and returns <audio stem>.words.json ([[word, a, b]])"""
    cli, model = os.environ.get('WHISPER_CLI', 'whisper-cli'), os.environ.get('WHISPER_MODEL')
    if not model: raise FileNotFoundError('set WHISPER_MODEL to a ggml model (e.g. ggml-small.en.bin)')
    base = os.path.splitext(audio)[0]; wav = base + '.16k.wav'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', audio, '-ar', '16000', '-ac', '1', wav], check=True)
    subprocess.run([cli, '-m', model, '-f', wav, '-ojf', '-of', base + '.whisper', '-ml', '1', '-sow'], check=True, capture_output=True)
    words = heard_words(base + '.whisper.json'); os.remove(wav)
    out = out or os.path.join(os.path.dirname(audio), 'words.json'); json.dump([[w, a, b] for w, a, b in words], open(out, 'w')); return out


# ---------------------------------------------------------------- export-edit
def export_edit(st, od, ed):
    """V1 one plate per scene (move baked), V2 the overlay (ProRes 4444 alpha), A1 music, A2 sfx, A3 voice, at the kit
    balance with one trim; timeline.otio/.fcpxml and the ffmpeg rebuild check (edit.check's PSNR/SNR against the render)"""
    from . import edit as E
    md = os.path.join(ed, 'media'); os.makedirs(md, exist_ok=True); stem = st.S['stem']; v1 = []
    for i, d in enumerate(st.scenes):
        rel = f'media/{i + 1:02d}-{d["id"]}.mp4'; enc = E.Enc(os.path.join(ed, rel), False)
        for f in range(d['f0'], d['f1']): enc.put(st.plate(f))
        enc.close(); n = d['f1'] - d['f0']; v1.append((d['f0'], 0, n, rel, n))
    st.close(); enc = E.Enc(os.path.join(md, 'overlay.mov'), True)
    for f in range(st.N): enc.put(st.overlay(f)[0])
    enc.close()
    y, stems, _ = st.mix(); k = 0.89 / (np.abs(y).max() + 1e-9); at = []
    for tr, name, x in (('A1 music', 'music', stems['music']), ('A2 sfx', 'sfx', stems['sfx']), ('A3 voice', 'voice', stems['voice'])):
        if not np.abs(x).any(): continue
        x = np.asarray(x); x = x if x.ndim == 2 else np.stack([x, x], 1); S.write_wav(os.path.join(md, name + '.wav'), x * k); at.append((tr, [(0, len(x), f'media/{name}.wav')]))
    vt = [('V1 plates', v1), ('V2 text', [(0, 0, st.N, 'media/overlay.mov', st.N)])]
    json.dump(E.otio(stem, st.N, vt, at), open(os.path.join(ed, 'timeline.otio'), 'w'), indent=1)
    open(os.path.join(ed, 'timeline.fcpxml'), 'w').write(E.fcpxml(stem, st.N, vt, at))
    import tempfile
    with tempfile.TemporaryDirectory() as td:
        ck = E.compare(os.path.join(od, stem + '.mp4'), E.rebuild(ed, os.path.join(td, 'rebuilt.mov')), y * k)
    ck['trim_db'] = round(20 * math.log10(k), 2); json.dump(ck, open(os.path.join(ed, 'check.json'), 'w'), indent=1)
    return vt, at, ck


# ---------------------------------------------------------------- CLI
def cmd(a):
    """plan | stills | sheet | render | cover | qa | export-edit for a story spec"""
    from . import qa as QQ
    p = os.path.join(a.spec, 'reel.json') if os.path.isdir(a.spec) else a.spec
    st = Story(json.load(open(p)), os.path.dirname(os.path.abspath(p)), a.work)
    od = a.out or os.path.join(st.work, 'out'); os.makedirs(od, exist_ok=True); stem = st.S['stem']
    rep = lambda res: [print(f'{s:4} {n:2} {k:30} {t}') for n, k, s, t in res] and (1 if any(s == 'FAIL' for _, _, s, _ in res) else 0)
    if a.cmd == 'plan':
        print(f'{stem}: {st.END:.2f} s, {st.N} f{" (words ESTIMATED: no vo/words yet)" if st.est else f", whisper match {st.match:.0%}"}')
        for li, row in enumerate(st.words): print(f'  l{li} {row[0][1]:6.2f}-{row[-1][2]:6.2f}  {st.lines[li]}')
        for d in st.scenes: print(f'  scene {d["id"]:5} {d["f0"] / FPS:6.2f}-{d["f1"] / FPS:6.2f} ({(d["f1"] - d["f0"]) / FPS:.2f} s) {d.get("move", "still"):6} {d.get("src") or "(no src)"}')
        sys.exit(rep(qa(st)))
    if a.cmd == 'stills':
        fr = [round(st.t(x) * FPS) if not re.fullmatch(r'f\d+', x) else int(x[1:]) for x in a.frames.split(',')]
        for x in st.stills(fr, os.path.join(od, stem)): print(x)
    elif a.cmd == 'sheet': print(st.sheet(os.path.join(od, stem + '-sheet.png')))
    elif a.cmd == 'render':
        r = st.render(od); print(f'{r["file"]}: {r["lufs"]:.1f} LUFS, true peak {r["true_peak"]:.1f} dBTP, VO over music {r["vo_over_music_db"]} dB')
    elif a.cmd == 'cover': print(st.cover(od))
    elif a.cmd == 'qa':
        res = qa(st, od); QQ.write(res, od, stem); code = rep(res); print(os.path.join(od, 'qa.md')); sys.exit(code)
    elif a.cmd == 'export-edit':
        ed = os.path.join(st.work, 'edit'); vt, at, ck = export_edit(st, od, ed)
        for n, c in vt + at: print(f'  {n}: {len(c)} clip(s)')
        print(f'{ed}: rebuild PSNR {ck["psnr_avg"]:.1f} dB (worst f{ck["psnr_min_frame"]} {ck["psnr_min"]:.1f}), audio SNR {ck["audio_snr_db"]} dB, trim {ck["trim_db"]:+.1f} dB')
