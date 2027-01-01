"""A reel from its spec: frame(f) in the 2.0 layer order, encode, stills, contact sheet, timeline and manifest."""
import json, math, os, subprocess
from concurrent.futures import ProcessPoolExecutor
import numpy as np
import cv2
from PIL import Image, ImageDraw
from . import draw as D
from .camera import Camera, affine, to_screen, mask_rows_cols, WIDE_C
from .motion import clamp01, spring
from .take import Take, Reader
from .timeline import Timeline
from .tokens import W, H, FPS, GROUND, BLUE, CHALK, ZONES, DIVE_DISC, DIVE_LERP, POCKET_BLACK, FELT, BALL_R, END_REST, KIT, S_POP

REPO = os.path.dirname(os.path.dirname(KIT))
SPEC_KEYS = {'kit', 'stem', 'template', 'series', 'episode', 'app_commit', 'takes', 'music', 'hook', 'shots', 'slab', 'marks',
             'caps', 'vo', 'sfx', 'end', 'close', 'clean', 'cover', 'vo_stub', 'vo_level', 'params', 'notes', 'sfx_word_db', 'room_db'}
SHOT_KEYS = {'id', 'take', 'sync', 'frame', 'cut', 'ramp', 'hit_stop', 'freeze', 'follow', 'pull_out', 'creep', 'trail', 'rate', 'answer', 'ring_in', 'mute'}
FELT_MID = ((FELT[0] + FELT[2]) / 2, (FELT[1] + FELT[3]) / 2)
LAYERS = ('plate', 'chalk', 'dive', 'hook', 'caps', 'slab', 'fade')   # 2.0 order, bottom up; 'end' is the end card


def load_spec(path):
    """(full spec, spec dir): a template spec ("params") is expanded by its template"""
    from .templates import expand
    p = os.path.join(path, 'reel.json') if os.path.isdir(path) else path
    return expand(json.load(open(p))), os.path.dirname(os.path.abspath(p))


