"""Parts the batch 4 stories share: movement helpers, a named character in front of the table, a bridge-hand insert, the wide
room with regulars. The art checks read JOINTS, CROWDS and KEEP of the story module, which imports them from here."""
from reels.story.art.core import *
from reels.story.art.stage import stage, unframe, WIDE
from reels.story.art.figure import crowd, rig, CAST, BUILDS, LEGS
from reels.story.art.props import cue, ball, chalk, ball_r
from reels.story.art.insert import hand, plate, to_world
from reels.story.art.parts_b3 import who, head_box, mid_shade, near_rail, low_shade, under_ui, floor_spill, house_light, extra, mid, wall_shadow, neon_box, MIDF, R_INS

JOINTS, CROWDS, KEEP = {}, {}, {}


def ease(t, a, b):
    if t is None: return 1.0
    k = max(0.0, min(1.0, (t - a) / (b - a))); return k * k * (3 - 2 * k)


def sway(t, amp, hz, ph=0.0): return 0.0 if t is None else amp * math.sin(2 * math.pi * hz * t + ph)


def person_mid(sid, name, pose, x=620, top=640, u=220.0, front='', behind='', op=0.35):
    """a named character, mid, in front of the table"""
    p = dict(facing='front', head=-4, shoulders=0.12, feet=(-0.34, 0.36), elbowL='down', elbowR='down'); p.update(pose)
    h = BUILDS[CAST[name]['build']]['heads'] * u; J0 = rig(CAST[name], x, 0, h, dict(p, head=-4)); y = top + 0.52 * u - J0['head'][1]
    J0 = rig(CAST[name], x, y, h, p); fig, J = who(name, x, y, h, p, shade=mid_shade(J0, 1, op=op), over='LR'); KEEP[sid] = [head_box(J)]
    return mid(behind=unframe(MIDF, wall_shadow(J, 240))) + behind + fig, J, y


def bridge(sid, sleeve, skin, t=None, c_=cue):
    base, dark = plate('felt', pool=(640, 640, 460, 330)); s = 320; r = ball_r(hand=s); rot = -34
    v = (math.cos(math.radians(rot)), math.sin(math.radians(rot))); back = 0.0 if t is None else 42 * (1 - math.cos(2 * math.pi * t / 1.3))
    w = (330, 1000); tip0 = to_world(*w, s, rot, False, (2.05, -0.42)); tip = add(tip0, v, -back); b = add(tip0, v, 2.1 * r)
    c = c_(add(tip, v, -38.5 * r * 0.6), tip, r=r, fore=0.6); h_ = lambda layer: hand('bridge', *w, s, rot=rot, cuff=2.6, sleeve=sleeve, skin=skin, layer=layer)
    return doc(base + ball(*b, r) + h_('back') + c + h_('front') + dark + near_rail(1310, 200) + chalk(840, 1450, r=R_INS))


def wide(sid, dark, J=None, lit='', **kw):
    KEEP[sid] = ([head_box(J, WIDE)] if J else []) + [neon_box()]
    if J: JOINTS[sid] = J
    return doc(stage(WIDE, lit=lit, dark=dark, floor=floor_spill() + house_light(), door=False, stools=False, **kw) + low_shade(0.3, 1060, 1070))


def row(sid, xs, look, k=0, t=None):
    """regulars from behind, heads rolled toward stage x look (one x each)"""
    figs = []; rows = []
    for i, ((x, b, top), lk) in enumerate(zip(xs, look)):
        rows.append((x, b, top)); roll = max(-16, min(16, (lk - x) / 20)) + sway(t, 1.6, 0.35, i * 1.9)
        figs.append(extra(b, x, top, 98, dict(facing='back', head=-6, shoulders=0.25, roll=roll, armL=(-0.02, 2.55), armR=(-0.02, 2.55))))
    n_ = len(rows) // 2; CROWDS[sid] = [(rows[:n_], 1 / WIDE[2], 0), (rows[n_:], 1 / WIDE[2], 0)]
    return crowd(figs)


SIDES = [(130, 'extra_tall', 790), (250, 'extra_wide', 835), (850, 'extra_avg', 805), (965, 'extra_tall', 765)]


def held(u, x, floor, tilt=0.0):
    """a cue stood on its butt beside a figure of unit u"""
    r = ball_r(u=u); L = 38.5 * r; return cue((x, floor), (x + tilt * L, floor - L), r=r)


def shoulder(sid, name, t, roll=0.0, give=0.0, front_=None, carry=''):
    """a named character over the hero's shoulder; give: an open hand held out to you; carry: what they hold, drawn over them"""
    u, x = 200.0, 690; p = dict(head=2, roll=-6 + roll + sway(t, 1.2, 0.4), armL=(-0.05, 2.4), armR=(-0.05, 2.4))
    if give: p.update(up=True, armR=('at', *lerp((x - 0.9 * u, 1330), (x - 1.3 * u, 1010), give)), flat={'R': (0.6, 0.3)})
    p.update(front_ or {}); body, J, y = person_mid(sid, name, p, x=x, top=640, u=u)
    uh = 330.0; hp = dict(facing='back', head=-6, shoulders=0.3, roll=6, armL=(-0.02, 2.5), armR=(-0.02, 2.5)); h = BUILDS['avg']['heads'] * uh
    J0 = rig(CAST['hero'], 150, 0, h, hp); fy = 780 + 0.52 * uh - J0['head'][1]; hero, HJ = who('hero', 150, fy, h, hp, shade=((150, -900), (150, 900), 0.6)); JOINTS[sid] = HJ
    return doc(body + carry + low_shade(0.45, 1050, 1066) + hero + under_ui())


def handover(giver, taker, t=None):
    """the cue between two hands: the giver's cuff lets go, the taker's is closed on it"""
    base, dark = plate('felt', pool=(540, 760, 500, 350)); s = 250; r = ball_r(hand=s); a = math.radians(-14); v = (math.cos(a), math.sin(a)); c0 = (540, 800)
    k = ease(t, 0.5, 1.0); L = 38.5 * r; c = cue(add(c0, v, -0.3 * L), add(c0, v, 0.7 * L), r=r)
    def at(d, rot, sl, dy=0.0):
        wv = sub(add(add(c0, v, d), (0, dy)), to_world(0, 0, s, rot, False, (1.05, 0.0))); return lambda layer: hand('grip', *wv, s, rot=rot, sleeve=sl, cuff=3.6, layer=layer)
    b = at(230, 112, taker); g_ = at(-240 - 170 * k, -62, giver, 130 * k)
    return doc(base + g_('back') + b('back') + c + g_('front') + b('front') + dark + near_rail(1310, 200))
