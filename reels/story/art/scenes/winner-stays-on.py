"""story-winner-stays-on: scene id -> drawing (art-direction.md 4-5: the Runout stage; the old man in his flat cap and green
cardigan is the second named character, introduced in the s02 mid; the funeral is the exterior seen through the window)."""
from reels.story.art.core import *
from reels.story.art.stage import stage, unframe, to_frame, WIDE, MID, OTS, BULB, TABLE, WALL
from reels.story.art.figure import figure, crowd, rig, CAST, BUILDS, LEGS, CARDIGAN, says, crowd_row
from reels.story.art.props import cue, ball, chalk, pint, neon
from reels.story.art.insert import hand, plate, to_world

JOINTS, CROWDS, KEEP = {}, {}, {}   # scene id -> joints / crowd rows (rule 10.2) / frame boxes that stay 60 px inside (rule 10)
OLD_H = 6.5 * 100                  # the old man's height at the stage's head unit (6.5 heads, art-direction 3)
SLEEVE = mix(YELLOW, WOOD, 0.35)   # the regular's yellow work shirt (s03)
BILLS = mix(FELT, CREAM, 0.15)


def head_box(f, J):
    (cx, cy), hx, hy = J['head'], 0.42 * J['u'], 0.52 * J['u']; box = (cx - hx, cy - hy, cx + hx, cy + hy)
    if not f: return box
    a, b = to_frame(f, box[:2]), to_frame(f, box[2:]); return (*a, *b)


def placed(name, x, top, u, pose):
    """(h, feet y) that put the head's top on y top at head unit u"""
    h = BUILDS[CAST[name]['build']]['heads'] * u; J = rig(CAST[name], x, 0, h, pose); return h, top + 0.52 * u - J['head'][1]


def shooter(name, x, feet, h, d=1, lean=58, head=28, bridge_y=None, reach=2.4, back=0.15):
    """the side-on shooting stance: bent over the felt, the bridge arm out, the grip hand back by the hip (back: how far)"""
    u = h / BUILDS[CAST[name]['build']]['heads']
    p = dict(facing='side', dir=d, lean=lean, head=head, feet=(-0.7, 0.9), knee=-d, bend=0.2)
    J = rig(CAST[name], x, feet, h, p); S = J['SL']
    by = bridge_y if bridge_y is not None else S[1] + 1.6 * u
    p.update(armL=('at', S[0] + d * reach * u, by), elbowL='down', armR=('at', J['hip'][0] - d * back * u, J['hip'][1] + 0.25 * u), elbowR='down')
    return p, rig(CAST[name], x, feet, h, p)


def over_felt(body, hip, cut=860):
    """a figure behind the table bent over it: drawn over the felt, its legs hidden below the felt's far edge"""
    cid = uid('over')
    return (f'<defs><clipPath id="{cid}"><path clip-rule="evenodd" d="M-4000,-4000 H4000 V4000 H-4000 Z '
            f'M-4000,{n(cut)} H{n(hip[0] + 90)} V{n(cut + 45)} H4000 V4000 H-4000 Z"/></clipPath></defs>' + g(body, clip_path=f'url(#{cid})'))


def behind_table(name, x, h, d=1, hip_y=830, **kw):
    p, J0 = shooter(name, x, 1330, h, d=d, **kw); feet = 1330 + hip_y - J0['hip'][1]
    p, J0 = shooter(name, x, feet, h, d=d, **kw); f, J = figure(name, x, feet, h, p)
    return f, J, cue(J['HR'], add(J['HL'], (14 * d, -4)), w=10)


def quarters(x, y, k, rx, gap=3):
    """a stack of k quarters (Amber discs, 3 px Ink gaps), bottom centre on (x, y), rx wide"""
    t = rx * 0.22; out = ''
    for i in range(k):
        yy = y - i * (t + gap); out += ell(x, yy, rx, rx * 0.3, mix(AMBER, INK, 0.35)) + rect(x - rx, yy - t, x + rx, yy, mix(AMBER, INK, 0.35)) + ell(x, yy - t, rx, rx * 0.3, AMBER)
    return out


MIDW = (424, 648, 3.07)   # the mid with the set lowered: the caption band falls on the table's dark body, the felt above it
MIDP = (424, 640, 3.07)   # the same for a push: the far rail's lit edge clears the pushed-in HUD box


