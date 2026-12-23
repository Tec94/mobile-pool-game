"""Everything drawn over the footage (MOTION-SYSTEM.md P6-P9, P13, 2.0): the slab (slam, flip, swap, out), felt chalk
(lines, rings, strikes, trails, text), hook chalk, captions, pocket rings, the end card, grain and fonts. Felt chalk is
world-anchored: it is drawn in screen space every frame through the camera, so strokes keep their screen width."""
import functools, math, os
import numpy as np
import cv2
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageChops
from .motion import spring, E_OUT, clamp01
from .tokens import (ASSETS, HOOK_AT, FONTS, W, H, FPS, GROUND, CHALK, BLUE, INK, CUE, RED, SERIES, BALL_COLOUR, SLAB, hexrgb,
                     S_POP, S_LAND, SLAM_JOLT, FLIP_HALF, HOOK_EXIT, HOOK_RISE, RING_LEN, STRIKE_LEN, STRUCK_DIM, STRUCK_OP,
                     CAP_IN, CAP_OUT, TRAIL_TAIL, TRAIL_HOLD, LINE_DRAW, ANSWER_DRAW, BLOCKED_DRAW, BALL_R,
                     END_REST, STAGGER_LETTERS, STAGGER_LINES, SLAM_DROP)
from .camera import to_screen

SS = 2                       # supersampling for shapes
COLOR = {'chalk': CHALK, 'blue': BLUE, 'red': RED, 'w': CHALK, 'b': BLUE}


@functools.lru_cache(None)
def font(kind, size): return ImageFont.truetype(os.path.join(ASSETS, 'fonts', FONTS[kind]), max(1, int(size)))
def lip_of(rgb, k=0.72): return tuple(round(c * k) for c in rgb)
def ink_on(rgb):
    r, g, b = (c / 255 for c in rgb); return INK if 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.40 else CHALK
def spaced(draw, xy, text, f, spacing, fill=255, anchor='ls'):
    x, y = xy
    for ch in text: draw.text((x, y), ch, font=f, fill=fill, anchor=anchor); x += f.getlength(ch) + spacing
def spaced_len(text, f, spacing): return sum(f.getlength(c) + spacing for c in text) - spacing
def line_box_baseline(top, lh, f): asc, desc = f.getmetrics(); return top + (lh - (asc + desc)) / 2 + asc


