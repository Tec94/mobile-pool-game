"""Small props (art-direction.md 8 part 6): cue, cue ball, 8 ball, chalk cube, wallet, pint, RUNOUT neon."""
from .core import *


TIP, BUTT, CUE_LEN, CHALK_SIDE = 0.455, 1.05, 38.5, 0.77   # in ball radii: 13, 30, 1100 and 22 mm over 28.575 (props-scale.md)
DRAWN = []   # every cue and chalk drawn: kind, r (None for an old call with no plane), sizes; test_art checks them


def ball_r(u=None, hand=None):
    """the ball radius of a prop's plane, from a figure's head unit u or an insert hand's s"""
    return 0.114 * u if u else 0.26 * hand


def cue(butt, tip, w=None, joint=0.55, r=None, fore=1.0, butt_k=1.0):
    """a cue toward tip. With r (the plane's ball radius): the in-game cue, a straight taper 0.455 r to 1.05 r (butt_k 1.0-1.3
    when the butt comes toward the camera), CUE_LEN * r * fore long from the tip toward butt (fore 0.6-1.0 when it points into
    depth), bands at the in-game fractions: Ink tip, Cream shaft, Wood forearm, butt cap. Without r: the batch-1 bar of width w."""
    if r is None:
        w = w or 10; j = lerp(butt, tip, joint); t0 = lerp(butt, tip, 1 - min(0.04, 1.2 * w / max(1, dist(butt, tip))))
        DRAWN.append(dict(kind='cue', r=None, tip=w * 0.85, butt=w, length=dist(butt, tip)))
        return cap(j, t0, w * 0.85, CREAM) + cap(butt, j, w, WOOD) + cap(t0, tip, w * 0.85, INK)
    if not (0.6 <= fore <= 1.0 and 1.0 <= butt_k <= 1.3): raise ValueError(f'cue fore {fore} (0.6-1.0), butt_k {butt_k} (1.0-1.3)')
    tw = max(6.0, TIP * r); bw = tw * BUTT / TIP * butt_k; L = CUE_LEN * r * fore
    d = sub(butt, tip); k = math.hypot(*d) or 1; d = (d[0] / k, d[1] / k); nrm = (-d[1], d[0])
    DRAWN.append(dict(kind='cue', r=r, tip=tw, butt=bw, length=L))
    def band(t0, t1, col):
        out = []
        for t, s in ((t0, 1), (t1, 1), (t1, -1), (t0, -1)):
            c = add(tip, d, t * L); out.append(add(c, nrm, s * (tw + (bw - tw) * t) / 2))
        return poly(out, col)
    t0 = 0.008 if r >= 20 else 0.0   # the Ink tip only when r >= 20 (else under 4 px); the ferrule is Cream on the Cream shaft
    bands = [(0.0, t0, INK)] * (t0 > 0) + [(t0, 0.66, CREAM), (0.66, 0.88, WOOD), (0.88, 1.0, mix(WOOD, AMBER, 0.5))]
    return ''.join(band(*b) for b in bands)


def ball(x, y, r, col=CREAM, eight=False, digit=False):
    """a ball on felt with its shadow shape; the 8 is Ink with a Cream spot, and the digit only in inserts"""
    out = ell(x + r * 0.25, y + r * 0.85, r * 1.05, r * 0.35, INK, opacity=0.55) + ell(x, y, r, r, INK if eight else col)
    if eight:
        out += ell(x - r * 0.12, y - r * 0.15, r * 0.45, r * 0.45, CREAM)
        if digit:  # the 8 as a path: two stacked rings
            s = r * 0.13; cx, cy = x - r * 0.12, y - r * 0.15
            out += g(ell(cx, cy - s * 1.25, s * 1.05, s * 0.95, 'none', stroke=INK, stroke_width=n(s * 0.8)),
                     ell(cx, cy + s * 1.2, s * 1.3, s * 1.15, 'none', stroke=INK, stroke_width=n(s * 0.8)))
    return out