def lamp_pool(cx, cy, rx, ry, glow=True):
    hole = f'M{n(cx - rx)},{n(cy)} A{n(rx)},{n(ry)} 0 1,0 {n(cx + rx)},{n(cy)} A{n(rx)},{n(ry)} 0 1,0 {n(cx - rx)},{n(cy)} Z'
    return path(f'M-10,-10 H{W + 10} V{H + 10} H-10 Z {hole}', INK, fill_rule='evenodd', opacity=0.62) + (ell(cx, cy, rx * 0.9, ry * 0.9, 'url(#pool)') if glow else '')


def s01():
    """hook, wide: the old man behind the table mid-stroke, cue drawn back; a row of quarter stacks on the far rail; the
    challengers waiting in the shadows by the wall and the bar; the neon on"""
    s = WIDE[2]
    old, J, c = behind_table('oldman', 400, OLD_H, bridge_y=890, back=0.6)
    coins = ''.join(quarters(x, 806, k, 13) for x, k in ((300, 4), (336, 3), (372, 5), (408, 2)))
    figs = []; row = crowd_row((110, 205, 905, 1010), 640, seed=1, k=1 / s); CROWDS['s01'] = [(row, 1 / s, 0)]
    for x, b, top in row:
        u = 92; pose = dict(facing='tq', dir=1 if x < 500 else -1, head=-10, armL=(-0.1, 2.45), armR=(-0.2, 2.4))
        h = BUILDS[CAST[b]['build']]['heads'] * u; J0 = rig(CAST[b], x, 0, h, pose)
        figs.append(figure(b, x, top + 0.52 * u - J0['head'][1], h, pose, lit=False, bulb=BULB, rim=4 / s))
    floor = poly([(280, 1340), (840, 1340), (820, 1640), (180, 1640)], mix(NIGHT, WOOD, 0.5))
    KEEP['s01'] = [head_box(WIDE, J)]
    return doc(stage(WIDE, lit=over_felt(old + c, J['hip']) + coins, behind_dark=crowd(figs), floor=floor, stools=False))


def s02():
    """mid: the old man beside the table, three-quarter, chalking his cue without looking at it, head turned away and up
    (he owns the place); the cue upright, the chalk cube at the tip"""
    u = 250.0; x = 560
    pose = dict(facing='tq', dir=-1, head=14, roll=6, shoulders=0.05, hip=0.2, feet=(-0.3, 0.35), elbowL='down', elbowR='down',
                reach={'R': (0.35, 0.8)})
    h, y = placed('oldman', x, 520, u, pose)
    J0 = rig(CAST['oldman'], x, y, h, pose); hc = J0['head']
    tip = (hc[0] + 0.75 * u, hc[1] + 0.55 * u)
    pose.update(armR=('at', tip[0] - 0.05 * u, tip[1] + 0.2 * u), armL=('at', tip[0] - 0.1 * u, J0['hip'][1] + 0.1 * u))
    J0 = rig(CAST['oldman'], x, y, h, pose); m = lerp(J0['hip'], J0['neck'], 0.5)
    old, J = figure('oldman', x, y, h, pose, shade=((m[0] - 1000, m[1] - 350), m, 0.6), over='R')
    c = cue((tip[0], 1960), tip, w=14, joint=0.8)
    ch = chalk(tip[0] + 6, tip[1] - 30, 120)
    KEEP['s02'] = [head_box(None, J)]
    return doc(stage(MIDW, chalkboard=False) + c + old + ch)


def s03(sleeve=SLEEVE):
    """insert: a heavy hand in a yellow work-shirt sleeve setting a stack of quarters on the table's wooden rail, the
    felt beyond; the table's body and a pint on the floor below"""
    base, dark = plate('felt', pool=(560, 700, 500, 300))
    rail = rect(-10, 900, W + 10, 1060, mix(WOOD, AMBER, 0.15)) + rect(-10, 900, W + 10, 908, mix(WOOD, AMBER, 0.5)) + rect(-10, 1060, W + 10, 1100, mix(WOOD, INK, 0.45))
    body = rect(-10, 1100, W + 10, 1940, NIGHT) + rect(-10, 1100, W + 10, 1480, mix(WOOD, INK, 0.65)) + rect(140, 1480, 240, 1940, mix(WOOD, INK, 0.7))
    stack = quarters(470, 990, 5, 80) + quarters(700, 990, 3, 80)
    hd = hand('pinch', 1010, 640, 300, rot=150, sleeve=sleeve, cuff=2.0)
    q = to_world(1010, 640, 300, 150, False, (1.42, -0.56))
    top = rect(q[0] - 80, q[1] + 2, q[0] + 80, q[1] + 16, mix(AMBER, INK, 0.35)) + ell(q[0], q[1] + 2, 80, 24, AMBER)      # the quarter in his fingers
    floor = poly([(-10, 1480), (W + 10, 1480), (W + 10, 1940), (-10, 1940)], mix(NIGHT, WOOD, 0.5)) + rect(140, 1100, 240, 1940, mix(WOOD, INK, 0.7))   # the lamp's spill on the floor, the leg
    return doc(base + rail + body + stack + dark + floor + hd + top + pint(880, 1590, 170))