@functools.lru_cache(1)
def grain():
    """fractal-noise grain mask (brand kit: base frequency 0.53 /px at 1080, 1 octave), alpha 0..1"""
    rng = np.random.default_rng(4)
    n = Image.fromarray((rng.random((H // 2, W // 2)) * 255).astype(np.uint8)).resize((W, H), Image.BICUBIC)
    n = np.asarray(n.filter(ImageFilter.GaussianBlur(0.6)), np.float32) / 255.0
    n = 0.5 + (n - n.mean()) * (0.13 / n.std()); return np.clip(-2.2 * n + 1.9, 0, 1)


@functools.lru_cache(1)
def grain_thin():
    """grain for thin strokes: full-resolution noise at half the contrast"""
    rng = np.random.default_rng(5)
    n = np.asarray(Image.fromarray((rng.random((H, W)) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.5)), np.float32) / 255.0
    n = 0.5 + (n - n.mean()) * (0.13 / n.std()); return 1 - 0.5 * (1 - np.clip(-2.2 * n + 1.9, 0, 1))


def put(out, m, color=CHALK, alpha=1.0, thin=False, shadow=False, grain_on=True):
    """composite a chalk mask (float 0..1, screen size) onto out (float RGB); shadow = the 9 px 55% Ground stroke behind"""
    if alpha <= 0.004: return
    ys = np.flatnonzero(m.any(1))
    if not len(ys): return
    xs = np.flatnonzero(m[ys[0]:ys[-1] + 1].any(0)); p = 14 if shadow else 0   # work only where the mask is; 14 px: the shadow's dilate (9) and blur (4)
    box = np.s_[max(0, ys[0] - p):ys[-1] + p + 1, max(0, xs[0] - p):xs[-1] + p + 1]; out, m = out[box], m[box]
    if shadow:
        sh = cv2.dilate((m > 0.02).astype(np.uint8) * 255, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (19, 19))).astype(np.float32) / 255.0
        sh = cv2.GaussianBlur(sh, (0, 0), 1.0)[..., None] * 0.55 * alpha
        out *= 1 - sh; out += np.array(GROUND, np.float32) * sh
    if grain_on: m = m * (grain_thin() if thin else grain())[box]
    a = (m * alpha)[..., None]; out *= 1 - a; out += np.array(color, np.float32) * a


def blank(ss=SS): return Image.new('L', (W * ss, H * ss), 0)
def down(img, ss=SS):
    """a supersampled mask at screen size (float 0..1); only the drawn part is resized"""
    m = np.zeros((H, W), np.float32); b = img.getbbox()
    if b:
        x0, y0, x1, y1 = b[0] // ss, b[1] // ss, -(-b[2] // ss), -(-b[3] // ss)
        m[y0:y1, x0:x1] = np.asarray(img.crop((x0 * ss, y0 * ss, x1 * ss, y1 * ss)).resize((x1 - x0, y1 - y0), Image.BOX), np.float32) / 255.0
    return m


# ---------------------------------------------------------------- slab faces (P6, P7)
class Face:
    """a slab face: {"ball": n} (ball colour), or kind series | answer | trap | eight, with tag, h, sub, sub_style, dark, badge"""
    def __init__(self, d, series=None, ep=0):
        self.d = d; kind = d.get('kind', 'ball' if 'ball' in d else 'series'); self.kind = kind
        if kind == 'ball':
            n = int(d['ball']); self.fill = hexrgb(BALL_COLOUR[n]) if n != 8 else INK; self.disc = ('stripe' if n > 8 else 'solid', n)
            self.tag = d.get('tag', '')
        elif kind == 'series':
            n, name, fill, style = SERIES[series]; self.fill, self.tag, self.disc = hexrgb(fill), d.get('tag', f'{name} #{ep}'), (style, n)
        elif kind == 'answer': self.fill, self.tag, self.disc = CUE, d.get('tag', 'THE ANSWER'), ('cue', '')
        elif kind == 'trap': self.fill, self.tag, self.disc = RED, d.get('tag', 'THE TRAP'), ('x', '')
        elif kind == 'eight': self.fill, self.tag, self.disc = CUE, d.get('tag', ''), ('solid', 8)
        else: raise ValueError(f'face kind {kind}: ball | series | answer | trap | eight')
        if d.get('badge'): self.disc = ('text', str(d['badge']))   # a letter or mark on a cue disc in place of the face's ball
        self.h, self.sub, self.sub_style = d['h'], d.get('sub', ''), d.get('sub_style', 'body')
        self.text = ink_on(self.fill); self.lip = lip_of(self.fill); self.discfill = INK if kind == 'eight' else self.fill
        if kind == 'trap' and d.get('dark'): self.fill, self.lip, self.text = INK, RED, CHALK; self.outline = RED
        self.hl = self.h.split('\n')
        if not (len(self.hl) <= 2 and all(len(l) <= 22 for l in self.hl)): raise ValueError(f'slab headline: at most 2 lines of 22 characters: {self.h!r}')
        if len(self.hl) == 2 and self.sub: raise ValueError('a two-line headline has no sub-line')
        self.img = self.render()

    def sub_font(self):
        return {'body': (font('body', 51), None), 'question': (font('display', 54), None), 'count': (font('hand', 45), CHALK),
                'count_ink': (font('hand', 45), INK)}[self.sub_style]

    def boxes(self):
        """(tag baseline, headline baselines) in slab px: equal across a sub-line swap"""
        return self._base

    def render(self):
        """RGBA image of the slab box + 4.5 px lip (984 x 255)"""
        w, h = SLAB[2] - SLAB[0], SLAB[3] - SLAB[1]
        big = Image.new('RGBA', (w * SS, (h + 5) * SS), (0, 0, 0, 0)); d = ImageDraw.Draw(big)
        d.rounded_rectangle([0, 4.5 * SS, w * SS - 1, (h + 4.5) * SS - 1], 18 * SS, fill=self.lip + (255,))
        d.rounded_rectangle([0, 0, w * SS - 1, h * SS - 1], 18 * SS, fill=self.fill + (255,))
        if getattr(self, 'outline', None): d.rounded_rectangle([0, 0, w * SS - 1, h * SS - 1], 18 * SS, outline=self.outline + (255,), width=3 * SS)
        cx, cy = 96 * SS, h / 2 * SS; style, num = self.disc
        R0 = 66 * SS; d.ellipse([cx - R0, cy - R0, cx + R0, cy + R0], fill=INK + (217,))
        r = 60 * SS; disc = CUE if style in ('cue', 'stripe', 'text') else self.discfill
        d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=disc + (255,))
        if style == 'stripe':
            band = Image.new('L', big.size, 0); ImageDraw.Draw(band).rectangle([cx - r, cy - 0.55 * r, cx + r, cy + 0.55 * r], fill=255)
            circ = Image.new('L', big.size, 0); ImageDraw.Draw(circ).ellipse([cx - r, cy - r, cx + r, cy + r], fill=255)
            big.paste(Image.new('RGBA', big.size, self.fill + (255,)), (0, 0), ImageChops.multiply(band, circ))
        if style in ('solid', 'stripe'):
            ri = 33 * SS; d.ellipse([cx - ri, cy - ri, cx + ri, cy + ri], fill=CUE + (255,))
            d.text((cx, cy + SS), str(num), font=font('display', (42 if len(str(num)) < 2 else 36) * SS), fill=INK + (255,), anchor='mm')
        if style == 'text' and num == '\u2713':   # the display font has no check mark: two strokes, as the trap's x
            k, wd = 25 * SS, 12 * SS; pts = [(cx - 1.1 * k, cy + 0.05 * k), (cx - 0.3 * k, cy + 0.85 * k), (cx + 1.2 * k, cy - 0.85 * k)]
            d.line(pts, fill=INK + (255,), width=wd, joint='curve')
            for px, py in (pts[0], pts[2]): d.ellipse([px - wd / 2, py - wd / 2, px + wd / 2, py + wd / 2], fill=INK + (255,))
        elif style == 'text': d.text((cx, cy + 2 * SS), num, font=font('display', 72 * SS), fill=INK + (255,), anchor='mm')
        if style == 'x':
            k, wd = 17 * SS, 9 * SS
            for s in (1, -1): d.line([cx - k, cy - s * k, cx + k, cy + s * k], fill=CUE + (255,), width=wd)
            for px, py in [(cx - k, cy - k), (cx + k, cy + k), (cx - k, cy + k), (cx + k, cy - k)]:
                d.ellipse([px - wd / 2, py - wd / 2, px + wd / 2, py + wd / 2], fill=CUE + (255,))
        img = big.resize((w, h + 5), Image.LANCZOS)
        tx = 36 + 120 + 33; maxw = w - tx - 36
        ft, fh = font('display', 42), font('display', 63); fs, subcol = self.sub_font()
        SUB_LH = 59.4; HL = 63 * 1.08 * len(self.hl)
        # a face swapped to or from a sub-line keeps its tag and headline still: "reserve_sub": true on the face without one
        block = 42 + 12 + HL + (9 + SUB_LH if self.sub or self.d.get('reserve_sub') else 0); top = (h - block) / 2
        hw = max(spaced_len(l, fh, -0.015 * 63) for l in self.hl)
        if hw > maxw + 1: raise ValueError(f'headline {self.h!r} is {hw:.0f} px, slab text column is {maxw}')
        if fs.getlength(self.sub) > 759: raise ValueError(f'sub-line {self.sub!r} over 759 px')
        tagl, lay, subl = (Image.new('L', img.size, 0) for _ in range(3))
        tb = line_box_baseline(top, 42, ft); spaced(ImageDraw.Draw(tagl), (tx, tb), self.tag.upper(), ft, 0.06 * 42)
        y = top + 54; hb = []
        for j, l in enumerate(self.hl):
            b = line_box_baseline(y + j * 63 * 1.08, 63 * 1.08, fh); hb.append(b); spaced(ImageDraw.Draw(lay), (tx, b), l, fh, -0.015 * 63)
        if self.sub: ImageDraw.Draw(subl).text((tx, line_box_baseline(y + 63 * 1.08 + 9, SUB_LH, fs)), self.sub, font=fs, fill=255, anchor='ls')
        self._base = (round(tb, 2), [round(b, 2) for b in hb])
        a = np.asarray(img, np.float32).copy(); rgb = a[..., :3]
        for m, col, al in ((tagl, self.text, 0.8), (lay, self.text, 1.0), (subl, subcol or self.text, 1.0)):
            mm = np.asarray(m, np.float32)[..., None] / 255 * al; rgb[:] = rgb * (1 - mm) + np.array(col, np.float32) * mm
        return Image.fromarray(a.clip(0, 255).astype(np.uint8), 'RGBA')


def perspective_coeffs(dst, src):
    A, B = [], []
    for (x, y), (u, v) in zip(dst, src):
        A += [[x, y, 1, 0, 0, 0, -u * x, -u * y], [0, 0, 0, x, y, 1, -v * x, -v * y]]; B += [u, v]
    return np.linalg.solve(np.array(A, float), np.array(B, float)).tolist()


def slab_quad(ty=0.0, sy=1.0, rot=0.0):
    """screen corners of the slab (incl. lip) under translateY, scaleY and rotateX (perspective 1500)"""
    w, h = SLAB[2] - SLAB[0], SLAB[3] - SLAB[1]; cx, cy = SLAB[0] + w / 2, SLAB[1] + h / 2
    th = math.radians(rot); pts = []
    for x, y in [(-w / 2, -h / 2), (w / 2, -h / 2), (w / 2, h / 2 + 5), (-w / 2, h / 2 + 5)]:
        y = y * sy; yy, z = y * math.cos(th), y * math.sin(th); k = 1500.0 / (1500.0 + z); pts.append((cx + x * k, cy + ty + yy * k))
    return pts


def place_slab(dst, img, ty=0.0, sy=1.0, rot=0.0):
    w, h = SLAB[2] - SLAB[0], SLAB[3] - SLAB[1]
    if abs(rot) > 0.01 or sy != 1:
        pts = slab_quad(ty, sy, rot)
        X0, Y0 = math.floor(min(p[0] for p in pts)), math.floor(min(p[1] for p in pts)); X1, Y1 = math.ceil(max(p[0] for p in pts)), math.ceil(max(p[1] for p in pts))
        if Y1 - Y0 < 2: return
        out = img.transform((X1 - X0, Y1 - Y0), Image.PERSPECTIVE, perspective_coeffs([(x - X0, y - Y0) for x, y in pts], [(0, 0), (w, 0), (w, h + 5), (0, h + 5)]), Image.BICUBIC)
        at = (X0, Y0)
    else: out, at = img, (SLAB[0], round(SLAB[1] + ty))
    a = np.asarray(out, np.float32); x, y = at; hh, ww = a.shape[:2]
    X0, Y0, X1, Y1 = max(0, x), max(0, y), min(W, x + ww), min(H, y + hh)
    if X1 <= X0 or Y1 <= Y0: return
    al = a[Y0 - y:Y1 - y, X0 - x:X1 - x, 3:] / 255.0; reg = dst[Y0:Y1, X0:X1]; reg += (a[Y0 - y:Y1 - y, X0 - x:X1 - x, :3] - reg) * al


def slam_pose(dt):
    """(ty, sy) of the slam, dt in s from its cause frame"""
    if dt < SLAM_DROP / FPS: return -60 * (1 - (dt / 0.1) ** 2), 1.0
    if dt < 0.34: q = (dt - 0.1) / 0.24; return -15 * abs(math.sin(q * math.pi)) * (1 - q), 1 - 0.07 * max(0, 1 - 4 * q)
    return 0.0, 1.0


def jolt_px(dt): return SLAM_JOLT * math.sin((dt - 0.1) / 0.1 * math.pi) if 0.1 < dt < 0.2 else 0.0


class Slab:
    """the slab entries [{at, in: slam | flip | swap | out, face}] resolved to frames"""
    def __init__(self, entries, series=None, ep=0):
        self.e = sorted(entries, key=lambda x: x[0])   # (frame, kind, Face or None)
        if self.e and self.e[0][1] != 'slam': raise ValueError('the first slab entry is a slam')
        for k, (f, kind, fc) in enumerate(self.e):
            if kind == 'swap':
                prev = self.e[k - 1][2]
                if fc.h != prev.h or fc.kind != prev.kind: raise ValueError(f'swap at f{f} changes the headline or kind: use a flip')
                if fc.boxes() != prev.boxes(): raise ValueError(f'swap at f{f} moves the tag or headline: set "reserve_sub": true on the face without a sub-line')

    def t0(self): return self.e[0][0] if self.e else None

    def pose(self, f):
        """(face img, ty, sy, rot) or None"""
        if not self.e or f < self.e[0][0]: return None
        cur = None; nxt = None
        for k, (t, kind, fc) in enumerate(self.e):
            if t <= f: cur = k
            elif nxt is None: nxt = k
        t, kind, fc = self.e[cur]
        if nxt is not None and self.e[nxt][1] in ('flip',) and f >= self.e[nxt][0] - FLIP_HALF:
            return self.face_at(cur).img, 0.0, 1.0, (f - (self.e[nxt][0] - FLIP_HALF)) * 30.0
        if kind == 'out':
            r = (f - t) * 30.0; return (self.face_at(cur - 1).img, 0.0, 1.0, r) if r < 89 else None
        if kind == 'slam': ty, sy = slam_pose((f - t) / FPS); return fc.img, ty, sy, 0.0
        if kind == 'flip':
            if f == t: return None                                   # edge-on: nothing drawn
            if f < t + FLIP_HALF: return fc.img, 0.0, 1.0, -90 + (f - t) * 30.0
        return self.face_at(cur).img, 0.0, 1.0, 0.0

    def face_at(self, k):
        while k >= 0 and self.e[k][2] is None: k -= 1
        return self.e[k][2]

    def jolt(self, f):
        return jolt_px((f - self.e[0][0]) / FPS) if self.e else 0.0

    def draw(self, out, f):
        p = self.pose(f)
        if p: place_slab(out, *p)


# ---------------------------------------------------------------- chalk marks (P8), world-anchored, screen-size strokes
def poly(d, strokes, wd, frac, ss=SS):
    """draw-on over strokes (screen px) in order; frac of the total length; round caps and joins"""
    want = sum(math.dist(a, b) for st in strokes for a, b in zip(st, st[1:])) * frac
    for st in strokes:
        if want <= 0: break
        out = [st[0]]
        for a, b in zip(st, st[1:]):
            s = math.dist(a, b)
            if want >= s: out.append(b); want -= s
            else: out.append((a[0] + (b[0] - a[0]) * want / s, a[1] + (b[1] - a[1]) * want / s)); want = 0; break
        sp = [(x * ss, y * ss) for x, y in out]; r = wd * ss / 2
        if len(sp) > 1: d.line(sp, fill=255, width=round(wd * ss), joint='curve')
        for x, y in (sp if len(sp) > 1 else []): d.ellipse([x - r, y - r, x + r, y + r], fill=255)


def ring_mask(d, at, r, wd, ss=SS):
    x, y = at
    d.ellipse([(x - r - wd / 2) * ss, (y - r - wd / 2) * ss, (x + r + wd / 2) * ss, (y + r + wd / 2) * ss], fill=255)
    d.ellipse([(x - r + wd / 2) * ss, (y - r + wd / 2) * ss, (x + r - wd / 2) * ss, (y + r - wd / 2) * ss], fill=0)


def trim(pts, isball, trim_px):
    """a polyline split so it starts and stops trim_px from each ball point (the line never covers a ball)"""
    out = []
    for i in range(len(pts) - 1):
        a, b = pts[i], pts[i + 1]; l = math.dist(a, b) or 1; u = ((b[0] - a[0]) / l, (b[1] - a[1]) / l)
        st = (a[0] + u[0] * trim_px, a[1] + u[1] * trim_px) if isball[i] else a
        en = (b[0] - u[0] * trim_px, b[1] - u[1] * trim_px) if isball[i + 1] else b
        if math.dist(st, en) > 1 and l > (trim_px * (isball[i] + isball[i + 1])): out.append([st, en])
    return out


def keep_out(m, balls, c, pad=1.0):
    """zero a screen mask inside every ball's disc (radius + pad screen px)"""
    for p in balls:
        x, y = to_screen(c, p); cv2.circle(m, (round(x), round(y)), math.ceil(BALL_R * c[0] + pad + 0.5), 0.0, -1)
    return m


def line_draw_s(length_px): return min(LINE_DRAW[2], max(LINE_DRAW[1], length_px / LINE_DRAW[0]))


class Marks:
    """felt chalk marks from the spec (types: line, answer, blocked, ring, zone, spot, spin, letter, text, strike) with
    frames t0/t1 resolved; world points resolved by the caller"""
    def __init__(self, marks): self.m = marks; self.by_id = {m['id']: m for m in marks if 'id' in m}

    def progress(self, m, f):
        """draw-on fraction 0..1 at frame f"""
        ty = m['type']
        if ty == 'strike': return clamp01((f - m['t0'] + 1) / (STRIKE_LEN - 0.4))
        if ty in ('line', 'answer', 'blocked'):
            d = {'answer': ANSWER_DRAW, 'blocked': BLOCKED_DRAW}.get(ty) or line_draw_s(m.get('len', 0))
            return E_OUT(clamp01((f - m['t0']) / (d * FPS)))
        return 1.0

    def draw(self, out, f, c, balls):
        if c[0] > 6: return                                 # deep in the dive: felt chalk would only be a blown-up smear
        for m in self.m:
            if not (m['t0'] <= f < m['t1']): continue
            self.draw_one(out, m, f, c, balls)

    def draw_one(self, out, m, f, c, balls):
        ty = m['type']; col = COLOR[m.get('color', 'blue' if ty == 'answer' else 'chalk')]; k = self.progress(m, f)
        big = blank(); d = ImageDraw.Draw(big); P = lambda p: to_screen(c, p); s = c[0]; halo = None; alpha = m.get('op', 1.0)
        rr = BALL_R * s + 8
        if ty in ('line', 'answer', 'blocked'):
            pts = [P(p) for p in m['pts']]; tp = 36 * s * BALL_R / 17.2
            strokes = trim(pts, m['isball'], tp) if m.get('trim', True) else [pts]
            wd = {'answer': 15, 'blocked': 12}.get(ty, m.get('width', 12))
            poly(d, strokes, wd, k)
            if ty == 'answer': halo = blank(); poly(ImageDraw.Draw(halo), strokes, 21, k)
            if ty == 'blocked' and k >= 1:
                e = strokes[-1][-1] if strokes else pts[-1]; a = strokes[0][0] if strokes else pts[0]
                l = math.dist(a, e) or 1; n = (-(e[1] - a[1]) / l, (e[0] - a[0]) / l)
                poly(d, [[(e[0] - n[0] * 36, e[1] - n[1] * 36), (e[0] + n[0] * 36, e[1] + n[1] * 36)]], 12, 1)
                ring_mask(d, P(m['blk']), rr, 12)
        elif ty in ('ring', 'zone', 'spot'):
            r = rr if ty == 'ring' else (m['radius'] * s if ty == 'zone' else BALL_R * s + 5)
            ring_mask(d, P(m['xy']), m.get('r', r), m.get('width', 12 if ty != 'spot' else 10))
            if ty == 'spot': x, y = P(m['xy']); d.ellipse([(x - 5) * SS, (y - 5) * SS, (x + 5) * SS, (y + 5) * SS], fill=255)
        elif ty == 'spin':
            x, y = P(m['xy']); r = m.get('r', 54); a, b = m.get('tip', [0, 0]); ring_mask(d, (x, y), r, 12)
            dx, dy = x + a * r * 0.75, y - b * r * 0.75; d.ellipse([(dx - 13) * SS, (dy - 13) * SS, (dx + 13) * SS, (dy + 13) * SS], fill=255)
            if m.get('label'): d.text((x * SS, (y + r + 48) * SS), m['label'], font=font('hand', 63 * SS), fill=255, anchor='mm')
        elif ty in ('letter', 'text'):
            x, y = P(m['xy']); sz = m.get('size', 129)
            if m.get('pop'):
                sp = spring((f - m['t0']) / FPS, *S_POP); alpha *= clamp01(sp); sz *= 0.9 + 0.1 * sp
            d.text((x * SS, y * SS), m['text'], font=font('hand', round(sz * s * SS)), fill=255, anchor=m.get('anchor', 'mm'))
            st = [o for o in self.m if o['type'] == 'strike' and o.get('word') == m.get('id') and f >= o['t0']]
            if st: alpha *= 1 - (1 - STRUCK_OP) * E_OUT(clamp01((f - st[0]['t0']) / STRUCK_DIM))
            if m.get('answer_at') is not None and f >= m['answer_at']: col = BLUE
            if m.get('dim_at') is not None and f >= m['dim_at']: alpha *= 1 - (1 - STRUCK_OP) * E_OUT(clamp01((f - m['dim_at']) / STRUCK_DIM))
            if m.get('trap_at') is not None and f >= m['trap_at']: col, alpha = RED, m.get('op', 1.0)   # the trap's letter, red at its trouble
        elif ty == 'strike':
            w = self.by_id[m['word']]; x, y = P(w['xy']); half = (font('hand', w.get('size', 129)).getlength(w['text']) / 2 + 30) * s
            ang = math.radians(-11); dx, dy = math.cos(ang) * half, math.sin(ang) * half
            poly(d, [[(x - dx, y - dy + 4 * s), (x + dx, y + dy + 4 * s)]], 15 * s, k)
        mk = down(big)
        if ty in ('line', 'answer', 'blocked'): keep_out(mk, balls, c)
        if halo is not None: put(out, keep_out(down(halo), balls, c), GROUND, alpha, grain_on=False)
        put(out, mk, col, alpha, thin=ty not in ('letter', 'text', 'spin'), shadow=ty in ('text',) and m.get('shadow', True))


def trail(out, take, tl, shot_k, tr, f, c, balls):
    """P8 chalk trail of tr['ball'] between two events of the shot's take; head 2 take frames behind the ball, tail fades over TRAIL_TAIL reel frames"""
    s = tl.shots[shot_k]; tf = s.tf(f); a, b = s.ev_f(tr['from']), s.ev_f(tr['to'])
    if tf <= a: return
    end = min(tf, b); steps = np.arange(a, end + 1e-6, 0.25)
    if len(steps) < 2: return
    pts = [to_screen(c, take.ball_at(tr['ball'], q)) for q in steps]
    gaps = [to_screen(c, take.ball_at(str(g), 0)) for g in tr.get('gap_over', [])]
    hold_a = clamp01((s.cut - 1 - f) / TRAIL_HOLD) if tr.get('fade', 'tail') == 'hold' else None
    def al(j):
        if tf - steps[j] < 2.0 and tf <= b: return 0.0
        if any(math.dist(pts[j], g) < 32 * c[0] for g in gaps): return 0.0
        if hold_a is not None: return hold_a
        return max(0.0, 1 - (f - s.reel(steps[j])) / TRAIL_TAIL)            # fade in reel frames: the same speed under a ramp
    A = [al(j) for j in range(len(pts))]
    if max(A) <= 0: return
    big = blank(); d = ImageDraw.Draw(big)
    for j in range(1, len(pts)):
        if A[j] > 0 and A[j - 1] > 0: d.line([pts[j - 1][0] * SS, pts[j - 1][1] * SS, pts[j][0] * SS, pts[j][1] * SS], fill=int(255 * A[j]), width=12 * SS)
    for j in range(len(pts)):
        if A[j] > 0: d.ellipse([pts[j][0] * SS - 6 * SS, pts[j][1] * SS - 6 * SS, pts[j][0] * SS + 6 * SS, pts[j][1] * SS + 6 * SS], fill=int(255 * A[j]))
    put(out, keep_out(down(big), balls, c), thin=True)


def pocket_ring(out, c, p, f, P, color=CHALK, inset=0):
    """P5 ring: radius 30 + 60 E-out(u) - inset, opacity 1 - E-out(u), u = (f - P) / 9, f in P..P+8"""
    if not (P <= f < P + RING_LEN): return
    u = E_OUT((f - P) / RING_LEN); r = 30 + 60 * u - inset; big = blank(); ring_mask(ImageDraw.Draw(big), to_screen(c, p), r, 12)
    put(out, down(big), color, 1 - u, thin=True)


# ---------------------------------------------------------------- hook chalk and captions (screen)
def hook_size(lines, floor=96):
    """largest whole size <= 129 px with every line <= 620 px"""
    for sz in range(129, floor - 1, -1):
        if all(font('hand', sz).getlength(l) <= 620 for l in lines): return sz
    raise ValueError(f'hook {lines}: does not fit 620 px at its floor {floor} px')


def hook_layout(hook):
    lines = hook['lines']; floor = 96 if len(' '.join(lines).split()) <= 4 else 72
    sz = hook.get('size') or hook_size(lines, floor); x, y = hook.get('at', HOOK_AT); lh = round(sz * 1.2)
    base = [y + (j - (len(lines) - 1) / 2) * lh + 0.36 * sz for j in range(len(lines))]
    boxes = []
    for l, b in zip(lines, base):
        x0, y0, x1, y1 = font('hand', sz).getbbox(l, anchor='ms'); boxes.append((x + x0, b + y0, x + x1, b + y1))
    return sz, floor, [(l, x, b) for l, b in zip(lines, base)], boxes


def hook_alpha(f, exit_at):
    if exit_at is None or f < exit_at: return 1.0, 0.0
    u = E_OUT(clamp01((f - exit_at) / HOOK_EXIT)); return 1 - u, HOOK_RISE * u


def draw_hook(out, hook, f, exit_at):
    a, rise = hook_alpha(f, exit_at)
    if a <= 0.004: return
    sz, _, rows, _ = hook_layout(hook); lay = Image.new('L', (W, H), 0); d = ImageDraw.Draw(lay)
    for l, x, b in rows: d.text((x, b - rise), l, font=font('hand', sz), fill=255, anchor='ms')
    put(out, np.asarray(lay, np.float32) / 255, alpha=a, shadow=True)


def cap_pose(f, t0, t1):
    """(alpha, scale, rise) of a caption at frame f"""
    if f < t0 or f >= t1 + CAP_OUT: return 0.0, 1.0, 0.0
    u = E_OUT(clamp01((f - t0) / CAP_IN)); a = u
    if f >= t1: a *= 1 - (f - t1 + 1) / CAP_OUT
    return max(0.0, a), 0.95 + 0.05 * u, 8 * (1 - u)


def cap_width(parts, size=63): return font('hand', size).getlength(''.join(p[0] for p in parts))


def draw_cap(out, cap, f):
    t0, t1, parts, at = cap['t0'], cap['t1'], cap['parts'], cap['at']
    a, sc, rise = cap_pose(f, t0, t1)
    if a <= 0.004: return
    fn = font('hand', round(cap.get('size', 63) * sc * SS)); tw = fn.getlength(''.join(p[0] for p in parts)); x = at[0] * SS - tw / 2; y = (at[1] + rise) * SS
    stroke = blank(); ds = ImageDraw.Draw(stroke); fills = []
    for s, col in parts:
        ds.text((x, y), s, font=fn, fill=255, anchor='lm', stroke_width=round(4.5 * SS), stroke_fill=255)
        fm = blank(); ImageDraw.Draw(fm).text((x, y), s, font=fn, fill=255, anchor='lm'); fills.append((fm, COLOR[col])); x += fn.getlength(s)
    put(out, down(stroke), GROUND, 0.55 * a, grain_on=False)
    for fm, col in fills: put(out, down(fm), col, a)


# ---------------------------------------------------------------- end card (P13)
@functools.lru_cache(1)
def icon_img():
    ic = Image.open(os.path.join(ASSETS, 'icon-8.png')).convert('RGBA').resize((672, 672), Image.LANCZOS)
    mk = Image.new('L', ic.size, 0); ImageDraw.Draw(mk).rounded_rectangle([0, 0, 671, 671], 156, fill=255)
    a = np.asarray(ic, np.float32).copy(); a[..., 3] *= np.asarray(mk, np.float32) / 255.0; return a


def paste_rgba(out, rgba, cx, cy, scale, alpha):
    if alpha <= 0.01 or scale <= 0.01: return
    h, w = rgba.shape[:2]; k = scale * 336 / w
    M = np.array([[k, 0, cx - w * k / 2], [0, k, cy - h * k / 2]], np.float32)
    o = cv2.warpAffine(rgba, M, (W, H), flags=cv2.INTER_AREA if k < 1 else cv2.INTER_CUBIC, borderValue=(0, 0, 0, 0))
    a = o[..., 3:] / 255.0 * alpha; out *= 1 - a; out += o[..., :3] * a


def icon_pose(f, END):
    dt = (f - END) / FPS; sb = spring(dt, *S_LAND)
    return 960 + (558 - 960) * sb, 0.6 + 0.4 * sb, clamp01(dt / 0.1 + 0.34)


END_LINES = [('body', 54, 996, 1.0), ('body', 45, 1080, 0.82)]


@functools.lru_cache(4)
def _end_rest(lines):
    return _end_card(10 ** 6, 0, lines)


def end_card(f, END, lines=('Play free: runout.win/play', 'Also on the App Store')):
    if f >= END + END_REST: return _end_rest(tuple(lines)).copy()
    return _end_card(f, END, tuple(lines))


def _end_card(f, END, lines):
    out = np.empty((H, W, 3), np.float32); out[:] = GROUND
    cy, sc, a = icon_pose(f, END); paste_rgba(out, icon_img(), W / 2, cy, sc, a)
    fw = font('display', 150); d1 = (f - END - 3) / FPS
    if d1 > 0:
        lay = np.zeros((H, W), np.float32); x = (W - spaced_len('RUNOUT', fw, -1.5)) / 2
        for j, ch in enumerate('RUNOUT'):
            dj = d1 - j * STAGGER_LETTERS / FPS
            if dj > 0:
                s = spring(dj, *S_POP); im = Image.new('L', (W, H), 0)
                ImageDraw.Draw(im).text((x, line_box_baseline(804, 150, fw) + 40 * (1 - s)), ch, font=fw, fill=255, anchor='ls')
                lay = np.maximum(lay, np.asarray(im, np.float32) / 255.0 * clamp01(s))
            x += fw.getlength(ch) - 1.5
        put(out, lay, grain_on=False)
    for j, (txt, (kind, size, top, alpha)) in enumerate(zip(lines, END_LINES)):
        dj = (f - END - 12 - STAGGER_LINES * j) / FPS
        if dj > 0:
            u = E_OUT(clamp01(dj / 0.2)); fn = font(kind, size); asc, _ = fn.getmetrics(); lay = Image.new('L', (W, H), 0)
            ImageDraw.Draw(lay).text((W / 2, top + asc + 12 * (1 - u)), txt, font=fn, fill=255, anchor='ms')
            put(out, np.asarray(lay, np.float32) / 255, alpha=alpha * u, grain_on=False)
    return out


# ---------------------------------------------------------------- text cards (story cards, the close card)
CLOSE = dict(cy=960, size=96, maxw=880, dim=0.55)                 # the close card: the story question card's style and dim, centred on the held last frame


def text_card(dr, rows, k, boxes, kind, cy, size, alpha=1.0, rise=0.0, cx=W / 2):
    """centred display rows (lists of words), the last word in ball yellow, popping in on S-pop progress k (30 px rise, alpha 1.5 k)"""
    fn = font('display', size); a = round(255 * clamp01(k * 1.5) * alpha); yellow = hexrgb(BALL_COLOUR[1])
    lh = size * 1.12; y = cy - lh * (len(rows) - 1) / 2 + 30 * (1 - k) - rise
    for ri, row in enumerate(rows):
        txt = ' '.join(row); x = cx - fn.getlength(txt) / 2
        for wi, w in enumerate(row):
            last = ri == len(rows) - 1 and wi == len(row) - 1; col = yellow if last else CHALK
            dr.text((x, y), w + ' ', font=fn, fill=col + (a,), stroke_width=8, stroke_fill=GROUND + (a,), anchor='lm'); x += fn.getlength(w + ' ')
        boxes.append((kind, cx - fn.getlength(txt) / 2 - 8, y - size * 0.6, cx + fn.getlength(txt) / 2 + 8, y + size * 0.6)); y += lh


def end_boxes(lines=('Play free: runout.win/play', 'Also on the App Store')):
    """text boxes of the end card at rest (manifest)"""
    out = [('icon', (372, 390, 708, 726))]
    fw = font('display', 150); tw = spaced_len('RUNOUT', fw, -1.5); out.append(('RUNOUT', ((W - tw) / 2, 804, (W + tw) / 2, 954)))
    for txt, (kind, size, top, _) in zip(lines, END_LINES):
        w = font(kind, size).getlength(txt); out.append((txt, ((W - w) / 2, top, (W + w) / 2, top + size * 1.3)))
    return out