def chalk(x, y, s=None, rot=0, r=None, near=1.0):
    """a chalk cube seen from the side, centre (x, y): front face, a lighter top face, a scuff. With r (the plane's ball
    radius) the side is CHALK_SIDE * r * near (near 1.0-1.3 only for a cube on an insert's near rail); else side s (batch 1)."""
    if r is not None:
        if not 1.0 <= near <= 1.3: raise ValueError(f'chalk near {near} (1.0-1.3)')
        s = CHALK_SIDE * r * near
    DRAWN.append(dict(kind='chalk', r=r, side=s))
    i, k = (0.11 * s, 0.07 * s) if r is not None else (12, 8)   # inset and corner scale with the side (a 21 px cube)
    top = [(x - s / 2, y - s / 2), (x + s / 2, y - s / 2), (x + s / 2 - i, y - s * 0.7), (x - s / 2 + i, y - s * 0.7)]
    return g(poly(top, mix(CHALK, CREAM, 0.35)), rect(x - s / 2, y - s / 2, x + s / 2, y + s / 2, CHALK, r=k),
             rect(x - s * 0.5, y + s * 0.3, x + s * 0.5, y + s * 0.5, mix(CHALK, INK, 0.25), r=k * 0.75),
             transform=f'rotate({n(rot)} {n(x)} {n(y)})' if rot else None)


def wallet(x, y, w, h, rot=0):
    """a folded wallet (Wood) with its fold as an Ink gap"""
    return g(rect(x - w / 2, y - h / 2, x + w / 2, y + h / 2, WOOD, r=8), rect(x - w / 2, y - 3, x + w / 2, y + 3, mix(WOOD, INK, 0.5)),
             transform=f'rotate({n(rot)} {n(x)} {n(y)})' if rot else None)


def pint(x, y, s, head=None):
    """a pint glass, bottom centre (x, y), height s: an Amber body under a Cream head (rule 10.3: never flat grey), head
    18 px at s 120"""
    hd = head or s * 0.15; w = lambda yy: 0.22 * s + 0.08 * s * (y - yy) / s
    return (poly([(x - 0.3 * s, y - s), (x + 0.3 * s, y - s), (x + 0.22 * s, y), (x - 0.22 * s, y)], AMBER) +
            poly([(x - 0.3 * s, y - s), (x + 0.3 * s, y - s), (x + w(y - s + hd), y - s + hd), (x - w(y - s + hd), y - s + hd)], CREAM))


# RUNOUT as stroke paths in a 46x100 cell per letter
GLYPHS = {'R': 'M0,100 V0 H28 Q46,0 46,25 Q46,50 28,50 H0 M20,50 L46,100', 'U': 'M0,0 V70 Q0,100 23,100 Q46,100 46,70 V0',
          'N': 'M0,100 V0 L46,100 V0', 'O': 'M23,0 Q46,0 46,32 V68 Q46,100 23,100 Q0,100 0,68 V32 Q0,0 23,0 Z', 'T': 'M0,0 H46 M23,0 V100'}


def neon(x0=636, y0=332, x1=844, y1=400, on=True, s=1.25):
    """the one RUNOUT neon (rev 2), in stage coords, s = frame px per stage px: Red 8 px tubes over a 20 px copy at 18%,
    one Red 8% ellipse 1.6x the sign on the wall; off = Night tubes (closing time)"""
    k = 0.8 * (y1 - y0) / 100; step = (x1 - x0 - 46 * k) / 5     # letters 80% of the sign height, room for the glow
    d = ''.join(f'<path d="{GLYPHS[c]}" transform="translate({n(x0 + i * step)} {n(y0 + 0.1 * (y1 - y0))}) scale({n(k)})"/>' for i, c in enumerate('RUNOUT'))
    tube = lambda col, w, op=1: tag('g', d, fill='none', stroke=col, stroke_width=n(w / s / k), stroke_linecap='round', stroke_linejoin='round', opacity=op)
    if not on: return tube(NIGHT, 8)
    return ell((x0 + x1) / 2, (y0 + y1) / 2, 0.8 * (x1 - x0), 0.8 * (y1 - y0), RED, opacity=0.08) + tube(RED, 20, 0.18) + tube(RED, 8)
