"""story-back-in-five (batch 4, S1): scene id -> drawing (art-direction.md rev 5). Cast: Sal (named: old, thin, flat cap, the 5
ball's orange cardigan; his cue has an orange wrap, the one thing the kid carries back in), the kid (named: a teenager, a blue
hoodie), the hero (back views, grey sleeve), the regulars (extras). Places: the Runout (wide, mid), its front at night
(exterior, once with Sal and once without), five inserts (Sal's bridge, a cloth on the rail, the kid's quarters, Sal's cue in
the kid's hand, the hero's jacket on a stool). The rack itself is always the game's own table."""
from reels.story.art.core import *
from reels.story.art.stage import stage, unframe, WIDE
from reels.story.art.figure import crowd, rig, CAST, BUILDS, LEGS
from reels.story.art.props import cue, ball, chalk, ball_r, TIP, BUTT, CUE_LEN
from reels.story.art.insert import hand, plate, to_world
from reels.story.art.parts_never_missed import quarters, triangle
from reels.story.art.parts_hasnt_played import exterior, case, EXT_NEON
from reels.story.art.parts_b3 import (who, head_box, mid_shade, near_rail, low_shade, under_ui, floor_spill, house_light, back_view, extra,
                                      mid, wall_shadow, neon_box, MIDF, R_INS)

BLUE = '#4B98EE'
BUILDS.setdefault('teen', dict(heads=6.3, torso=2.05, sw=1.72, hw=1.3, sd=0.98, hd=0.95, arm=0.93))
CAST.update({'b4_sal': dict(build='thin', top=ORANGE, legs=LEGS, hair=mix(GREY, CREAM, 0.35), hat=mix(WOOD, AMBER, 0.2), head='flatcap', collar=True, sig={'top', 'hat'}),
             'b4_kid': dict(build='teen', top=BLUE, legs=LEGS, hair=mix(WOOD, INK, 0.35), head='short', hood=True, sig={'top', 'hood'})})
JOINTS, CROWDS, KEEP = {}, {}, {}   # read by the art checks
OLD = mix(SKIN, GREY, 0.22)


def sals(butt, tip, r, fore=1.0):
    """Sal's cue: props.cue with an orange wrap on the butt"""
    out = cue(butt, tip, r=r, fore=fore); tw = max(6.0, TIP * r); bw = tw * BUTT / TIP; L = CUE_LEN * r * fore
    d = sub(butt, tip); k = math.hypot(*d) or 1; d = (d[0] / k, d[1] / k); q = (-d[1], d[0])
    return out + poly([add(add(tip, d, t * L), q, s * (tw + (bw - tw) * t) / 2) for t, s in ((0.74, 1), (0.9, 1), (0.9, -1), (0.74, -1))], ORANGE)


def splanted(u, x, floor, tilt=0.0):
    r = ball_r(u=u); L = 38.5 * r; tip = (x + tilt * L, floor - L); return sals((x, floor), tip, r), tip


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


# ---------------------------------------------------------------- Sal (s03, s04, s04b, s05)
def s03(t=None):
    """Sal racked it, "back in five": Sal beside the table, his cue planted, one open hand up. Moving: the hand comes up on "back in five" """
    u, x = 220.0, 610; up = ease(t, 1.15, 1.6)
    hx, hy = lerp((x + 1.5 * u, 1330), (x + 1.25 * u, 905), up)
    body, J, y = person_mid('s03', 'b4_sal', dict(head=-6 + 6 * up, roll=5 * up + sway(t, 1.2, 0.4), up=True, armR=('at', x - 0.95 * u, 1180), armL=('at', hx, hy), flat={'L': (0.36, 0.6)}, elbowL='down'), x=x, u=u, top=655)
    c, tip = splanted(u, x - 1.0 * u, y)
    fist = ell(x - 1.0 * u, 1186, 0.2 * u, 0.2 * u, OLD)
    return doc(body + c + fist + low_shade(0.6, 1040, 1060) + under_ui())


def street(fig=''):
    KEEP['s04'] = KEEP['s04b'] = [EXT_NEON]
    spill = poly([(280, 1376), (620, 1376), (760, 1720), (100, 1720)], AMBER, opacity=0.2)
    return doc(exterior(figs=fig, door_open=True, rain=False) + spill + under_ui(1560, 0.5))


