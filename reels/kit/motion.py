"""Springs, easings and the beat grid (MOTION-SYSTEM.md 1, P11)."""
import math, re
from .tokens import FPS, S_BOUNCE


def clamp01(x): return max(0.0, min(1.0, x))


def spring(t, k, c, m=1.0):
    """unit step response (0 -> 1) of a mass-spring-damper, t in s; 0 for t <= 0"""
    if t <= 0: return 0.0
    w0 = math.sqrt(k / m); z = c / (2 * math.sqrt(k * m))
    if z < 1:
        wd = w0 * math.sqrt(1 - z * z)
        return 1 - math.exp(-z * w0 * t) * (math.cos(wd * t) + z / math.sqrt(1 - z * z) * math.sin(wd * t))
    return 1 - math.exp(-w0 * t) * (1 + w0 * t)


def bump(t, k=S_BOUNCE[0], c=S_BOUNCE[1]):
    """impulse response normalised to peak 1 (the gulp); 0 for t <= 0"""
    if t <= 0: return 0.0
    w0 = math.sqrt(k); z = c / (2 * w0); wd = w0 * math.sqrt(1 - z * z)
    tp = math.atan(wd / (z * w0)) / wd
    f = lambda s: math.exp(-z * w0 * s) * math.sin(wd * s)
    return f(t) / f(tp)


def bez(x1, y1, x2, y2):
    """CSS cubic-bezier as a function of x in 0..1 (bisection on the curve parameter)"""
    def f(x):
        if x <= 0: return 0.0
        if x >= 1: return 1.0
        lo, hi = 0.0, 1.0
        for _ in range(40):
            t = (lo + hi) / 2; bx = 3 * (1 - t) ** 2 * t * x1 + 3 * (1 - t) * t * t * x2 + t ** 3
            lo, hi = (t, hi) if bx < x else (lo, t)
        t = (lo + hi) / 2; return 3 * (1 - t) ** 2 * t * y1 + 3 * (1 - t) * t * t * y2 + t ** 3
    return f


E_OUT, E_INOUT = bez(0.23, 1, 0.32, 1), bez(0.77, 0, 0.175, 1)
def gravity(t): t = clamp01(t); return 1 - (1 - t) ** 2


def read_time(text):
    """s at rest and full opacity: max(0.8, 0.3 + 0.25 * words); a number group ("2,485", a "3 OF 5" counter) is one word"""
    return max(0.8, 0.3 + 0.25 * len(re.sub(r'\b\d+ OF \d+\b', '#', str(text)).split()))


def beat_s(bpm): return 60.0 / bpm
def bf(n, bpm): return math.floor(n * beat_s(bpm) * FPS + 0.5)
