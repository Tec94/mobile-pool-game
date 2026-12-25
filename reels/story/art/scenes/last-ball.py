"""story-last-ball (batch 4, S3): scene id -> drawing. Cast: the hero (back views, grey), the next guy (orange beanie), the
bartender (a bun, a cream shirt, an apron), the owner (named: old, broad, suspenders, a blue shirt), regulars and two movers
(extras). Places: the Runout's front, its wide with a window where the cue rack was (black, then blue, then dawn), three
inserts. The 8 is on the table in every drawing of it."""
from reels.story.art.core import *
from reels.story.art.stage import WIDE, BULB
from reels.story.art.figure import rig, crowd, CAST, BUILDS, LEGS
from reels.story.art.props import cue, ball, ball_r, pint
from reels.story.art.insert import hand, plate, to_world
from reels.story.art.parts_never_missed import apron
from reels.story.art.parts_the_machine import suspenders
from reels.story.art.parts_hasnt_played import exterior, EXT_NEON
from reels.story.art.parts_b3 import who, head_box, mid_shade, near_rail, low_shade, under_ui, back_view, extra, moving_box, mid
from reels.story.art.parts_b4 import ease, sway, person_mid, wide, row, SIDES, JOINTS, CROWDS, KEEP

BLUE = '#4B98EE'
CAST.update({'b4_next': dict(build='avg', top=mix(DENIM, INK, 0.15), legs=LEGS, hair=LEGS, hat=ORANGE, head='beanie', collar=True, sig={'hat'}),
             'b4_tender': dict(build='slim', top=CREAM, legs=LEGS, hair=mix(WOOD, INK, 0.35), head='short', add='bun', sig={'top'}),
             'b4_owner': dict(build='wide', top=BLUE, legs=LEGS, hair=mix(GREY, CREAM, 0.5), head='short', collar=True, sig={'top'})})
SKY = {'black': (INK, INK), 'blue': (mix(NIGHT, BLUE, 0.35), mix(NIGHT, BLUE, 0.22)), 'dawn': (mix(ORANGE, CREAM, 0.45), mix(AMBER, CREAM, 0.6))}


def window(k0, k1=None, t=1.0):
    """the wide's window (stage coords): two panes of sky, from one hour to the next"""
    a, b = SKY[k0]
    if k1: a, b = (mix(p, q, t) for p, q in zip(SKY[k0], SKY[k1]))
    return rect(236, 548, 424, 812, mix(WOOD, INK, 0.15)) + rect(250, 562, 410, 680, a) + rect(250, 680, 410, 798, b) + rect(326, 562, 334, 798, mix(WOOD, INK, 0.15)) + rect(250, 676, 410, 684, mix(WOOD, INK, 0.15))


EIGHT = ball(560, 884, 14, eight=True)


def room(sid, dark, sky, J=None, lit='', **kw): return wide(sid, EIGHT + dark, J, lit=lit, deco=window(*sky), rack_=False, **kw)


def held(u, x, floor, tilt=0.0):
    r = ball_r(u=u); L = 38.5 * r; return cue((x, floor), (x + tilt * L, floor - L), r=r)


# ---------------------------------------------------------------- the front (b01), the poster (b02)
def b01(t=None):
    """tonight your local closes for good: the front at night, moving boxes stacked by the open door"""
    KEEP['b01'] = [EXT_NEON]; x = 470
    return doc(exterior(door_open=True, rain=False) + ell(x, 1366, 230, 18, INK, opacity=0.5) + moving_box(x - 90, 1366, 190, 150) + moving_box(x + 100, 1366, 170, 130) + moving_box(x - 20, 1218, 170, 130, rot=-2) + under_ui(1560, 0.5))


def b02(t=None):
    """tomorrow it's a phone store: a poster of a phone going up on the window. Moving: a hand smooths it down"""
    k = ease(t, 0.2, 0.8); base = rect(-10, -10, W + 10, H + 10, mix(WOOD, INK, 0.5)) + rect(110, 330, 950, 1330, NIGHT) + rect(150, 370, 910, 1290, mix(AMBER, WOOD, 0.45))
    rot = -9 * (1 - k); x, y = 530, 800
    post = g(rect(x - 250, y - 340, x + 250, y + 340, CREAM) + rect(x - 105, y - 220, x + 105, y + 190, INK, r=26) + rect(x - 88, y - 180, x + 88, y + 145, BLUE, r=6) + ell(x, y + 168, 12, 12, GREY)
             + rect(x - 150, y + 240, x + 150, y + 262, mix(CREAM, INK, 0.45), r=8) + rect(x - 280, y - 362, x - 190, y - 326, mix(CREAM, AMBER, 0.45)) + rect(x + 190, y - 362, x + 280, y - 326, mix(CREAM, AMBER, 0.45)), transform=f'rotate({n(rot)} {x - 250} {y - 340})')
    dy = 0 if t is None else 90 * math.sin(2 * math.pi * 0.5 * max(0, t - 0.8))
    h_ = hand('flat', 960, 1010 + dy, 230, rot=196, flip=True, sleeve=mix(INK, GREY, 0.25), cuff=3.4)
    return doc(base + post + h_ + under_ui(1540))