def s05():
    """mid: the road player, lean, ponytail, Ink vest over bare arms, a cue case slung on his back, slapping a rubber-banded
    roll of bills onto the near rail"""
    u = 230.0; x = 700
    pose = dict(facing='tq', dir=1, head=12, shoulders=0.3, lean=10, hip=-0.3, feet=(-0.3, 0.35), elbowR='down', armL=(-0.15, 2.45))
    h, y = placed('ponytail', x, 560, u, pose)
    J0 = rig(CAST['ponytail'], x, y, h, pose); pose.update(armR=('at', 760, 985))   # the roll lands at x 680-850, clear of the IG buttons
    J0 = rig(CAST['ponytail'], x, y, h, pose); m = lerp(J0['hip'], J0['neck'], 0.5)
    sl = J0['SL']; case = cap((sl[0] - 120, J0['hip'][1] + 120), (sl[0] + 110, sl[1] - 210), 64, mix(WOOD, INK, 0.45))
    pl, J = figure('ponytail', x, y, h, pose, shade=((x, -5000), (x, 1066), 0.62))   # the lamp is above: below the rail line he is in the table's shadow
    H = J['HR']; roll = rect(H[0] - 80, H[1] + 10, H[0] + 90, H[1] + 120, BILLS, r=30) + rect(H[0] - 10, H[1] + 10, H[0] + 14, H[1] + 120, RED)
    KEEP['s05'] = [head_box(None, J)]
    return doc(stage(MIDP, chalkboard=False) + case + pl + roll)


def across(u, x, top, pose_kw=None):
    """the old man across the table behind the far rail, facing us (frame coords, lit by the lamp): (svg, joints)"""
    pose = dict(facing='front', head=-4, shoulders=0.1, armL=(-0.1, 2.45), armR=(-0.1, 2.45)); pose.update(pose_kw or {})
    h, y = placed('oldman', x, top, u, pose); return figure('oldman', x, y, h, pose)


def listener(lu=260.0, head=-10, shoulders=0.2, x=170, top=1360):
    """the hero from behind in the foreground: hood and shoulders in the shade (an OTS: big, over the caption column)"""
    lpose = dict(facing='back', head=head, shoulders=shoulders, arms='')
    lh, ly = placed('hero', x, top, lu, lpose)
    return figure('hero', x, ly, lh, lpose, shade=((x, -5000), (x, -4000), 0.6))


def beads():
    """the score wire across the wall above the HUD box (stage coords, OTS frame y ~250): a dark wire, Wood beads pushed to
    both ends, a few counted out in the middle"""
    y = 668; out = cap((300, y), (900, y), 1.2, mix(GREY, INK, 0.55))
    xs = [440 + i * 9 for i in range(6)] + [600, 640, 652] + [700 + i * 9 for i in range(7)]
    return out + ''.join(ell(x, y, 4, 4, mix(WOOD, AMBER, 0.15)) for x in xs)


def s07():
    """insert, the s03 rail again: your hand, in the grey hoodie sleeve, setting your quarter on the stack (review A5: the
    OTS read as quarters held up in a fist)"""
    return s03(sleeve=GREY)


WL, WX, WY = 26, 0.68, 0.62   # s11 whisper: lean toward the hero, hand centre ahead of the face at mouth height (units)


