"""Inserts (art-direction.md 5-6): one large hand with four fingers in five poses, its sleeve, and the three plates.
Hand coordinates: wrist at (0, 0), fingers toward +x, thumb on the -y side; 1 unit = palm length."""
from .core import *

PALM = [(0.02, -0.36), (0.9, -0.42), (0.94, 0.38), (0.02, 0.34)]
_curl = [[(0.97, -0.09), (1.24, -0.06), (1.21, 0.13)], [(0.96, 0.12), (1.2, 0.15), (1.15, 0.31)], [(0.92, 0.31), (1.12, 0.35), (1.06, 0.47)]]
POSES = {   # four finger chains index..pinky (back to front in paint order is reversed below), then the thumb chain
    'flat': dict(f=[[(0.92, -0.31), (1.38, -0.37), (1.68, -0.42)], [(0.95, -0.1), (1.46, -0.11), (1.79, -0.12)],
                    [(0.95, 0.11), (1.42, 0.15), (1.71, 0.18)], [(0.9, 0.3), (1.26, 0.39), (1.5, 0.45)]],
                 t=[(0.25, -0.3), (0.55, -0.66), (0.8, -0.88)]),
    'grip': dict(f=[[(0.92, -0.31), (1.2, -0.33), (1.19, -0.12)], [(0.95, -0.1), (1.24, -0.1), (1.22, 0.1)],
                    [(0.95, 0.11), (1.22, 0.13), (1.18, 0.31)], [(0.9, 0.3), (1.13, 0.34), (1.08, 0.48)]],
                 t=[(0.25, -0.3), (0.68, -0.52), (1.05, -0.42)]),
    'pinch': dict(f=[[(0.92, -0.31), (1.3, -0.3), (1.42, -0.5)], *_curl], t=[(0.25, -0.3), (0.78, -0.6), (1.32, -0.62)]),
    'point': dict(f=[[(0.92, -0.31), (1.44, -0.34), (1.78, -0.36)], *_curl], t=[(0.25, -0.3), (0.7, -0.42), (1.02, -0.2)]),
    'chalk': dict(f=[[(0.86, -0.12), (1.12, -0.3), (1.46, -0.27)], [(0.92, -0.02), (1.14, -0.2), (1.42, -0.19)],
                     [(0.92, 0.12), (1.12, -0.06), (1.36, -0.08)], [(0.86, 0.26), (1.05, 0.08), (1.24, 0.06)]],
                  t=[(0.62, 0.3), (0.88, 0.28), (1.1, 0.16)]),   # a cube held from above at (1.32, 0): fingers on one face, the thumb (rev 3: no longer than the index) on the other
    'bridge': dict(f=[[(0.92, -0.31), (1.32, -0.48), (1.6, -0.62)], [(0.95, -0.1), (1.46, -0.18), (1.8, -0.24)],
                      [(0.95, 0.11), (1.42, 0.16), (1.72, 0.22)], [(0.9, 0.3), (1.24, 0.46), (1.46, 0.58)]],
                   t=[(0.25, -0.3), (0.62, -0.5), (0.9, -0.56)]),   # the cue lies in the V between thumb tip and index knuckle, y ~ -0.42
}
WID = [0.2, 0.21, 0.2, 0.17]
LEN = [1.0, 1.1, 1.0, 0.8]                       # rev 2: index, middle, ring, pinky lengths


def _len(ch): return sum(dist(a, b) for a, b in zip(ch, ch[1:]))


def shaped(P):
    """rev 2 finger proportions: each chain scaled about its base to LEN (relative to the middle finger) and fanned 4 degrees apart"""
    ref = _len(P['f'][1]) / LEN[1]; out = []
    for i, ch in enumerate(P['f']):
        b = ch[0]; k = LEN[i] * ref / _len(ch); a = math.radians((i - 1.5) * 4); c, s_ = math.cos(a), math.sin(a)
        out.append([(b[0] + k * ((x - b[0]) * c - (y - b[1]) * s_), b[1] + k * ((x - b[0]) * s_ + (y - b[1]) * c)) for x, y in ch])
    return dict(f=out, t=P['t'])


def tcap(a, b, wa, wb, col, **kw):
    """a tapered capsule from a (width wa) to b (width wb)"""
    d = sub(b, a); l = max(1e-6, math.hypot(*d)); q = (-d[1] / l, d[0] / l)
    return g(poly([add(a, q, wa / 2), add(b, q, wb / 2), add(b, q, -wb / 2), add(a, q, -wa / 2)], col),
             ell(*a, wa / 2, wa / 2, col), ell(*b, wb / 2, wb / 2, col), **kw)


def finger(ch, w, col, grow=0.0, taper=0.25, **kw):
    """a chain tapering from w at the base to (1 - taper) w at the tip (grow widens it, for the gap shadow)"""
    L = _len(ch); t = 0.0; out = ''
    for a, b in zip(ch, ch[1:]):
        t1 = t + dist(a, b) / L
        out += tcap(a, b, w * (1 - taper * t) + grow, w * (1 - taper * t1) + grow, col); t = t1
    return g(out, **kw)


