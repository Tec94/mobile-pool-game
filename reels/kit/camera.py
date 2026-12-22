"""The virtual camera (MOTION-SYSTEM.md P1-P5, P12, 1.5): framing, creep, whip, follow, pull-out, gulp, dive, blur
sampling and the world masks. Camera c = (s, cx, cy): world (cx, cy) shows at screen (540, 960)."""
import math
import numpy as np
from .motion import spring, bump, E_INOUT, clamp01
from .tokens import (W, H, FPS, BOX, BOX_C, WIDE, S_CAM, GULP_AMOUNT, DIVE_LEN, DIVE_SCALE, SHUTTER, BLUR_MIN_PX,
                     BLUR_MIN_DS, BLUR_CAP, SCALE_MAX, SCALE_MAX_HIRES, MASK_X, MASK_Y, MASK_YB, MASK_RAMP, CLEAN_RAMP, CAREER_BAR_END, SLAM_DROP, HIRES_W, CREEP_PLAYED)

WIDE_C = np.array(WIDE, float)


def to_screen(c, p):
    s, cx, cy = c; return (s * (p[0] - cx) + W / 2, s * (p[1] - cy) + H / 2)


def affine(c, sc=1.0):
    """2x3 matrix: take px (world px x sc) -> screen px"""
    s, cx, cy = c; k = s / sc
    return np.array([[k, 0, W / 2 - s * cx], [0, k, H / 2 - s * cy]], np.float32)


def in_box(c, p, box=BOX):
    x, y = to_screen(c, p); return box[0] <= x <= box[2] and box[1] <= y <= box[3]


def follows(d):
    """a shot's follow moves: "follow" is one {at, pts, ...} or a list of them (a second one can track the cue ball on after the pot)"""
    fo = d.get('follow'); return fo if isinstance(fo, list) else [fo] if fo else []


def band_ok(c):
    """slab-band rule: the table's top edge (world y 168) shows at or below y 548, or the felt top (252) at or above 290"""
    s, cx, cy = c
    return s * (168 - cy) + H / 2 >= 548 - 1e-6 or s * (252 - cy) + H / 2 <= 290 + 1e-6


def framing(pts, smin=1.12, smax=1.42, pad=70, hires=True, shift=(0, 0), name='shot'):
    """P1: scale and centre so every point sits inside BOX under the slab; raises naming the shot when it cannot"""
    smax = min(smax, SCALE_MAX_HIRES if hires else SCALE_MAX); smin = min(smin, smax)
    xs, ys = [p[0] for p in pts], [p[1] for p in pts]
    bw, bh = max(xs) - min(xs) + 2 * pad, max(ys) - min(ys) + 2 * pad
    mx, my = (max(xs) + min(xs)) / 2 + shift[0], (max(ys) + min(ys)) / 2 + shift[1]
    s = max(smin, min(smax, (BOX[2] - BOX[0]) / bw, (BOX[3] - BOX[1]) / bh))
    while True:
        c = np.array([s, mx - (BOX_C[0] - W / 2) / s, my - (BOX_C[1] - H / 2) / s])
        if not band_ok(c):
            a = 168 - (548 - H / 2) / s; b = 252 - (290 - H / 2) / s
            c[2] = a if abs(a - c[2]) <= abs(b - c[2]) else b
        if all(in_box(c, p) for p in pts) and band_ok(c): return c
        if s <= smin + 1e-9: raise ValueError(f'{name}: no framing keeps its points inside BOX with the slab band clear')
        s = max(smin, round(s - 0.02, 4))


def mask_alpha(c):
    """world masks (HUD, aim slider, power bar) strength: 0 at s <= 1, full at s >= 1.08; on through the dive"""
    return clamp01((c[0] - 1.0) / 0.08)


MATCH_HOLES = (818.9338, 69.0846, 234.1393, 1613.6309)   # pocket 4 x, pocket 5 x, pocket 1 y, pocket 0 y of the match capture MASK_* were set on


def mask_of(tk=None):
    """(x, top, bottom) world edges of the masks around a take's table: MASK_* on the match layout; a career capture
    draws a smaller, lower table under an extra "Made" bar, so the edges follow its pockets"""
    if tk is None: return MASK_X, MASK_Y, MASK_YB
    x4, x5, y1, y0 = MATCH_HOLES; q = (tk.hole(4)[0] - tk.hole(5)[0]) / (x4 - x5)
    return tk.hole(4)[0] + (MASK_X - x4) * q, tk.hole(1)[1] - (y1 - MASK_Y) * q, tk.hole(0)[1] + (MASK_YB - y0) * q


def mask_left(tk=None):
    """world x of a "clean" reel's left mask: the right mask mirrored about the table's centre"""
    return (tk.hole(4)[0] + tk.hole(5)[0] if tk else MATCH_HOLES[0] + MATCH_HOLES[1]) - mask_of(tk)[0]