def s11():
    """close: the old man leans in across the table toward the hero, a hand cupped beside his mouth, out in front of the
    face and clear of it (a whisper, not a hand on the head); the hero's hood and shoulder in the foreground"""
    u = 300.0; x = 840
    pose = dict(facing='tq', dir=-1, head=-8, shoulders=0.2, hip=0.2, feet=(-0.3, 0.4), elbowR=-1, armR=(0.1, 2.5))
    h, y = placed('oldman', x, 620, u, pose); h, y = placed('oldman', x, 620, u, says('oldman', x, y, h, pose))
    pose = dict(says('oldman', x, y, h, pose), lean=WL)
    hu = h / BUILDS[CAST['oldman']['build']]['heads']; hc = rig(CAST['oldman'], x, y, h, pose)['head']
    pose['armL'] = ('at', hc[0] - WX * hu, hc[1] + WY * hu + 120)   # review A6: 120 px lower, beside the chin, not the cap brim     # review A5: the says hand read as a facepalm at the temple
    J0 = rig(CAST['oldman'], x, y, h, pose); m = lerp(J0['hip'], J0['neck'], 0.5)
    old, J = figure('oldman', x, y, h, pose, shade=((x, -5000), (x, 1066), 0.62), over='L')
    hero, _ = listener()
    KEEP['s11'] = [head_box(None, J)]
    return doc(stage(MIDP, chalkboard=False) + old + hero)


def s12():
    """OTS: the hero laughing, head thrown back, shoulders up (foreground, from behind); across the table the old man
    stares back, not smiling"""
    old, J = across(215, 800, 380, dict(head=-2))
    hero, LJ = listener(330, head=28, shoulders=0.8, x=420, top=930)
    KEEP['s12'] = [head_box(None, J), head_box(None, LJ)]
    return doc(stage(OTS, chalkboard=False, behind=unframe(OTS, old), deco=beads()) + hero)


DOOR = mix(WOOD, INK, 0.55); STREET = mix(NIGHT, AMBER, 0.35); COAT = mix(WOOD, AMBER, 0.2)
WIDED = (20, 58, 1.25)    # the wide moved 40 stage px left: the front door (stage x -20..190) comes into the left edge


def door(x0, y0, x1, y1, ajar=0.0):
    """the bar's front door, frame coords: Wood frame, a darker scuffed slab with two panels and a small window of street
    light, a brass knob; ajar > 0 opens it (the night outside shows)"""
    fr = 22; out = rect(x0 - fr, y0 - fr, x1 + fr, y1, mix(WOOD, INK, 0.35))
    if ajar:
        out += rect(x0, y0, x1, y1, mix(NIGHT, CHALK, 0.12)) + ell((x0 + x1) / 2, y0 + 0.3 * (y1 - y0), 26, 26, STREET)   # the street lamp outside
        x1 = x0 + (x1 - x0) * (1 - ajar)
    w, h = x1 - x0, y1 - y0
    out += rect(x0, y0, x1, y1, DOOR)
    out += rect(x0 + 0.14 * w, y0 + 0.36 * h, x1 - 0.14 * w, y0 + 0.62 * h, mix(DOOR, INK, 0.35), r=6) + rect(x0 + 0.14 * w, y0 + 0.68 * h, x1 - 0.14 * w, y0 + 0.92 * h, mix(DOOR, INK, 0.35), r=6)
    out += rect(x0 + 0.25 * w, y0 + 0.08 * h, x1 - 0.25 * w, y0 + 0.28 * h, STREET) + rect(x0 + 0.25 * w, y0 + 0.08 * h, x1 - 0.25 * w, y0 + 0.11 * h, mix(STREET, INK, 0.4))
    out += ell(x1 - 0.12 * w, y0 + 0.55 * h, 0.035 * w, 0.035 * w, mix(DOOR, AMBER, 0.6))
    return out + cap((x0 + 0.3 * w, y0 + 0.75 * h), (x0 + 0.55 * w, y0 + 0.73 * h), 4, mix(DOOR, CREAM, 0.25))   # a scuff


def coat(hx, hy, k=1.0):
    """the old brown coat on its hook (frame coords, hook at (hx, hy), k scales it)"""
    P = lambda dx, dy: (hx + k * dx, hy + k * dy)
    out = rpoly([P(-40, 24), P(40, 24), P(92, 90), P(104, 640), P(-104, 640), P(-92, 90)], 26 * k, COAT)
    out += poly([P(0, 60), P(12, 640), P(-12, 640)], mix(COAT, INK, 0.4))                                              # the opening
    out += cap(P(-86, 100), P(-112, 560), 46 * k, mix(COAT, INK, 0.22)) + cap(P(86, 100), P(112, 560), 46 * k, mix(COAT, INK, 0.22))   # sleeves
    return out + cap(P(-38, 36), P(38, 36), 30 * k, mix(COAT, INK, 0.1)) + cap(P(0, -20), P(0, 24), 12 * k, mix(GREY, INK, 0.3))   # collar, hook


