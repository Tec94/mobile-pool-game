"""Burns ball paths into a take, chalk style: the story template draws none. python -m reels.story.maker.trail <take base> <out.mp4> <ball=colour ...>
A path grows with its ball from the strike on and stays. colour: a word of COL."""
import subprocess, sys
import cv2, numpy as np
from PIL import Image, ImageDraw
from reels.kit.draw import font
from reels.kit.take import Take
from reels.kit.tokens import BALL_COLOUR, hexrgb

COL = {'white': (238, 242, 234), 'sky': (120, 182, 255), 'blue': (58, 123, 234), 'red': (224, 72, 60), 'yellow': (242, 194, 48), **{f'b{n}': hexrgb(c) for n, c in BALL_COLOUR.items()}, 'b8': (70, 78, 78)}


def points(t, ball, upto):
    """path px of a ball from the strike to take frame upto, on every engine sample (so a rail leaves a sharp corner), cut where it drops"""
    p = t.paths[ball]; end = (min(upto, t.rest) - t.path_f(0)) / t.fpt; pot = t.pots_t.get(int(ball), 1e9)
    if end <= 0: return np.zeros((0, 2))
    out = np.array([t.m2w(x, y) for s, x, y in p if s <= min(end, pot)] + ([t.ball_at(ball, upto)] if end < pot else []), float).reshape(-1, 2)
    return out if end >= pot or not len(out) else out[np.hypot(*(out - out[-1]).T) > 1.15 * t.ball_r]   # end behind the ball, not over it


def draw(img, pts, col, k, width=7):
    """an antialiased line with a dark edge over img (RGB uint8), px scaled by k"""
    if len(pts) < 2: return img
    q = np.round(pts * k * 16).astype(np.int32).reshape(-1, 1, 2); lay = img.copy()
    cv2.polylines(lay, [q], False, (12, 22, 20), round((width + 6) * k), cv2.LINE_AA, 4); img = cv2.addWeighted(lay, 0.45, img, 0.55, 0)
    cv2.polylines(img, [q], False, col, round(width * k), cv2.LINE_AA, 4); return img


def dashed(img, a, b, col, k):
    """a dashed line from px a to px b"""
    a, b = np.array(a, float), np.array(b, float); n = max(1, int(np.hypot(*(b - a)) // 26))
    for i in range(n): p, q = ((a + (b - a) * (i + x) / n) * k * 16 for x in (0, 0.55)); cv2.line(img, tuple(int(v) for v in p), tuple(int(v) for v in q), col, round(5 * k), cv2.LINE_AA, 4)
    return img


def label(img, text, xy, col, k, size=40):
    """text in the kit's caption face, centred on px xy, with a dark edge"""
    im = Image.fromarray(img); ImageDraw.Draw(im).text((xy[0] * k, xy[1] * k), text, font=font('display', round(size * k)), fill=col, stroke_width=round(5 * k), stroke_fill=(16, 28, 25), anchor='mm'); return np.array(im)


def burn(base, out, balls, extra=(), lines=(), labels=()):
    """extra: ((take, ball, colour), ...) whole paths of other takes of the same layout, drawn from the first frame, or up to its n-th rail
    with a fourth item. lines: ((a, b, colour), ...)
    dashed, and labels: ((text, xy, colour), ...), both in table metres"""
    t = Take(base); cap = cv2.VideoCapture(base + '.mp4'); w, h = int(cap.get(3)), int(cap.get(4)); k = w / 1080
    enc = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{w}x{h}', '-r', '30', '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '14', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out], stdin=subprocess.PIPE)
    nth = lambda o, b, n: ([e['f'] for e in o.events if e['t'] == 'rail' and str(e.get('a')) == b] + [o.rest] * n)[n - 1] + 3 if n else o.rest
    old = [(points(o, b, min(o.rest, nth(o, b, *(n or [0])))), COL[c]) for o, b, c, *n in extra]; f = 0
    while True:
        ok, im = cap.read()
        if not ok: break
        im = cv2.cvtColor(im, cv2.COLOR_BGR2RGB)
        for a, b, c in lines: im = dashed(im, t.m2w(*a), t.m2w(*b), COL[c], k)
        for p, c in old: im = draw(im, p, c, k)
        for b, c in balls: im = draw(im, points(t, b, f), COL[c], k)
        for x, a, c in labels: im = label(im, x, t.m2w(*a), COL[c], k)
        enc.stdin.write(im.tobytes()); f += 1
    enc.stdin.close(); assert enc.wait() == 0; return f


if __name__ == '__main__':
    base, out, *b = sys.argv[1:]; print(out, burn(base, out, [x.split('=') for x in b]), 'frames')