def hand(pose, x, y, s, rot=0, flip=False, sleeve=GREY, cuff=1.6, chains=None, rim=None, skin=SKIN, layer='all'):
    """the insert hand at wrist (x, y), palm length s px, rotated rot degrees (0 = fingers to the right), flipped across
    its own axis (mirror hand); sleeve colour says whose hand it is. chains overrides the pose's finger/thumb chains.
    layer 'back' (sleeve, palm, middle to pinky) and 'front' (index and thumb) let an object sit inside the grip.
    Neighbouring fingers are parted by a 3 px Ink 25% gap: each finger's widened copy, masked to what is already drawn.
    rim: (dx, dy) Amber copy behind, for a hand out of the light only. sleeve None: no sleeve or cuff (rule 7: no fragment on an edge).
    The thumb is two segments tapering to 0.7 of its base (rev 3)."""
    P = shaped(chains or POSES[pose]); gap = 3 / s
    knuckle = lambda c: cap((0.84, -0.33), (0.82, 0.3), 0.1, c)

    def body(c=None):
        sk, sl, back = c or skin, c or sleeve, c or mix(skin, INK, 0.22)
        parts = []      # (svg in its colour, svg in white for the gap masks)
        if layer != 'front':
            sv = sleeve is not None
            parts.append(((cap((-cuff, 0), (-0.25, 0), 0.92, sl) if sv else '') + rpoly(PALM, 0.12, sk), (cap((-cuff, 0), (-0.25, 0), 0.92, '#fff') if sv else '') + rpoly(PALM, 0.12, '#fff')))
            if not c: parts.append((knuckle(mix(SKIN, WOOD, 0.3)), ''))
            for i in (3, 2, 1):
                col = back if i in (2, 3) and pose != 'flat' else sk
                parts.append((finger(P['f'][i], WID[i], col), finger(P['f'][i], WID[i], '#fff'), i))
            if sv: parts.append((cap((-0.4, 0), (-0.25, 0), 1.0, sl), ''))        # the cuff edge over the wrist
        if layer != 'back':
            if layer == 'front':   # the back layer is already painted: the mask needs it
                parts.append(('', rpoly(PALM, 0.12, '#fff') + ''.join(finger(P['f'][i], WID[i], '#fff') for i in (1, 2, 3))))
            parts.append((finger(P['f'][0], WID[0], sk), finger(P['f'][0], WID[0], '#fff'), 0))
            parts.append((finger(P['t'], 0.25, sk, taper=0.3), finger(P['t'], 0.25, '#fff', taper=0.3), 't'))
        out, drawn = '', ''
        for pt in parts:
            if len(pt) == 3 and drawn and not c:
                mid = uid('gap'); ch = P['t'] if pt[2] == 't' else P['f'][pt[2]]; w = 0.25 if pt[2] == 't' else WID[pt[2]]
                out += (f'<defs><mask id="{mid}" maskUnits="userSpaceOnUse" x="-9" y="-9" width="18" height="18">{drawn}</mask></defs>' +
                        finger(ch, w, INK, grow=2 * gap, opacity=0.25, mask=f'url(#{mid})'))
            out += pt[0]; drawn += pt[1]
        return out

    tf = f'translate({n(x)} {n(y)}) rotate({n(rot)}) scale({n(s)} {n(-s if flip else s)})'
    rimg = g(body(AMBER), transform=f'translate({n(rim[0])} {n(rim[1])}) {tf}') if rim else ''
    return rimg + g(body(), transform=tf)


def to_world(x, y, s, rot, flip, p):
    """a point in hand coordinates -> frame coordinates (to hang a cue or chalk on the hand)"""
    a = math.radians(rot); px, py = p[0] * s, p[1] * s * (-1 if flip else 1)
    return (x + px * math.cos(a) - py * math.sin(a), y + px * math.sin(a) + py * math.cos(a))


def plate(kind, pool=(560, 760, 470, 310)):
    """an insert plate (felt, wood or floor) under one lamp (rev 2: no trapezoid cone): the lit ellipse, then the light
    overlay with that ellipse cut out and the one radial Amber ellipse. Returns (base, lighting) to sandwich the subject"""
    cx, cy, rx, ry = pool; base = {'felt': FELT_D, 'wood': mix(WOOD, INK, 0.25), 'floor': NIGHT}[kind]
    lit = {'felt': FELT, 'wood': WOOD, 'floor': mix(NIGHT, WOOD, 0.4)}[kind]
    hole = f'M{n(cx - rx)},{n(cy)} A{n(rx)},{n(ry)} 0 1,0 {n(cx + rx)},{n(cy)} A{n(rx)},{n(ry)} 0 1,0 {n(cx - rx)},{n(cy)} Z'
    dark = path(f'M-10,-10 H{W + 10} V{H + 10} H-10 Z {hole}', INK, fill_rule='evenodd', opacity=0.62)
    return rect(0, 0, W, H, base) + ell(cx, cy, rx, ry, lit), dark + ell(cx, cy, rx * 0.9, ry * 0.9, 'url(#pool)')