def s13():
    """the door from inside: the scuffed front door with its small window of street light, a thick pale layer of dust on
    the floor in front of it, an old brown coat on a hook beside it, untouched"""
    out = rect(0, 0, W, H, WALL) + rect(0, 0, W, 300, NIGHT) + rect(0, 1500, W, H, INK) + rect(0, 1492, W, 1502, mix(WOOD, INK, 0.45))
    out += door(300, 520, 720, 1500) + rect(300, 1496, 720, 1502, AMBER)                                   # light under the door
    out += ell(510, 1560, 400, 44, mix(INK, GREY, 0.3)) + ell(470, 1548, 250, 22, mix(INK, GREY, 0.38))   # the dust, no footprints
    out += ''.join(ell(x, y, r, r, mix(INK, GREY, 0.45)) for x, y, r in ((230, 1530, 6), (760, 1575, 5), (640, 1538, 4), (330, 1580, 5)))
    out += coat(930, 700)
    out += ''.join(ell(x, y, r, r, mix(COAT, GREY, 0.5)) for x, y, r in ((890, 760, 7), (982, 748, 6)))   # dust on the shoulders
    return doc(out + lamp_pool(560, 760, 620, 900, glow=False))


def s14():
    """through the bar's window: a funeral procession, black cars and black umbrellas, passes in the wet street; in the
    foreground the old man's back (cap, cardigan), one hand flat on the glass"""
    x0, y0, x1, y1 = 90, 540, 990, 1500
    out = rect(0, 0, W, H, WALL) + rect(0, 0, W, 300, NIGHT)
    st = rect(x0, y0, x1, y1, mix(NIGHT, CHALK, 0.15)) + rect(x0, 1120, x1, y1, mix(NIGHT, GREY, 0.25))   # sky, wet street
    st += rect(x0, 640, 340, 1120, mix(NIGHT, INK, 0.3)) + rect(700, 700, x1, 1120, mix(NIGHT, INK, 0.3))      # buildings across the street
    st += ''.join(rect(x, y, x + 46, y + 64, mix(STREET, INK, 0.35)) for x, y in ((150, 720), (240, 860), (760, 780), (880, 900)))
    for cx in (230, 640):   # two black cars, long and low
        st += rpoly([(cx - 190, 1150), (cx - 120, 1080), (cx + 110, 1080), (cx + 190, 1150), (cx + 200, 1210), (cx - 200, 1210)], 18, INK)
        st += ''.join(ell(cx + d, 1212, 32, 32, mix(INK, GREY, 0.2)) for d in (-120, 120))
    for ux, uy in ((430, 1010), (500, 1030), (860, 1000), (930, 1020)):   # mourners: an umbrella dome over a dark body
        st += rect(ux - 24, uy + 20, ux + 24, uy + 170, INK, r=12) + path(f'M{ux - 70},{uy + 30} A70,58 0 0,1 {ux + 70},{uy + 30} Z', INK) + rect(ux - 3, uy + 30, ux + 3, uy + 60, INK)
    st += ''.join(cap((x, y), (x - 10, y + 40), 2, mix(CHALK, CREAM, 0.4), opacity=0.35) for x, y in ((160, 600), (420, 680), (610, 610), (820, 700), (300, 940), (930, 640)))   # rain
    out += st + rect(x0 - 30, y0 - 30, x1 + 30, y0, mix(WOOD, INK, 0.3)) + rect(x0 - 30, y1, x1 + 30, y1 + 40, mix(WOOD, INK, 0.3)) + rect(530, y0, 550, y1, mix(WOOD, INK, 0.3))
    u = 330.0; x = 690   # 150 px left of the first draft: his head clears the IG right column
    pose = dict(facing='back', head=6, shoulders=0.2, feet=(-0.3, 0.3), elbowR='down', armR=(-0.1, 2.5), armL=('at', 440, 1330), elbowL='down', flat={'L': (0.36, 0.62)})
    h, y = placed('oldman', x, 840, u, pose)
    old, J = figure('oldman', x, y, h, pose, shade=((x, -5000), (x, -4000), 0.6))
    KEEP['s14'] = [head_box(None, J)]
    return doc(out + rect(0, 1500, W, H, INK) + old)


