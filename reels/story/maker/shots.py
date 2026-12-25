"""One finished shot of a maker reel: a take, retimed, seen by a moving camera, with ball paths, ghost paths and labels drawn at output size.
shoot() writes a 1080x1920 clip that a story scene plays from 0 at its own speed."""
import subprocess
import cv2, numpy as np
from PIL import Image, ImageDraw
from reels.kit.draw import font
from reels.kit.take import Take, Reader
from reels.kit.tokens import FPS, GROUND
from .trail import COL, points

W, H = 1080, 1920
APP = (0, 150, 862, 1740)                                                 # the table's box in take px (the app's bar, slider and dial lie outside it)


def ease(u): u = min(1, max(0, u)); return u * u * (3 - 2 * u)


def keyed(keys, t):
    """the eased value at t of keys [(t, v ...), ...]"""
    if t <= keys[0][0]: return np.array(keys[0][1:], float)
    for a, b in zip(keys, keys[1:]):
        if t < b[0]: return np.array(a[1:], float) + (np.array(b[1:], float) - np.array(a[1:], float)) * ease((t - a[0]) / (b[0] - a[0]))
    return np.array(keys[-1][1:], float)


def nth_rail(t, ball, n):
    """the take frame just after a ball's n-th rail (0: its rest)"""
    r = [e['f'] for e in t.events if e['t'] == 'rail' and str(e.get('a')) == ball]; return r[n - 1] + 3 if n and len(r) >= n else t.rest


def line(img, pts, col, w, dash=False, a=1.0):
    if len(pts) < 2: return img
    out = img.copy(); q = np.round(np.array(pts) * 16).astype(np.int32)
    if dash:
        d = np.r_[0, np.cumsum(np.hypot(*np.diff(np.array(pts), axis=0).T))]; at = lambda s: [np.interp(s, d, np.array(pts)[:, i]) for i in (0, 1)]
        segs = [np.round(np.array([at(s), at(min(s + 26, d[-1]))]) * 16).astype(np.int32) for s in np.arange(0, d[-1], 48)]
    else: segs = [q]
    for s in segs: cv2.polylines(out, [s.reshape(-1, 1, 2)], False, (12, 22, 20), w + 8, cv2.LINE_AA, 4)
    out = cv2.addWeighted(out, 0.5, img, 0.5, 0)
    for s in segs: cv2.polylines(out, [s.reshape(-1, 1, 2)], False, col, w, cv2.LINE_AA, 4)
    return cv2.addWeighted(out, a, img, 1 - a, 0) if a < 1 else out


def touch(img, xy, u):
    """a finger's touch at px xy, u s after it lands: it comes down, then lets go in a ring"""
    if not -0.25 < u < 0.35: return img
    x, y = (int(v) for v in xy); lay = img.copy(); cv2.circle(lay, (x, y), round(62 + 60 * max(0, -u)), (238, 242, 234), -1, cv2.LINE_AA); img = img.copy()
    if u > 0: cv2.circle(img, (x, y), round(62 + 260 * u), (238, 242, 234), 6, cv2.LINE_AA)
    a = 0.55 * min(1, (u + 0.25) / 0.12) * (1 if u < 0 else max(0, 1 - u / 0.2)); return cv2.addWeighted(lay, a, img, 1 - a, 0)


def bubble(d, p, text, size, col):
    fn = font('display', size); rows = text.split('\n'); w = max(map(fn.getlength, rows)); h = size * (0.3 + 0.55 * len(rows)); d.rounded_rectangle((p[0], p[1] - h, p[0] + w + size, p[1] + h), size * 0.45, fill=COL[col])
    for i, r in enumerate(rows): d.text((p[0] + size / 2, p[1] + (i - (len(rows) - 1) / 2) * size * 1.1), r, font=fn, fill=GROUND, anchor='lm')