# ---------------------------------------------------------------- the line (b03), the room (b04), the next guy (b05)
LINE = [(150, 'extra_tall', 790), (285, 'extra_wide', 835), (800, 'extra_avg', 805), (915, 'extra_tall', 765), (1020, 'extra_wide', 830)]


def cues(xs, u=98.0): return ''.join(held(u, x, 1478) for x in xs)


RACKED = ''.join(ell(590 + (i - k / 2) * 25, 852 + 13 * k + 3, 13.5, 13.5, INK, opacity=0.35) + ell(590 + (i - k / 2) * 25, 852 + 13 * k, 12, 12, INK if (k, i) == (2, 1) else mix(c, INK, 0.15))
                 for k, row_ in enumerate(((YELLOW,), (CREAM, RED), (AMBER, INK, CREAM), (RED, CREAM, YELLOW, AMBER), (CREAM, AMBER, RED, CREAM, YELLOW))) for i, c in enumerate(row_))   # fifteen balls, the 8 in the middle


def b03(t=None):
    """one last rack, everybody gets a shot: the regulars in line on both sides, cues stood up"""
    return wide('b03', cues((215, 865, 970)) + row('b03', LINE, [590] * 5, t=t), lit=RACKED, deco=window('black'), rack_=False)   # a full rack: the 8 is alone only later


def b04(t=None):
    """you look at the room: the owner, the bartender and the next guy, all looking at you. Moving: they only breathe"""
    figs = ''
    for i, (nm, x, top, u) in enumerate((('b4_tender', 250, 700, 150), ('b4_next', 800, 690, 156), ('b4_owner', 525, 660, 172))):
        p = dict(facing='front', head=-4, roll=sway(t, 1.2, 0.35, i * 2), shoulders=0.12, armL=(-0.05, 2.4), armR=(-0.05, 2.4)); h = BUILDS[CAST[nm]['build']]['heads'] * u
        J0 = rig(CAST[nm], x, 0, h, p); y = top + 0.52 * u - J0['head'][1]; f_, J = who(nm, x, y, h, p, shade=mid_shade(rig(CAST[nm], x, y, h, p), 1, op=0.35))
        if nm == 'b4_tender': f_ += apron(J, mix(INK, WOOD, 0.3))
        if nm == 'b4_owner': f_ += suspenders(J, mix(WOOD, INK, 0.4)); KEEP['b04'] = [head_box(J)]
        figs += f_
    return doc(mid() + figs + low_shade(0.45, 1050, 1066) + under_ui())


def looks(sid, name, t, extra_=None, top=650, u=212.0, down=1.0):
    """a named character by the table with a cue stood beside them, eyes going down to the 8"""
    x = 640; k = ease(t, 0.3, 0.8); body, J, y = person_mid(sid, name, dict(head=-4 - 12 * k * down, roll=sway(t, 1.0, 0.4), armR=('at', x - 1.02 * u, 1130), armL=(-0.06, 2.4)), x=x, u=u, top=top)
    return doc(body + (extra_(J) if extra_ else '') + held(u, x - 1.02 * u, y) + ell(x - 1.02 * u, 1136, 0.19 * u, 0.19 * u, SKIN) + low_shade(0.6, 1040, 1060) + under_ui())


def b05(t=None):
    """next guy looks at the eight: the orange beanie, a cue in his hand, his head going down"""
    return looks('b05', 'b4_next', t)


# ---------------------------------------------------------------- two, three, five in the morning (b06 to b10)
def b06(t=None):
    """two a.m., nobody's made a ball in an hour: the line still there, the window black"""
    return room('b06', cues((215, 865)) + row('b06', SIDES, [590] * 4, t=t), ('black',))