def s04():
    """he stepped out for some air: the front of the bar, the door open behind him, Sal looking up at the sky"""
    u, x = 118.0, 760; h = BUILDS['thin']['heads'] * u; p = dict(facing='front', head=14, shoulders=0.1, feet=(-0.3, 0.3), armL=(-0.05, 2.5), armR=(-0.05, 2.5))
    fig, J = who('b4_sal', x, 1356, h, p, shade=mid_shade(rig(CAST['b4_sal'], x, 1356, h, p), -1, op=0.4))
    return street(ell(x, 1362, 120, 16, INK, opacity=0.6) + fig)


def s04b():
    """he never came back in: the same street, the same open door, nobody"""
    return street()


def bridge(sid, sleeve, skin, t=None, c_=sals):
    base, dark = plate('felt', pool=(640, 640, 460, 330)); s = 320; r = ball_r(hand=s); rot = -34
    v = (math.cos(math.radians(rot)), math.sin(math.radians(rot))); back = 0.0 if t is None else 42 * (1 - math.cos(2 * math.pi * t / 1.3))
    w = (330, 1000); tip0 = to_world(*w, s, rot, False, (2.05, -0.42)); tip = add(tip0, v, -back); b = add(tip0, v, 2.1 * r)
    c = c_(add(tip, v, -38.5 * r * 0.6), tip, r, 0.6); h_ = lambda layer: hand('bridge', *w, s, rot=rot, cuff=2.6, sleeve=sleeve, skin=skin, layer=layer)
    return doc(base + ball(*b, r) + h_('back') + c + h_('front') + dark + near_rail(1310, 200) + chalk(840, 1450, r=R_INS))


def s05(t=None):
    """forty years he played that table: Sal's bridge hand (orange cuff) on the felt, slow practice strokes"""
    return bridge('s05', ORANGE, OLD, t)


# ---------------------------------------------------------------- the empty table (s06, s07)
def wide(sid, dark, J=None, lit='', **kw):
    KEEP[sid] = ([head_box(J, WIDE)] if J else []) + [neon_box()]
    if J: JOINTS[sid] = J
    return doc(stage(WIDE, lit=lit, dark=dark, floor=floor_spill() + house_light(), door=False, stools=False, **kw) + low_shade(0.3, 1060, 1070))


RACK = triangle(590, 868, 92)


def row(sid, xs, look, k=0, t=None):
    """regulars from behind, heads rolled toward stage x look (one x each)"""
    figs = []; rows = []
    for i, ((x, b, top), lk) in enumerate(zip(xs, look)):
        rows.append((x, b, top)); roll = max(-16, min(16, (lk - x) / 20)) + sway(t, 1.6, 0.35, i * 1.9)
        figs.append(extra(b, x, top, 98, dict(facing='back', head=-6, shoulders=0.25, roll=roll, armL=(-0.02, 2.55), armR=(-0.02, 2.55))))
    n_ = len(rows) // 2; CROWDS[sid] = [(rows[:n_], 1 / WIDE[2], 0), (rows[n_:], 1 / WIDE[2], 0)]
    return crowd(figs)


SIDES = [(130, 'extra_tall', 790), (250, 'extra_wide', 835), (850, 'extra_avg', 805), (965, 'extra_tall', 765)]


def s06(t=None):
    """so nobody touched it: the regulars at both sides, the rack alone in the light. Moving: nobody walks up to it, heads only turn"""
    return wide('s06', row('s06', SIDES, [590] * 4, t=t), lit=RACK)


def s07(t=None):
    """somebody dusts the rail: a hand in a dark sleeve wiping the near rail with a cream cloth; nobody in the frame says whose"""
    base, dark = plate('felt', pool=(560, 720, 500, 330)); dx = 0 if t is None else 120 * math.sin(2 * math.pi * 0.45 * t)
    rail_ = rect(-10, 800, W + 10, 1040, WOOD) + rect(-10, 800, W + 10, 808, mix(WOOD, AMBER, 0.5)) + rect(-10, 1040, W + 10, 1056, mix(WOOD, INK, 0.6)) + rect(-10, 1056, W + 10, H + 10, mix(WOOD, NIGHT, 0.65))
    dots = ''.join(poly([(x, 902), (x + 13, 920), (x, 938), (x - 13, 920)], CREAM) for x in (150, 930))
    x, y = 560 + dx, 905
    cloth = rpoly([(x - 190, y - 40), (x + 120, y - 62), (x + 175, y + 44), (x - 120, y + 74)], 16, CREAM) + poly([(x - 150, y + 10), (x + 150, y - 14), (x + 175, y + 44), (x - 120, y + 74)], mix(CREAM, GREY, 0.35))
    h_ = hand('flat', x + 330, y - 60, 250, rot=172, flip=True, sleeve=mix(INK, GREY, 0.2), cuff=3.4)
    return doc(base + rail_ + dots + cloth + h_ + dark + chalk(170, 862, r=R_INS))


