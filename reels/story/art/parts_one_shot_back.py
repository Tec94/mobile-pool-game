"""Parts for the hybrid test reels story-one-shot-back and story-nobody-saw (nobody-saw imports this): cast configs on the
one rig (the hero at sixteen, Buddy forty years on, the Opponent in his maroon polo), and the places and props both reels
share. Every cue, chalk cube and glass takes its size from the ball radius of its plane (art-direction.md 11)."""
from .core import *
from .insert import hand, plate, to_world
from .figure import rig, CAST, BUILDS, LEGS, figure
from .props import cue, ball, chalk, pint, ball_r

MAROON = '#A8323F'                      # the 7 ball: the Opponent's polo (art-direction.md 4)
BOX = mix(WOOD, AMBER, 0.45)            # a cardboard moving box
BUILDS.setdefault('teen', dict(heads=6.0, torso=2.0, sw=1.85, hw=1.4, sd=1.05, hd=1.0))
CAST.update({
    'osb_teen': dict(CAST['hero'], build='teen'),
    'osb_buddy': dict(CAST['buddy'], hair=mix(GREY, CREAM, 0.35)),          # forty years on: grey under the same beanie
    'ns_opp': dict(build='avg', top=MAROON, legs=LEGS, hair=mix(WOOD, INK, 0.75), head='short', collar=True, sig={'top'}),
})
HAND_S = 385.0                          # the insert hand of both reels: palm 385 px, so its plane's ball radius is 100
R_INS = ball_r(hand=HAND_S)             # 100: chalk 77 px, cue tip 45 px, a pint 520 px tall


def placed(name, x, top, u, pose):
    """(height, feet y) that put the head's top on frame y top, head unit u"""
    cfg = CAST[name]; h = BUILDS[cfg['build']]['heads'] * u
    J = rig(cfg, x, 0, h, pose); return h, top + 0.52 * u - J['head'][1]


def head_box(J, f=None):
    from .stage import to_frame
    (cx, cy), hx, hy = J['head'], 0.42 * J['u'], 0.52 * J['u']; box = (cx - hx, cy - hy, cx + hx, cy + hy)
    if not f: return box
    a, b = to_frame(f, box[:2]), to_frame(f, box[2:]); return (*a, *b)


def mid_shade(J, side=-1, up=350, op=0.45):
    """the one shade shape of a lit mid subject: the half away from a lamp up and to side (-1 = lamp on his left)"""
    m = lerp(J['hip'], J['neck'], 0.5); return ((m[0] + side * 1000, m[1] - up), m, op)


def hand_at(pose, tip, rot, flip=False, sleeve=GREY, s=HAND_S, at=(1.32, 0.0), **kw):
    """the insert hand placed by where hand point `at` lands (default: the spot a held cube sits); returns layer -> svg"""
    w = sub(tip, to_world(0, 0, s, rot, flip, at))
    return lambda layer='all': hand(pose, *w, s, rot=rot, flip=flip, sleeve=sleeve, layer=layer, **kw)


def near_rail(y=1320, h=170):
    """the near rail across an insert's lower half (Wood, a 6 px lit top edge, two diamonds): the second element (rule 10.5)"""
    out = rect(-10, y, W + 10, y + h, mix(WOOD, INK, 0.2)) + rect(-10, y, W + 10, y + 6, mix(WOOD, AMBER, 0.45)) + rect(-10, y + h, W + 10, y + h + 14, mix(WOOD, INK, 0.6))
    return out + ''.join(poly([(x - 12, y + h / 2), (x, y + h / 2 - 12), (x + 12, y + h / 2), (x, y + h / 2 + 12)], mix(CREAM, WOOD, 0.5)) for x in (130, 950))


def glass(x, y, rot=0, r=R_INS, beer=0.8):
    """a pint glass in the plane of ball radius r (150 mm tall: 5.2 r), bottom centre (x, y), tipped rot degrees"""
    return g(pint(x, y, 5.2 * r, head=5.2 * r * (1 - beer) + 0.04 * r), transform=f'rotate({n(rot)} {n(x)} {n(y)})' if rot else None)


