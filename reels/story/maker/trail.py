"""Burns ball paths into a take, chalk style: the story template draws none. python -m reels.story.maker.trail <take base> <out.mp4> <ball=colour ...>
A path grows with its ball from the strike on and stays. colour: a word of COL."""
import subprocess, sys
import cv2, numpy as np
from reels.kit.take import Take

COL = {'white': (238, 242, 234), 'blue': (58, 123, 234), 'red': (224, 72, 60), 'yellow': (242, 194, 48)}


def points(t, ball, upto):
    """path px of a ball from the strike to take frame upto, one per frame, cut where it drops"""
    s = int(np.ceil(t.path_f(0))); out = []
    for f in range(s, int(upto) + 1):
        if t.potted_by(ball, f): break
        out.append(t.ball_at(ball, f))
    out = np.array(out, float).reshape(-1, 2)
    return out if t.potted_by(ball, upto) or not len(out) else out[np.hypot(*(out - out[-1]).T) > 1.15 * t.ball_r]   # end behind the ball, not over it


def draw(img, pts, col, k, width=7):
    """an antialiased line with a dark edge over img (RGB uint8), px scaled by k"""
    if len(pts) < 2: return img
    q = np.round(pts * k * 16).astype(np.int32).reshape(-1, 1, 2); lay = img.copy()
    cv2.polylines(lay, [q], False, (12, 22, 20), round((width + 6) * k), cv2.LINE_AA, 4); img = cv2.addWeighted(lay, 0.45, img, 0.55, 0)
    cv2.polylines(img, [q], False, col, round(width * k), cv2.LINE_AA, 4); return img


def burn(base, out, balls, extra=()):
    """extra: ((take, ball, colour), ...) whole paths of other takes of the same layout, drawn from the first frame"""
    t = Take(base); cap = cv2.VideoCapture(base + '.mp4'); w, h = int(cap.get(3)), int(cap.get(4)); k = w / 1080
    enc = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{w}x{h}', '-r', '30', '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '14', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out], stdin=subprocess.PIPE)
    old = [(points(o, b, o.rest), COL[c]) for o, b, c in extra]; f = 0
    while True:
        ok, im = cap.read()
        if not ok: break
        im = cv2.cvtColor(im, cv2.COLOR_BGR2RGB)
        for p, c in old: im = draw(im, p, c, k)
        for b, c in balls: im = draw(im, points(t, b, f), COL[c], k)
        for x, a, c in labels: im = label(im, x, t.m2w(*a), COL[c], k)
        enc.stdin.write(im.tobytes()); f += 1
    enc.stdin.close(); assert enc.wait() == 0; return f


if __name__ == '__main__':
    base, out, *b = sys.argv[1:]; print(out, burn(base, out, [x.split('=') for x in b]), 'frames')