# ---------------------------------------------------------------- the kid (s08, s09, s11, s12, s15)
def s08(t=None):
    """tonight a kid walks in: a teenager in a blue hoodie, a cue case slung on his back. Moving: he comes to a stop and looks up at the table"""
    u = 215.0; e = ease(t, 0.0, 0.9); x = 620 - 70 * (1 - e); bob = 0 if t is None else 8 * abs(math.sin(math.pi * 1.8 * t)) * (1 - e)
    p = dict(head=-16 + 14 * ease(t, 1.0, 1.6), roll=sway(t, 1.2, 0.4), armL=(-0.06, 2.4), armR=(-0.06, 2.4))
    cs = case((x - 1.3 * u, 1360 - bob), (x + 1.0 * u, 560 - bob), 0.42 * u, col=mix(WOOD, AMBER, 0.18))
    body, J, y = person_mid('s08', 'b4_kid', p, x=x, top=665 - bob, u=u, behind=cs)
    strap = cap(add(J['neck'], (0.62 * u, 0.42 * u)), add(J['hip'], (-0.6 * u, -0.5 * u)), 20, mix(WOOD, AMBER, 0.25))      # the case hangs on his back: its two ends show past him
    return doc(body + strap + low_shade(0.6, 1040, 1060) + under_ui())


def s09(t=None):
    """he puts his quarters on that table: blue-cuffed fingers setting the last quarter on a stack on the rail"""
    base, dark = plate('felt', pool=(560, 700, 500, 330)); d = 1 - ease(t, 0.35, 0.95)
    rail_ = rect(-10, 860, W + 10, 1100, WOOD) + rect(-10, 860, W + 10, 868, mix(WOOD, AMBER, 0.5)) + rect(-10, 1100, W + 10, 1116, mix(WOOD, INK, 0.6)) + rect(-10, 1116, W + 10, H + 10, mix(WOOD, NIGHT, 0.65))
    q1 = quarters(350, 985, 92, 3); top = (590, 968 - 70 * d); q2 = quarters(590, 985, 92, 2) + quarters(top[0], top[1] - 28, 92, 1)
    w = sub((top[0] + 78, top[1] - 62), to_world(0, 0, 270, 152, True, (1.32, -0.5)))
    h_ = lambda layer: hand('pinch', *w, 270, rot=152, flip=True, sleeve=BLUE, cuff=3.6, layer=layer)
    return doc(base + rail_ + q1 + h_('back') + q2 + h_('front') + dark)


def s11(t=None):
    """then you see the cue: the butt of Sal's cue, the orange wrap, in the kid's blue-cuffed fist"""
    base, dark = plate('felt', pool=(560, 760, 480, 340)); s = 290; r = ball_r(hand=s); a = math.radians(-24); v = (math.cos(a), math.sin(a)); c0 = add((540, 800), v, sway(t, 5, 0.5))
    L = 38.5 * r; c = sals(add(c0, v, -0.16 * L), add(c0, v, 0.84 * L), r)
    wv = sub(add(c0, v, 165), to_world(0, 0, s, 66, False, (1.05, 0.0)))
    h_ = lambda layer: hand('grip', *wv, s, rot=66, sleeve=BLUE, cuff=3.2, layer=layer)
    return doc(base + h_('back') + c + h_('front') + dark + near_rail(1310, 200))


def kid_and_you(sid, t=None, roll=0.0, hand_=True):
    u, x = 200.0, 690
    p = dict(facing='front', dir=-1, head=2, roll=-6 + roll + sway(t, 1.2, 0.4), lean=0, armL=(-0.05, 2.4), armR=('at', x - 0.95 * u, 1130))
    body, J, y = person_mid(sid, 'b4_kid', p, x=x, top=640, u=u)
    c, tip = splanted(u, x - 1.0 * u, y); fist = ell(x - 1.0 * u, 1136, 0.19 * u, 0.19 * u, SKIN)
    uh = 330.0; hp = dict(facing='back', head=-6, shoulders=0.3, roll=6, armL=(-0.02, 2.5), armR=(-0.02, 2.5)); h = BUILDS['avg']['heads'] * uh
    J0 = rig(CAST['hero'], 170, 0, h, hp); fy = 760 + 0.52 * uh - J0['head'][1]; hero, HJ = who('hero', 170, fy, h, hp, shade=((170, -900), (170, 900), 0.6)); JOINTS[sid] = HJ
    return doc(body + c + fist + low_shade(0.45, 1050, 1066) + hero + under_ui())