def pickup(x, y, s=1.0, col=INK):
    """a pickup truck seen from the side, nose to the right, rear wheel bottom at (x, y): Ink boxes with the bar light's rim"""
    P = lambda a, b: (x + a * s, y + b * s)
    body = rpoly([P(-150, -250), P(560, -250), P(560, -70), P(-150, -70)], 14 * s, col)                 # bed and chassis
    cab = rpoly([P(250, -250), P(290, -400), P(470, -400), P(520, -250)], 14 * s, col)
    win = rpoly([P(300, -262), P(322, -372), P(452, -372), P(486, -262)], 6 * s, mix(NIGHT, AMBER, 0.14))
    wheels = ''.join(ell(*P(a, -62), 68 * s, 68 * s, col) + ell(*P(a, -62), 28 * s, 28 * s, mix(NIGHT, GREY, 0.3)) for a in (0, 430))
    rim = path(f'M{n(P(-150, -258)[0])},{n(P(-150, -258)[1])} H{n(P(246, 0)[0])} L{n(P(288, -408)[0])},{n(P(288, -408)[1])} H{n(P(470, 0)[0])}',
               stroke=mix(INK, AMBER, 0.45), stroke_width=6)
    gate = rect(*P(-176, -250), *P(-150, -120), col, r=4)                                               # the tailgate, down
    return body + cab + win + wheels + rim + gate


def carton(x, y, w, h, rot=0, col=BOX):
    """a cardboard box, bottom centre (x, y): a flat face, a darker tape strip, the flaps' shadow line"""
    out = rect(x - w / 2, y - h, x + w / 2, y, col, r=4) + rect(x - w * 0.07, y - h, x + w * 0.07, y, mix(col, INK, 0.3)) + rect(x - w / 2, y - h, x + w / 2, y - h + 8, mix(col, INK, 0.25))
    return g(out, transform=f'rotate({n(rot)} {n(x)} {n(y - h / 2)})' if rot else None)


def sedan(x, y, s=1.0, col=INK):
    """a parked car seen from the side (an Ink box, art-direction 5), rear wheel bottom at (x, y), nose to the right"""
    P = lambda a, b: (x + a * s, y + b * s)
    body = rpoly([P(-120, -200), P(520, -200), P(520, -60), P(-120, -60)], 20 * s, col) + rpoly([P(10, -200), P(70, -320), P(300, -320), P(370, -200)], 18 * s, col)
    win = rpoly([P(60, -212), P(96, -296), P(280, -296), P(326, -212)], 6 * s, mix(NIGHT, AMBER, 0.12))
    wheels = ''.join(ell(*P(a, -56), 60 * s, 60 * s, col) + ell(*P(a, -56), 24 * s, 24 * s, mix(NIGHT, GREY, 0.3)) for a in (0, 400))
    rim = path(f'M{n(P(-120, -206)[0])},{n(P(-120, -206)[1])} H{n(P(8, 0)[0])} L{n(P(68, -326)[0])},{n(P(68, -326)[1])} H{n(P(300, 0)[0])}', stroke=mix(INK, AMBER, 0.4), stroke_width=6)
    return body + win + wheels + rim


def props_ok(drawn):
    """props-scale.md 5, for a reel with no old props: every cue and chalk has a plane; chalk side 0.77-1.0 r; cue tip 0.455 r
    (or the 6 px minimum), butt 2.3-3.0 tips, length 23-38.5 r. Raises on the first one that is off."""
    for d in drawn:
        if d['r'] is None: raise ValueError(f'prop with no plane: {d}')
        if d['kind'] == 'chalk' and not 0.77 - 1e-6 <= d['side'] / d['r'] <= 1.0 + 1e-6: raise ValueError(f'chalk {d}')
        if d['kind'] == 'cue':
            ok = (abs(d['tip'] - max(6.0, 0.455 * d['r'])) < 1e-6 and 2.3 <= d['butt'] / d['tip'] <= 3.0 + 1e-6 and 23 - 1e-6 <= d['length'] / d['r'] <= 38.5 + 1e-6)
            if not ok: raise ValueError(f'cue {d}')
    return len(drawn)
