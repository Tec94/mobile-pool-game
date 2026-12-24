"""story-beat-her-dad (batch 4, S2): scene id -> drawing. Cast: her dad (named: broad, grey, a mustache, a maroon shirt), her
(named: about thirty, a bob, the 6 ball's green), the hero (back views, grey sleeve). Places: the Runout (wide, mid, the open
door), three inserts (his cups, the cue changing hands, her bridge). Every shot of the game is the game's own table."""
from reels.story.art.core import *
from reels.story.art.figure import rig, CAST, BUILDS, LEGS
from reels.story.art.props import cue, ball_r
from reels.story.art.insert import hand, plate, to_world
from reels.story.art.parts_the_line import trophy
from reels.story.art.parts_b3 import who, head_box, mid_shade, near_rail, low_shade, under_ui, back_view, GREEN, MAROON
from reels.story.art.parts_b4 import ease, sway, person_mid, bridge, wide, JOINTS, CROWDS, KEEP

CAST.update({'b4_dad': dict(build='wide', top=MAROON, legs=LEGS, hair=mix(GREY, CREAM, 0.2), head='short', mustache=True, collar=True, sig={'top'}),
             'b4_her': dict(build='slim', top=GREEN, legs=LEGS, hair=mix(WOOD, INK, 0.5), head='short', add='bob', sig={'top'})})


def held(u, x, floor, tilt=0.0):
    """a cue stood on its butt beside a figure of unit u"""
    r = ball_r(u=u); L = 38.5 * r; return cue((x, floor), (x + tilt * L, floor - L), r=r)


def front(name, x, y, u, pose, op=0.3):
    """a named character front-on at any size, feet on y"""
    h = BUILDS[CAST[name]['build']]['heads'] * u; p = dict(facing='front', head=-4, armL=(-0.05, 2.4), armR=(-0.05, 2.4)); p.update(pose)
    return who(name, x, y, h, p, shade=mid_shade(rig(CAST[name], x, y, h, p), 1, op=op))


def d01(t=None):
    """he reached for his cue: her dad beside the table, his hand closing on it. Moving: the hand comes up from his side to the cue"""
    u, x = 215.0, 640; k = ease(t, 1.1, 1.7); at = lerp((x - 1.25 * u, 1420), (x - 1.05 * u, 1130), k)
    body, J, y = person_mid('d01', 'b4_dad', dict(head=-3, roll=sway(t, 1.0, 0.4), armR=('at', *at), armL=(-0.06, 2.4)), x=x, u=u, top=640)
    fist = ell(*add(at, (0, 6)), 0.19 * u, 0.19 * u, SKIN) if k > 0.6 else ''
    return doc(body + held(u, x - 1.05 * u, y) + fist + low_shade(0.6, 1040, 1060) + under_ui())


def d02(t=None):
    """eleven years league champion: eleven cups on two shelves. Moving: they come up one by one"""
    out = rect(-10, -10, W + 10, H + 10, mix(WOOD, INK, 0.62)) + ell(500, 850, 620, 560, mix(WOOD, AMBER, 0.18), opacity=0.4)
    spots = [(150 + 140 * i, 800) for i in range(6)] + [(220 + 140 * i, 1130) for i in range(5)]
    for y in (800, 1130): out += rect(60, y, 940, y + 26, WOOD) + rect(60, y, 940, y + 6, mix(WOOD, AMBER, 0.5)) + rect(60, y + 26, 940, y + 60, INK, opacity=0.3)
    for i, (x, y) in enumerate(spots):
        k = ease(t, 0.1 + 0.13 * i, 0.3 + 0.13 * i)
        if k > 0: out += g(trophy(x, y, 0.62), opacity=k, transform=f'translate(0 {n(-26 * (1 - k))})')
    return doc(out + under_ui(1500))


def d03(t=None):
    """door opens, it's her: the lit doorway, the leaf swung in, her in it. Moving: the leaf swings, then she stops"""
    k = ease(t, 0.0, 0.55); x0, y0, x1, y1 = 360, 470, 760, 1430; e = ease(t, 0.3, 1.0); u = 124 + 6 * e
    room = rect(-10, -10, W + 10, H + 10, mix(WOOD, INK, 0.66)) + rect(-10, 1430, W + 10, H + 10, mix(WOOD, INK, 0.78)) + rect(x0 - 26, y0 - 26, x1 + 26, y1, mix(WOOD, AMBER, 0.16))
    way = rect(x0, y0, x1, y1, mix(CREAM, AMBER, 0.55)) + rect(x0, y0, x1, y0 + 170, mix(CREAM, AMBER, 0.4))
    spill = poly([(x0, y1), (x1, y1), (x1 + 190, 1880), (x0 - 190, 1880)], AMBER, opacity=0.2 * k + 0.04)
    ex = x1 - (x1 - x0) * (1 - k) if k < 1 else x1 + 0.0
    leaf = poly([(x0, y0), (ex if k < 1 else x0 + 4, y0), (ex if k < 1 else x0 + 4, y1), (x0, y1)], mix(NIGHT, WOOD, 0.45)) if k < 1 else ''
    shut = rect(x0 + (x1 - x0) * k, y0, x1, y1, mix(NIGHT, WOOD, 0.45)) if k < 1 else ''
    open_ = poly([(x1, y0), (x1 + 120, y0 + 60), (x1 + 120, y1 + 70), (x1, y1)], mix(NIGHT, WOOD, 0.5)) if k >= 1 else ''
    fig, J = front('b4_her', 560, 1440, u, dict(head=4, roll=sway(t, 1.0, 0.4)), op=0.25); KEEP['d03'] = [head_box(J)]
    return doc(room + way + spill + ell(560, 1444, 120, 16, INK, opacity=0.45) + fig + shut + open_ + under_ui(1560, 0.5))