def s12(t=None):
    """"Grandpa said somebody owes him a game": the kid, Sal's cue planted beside him, over the hero's shoulder"""
    return kid_and_you('s12', t)


def s13(t=None):
    """you look at the kid: the same two, his chin up"""
    return kid_and_you('s13', t, roll=8)


# ---------------------------------------------------------------- the bar goes quiet (s10), the jacket (s14), the break (s15)
def s10(t=None):
    """the whole bar goes quiet: every head toward the kid at the head of the table; you, from behind, getting up. Moving: the heads turn, then you rise"""
    turn = ease(t, 0.3, 0.8); up = ease(t, 2.0, 2.7)
    look = [lerp((120, 0), (640, 0), turn)[0], lerp((330, 0), (640, 0), turn)[0], lerp((980, 0), (640, 0), turn)[0], lerp((1050, 0), (640, 0), turn)[0]]
    u = 74; h = BUILDS['teen']['heads'] * u; p = dict(facing='front', head=-4, armL=(-0.05, 2.4), armR=(-0.05, 2.4)); kid, KJ = who('b4_kid', 650, 820 + 2.0 * u, h, p, shade=mid_shade(rig(CAST['b4_kid'], 650, 820 + 2.0 * u, h, p), 1, op=0.3))
    hero, J = back_view('hero', 545, 1478 + 190 * (1 - up), 100, head=-8, shoulders=0.25)
    return wide('s10', row('s10', SIDES, look, t=t) + hero, J, lit='', behind=kid)


def s14(t=None):
    """you take off your jacket: the grey jacket dropped over a bar stool, the table's light behind it"""
    drop = 1 - ease(t, 0.0, 0.45); dy = -260 * drop
    seat, floor = 960, 1700
    st = rect(330, seat, 750, seat + 60, mix(WOOD, AMBER, 0.12), r=20) + rect(330, seat + 48, 750, seat + 66, mix(WOOD, INK, 0.3), r=8)
    st += ''.join(poly([(x0, seat + 60), (x0 + 44, seat + 60), (x1 + 40, floor), (x1, floor)], mix(WOOD, INK, 0.3)) for x0, x1 in ((380, 320), (656, 720))) + rect(350, 1360, 730, 1386, mix(WOOD, INK, 0.3))
    g2, g3 = mix(GREY, INK, 0.22), mix(GREY, INK, 0.42)
    jk = (rpoly([(350, 905), (520, 850), (700, 880), (770, 960), (745, 1010), (330, 1010)], 26, GREY) + rpoly([(330, 985), (470, 985), (440, 1230), (350, 1215)], 22, g2) +
          rpoly([(600, 990), (752, 985), (775, 1175), (660, 1200)], 22, GREY) + rpoly([(480, 990), (600, 990), (590, 1120), (500, 1130)], 20, g3) + ell(540, 868, 118, 40, g2, rot=-6) + ell(540, 866, 74, 20, g3, rot=-6))
    return doc(mid() + low_shade(0.35, 1040, 1060) + ell(540, floor, 330, 36, INK, opacity=0.6) + st + g(jk, transform=f'translate(0 {n(dy)})') + under_ui(1540))


def s15(t=None):
    """"your break": the kid's bridge hand (blue cuff), Sal's cue through it, the cue ball ahead"""
    return bridge('s15', BLUE, SKIN, t)


ANIM = {'s03': 3.0, 's05': 2.6, 's06': 4.0, 's07': 3.0, 's08': 3.2, 's09': 2.4, 's10': 3.8, 's11': 2.8, 's12': 2.8, 's13': 1.6, 's14': 1.8, 's15': 2.4}
INSERTS = ('s05', 's07', 's09', 's11', 's15')
SCENES = {k: v for k, v in sorted(globals().items()) if k[0] == 's' and k[1:3].isdigit() and callable(v)}