def shoot(out, dur, base, T, cam, trails=(), ghosts=(), dashes=(), labels=(), taps=(), marks=(), tail=0, twin=None, rot=False, clean=True, dim=1.0, after=None, tag=None):
    """dur: s. T: [(s out, s take), ...], straight between keys; a second entry of the same s out is a jump cut. cam: [(s out, x, y, zoom), ...] in take px, eased, or
    {'ball', 'z', 'box': (x0, y0, x1, y1) of the middle}: follow a ball. trails: (ball, colour). ghosts: (take base, ball, colour, n-th rail or 0).
    twin: (take base, ball): the same stroke's other ball, see-through, at the same moment. rot: the table lies on its left side (its right cushion on top; -1: on its right side; 2: upside down).
    tail: s a trail stays (0: all). marks: (point, colour, from s): a ghost ball. taps: (point in table metres, s): a finger's touch. dashes: (point, point, colour) and labels: (text, point, colour, from s, size) in table metres, or px with a 1 after the size; a 2 there draws a comment's bubble, its left middle at that px; a 3 draws the app's spin dial, size its radius, the text's x,y the red dot's place on it (-1 to 1). One more number after that: the s the label goes (with 0 for the kind: table metres). tag: a small chip in the top left corner. after(PIL image, s): last touches."""
    t = Take(base); rd = Reader(t); tw = Take(twin[0]) if twin else None; k = t.sc; N = round(dur * FPS); fol = None
    enc = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '13', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out], stdin=subprocess.PIPE)
    old = [(points(g, b, min(g.rest, nth_rail(g, b, n))), COL[c]) for g, b, c, n in ((Take(p), b, c, n) for p, b, c, n in ghosts)]
    xs, ys = zip(*T)
    for i in range(N):
        s = i / FPS; j = max(0, np.searchsorted(xs, s + 1e-9, 'right') - 1); j = min(j, len(T) - 2); a, b = T[j], T[j + 1]
        tf = min(t.n - 1, (a[1] + (b[1] - a[1]) * min(1, (s - a[0]) / max(1e-6, b[0] - a[0]))) * FPS); im = rd.get(round(tf)).copy()
        if clean:
            x0, y0, x1, y1 = (round(v * k) for v in APP); im[:y0] = im[y1:] = GROUND; im[:, x1:] = GROUND
        if isinstance(cam, dict):
            x0, y0, x1, y1 = cam['box']; z = float(keyed(cam['z'], s)[0]) if isinstance(cam['z'], list) else cam['z']; p = np.clip(t.ball_at(cam['ball'], tf), (x0, y0), (x1, y1)); fol = p if fol is None else fol + (p - fol) * cam.get('lag', 0.16); cx, cy = fol
        else: cx, cy, z = keyed(cam, s)
        Q = {0: np.eye(2), 1: np.array([[0, 1], [-1, 0]]), -1: np.array([[0, -1], [1, 0]]), 2: -np.eye(2)}[int(rot)].astype(np.float32)
        A = np.float32(np.c_[Q * (z / k), np.array([W / 2, H / 2]) - Q @ (cx, cy) * z]); scr = lambda p: (np.array(p, float) - (cx, cy)) @ Q.T * z + (W / 2, H / 2)
        img = cv2.warpAffine(im, A, (W, H), flags=cv2.INTER_LANCZOS4 if z > k else cv2.INTER_AREA, borderValue=GROUND); clear = img
        w = round(5 + 1.6 * z)
        for p, q, c in dashes: img = line(img, [scr(t.m2w(*p)), scr(t.m2w(*q))], COL[c], max(4, w - 3), True)
        for p, c in old: img = line(img, scr(p), c, w, a=0.85)
        for p, c, t0 in marks:
            if s >= t0: x, y = scr(t.m2w(*p)); cv2.circle(img, (int(x * 16), int(y * 16)), int(t.ball_r * z * 16), COL[c], max(4, w - 3), cv2.LINE_AA, 4)
        for b, c in trails:
            q = points(t, b, tf); q = q[len(points(t, b, tf - tail * FPS)):] if tail else q; img = line(img, scr(q) if len(q) else [], COL[c], w)
        if t.paths and (dashes or old or trails):                          # every ball stays on top of the lines
            m = np.zeros((H, W), np.uint8)
            for b, p in t.balls_at(tf).items(): cv2.circle(m, tuple(int(v * 16) for v in scr(p)), int(t.ball_r * z * 1.06 * 16), 255, -1, cv2.LINE_AA, 4)
            m = m[..., None] / 255.0; img = (clear * m + img * (1 - m)).astype(np.uint8)
        if tw:
            f2 = tw.path_f((tf - t.path_f(0)) / t.fpt); q = points(tw, twin[1], f2)
            if len(q): img = line(img, scr(q), COL['white'], max(4, w - 3), True, 0.8)
            x, y = scr(tw.ball_at(twin[1], f2)); lay = img.copy(); cv2.circle(lay, (int(x * 16), int(y * 16)), int(t.ball_r * z * 16), COL['white'], -1, cv2.LINE_AA, 4); img = cv2.addWeighted(lay, 0.45, img, 0.55, 0); cv2.circle(img, (int(x * 16), int(y * 16)), int(t.ball_r * z * 16), COL['white'], 4, cv2.LINE_AA, 4)
        if dim < 1: img = (img * dim + np.array(GROUND) * (1 - dim)).astype(np.uint8)
        for p, t0 in taps: img = touch(img, scr(t.m2w(*p)), s - t0)
        if labels or after or tag:
            pi = Image.fromarray(img); d = ImageDraw.Draw(pi)
            if tag: bubble(d, (64, 316), tag, 40, 'yellow')
            for x, p, c, t0, size, *px in labels:
                if len(px) > 1 and s >= px[1]: continue
                px = px[:1]
                if s >= t0 and px == [2]: bubble(d, p, x, round(size * (1 + 0.15 * max(0, 1 - (s - t0) / 0.12))), c)
                elif s >= t0 and px == [3]:
                    u, v = (float(q) for q in x.split(',')); q = lambda X, Y, r: (X - r, Y - r, X + r, Y + r); d.ellipse(q(*p, size + 8), fill=GROUND); d.ellipse(q(*p, size), fill=COL['white']); d.ellipse(q(p[0] + u * size, p[1] + v * size, size * 0.2), fill=COL['red'])
                elif s >= t0: d.text(tuple(p if px and px[0] else scr(t.m2w(*p))), x, font=font('display', round(size * (1 + 0.25 * max(0, 1 - (s - t0) / 0.12)))), fill=COL[c], stroke_width=7, stroke_fill=GROUND, anchor='mm')
            if after: after(pi, s)
            img = np.array(pi)
        enc.stdin.write(img.tobytes())
    enc.stdin.close(); rd.close(); assert enc.wait() == 0, out; return N