def s15():
    """insert, the grip: a hand in a green cardigan sleeve clamped on the table's wooden rail, knuckles pale, the
    challengers' quarter stacks beside it; the front door far behind, out of focus, a line of light under it; the table's
    apron, its leg and a pint on the floor below"""
    base = rect(0, 0, W, H, INK) + rect(640, 140, 900, 560, mix(DOOR, INK, 0.45)) + rect(640, 554, 900, 562, mix(AMBER, INK, 0.35))   # the door, soft
    felt = rect(-10, 580, W + 10, 700, mix(FELT, INK, 0.35))
    rail = rect(-10, 700, W + 10, 1010, mix(WOOD, AMBER, 0.1)) + rect(-10, 700, W + 10, 712, mix(WOOD, AMBER, 0.5)) + rect(-10, 1010, W + 10, 1060, mix(WOOD, INK, 0.5))
    apron = rect(-10, 1060, W + 10, 1940, mix(WOOD, INK, 0.72))
    ret = (quarters(860, 960, 6, 70) + quarters(960, 960, 3, 70)                                        # the challengers' quarters on the rail
           + poly([(-10, 1480), (W + 10, 1480), (W + 10, 1940), (-10, 1940)], mix(NIGHT, WOOD, 0.5)) + rect(140, 1060, 240, 1940, mix(WOOD, INK, 0.8))
           + pint(800, 1590, 170))                                                                          # the floor, the table's leg, a pint
    s = 330; w = (560, 520); rot = 90
    hd = hand('grip', *w, s, rot=rot, sleeve=CARDIGAN, cuff=1.8)
    kn = ''.join(ell(*to_world(*w, s, rot, False, p), 16, 10, mix(SKIN, CREAM, 0.6)) for p in ((0.86, -0.3), (0.9, -0.1), (0.88, 0.1), (0.84, 0.28)))   # the knuckles go white
    dark = lamp_pool(560, 780, 520, 360)
    return doc(base + felt + rail + apron + dark + ret + hd + kn)


def s16():
    """wide: the old man stands at the table and watches a line of young challengers, coats on, laughing, walk out of the
    open front door into the night"""
    s = WIDED[2]; u0 = 98
    pose = dict(facing='tq', dir=-1, head=-6, shoulders=0.1, feet=(-0.3, 0.3), armL=(-0.1, 2.45), armR=('at', 470, 1000), elbowR='down')
    h, y = placed('oldman', 470, 640, u0, pose); old, J = figure('oldman', 470, y, h, pose, shade=((470, 0), (470, 1010), 0.55))
    figs = []
    row = crowd_row((40, 140, 245), 690, seed=2, k=1 / s); CROWDS['s16'] = [(row, 1 / s, 0)]
    for i, (x, b, top) in enumerate(row):   # walking left, out: the last one looks back laughing
        p = dict(facing='tq' if i == 2 else 'back', dir=-1, head=18 if i == 2 else -4, feet=(-0.45, 0.4), armL=(-0.35, 2.4), armR=(0.3, 2.4))
        hh, yy = placed(b, x, top, 92, p); figs.append(figure(b, x, yy, hh, p, lit=False, bulb=BULB, rim=4 / s))
    floor = poly([(280, 1340), (840, 1340), (820, 1640), (180, 1640)], mix(NIGHT, WOOD, 0.5))
    KEEP['s16'] = [head_box(WIDED, J)]
    dr = unframe(WIDED, door(*to_frame(WIDED, (14, 556)), *to_frame(WIDED, (156, 1340)), ajar=0.85))
    return doc(stage(WIDED, door=False, dark=dr + crowd(figs) + old, floor=floor, neon_on=True, chalkboard=False))