class Reel:
    def __init__(self, spec, base='.', work=None):
        self.S, self.base = spec, base
        bad = set(spec) - SPEC_KEYS
        if bad: raise ValueError(f'unknown spec keys {sorted(bad)}')
        for d in spec['shots']:
            if set(d) - SHOT_KEYS: raise ValueError(f'shot {d.get("id")}: unknown keys {sorted(set(d) - SHOT_KEYS)}')
        self.work = work or os.path.join(REPO, 'reels', 'work', spec['stem'])
        self.takes = {k: Take(os.path.join(self.work, v), k) for k, v in spec['takes'].items()}
        self.tl = tl = Timeline(spec, self.takes); self.cam = Camera(tl); self.END, self.N = tl.END, tl.N
        series = spec.get('series'); ep = spec.get('episode', 0)
        self.slab = D.Slab([(round(tl.frame(e['at'])), e['in'], D.Face(e['face'], series, ep) if e.get('face') else None) for e in spec.get('slab', [])])
        self.hook = spec.get('hook')
        self.hook_exit = (round(tl.frame(self.hook['exit'])) if 'exit' in self.hook else self.slab.t0()) if self.hook else None   # optional hook "exit": leave before the slab lands
        self.marks = D.Marks([self.mark(m) for m in spec.get('marks', [])])
        self.caps = [dict(t0=round(tl.frame(c[0])), t1=round(tl.frame(c[1])), parts=c[2], at=tuple((c[3] if len(c) > 3 else {}).get('at', (516, 1056))),
                          tick=bool((c[3] if len(c) > 3 else {}).get('tick')), size=(c[3] if len(c) > 3 else {}).get('size', 63)) for c in spec.get('caps', [])]
        self.end_on = spec.get('end', {}) is not None             # "end": null: no end card, no close thud, silence or logo
        self.end_lines = tuple((spec.get('end') or {}).get('lines', ['Play free: runout.win/play', 'Also on the App Store'])) if self.end_on else ()
        c = spec.get('close'); self._held = None
        if c is not None:                                   # the close card: after END the last frame holds dur s under text lines
            if self.end_on: raise ValueError('close: set "end": null (the close card replaces the end card)')
            if not {'lines', 'dur'} <= set(c) <= {'lines', 'dur', 'cy', 'size'}: raise ValueError('close: {lines, dur} required, cy and size optional')
        self.cl = c and {**D.CLOSE, **c}
        if not self.end_on: self.N = self.END + (round(c['dur'] * FPS) if c else 0)
        self.readers = {}

    # ------------------------------------------------------------ spec -> drawable
    def mark(self, m):
        tl = self.tl; m = dict(m)
        m['t0'] = round(tl.frame(m.get('t0', 'f0'))); m['t1'] = round(tl.frame(m['t1'])) if 't1' in m else self.END
        k = tl.ids[m['shot']] if 'shot' in m else tl.shot_at(m['t0'])
        ty = m['type']; isb = lambda p: isinstance(p, dict) and 'ball' in p
        if ty in ('line', 'answer'):
            m['isball'] = [isb(p) for p in m['pts']]; m['pts'] = [tl.pt(p, k) for p in m['pts']]
            m['len'] = sum(math.dist(a, b) for a, b in zip(m['pts'], m['pts'][1:]))
        elif ty == 'blocked':
            a, tgt, blk = tl.pt(m['from'], k), tl.pt(m['to'], k), tl.pt(m['blocker'], k)
            l = math.dist(a, tgt); u = ((tgt[0] - a[0]) / l, (tgt[1] - a[1]) / l)
            along = (blk[0] - a[0]) * u[0] + (blk[1] - a[1]) * u[1] + BALL_R + 8 + 10.5
            m['pts'] = [a, (a[0] + u[0] * along, a[1] + u[1] * along)]; m['isball'] = [isb(m['from']), False]; m['blk'] = blk
        elif ty == 'letter' and 'pocket' in m and 'at' not in m:
            p = tl.takes[tl.shots[k].d['take']].hole(m['pocket']); v = (FELT_MID[0] - p[0], FELT_MID[1] - p[1]); l = math.hypot(*v)
            m['xy'] = (p[0] + v[0] / l * 130, p[1] + v[1] / l * 130)
        elif ty in ('letter', 'text', 'ring', 'zone', 'spot', 'spin'):
            m['xy'] = tl.pt(m['at'], k)
            if isinstance(m['at'], dict) and m['at'].get('follow'): m['track'] = (k, m['at']['ball'])   # {"ball": id, "follow": true}: the mark moves with the ball
        elif ty != 'strike': raise ValueError(f'mark type {ty}')
        for key in ('answer_at', 'dim_at', 'trap_at'):
            if key in m: m[key] = round(tl.frame(m[key]))
        return m

    # ------------------------------------------------------------ picture
    def reader(self, k):
        name = self.tl.shots[k].d['take']
        if name not in self.readers: self.readers[name] = Reader(self.takes[name])
        return self.readers[name]

    def balls(self, f):
        k, tf = self.tl.take_at(f); return list(self.tl.shots[k].take.balls_at(tf).values())

    def footage(self, f, k=None):
        """the camera-applied, masked take frame at f; k = a shot to read outside its window (an edit handle: the
        take runs on, the camera holds the shot's first or last frame)"""
        if k is None: k, tf = self.tl.take_at(f); cf = f
        else: s = self.tl.shots[k]; tf = s.tf(f); cf = min(max(f, s.start), s.cut - 1)
        tk = self.tl.shots[k].take
        img = self.reader(k).get(math.floor(tf + 0.5)); acc = None; offs = self.cam.samples(cf)
        for o in offs:                                      # the masks go on each blur sample: a mask on the blended frame lets the HUD smear in (dive)
            c = self.cam(cf + o); o_ = cv2.warpAffine(img, affine(c, tk.sc), (W, H), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_CONSTANT, borderValue=GROUND).astype(np.float32)
            a = self.cam.mask(cf + o, c)
            if a > 0: rows, cols = mask_rows_cols(c, tk, self.cam.clean is not None); g = np.maximum(rows[:, None], cols[None, :])[..., None] * a; o_ = o_ * (1 - g) + np.array(GROUND, np.float32) * g
            acc = o_ if acc is None else acc + o_
        return acc / len(offs)

    def frame(self, f, screen=True, layer=None, bg=0.0):
        """the reel frame f (float RGB); screen=False leaves out the hook, captions and slab (the cover's footage).
        layer = one of LAYERS or 'end': only that layer, drawn over a flat bg (the edit export's overlay layers)"""
        on = lambda n: layer in (None, n)
        if f >= self.END:
            if not on('end'): return np.full((H, W, 3), bg, np.float32)
            return self.closing(f) if self.cl else D.end_card(f, self.END, self.end_lines)
        c = self.cam(f); out = self.footage(f) if on('plate') else np.full((H, W, 3), bg, np.float32)
        if on('chalk'):
            balls = self.balls(f); k = self.tl.shot_at(f)
            tr = self.tl.shots[k].d.get('trail')
            if tr: D.trail(out, self.tl.shots[k].take, self.tl, k, tr, f, c, balls)
            for m in self.marks.m:
                if 'track' in m and m['t0'] <= f < m['t1']: s = self.tl.shots[m['track'][0]]; m['xy'] = s.take.ball_at(m['track'][1], s.tf(f))
            self.marks.draw(out, f, c, balls)
            for P, kk, e in self.tl.pots():
                D.pocket_ring(out, c, self.tl.shots[kk].take.hole(e['pocket']), f, round(P), BLUE if self.tl.shots[kk].d.get('answer') else CHALK,
                              self.tl.shots[kk].d.get('ring_in', 0))   # ring_in: px inside P5, keeps a side-pocket ring's codec halo off the mask
        if on('dive') and self.cam.dive and f >= self.cam.dive[0] + 1:
            o = to_screen(c, self.cam.dive[1]); r = DIVE_DISC * c[0] * clamp01((f - self.cam.dive[0] - 1) / 3)
            m = np.zeros((H, W), np.float32); cv2.circle(m, (int(o[0]), int(o[1])), int(min(r, 4000)), 1.0, -1, cv2.LINE_AA)
            out = out * (1 - m[..., None]) + np.array(POCKET_BLACK, np.float32) * m[..., None]
        j = round(self.slab.jolt(f))
        if j:                                               # the slam jolt moves layers 2-6 as one: masks and chalk stay on the footage
            sh = np.empty_like(out); sh[:] = GROUND if on('plate') else bg
            if j > 0: sh[j:] = out[:-j]
            else: sh[:j] = out[-j:]
            out = sh
        if screen:
            if self.hook and on('hook'): D.draw_hook(out, self.hook, f, self.hook_exit)
            if on('caps'):
                for cap in self.caps: D.draw_cap(out, cap, f)
            if on('slab'): self.slab.draw(out, f)
        if self.cam.dive and f >= self.END - DIVE_LERP and on('fade'):
            u = (f - (self.END - DIVE_LERP) + 1) / DIVE_LERP; out = out * (1 - u) + np.array(GROUND, np.float32) * u
        return out

    def closing(self, f):
        """the close card (story's close card): the last frame holds, its hook, captions and slab fade out as it dims to the
        question card's level (0.25 s from END), and the lines S-pop in; one message on screen, no text on text"""
        if self._held is None: self._held = (self.frame(self.END - 1), self.frame(self.END - 1, screen=False))
        k = (f - self.END + 1) / FPS; a = clamp01(k / 0.25); full, clean = self._held     # + 1: the first close frame already moves
        out = (full + (clean - full) * a) * (1 - self.cl['dim'] * a); o = self.close_card(k)[0]; al = o[..., 3:] / 255
        return out * (1 - al) + o[..., :3] * al

    def close_card(self, k):
        """the close card's text layer (straight RGBA) at S-pop time k s, and its row boxes [(kind, x0, y0, x1, y1)]"""
        im = Image.new('RGBA', (W, H), (0, 0, 0, 0)); boxes = []
        D.text_card(ImageDraw.Draw(im), [l.split() for l in self.cl['lines']], spring(k, *S_POP), boxes, 'close', self.cl['cy'], self.cl['size'])
        return np.asarray(im, np.float32), boxes

    def close(self):
        for r in self.readers.values(): r.close()
        self.readers = {}

    # ------------------------------------------------------------ records
    def timeline_json(self):
        tl = self.tl; m = self.S.get('music') or {}
        return dict(stem=self.S['stem'], N=self.N, END=self.END, bpm=tl.bpm, music_in=m.get('in'),
                    shots=[dict(id=s.id, take=s.d['take'], off=s.off, start=s.start, cut=s.cut, type=s.type, rate=s.rate,
                                sync=[s.d['sync'][0], tl.frame(s.d['sync'][1])], strike=tl.frame('strike', k), hit_stop=s.held(),
                                rest=s.reel(s.take.rest) if s.take.paths is not None else None) for k, s in enumerate(tl.shots)],
                    events=[dict(f=f, shot=tl.shots[k].id, **{x: e[x] for x in ('t', 'a', 'b', 'v', 'pocket', 'k', 'take', 'gain') if x in e}) for f, k, e in tl.events()],
                    pots=[f for f, k, e in tl.pots()],
                    camera_moves=[dict(f=st, kind=kind, to=list(map(float, tgt))) for st, tgt, how, kind in self.cam.moves],
                    dive=self.cam.dive and dict(start=self.cam.dive[0], pocket=list(self.cam.dive[1])))

    def manifest(self):
        sz, floor, rows, boxes = D.hook_layout(self.hook) if self.hook else (None, None, [], [])
        return dict(
            camera=[list(map(float, self.cam(f))) for f in range(self.END)],
            hook=self.hook and dict(lines=self.hook['lines'], size=sz, floor=floor, boxes=boxes, alpha_f0=D.hook_alpha(0, self.hook_exit)[0], exit_at=self.hook_exit),
            slab=[dict(f=f, kind=kind, face=fc and dict(tag=fc.tag, h=fc.h, sub=fc.sub, kind=fc.kind, base=fc.boxes())) for f, kind, fc in self.slab.e],
            gulps=[P for P, _ in self.cam.gulps], rings=[round(P) for P, _, _ in self.tl.pots()],
            hit_stop=[f for s in self.tl.shots for f in s.held()],
            cuts=[dict(f=s.cut, type=s.type) for s in self.tl.shots],
            marks=[dict(type=m['type'], t0=m['t0'], t1=m['t1'], text=m.get('text'), size=m.get('size'),
                        xy=m.get('xy'), pts=m.get('pts')) for m in self.marks.m],
            caps=[dict(t0=c['t0'], t1=c['t1'], text=''.join(p[0] for p in c['parts']), at=c['at'], width=D.cap_width(c['parts'], c['size'])) for c in self.caps],
            end=dict(END=self.END, N=self.N, lines=list(self.end_lines), boxes=D.end_boxes(self.end_lines) if self.end_on else []))