def three(sid, t, her, dad, you):
    """the wide room: her behind the table, her dad and you from behind on this side"""
    fig, KJ = front('b4_her', 545, 975, 62, her)
    a, _ = back_view('b4_dad', 340, 1478, 100, head=-6, shoulders=0.2, **dad); b, J = back_view('hero', 775, 1478, 98, head=-6, shoulders=0.25, **you)
    return wide(sid, a + b, J, behind=fig)


def d04(t=None):
    """what are you two playing for? nobody answers: both of you, backs to us, and her across the table. Moving: you two look at each other"""
    k = ease(t, 1.5, 1.9) if t is not None else 0
    return three('d04', t, dict(roll=sway(t, 1.2, 0.5)), dict(roll=8 * k), dict(roll=-8 * k))


def shoulder(sid, name, t, roll=0.0, give=0.0, front_=None):
    """a named character over the hero's shoulder; give: an open hand held out to you"""
    u, x = 200.0, 690; p = dict(head=2, roll=-6 + roll + sway(t, 1.2, 0.4), armL=(-0.05, 2.4), armR=(-0.05, 2.4))
    if give: p.update(up=True, armR=('at', *lerp((x - 0.9 * u, 1330), (x - 1.3 * u, 1010), give)), flat={'R': (0.6, 0.3)})
    p.update(front_ or {}); body, J, y = person_mid(sid, name, p, x=x, top=640, u=u)
    uh = 330.0; hp = dict(facing='back', head=-6, shoulders=0.3, roll=6, armL=(-0.02, 2.5), armR=(-0.02, 2.5)); h = BUILDS['avg']['heads'] * uh
    J0 = rig(CAST['hero'], 150, 0, h, hp); fy = 780 + 0.52 * uh - J0['head'][1]; hero, HJ = who('hero', 150, fy, h, hp, shade=((150, -900), (150, 900), 0.6)); JOINTS[sid] = HJ
    return doc(body + low_shade(0.45, 1050, 1066) + hero + under_ui())


def d05(t=None):
    """she looks at you: "give me the cue". Moving: her open hand comes out"""
    return shoulder('d05', 'b4_her', t, give=ease(t, 1.7, 2.1))


def d06(t=None):
    """you hand it over: the cue between two hands, your grey cuff letting go, her green one closed on it"""
    base, dark = plate('felt', pool=(540, 760, 500, 350)); s = 250; r = ball_r(hand=s); a = math.radians(-14); v = (math.cos(a), math.sin(a)); c0 = (540, 800)
    k = ease(t, 0.5, 1.0); L = 38.5 * r; c = cue(add(c0, v, -0.3 * L), add(c0, v, 0.7 * L), r=r)
    def at(d, rot, flip, sl, dy=0.0):
        wv = sub(add(add(c0, v, d), (0, dy)), to_world(0, 0, s, rot, flip, (1.05, 0.0))); return lambda layer: hand('grip', *wv, s, rot=rot, flip=flip, sleeve=sl, cuff=3.6, layer=layer)
    her = at(230, 112, False, GREEN); you = at(-240 - 170 * k, -62, False, GREY, 130 * k)
    return doc(base + you('back') + her('back') + c + you('front') + her('front') + dark + near_rail(1310, 200))


def d07(t=None):
    """she doesn't even chalk: her bridge hand on the felt, the chalk cube left on the rail"""
    return bridge('d07', GREEN, SKIN, t)


def d08(t=None):
    """her dad starts laughing: his head goes back, his shoulders shake, the cue still in his fist"""
    u, x = 215.0, 640; k = ease(t, 0.2, 0.7); sh = 0 if t is None else 7 * abs(math.sin(2 * math.pi * 2.2 * t)) * k
    body, J, y = person_mid('d08', 'b4_dad', dict(head=-3 + 15 * k, shoulders=0.12 + 0.25 * k, armR=('at', x - 1.05 * u, 1130), armL=(0.1, 1.9)), x=x, u=u, top=640 - sh)
    return doc(body + held(u, x - 1.05 * u, y) + ell(x - 1.05 * u, 1136, 0.19 * u, 0.19 * u, SKIN) + low_shade(0.6, 1040, 1060) + under_ui())


def d09(t=None):
    """"I just wanted to see if you'd hand it to her": her dad over your shoulder, one open hand"""
    return shoulder('d09', 'b4_dad', t, give=ease(t, 0.3, 0.8))


def d10(t=None):
    """the question: her across the table with the cue, the two of you on this side"""
    return three('d10', t, dict(roll=sway(t, 1.6, 0.6), armR=(0.35, 1.5)), dict(roll=sway(t, 1.5, 0.5)), dict(roll=0))


ANIM = {'d01': 3.2, 'd02': 3.2, 'd03': 2.4, 'd04': 3.0, 'd05': 3.2, 'd06': 1.6, 'd07': 2.4, 'd08': 2.4, 'd09': 2.6, 'd10': 3.6}
INSERTS = ('d02', 'd06', 'd07')
SCENES = {k: v for k, v in sorted(globals().items()) if k[0] == 'd' and k[1:3].isdigit() and callable(v)}