def s17():
    """close: the old man, three-quarter back (review A6: no frontal face), tired, looking down the table, the cone lamp
    on him, the red neon on his near shoulder only; flat colours on the head"""
    u = 300.0; x = 560; pose = dict(facing='tq', dir=1, head=-12, shoulders=0.25, feet=(-0.3, 0.3), armL=(-0.1, 2.5), armR=(-0.1, 2.5))
    h, y = placed('oldman', x, 600, u, pose)
    J0 = rig(CAST['oldman'], x, y, h, pose); m = lerp(J0['hip'], J0['neck'], 0.75)
    nk = (x, J0['neck'][1] + 40); old, J = figure('oldman', x, y, h, pose, shade=((x, nk[1] - 1000), nk, 0.55))   # the body in shade below the collar: the caption band stays dark, the head one flat tone
    mid = uid('neon'); glow = (f'<defs><mask id="{mid}" maskUnits="userSpaceOnUse" x="-100" y="-100" width="1300" height="2200">{J["sil"].replace("#000", "#FFFFFF")}</mask></defs>'
                               + g(rect(x - 400, J['neck'][1] + 40, x - 0.12 * u, 1060, RED, opacity=0.3), mask=f'url(#{mid})'))   # below the neck: no two-tone face
    back = rect(0, 0, W, H, WALL) + rect(0, 0, W, 300, NIGHT) + ell(-40, 700, 220, 320, RED, opacity=0.1) + rect(0, 1180, W, H, mix(WOOD, INK, 0.6)) + rect(0, 1180, W, 1192, mix(WOOD, AMBER, 0.3))
    KEEP['s17'] = [head_box(None, J)]
    return doc(back + old + glow + lamp_pool(560, 760, 520, 620, glow=False))


def s19():
    """the old man from behind, standing still in the dark room, facing the front door across it: a thin line of street
    light under the door"""
    out = rect(0, 0, W, H, mix(WALL, INK, 0.35)) + rect(0, 0, W, 300, NIGHT) + rect(0, 1060, W, H, INK)
    out += g(coat(800, 560, 0.62), opacity=0.7)   # the coat, still on its hook by the door
    out += door(440, 500, 700, 1056) + rect(440, 1050, 700, 1058, AMBER) + poly([(440, 1060), (700, 1060), (760, 1110), (380, 1110)], AMBER, opacity=0.12)
    u = 260.0; x = 330
    pose = dict(facing='back', head=-4, shoulders=0.15, feet=(-0.3, 0.3), armL=(-0.1, 2.5), armR=(-0.1, 2.5))
    h, y = placed('oldman', x, 900, u, pose)
    old, J = figure('oldman', x, y, h, pose, shade=((x, -5000), (x, -4000), 0.62))
    KEEP['s19'] = [head_box(None, J)]
    return doc(out + old)


def s20():
    """wide, closing time: the hero from behind bent over the table, cue drawn back, under the cone lamp; the old man
    standing by the front door; the RUNOUT neon on"""
    s = WIDED[2]; x, feet = 520, 1350
    pose = dict(facing='back', head=-40, bend=0.3, shoulders=0.5, feet=(-0.36, 0.42), elbowL=1, elbowR=-1)
    pose.update(armL=('at', x - 100, 1000), armR=('at', x + 150, 1080))
    J0 = rig(CAST['hero'], x, feet, 700, pose); nk = J0['neck']
    hero, J = figure('hero', x, feet, 700, pose, shade=((nk[0], nk[1] - 1000), (nk[0], nk[1] - 16), 0.68))
    c = cue((x + 260, 1330), (x - 40, 862), w=10 / s, joint=0.9)
    op = dict(facing='tq', dir=1, head=-4, shoulders=0.1, feet=(-0.3, 0.3), armL=(-0.1, 2.45), armR=(-0.1, 2.45))
    h, y = placed('oldman', 134, 640, 98, op); old, OJ = figure('oldman', 134, y, h, op, lit=False, bulb=BULB, rim=4 / s)
    floor = poly([(280, 1340), (840, 1340), (820, 1640), (180, 1640)], mix(NIGHT, WOOD, 0.5))
    fx = J['hip'][0]; floor += poly([(fx - 90, feet - 4), (fx + 90, feet - 4), (fx + 210, 1640), (fx - 210, 1640)], INK, opacity=0.55)
    KEEP['s20'] = [head_box(WIDED, J), head_box(WIDED, OJ)]
    return doc(stage(WIDED, dark=crowd([(old, OJ)]) + hero + c, floor=floor, chalkboard=False, neon_on=True))


INSERTS = ('s03', 's15')   # the insert rules (one object, a second element below y 1300) apply to these
SCENES = {'s01': s01, 's02': s02, 's03': s03, 's05': s05, 's07': s07, 's11': s11, 's12': s12, 's13': s13, 's14': s14, 's15': s15, 's16': s16, 's17': s17, 's19': s19, 's20': s20}