def b07(t=None):
    """the bartender's stopped pouring, she's in line: apron on, a cue beside her"""
    return looks('b07', 'b4_tender', t, lambda J: apron(J, mix(INK, WOOD, 0.3)), down=0.3)


def b08(t=None):
    """the owner never played: suspenders, arms down, no cue"""
    body, J, y = person_mid('b08', 'b4_owner', dict(head=-4, roll=sway(t, 1.0, 0.35), armL=(-0.06, 2.4), armR=(-0.06, 2.4)), x=600, u=215.0, top=640)
    return doc(body + suspenders(J, mix(WOOD, INK, 0.4)) + low_shade(0.6, 1040, 1060) + under_ui())


def b09(t=None):
    """at five he picks up a cue: his blue-cuffed fist closing on it"""
    base, dark = plate('felt', pool=(540, 760, 480, 350)); s = 280; r = ball_r(hand=s); a = math.radians(-20); v = (math.cos(a), math.sin(a)); k = ease(t, 0.15, 0.7)
    c0 = (540, 800); L = 38.5 * r; lift = (0, 60 * (1 - ease(t, 0.8, 1.3))); c = cue(add(add(c0, v, -0.25 * L), lift), add(add(c0, v, 0.75 * L), lift), r=r)
    wv = add(add(sub(add(c0, v, 60), to_world(0, 0, s, 68, False, (1.05, 0.0))), lift), (0, -260 * (1 - k)))
    h_ = lambda layer: hand('grip', *wv, s, rot=68, sleeve=BLUE, cuff=4.4, layer=layer)
    return doc(base + h_('back') + c + h_('front') + dark + near_rail(1310, 200))


def b10(t=None):
    """nobody breathes: the owner at the head of the table with the cue, every back to us, the window going blue"""
    u = 70; h = BUILDS['wide']['heads'] * u; p = dict(facing='front', head=-12, armL=(-0.05, 2.4), armR=(-0.3, 1.5)); y = 968
    fig, J = who('b4_owner', 600, y, h, p, shade=mid_shade(rig(CAST['b4_owner'], 600, y, h, p), 1, op=0.3))
    return room('b10', row('b10', SIDES, [600] * 4, t=t), ('black', 'blue', ease(t, 0.0, 1.6)), behind=fig + suspenders(J, mix(WOOD, INK, 0.4)))


# ---------------------------------------------------------------- the morning (b11 to b13)
def beam(k): return poly([(250, 562), (410, 562), (900, 1010), (420, 1010)], mix(AMBER, CREAM, 0.4), opacity=0.26 * k)


def b11(t=None):
    """the sun comes up on that eight: the empty room, the window from blue to dawn, its light on the 8. Moving: the light comes in"""
    k = ease(t, 0.0, 1.6); return room('b11', beam(k), ('blue', 'dawn', k))


def b12(t=None):
    """the movers come, it's still on the table: two movers at the ends, boxes on the floor, the 8 where it was"""
    figs = [extra('extra_wide', x, 800, 100, dict(facing='back', head=-10, shoulders=0.3, roll=r + sway(t, 1.2, 0.5, i), armL=a, armR=b)) for i, (x, r, a, b) in enumerate(((190, 8, (-0.1, 2.3), (0.9, 1.5)), (920, -8, (0.9, 1.5), (-0.1, 2.3))))]
    return room('b12', beam(1) + crowd(figs) + moving_box(470, 1478, 200, 150) + moving_box(690, 1478, 170, 120), ('dawn',))


def b13(t=None):
    """would you have made it?: the 8 on the felt, close, in the morning light. Moving: the light creeps over it"""
    base, dark = plate('felt', pool=(560, 1110, 500, 300)); k = ease(t, 0.0, 2.4); x = -160 + 160 * k
    light_ = poly([(180 + x, 200), (560 + x, 200), (1060 + x, 1400), (520 + x, 1400)], mix(AMBER, CREAM, 0.4), opacity=0.22)
    return doc(base + light_ + ball(560, 1140, 108, eight=True, digit=True) + dark + near_rail(1400, 170))


ANIM = {'b02': 2.4, 'b03': 3.0, 'b04': 1.6, 'b05': 1.8, 'b06': 3.4, 'b07': 3.0, 'b08': 4.4, 'b09': 2.4, 'b10': 1.8, 'b11': 2.2, 'b12': 2.6, 'b13': 3.4}
INSERTS = ('b02', 'b09', 'b13')
SCENES = {k: v for k, v in sorted(globals().items()) if k[0] == 'b' and k[1:3].isdigit() and callable(v)}