def mask_rows_cols(c, tk=None, clean=False):
    """(alpha per screen row, alpha per screen column) of the Ground masks above, below and right of the take's table
    (world y < 167, y > 1690, x > 862 on the match layout); clean: left of it too, on a tighter ramp"""
    mx, my, mb = mask_of(tk); x1, y1 = to_screen(c, (mx, my)); y2 = to_screen(c, (mx, mb))[1]; ys = np.arange(H)
    r = CLEAN_RAMP if clean else MASK_RAMP; xs = np.arange(W); cols = np.clip((xs - x1) / r, 0, 1); rt = r
    if tk is not None:                              # a career take's "Made" bar ends just above the rail: the top ramp fits that gap, or the bar's edge shows through it
        q = (tk.hole(4)[0] - tk.hole(5)[0]) / (MATCH_HOLES[0] - MATCH_HOLES[1])
        if abs(q - 1) > 0.01: rt = min(r, max(1.0, (my - (tk.hole(1)[1] - CAREER_BAR_END * q)) * c[0]))
    if clean: cols = np.maximum(cols, np.clip((to_screen(c, (mask_left(tk), my))[0] - xs) / r, 0, 1))
    return np.maximum(np.clip((y1 - ys) / rt, 0, 1), np.clip((ys - y2) / r, 0, 1)), cols