def zones(a):
    a = a.copy()
    for (x0, y0, x1, y1) in ZONES: a[y0:y1, x0:x1] = a[y0:y1, x0:x1] * 0.55 + np.array([224, 72, 60], np.float32) * 0.45
    return a


def to8(a): return a.clip(0, 255).astype(np.uint8)


def encode(reel, path, frames=None):
    """libx264 crf 15, yuv420p, faststart; video only"""
    enc = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
                            '-c:v', 'libx264', '-preset', 'medium', '-crf', '15', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', path], stdin=subprocess.PIPE)
    try:
        for f in (frames if frames is not None else range(reel.N)): enc.stdin.write(to8(reel.frame(f)).tobytes())
    except BaseException:                                   # no partial file left behind
        enc.kill(); enc.wait(); reel.close()
        if os.path.exists(path): os.remove(path)
        raise
    enc.stdin.close(); enc.wait(); reel.close()
    if enc.returncode: raise RuntimeError('ffmpeg encode failed')


def encode_part(spec, work, path, lo, hi):
    s, base = load_spec(spec); encode(Reel(s, base, work), path, range(lo, hi))


def encode_jobs(spec, work, n, path, jobs):
    """encode() in `jobs` processes, one run of frames each, joined without a second encode"""
    cut = [n * k // jobs for k in range(jobs + 1)]; parts = [f'{path}.{k}.mp4' for k in range(jobs)]; lst = path + '.txt'
    try:
        with ProcessPoolExecutor(jobs) as ex: [f.result() for f in [ex.submit(encode_part, spec, work, p, cut[k], cut[k + 1]) for k, p in enumerate(parts)]]
        with open(lst, 'w') as f: f.writelines(f"file '{os.path.basename(p)}'\n" for p in parts)
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-i', lst, '-c', 'copy', '-movflags', '+faststart', path], check=True)
    finally:
        for p in parts + [lst]:
            if os.path.exists(p): os.remove(p)


def stills(reel, frames, out, with_zones=False):
    paths = []
    for f in frames:
        a = reel.frame(f); a = zones(a) if with_zones else a; p = f'{out}-f{f:03d}{"-z" if with_zones else ""}.png'
        Image.fromarray(to8(a)).save(p); paths.append(p)
    reel.close(); return paths


def sheet_frames(reel):
    """f0, each cut +-1, each pot, each flip + 4, END, END + 26"""
    fs = {0, reel.END, min(reel.N - 1, reel.END + END_REST)}
    for s in reel.tl.shots[:-1]: fs |= {s.cut - 1, s.cut, s.cut + 1}
    fs |= {round(f) for f, _, _ in reel.tl.pots()}
    fs |= {f + 4 for f, kind, _ in reel.slab.e if kind in ('flip', 'slam', 'swap')}
    return sorted(f for f in fs if 0 <= f < reel.N)


def sheet(reel, out, frames=None, cols=6):
    fs = frames or sheet_frames(reel); tiles = [(f, Image.fromarray(to8(reel.frame(f))).resize((270, 480), Image.LANCZOS)) for f in fs]; reel.close()
    rows = -(-len(tiles) // cols); sh = Image.new('RGB', (cols * 270, rows * 510), GROUND); d = ImageDraw.Draw(sh)
    for i, (f, t) in enumerate(tiles):
        sh.paste(t, ((i % cols) * 270, (i // cols) * 510)); d.text(((i % cols) * 270 + 8, (i // cols) * 510 + 484), f'f{f}', font=D.font('body', 20), fill=CHALK)
    sh.save(out); return out
