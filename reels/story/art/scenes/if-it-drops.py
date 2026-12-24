"""story-if-it-drops (batch 4, T2): scene id -> drawing. Cast: her (your best friend: a ponytail, the 7 ball's maroon), the hero
(back views, grey sleeve). The opening and every shot are the game's own table; these stand between them."""
from reels.story.art.core import *
from reels.story.art.figure import CAST, LEGS
from reels.story.art.props import cue, ball, ball_r, chalk
from reels.story.art.insert import hand, plate, to_world
from reels.story.art.parts_b3 import near_rail, low_shade, under_ui, moving_box, MAROON, R_INS
from reels.story.art.parts_b4 import ease, sway, person_mid, shoulder, handover, JOINTS, CROWDS, KEEP

CAST.update({'b4_friend': dict(build='slim', top=mix(MAROON, RED, 0.25), legs=LEGS, hair=mix(WOOD, INK, 0.55), head='short', add='ponytail', sig={'top'})})
HERS = CAST['b4_friend']['top']


def f01(t=None):
    """your best friend got a job in Denver: her over your shoulder, a moving box in her arms"""
    y = sway(t, 5, 0.4); return shoulder('f01', 'b4_friend', t, carry=moving_box(660, 1270 + y, 330, 250) + ell(500, 1190 + y, 34, 40, SKIN) + ell(820, 1190 + y, 34, 40, SKIN), front_=dict(armL=('at', 820, 1190 + y), armR=('at', 500, 1190 + y)))


def f02(t=None):
    """so she sets up the eight: her fingers putting the 8 on the felt. Moving: the ball comes down, the hand lifts away"""
    base, dark = plate('felt', pool=(560, 760, 500, 350)); d = 1 - ease(t, 0.1, 0.7); up = ease(t, 0.95, 1.5) if t is not None else 0.0
    r = 92; b = (560, 800 - 90 * d); w = sub((b[0] + 40 + 160 * up, b[1] - r * 0.7 - 130 * up), to_world(0, 0, 270, 140, True, (1.32, -0.5)))
    h_ = lambda layer: hand('pinch', *w, 270, rot=140, flip=True, sleeve=HERS, cuff=3.6, layer=layer)
    return doc(base + h_('back') + ball(*b, r, eight=True, digit=True) + h_('front') + dark + near_rail(1310, 200))


def f03(t=None):
    """she hands you the cue: her maroon cuff letting go, your grey one closed on it"""
    return handover(HERS, GREY, t)


def f04(t=None):
    """she looks at it: her by the table, her head going down to where the 8 was"""
    k = ease(t, 0.2, 0.7); body, J, y = person_mid('f04', 'b4_friend', dict(head=-2 - 16 * k, roll=sway(t, 1.0, 0.4), armL=(-0.06, 2.4), armR=(-0.06, 2.4)), x=600, u=215.0, top=640)
    return doc(body + low_shade(0.6, 1040, 1060) + under_ui())


def f05(t=None):
    """she isn't asking you: her over your shoulder, her eyes on the table, not on you. Moving: her head turns down and away"""
    k = ease(t, 0.3, 1.1); return shoulder('f05', 'b4_friend', t, roll=8 * k, front_=dict(head=2 - 16 * k))


def f06(t=None):
    """you put the cue down: the cue flat on the cloth, your grey-cuffed hand leaving it"""
    base, dark = plate('felt', pool=(540, 760, 500, 350)); s = 280; r = ball_r(hand=s); a = math.radians(-10); v = (math.cos(a), math.sin(a)); c0 = (540, 820); L = 38.5 * r
    k = ease(t, 0.35, 1.0) if t is not None else 0.6; c = cue(add(c0, v, -0.35 * L), add(c0, v, 0.65 * L), r=r)
    h_ = hand('flat', 250 - 210 * k, 1010 + 120 * k, s, rot=-42, sleeve=GREY, cuff=3.6)
    return doc(base + ell(540, 850, 620, 16, INK, rot=-10, opacity=0.35) + c + h_ + dark + near_rail(1310, 200))


def f07(t=None):
    """"when do you leave?": her over your shoulder, her head up again"""
    k = ease(t, 0.5, 1.0); return shoulder('f07', 'b4_friend', t, roll=8 - 8 * k, front_=dict(head=-14 + 16 * k))


def f08(t=None):
    """would you have missed the first one?: the 8 alone on the felt, the chalk on the rail"""
    base, dark = plate('felt', pool=(560, 1010, 500, 330)); return doc(base + ball(560, 1040, 112 + sway(t, 0.6, 0.2), eight=True, digit=True) + dark + near_rail(1400, 170) + chalk(820, 1470, r=R_INS))


ANIM = {'f01': 2.6, 'f02': 1.8, 'f03': 1.6, 'f04': 1.6, 'f05': 2.4, 'f06': 1.6, 'f07': 1.8, 'f08': 3.4}
INSERTS = ('f02', 'f03', 'f06', 'f08')
SCENES = {k: v for k, v in sorted(globals().items()) if k[0] == 'f' and k[1:3].isdigit() and callable(v)}