class Camera:
    """built from the timeline: shot framings, whips (cut - 3), beat-cut jumps, follows, pull-outs, creeps, gulps, dive"""
    def __init__(self, tl):
        self.tl = tl; sp = tl.spec; self.moves = []; self.creeps = []; self.gulps = []; self.dive = None
        cl = sp.get('clean'); self.clean = float(round(tl.frame(cl if isinstance(cl, str) else sp['slab'][0]['at']))) if cl else None   # "clean": only the table shows once the slab has landed, or from a given time
        self.frames = []; hook = sp.get('hook') or {}; self.cuts = [float(s.start) for s in tl.shots[1:]]
        for k, s in enumerate(tl.shots):
            self.frames.append(self.shot_frame(k))      # after the earlier shots' moves: a "same" framing reads them
            if k == 0:
                self.c0 = self.frames[0].copy()
                if hook.get('open') == 'close_pull':     # 5.4: f0 framed on the decisive balls, then a spring out to the shot's framing
                    pl = hook.get('pull') or {}          # optional f0 framing (pts, smin, smax, pad, shift), like a shot's "frame"
                    pts = [q for p in pl.get('pts', []) for q in tl.pts(p, 0)] or self.default_pts(0)
                    self.c0 = framing(pts, pl.get('smin', 1.12), pl.get('smax', 1.42), pl.get('pad', 70), self.hires(0), pl.get('shift', (0, 0)), f'{s.id} close_pull')
                    self.moves.append((0.0, self.frames[0].copy(), 'spring', 'pull'))
            else: self.moves.append((float(s.start - 3), self.frames[k], 'spring', tl.shots[k - 1].type) if tl.shots[k - 1].type in ('whip', 'match')
                                    else (float(s.start), self.frames[k], 'jump', 'beat'))
            d = s.d
            for fo in follows(d):
                pts = [q for p in fo['pts'] for q in tl.pts(p, k)] if fo.get('pts') else self.default_pts(k)
                self.moves.append((tl.frame(fo.get('at', 'strike+3f'), k), framing(pts, fo.get('smin', 1.12), fo.get('smax', 1.42), hires=self.hires(k), shift=fo.get('shift', (0, 0)), name=f'{s.id} follow'), 'spring', 'follow'))
            if d.get('pull_out'): self.moves.append((tl.frame(d['pull_out'], k), WIDE_C.copy(), 'spring', 'pull_out'))
            for cr in (d.get('creep') if isinstance(d.get('creep'), list) else [d['creep']] if d.get('creep') else []):
                cr = cr if isinstance(cr, dict) else {'amount': cr}     # a number: strike to the sync event; a dict may set "from" and "to"
                a = tl.frame(cr.get('from', 'strike'), k); b = tl.frame(cr.get('to', d['sync'][0]), k)
                if b <= a: raise ValueError(f'{s.id}: creep ends at f{b:.0f}, not after its start f{a:.0f}')
                self.creeps.append((a, b, float(cr['amount'])))
            if d['cut']['type'] == 'end' and d['cut'].get('dive'):
                dv = d['cut']['dive']; pk = dv['pocket'] if 'pocket' in dv else s.ev_pocket(dv['ev'])
                self.dive = (float(tl.END - DIVE_LEN), s.take.hole(pk))
            self.moves.sort(key=lambda m: m[0])
        for f, k, e in tl.pots():
            if f < tl.END: self.gulps.append((float(f), tl.shots[k].take.hole(e['pocket'])))
        if self.clean is not None: self.cuts += [P for P, _ in self.gulps]     # a gulp jumps on its pot frame: a blur sample from before it shows the table twice

    def mask(self, f, c):
        """the world masks' strength at reel frame f, camera c: by zoom, and in a "clean" reel full from the slab's landing"""
        return mask_alpha(c) if self.clean is None else max(mask_alpha(c), clamp01((f - self.clean) / (SLAM_DROP - 1)))      # a frame early: the landing frame's blur samples are full too

    def hires(self, k): return self.tl.shots[k].take.sc * W >= HIRES_W

    def shot_frame(self, k):
        s = self.tl.shots[k]; fr = s.d.get('frame', 'auto')
        if fr == 'wide': return WIDE_C.copy()
        if isinstance(fr, dict) and 'same' in fr:   # the outgoing camera at the cut (3.2: a beat cut keeps it identical)
            if k == 0 or self.tl.ids.get(fr['same']) != k - 1: raise ValueError(f'{s.id}: frame "same" names the shot before it')
            return self.path(s.start)
        if fr == 'auto': pts = self.default_pts(k); lim = {}
        else:                                       # explicit pts, or "add": extra pts on top of the default ones
            pts = [q for p in fr.get('pts', []) for q in self.tl.pts(p, k)] or self.default_pts(k); lim = fr
            pts += [q for p in fr.get('add', []) for q in self.tl.pts(p, k)]
        return framing(pts, lim.get('smin', 1.12), lim.get('smax', 1.42), lim.get('pad', 70), self.hires(k), lim.get('shift', (0, 0)), s.id)

    def default_pts(self, k):
        """cue ball start, object ball, target pocket, cue-ball rest; the pot is the sync event, else the first pot after it"""
        s = self.tl.shots[k]; tk = s.take; m = s.d['sync'][0].split(':'); kind = m[0].split('+')[0].split('-')[0]
        pts = [tk.ball_at('0', 0)]
        if kind == 'pocket': e = tk.ev('pocket', m[1].split('+')[0].split('-')[0].split('#')[0] if len(m) > 1 else None)
        else: e = next((x for x in tk.events if x['t'] == 'pocket' and x.get('a') and x['f'] >= s.ev_f(s.d['sync'][0])), None)
        if e: pts += [tk.ball_at(str(e['a']), 0), tk.hole(e['pocket'])]
        if tk.paths is not None: pts.append(tk.ball_at('0', tk.rest))
        return pts

    def path(self, f):
        """(s, cx, cy) from the moves alone (no creep, gulp or dive)"""
        c = self.c0.copy()
        for start, tgt, how, _ in self.moves:
            if f < start: break
            c = tgt.copy() if how == 'jump' else c + (tgt - c) * spring((f - start) / FPS, *S_CAM)
        return c

    def base(self, f):
        """(s, cx, cy) before gulps and the dive; f may be fractional (blur sub-frames)"""
        c = self.path(f)
        for a, b, amt in self.creeps:
            if f >= a: c[0] *= 1 + amt * clamp01((f - a) / (b - a)) * (1 - spring((f - b) / FPS, *S_CAM))
        return c

    def __call__(self, f):
        c = self.base(f)
        for P, p in self.gulps:
            g = GULP_AMOUNT * bump((f - P + 1) / FPS) if f >= P else 0.0
            if abs(g) > 1e-5: c = about(c, p, c[0] * (1 + g))
        if self.dive and f >= self.dive[0]:
            start, p = self.dive; u = E_INOUT(clamp01((f - start) / DIVE_LEN)); s0 = c[0]
            o0 = np.array(to_screen(c, p)); s = s0 * (DIVE_SCALE / s0) ** u
            o = o0 + (np.array([W / 2, H / 2]) - o0) * u
            c = np.array([s, p[0] - (o[0] - W / 2) / s, p[1] - (o[1] - H / 2) / s])
        return c

    def in_dive(self, f): return bool(self.dive) and f >= self.dive[0]

    def travel(self, f):
        """(screen px per frame of the frame centre, relative scale change per frame)"""
        a, b, c = self(f - 0.5), self(f + 0.5), self(f); w = (c[1], c[2])
        return math.dist(to_screen(a, w), to_screen(b, w)), abs(b[0] - a[0]) / c[0]

    def samples(self, f):
        """blur sub-frame offsets (frames) per 1.5: one sample when still; dive 11 then 33"""
        sp, ds = self.travel(f); px = max(sp, ds * math.hypot(W, H) / 2)
        if self.in_dive(f): n = 11 if f < self.dive[0] + 2 else 33
        elif sp < BLUR_MIN_PX and ds < BLUR_MIN_DS: return [0.0]
        else: n = min(11, max(3, math.ceil(min(BLUR_CAP, SHUTTER * px) / 6))) | 1
        shutter = SHUTTER if SHUTTER * px <= BLUR_CAP else BLUR_CAP / px
        offs = [(j - (n - 1) / 2) / n * shutter for j in range(n)] if n > 1 else [0.0]
        # a cut resets the camera: a sub-frame from the other side of a cut is a double exposure (Pilot 1 d2, f252)
        return [o for o in offs if all((f < c) == (f + o < c) for c in self.cuts)] or [0.0]


def about(c, p, s2):
    """camera c rescaled to s2 about world point p (p keeps its screen position)"""
    o = to_screen(c, p); return np.array([s2, p[0] - (o[0] - W / 2) / s2, p[1] - (o[1] - H / 2) / s2])
