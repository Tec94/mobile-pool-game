"""story-hasnt-played: scene id -> drawing (art-direction.md 8-10). The quiet man (navy windbreaker, wire glasses) is the
subject; the hero shows only as his back, his hands and his grey sleeves."""
from reels.story.art.core import *
from reels.story.art.stage import stage, unframe, to_frame, WIDE, MID, OTS, BULB
from reels.story.art.figure import figure, crowd, rig, CAST, LEGS, says, crowd_row, crowd_check
from reels.story.art.props import cue, ball, chalk, wallet, pint
from reels.story.art.insert import hand, plate, to_world
from reels.story.art.parts_hasnt_played import (NAVY, fine_cue, person, placed, head_box, bills, case, triangle, bar_view, BAR_LAMP,
                                                exterior, EXT_NEON, DOOR, mid_shade, hero_shade, photo, insert_hand, near_rail,
                                                regulars, BUILDS_H, barman)

Q = 'hp_quiet'
JOINTS, CROWDS, KEEP = {}, {}, {}     # filled as scenes draw: checked in test_art.py (rules 10.2, 10.4, 10)


def quiet_mid(sid, x, top, u, pose, f=MID, **kw):
    """the quiet man lit in front of the table (frame coords), head top on y top; returns (svg, joints)"""
    h, y = placed(Q, x, top, u, pose); J = rig(CAST[Q], x, y, h, pose)
    svg, J = person(Q, x, y, h, pose, shade=mid_shade(J), **kw); KEEP[sid] = [head_box(J)]
    return svg, J


def s01():
    """mid, the hook: the quiet man faces us in front of the table, shoulders up in a modest shrug, one hand open at his hip,
    the other on a plain house cue held upright"""
    cx = 205
    pose = dict(facing='front', head=8, roll=7, shoulders=0.65, hip=0.15, feet=(-0.35, 0.35), elbowL='down', elbowR='down',
                armL=('at', cx + 12, 1010), armR=(0.72, 1.7))
    man, J = quiet_mid('s01', 590, 560, 240, pose)
    c = cue((cx, 2000), (cx, 520), w=14)
    return doc(stage(MID, deco=photo(), lit=unframe(MID, ball(880, 950, 46)), chalkboard=True) + c + man)


def s03():
    """close, chalks without looking: his head square to us, glasses on us, while his hand twists the blue cube onto the
    tip of the cue he holds upright beside his head"""
    u = 300.0; cx = 880; dy = 110    # rev: the head below the HUD box, the collar above the caption band
    pose = dict(facing='front', head=0, shoulders=0.35, elbowL='down', elbowR='down', armL=(-0.1, 2.5), nohand='L',
                armR=('at', cx - 66, 700 + dy), reach={'R': (0.36, 0.8)})
    h, y = placed(Q, 470, 520 + dy, u, pose); J0 = rig(CAST[Q], 470, y, h, pose)
    man, J = person(Q, 470, y, h, pose, shade=mid_shade(J0), glass_w=5.0); KEEP['s03'] = [head_box(J)]
    tip = (cx, 650 + dy); c = cue((cx + 20, 2000), tip, w=22)
    cube = chalk(cx, tip[1] - 8, 110)
    wall = rect(0, 0, W, H, NIGHT) + ell(560, 760 + dy, 620, 520, mix(NIGHT, WOOD, 0.35))
    return doc(wall + c + man + cube + ell(cx + 70, 600 + dy, 6, 6, mix(CHALK, CREAM, 0.5)) + ell(cx + 64, 760 + dy, 5, 5, mix(CHALK, CREAM, 0.5)))



def listener(x=150, top=1360, u=260.0):
    """the hero from behind in a bottom corner: hood and shoulder in the foreground shade (rule 10.1)"""
    lpose = dict(facing='back', head=-10, shoulders=0.2, arms='')
    lh, ly = placed('hero', x, top, u, lpose)
    return figure('hero', x, ly, lh, lpose, shade=((x, -5000), (x, -4000), 0.6))[0]


def s06():
    """mid, he asks if you mind: he leans toward the hero (bottom left, hood and shoulder), an open hand up by his chin"""
    u = 270.0; x = 760
    pose = dict(facing='tq', dir=-1, head=-6, shoulders=0.35, hip=0.2, feet=(-0.3, 0.4), elbowR=-1, armR=(0.1, 2.5))
    h, y = placed(Q, x, 600, u, pose); h, y = placed(Q, x, 600, u, says(Q, x, y, h, pose)); pose = says(Q, x, y, h, pose)
    J0 = rig(CAST[Q], x, y, h, pose)
    man, J = person(Q, x, y, h, pose, shade=mid_shade(J0, 420), over='L'); KEEP['s06'] = [head_box(J)]
    return doc(stage(MID, deco=photo(), chalkboard=False) + man + listener())


def two_fingers(H, u, d=1, col=SKIN):
    """a mitten with two fingers raised in a V (double): the palm, the two fingers, the thumb folded across"""
    return (ell(H[0], H[1], 0.2 * u, 0.24 * u, col) + cap((H[0] - 0.06 * u, H[1] - 0.12 * u), (H[0] - 0.16 * u, H[1] - 0.6 * u), 0.12 * u, col) +
            cap((H[0] + 0.07 * u, H[1] - 0.12 * u), (H[0] + 0.2 * u, H[1] - 0.58 * u), 0.12 * u, col) + cap((H[0] - 0.16 * u * d, H[1] + 0.02 * u), (H[0] + 0.06 * u * d, H[1] - 0.04 * u), 0.11 * u, mix(SKIN, WOOD, 0.3)))


def s11():
    """mid, "double or nothing?": he faces us with his head tipped kindly, two fingers up by his shoulder, his own inlaid
    cue resting on the other shoulder"""
    u = 240.0; x = 548
    pose = dict(facing='front', head=12, roll=-9, lean=-3, shoulders=0.3, feet=(-0.35, 0.35), elbowL='down', elbowR='down', nohand='R')
    h, y = placed(Q, x, 590, u, pose); J0 = rig(CAST[Q], x, y, h, pose)
    pose.update(armR=('at', J0['SR'][0] + 0.75 * u, J0['SR'][1] + 0.3 * u),
                armL=('at', 222, 1000), reach={'R': (0.55, 0.85), 'L': (0.5, 0.9)})
    man, J = quiet_mid('s11', x, 590, u, pose)
    HL = J['HL']; c = fine_cue((206, 1900), (214, 500), 16)     # leaning on his shoulder, the tip up above it
    return doc(stage(MID, deco=photo(), lit=unframe(MID, ball(300, 950, 46))) + man + c + two_fingers(J['HR'], u, -1))


def s12():
    """mid, polite, patient: he leans back on the table rail, head down, polishing his wire glasses with a Cream
    handkerchief held at his chest"""
    u = 240.0; x = 540
    pose = dict(facing='front', head=-22, lean=-4, shoulders=0.2, hip=-0.15, feet=(-0.45, 0.3), elbowL='down', elbowR='down', nohand='')
    h, y = placed(Q, x, 590, u, pose); J0 = rig(CAST[Q], x, y, h, pose); ny = J0['neck'][1] + 0.3 * u
    pose.update(armL=('at', x - 0.3 * u, ny), armR=('at', x + 0.42 * u, ny + 0.05 * u))
    man, J = quiet_mid('s12', x, 590, u, pose, glass_w=0)
    gx, gy = x + 0.05 * u, ny - 0.06 * u; r = 0.16 * u
    specs = g(ell(gx - 0.21 * u, gy, r, r * 0.86, 'none', stroke=CREAM, stroke_width=6) + ell(gx + 0.21 * u, gy, r, r * 0.86, 'none', stroke=CREAM, stroke_width=6) +
              cap((gx - 0.06 * u, gy - 0.04 * u), (gx + 0.06 * u, gy - 0.04 * u), 6, CREAM) + cap((gx - 0.37 * u, gy - 0.05 * u), (gx - 0.62 * u, gy - 0.18 * u), 6, CREAM),
              transform=f'rotate(-8 {n(gx)} {n(gy)})')
    hank = rpoly([(gx + 0.25 * u, gy - 0.2 * u), (gx + 0.62 * u, gy - 0.1 * u), (gx + 0.66 * u, gy + 0.42 * u), (gx + 0.3 * u, gy + 0.36 * u)], 10, mix(CREAM, INK, 0.08))
    return doc(stage(MID, deco=photo()) + man + hank + specs + ell(*J['HR'], 0.17 * u, 0.24 * u, SKIN))


def quarters(x, y, r, k):
    out = ''
    for i in range(k):
        cy = y - i * 15; out += ell(x, cy, r, r * 0.38, mix(AMBER, INK, 0.35)) + rect(x - r, cy - 12, x + r, cy, mix(AMBER, INK, 0.35)) + ell(x, cy - 12, r, r * 0.38, AMBER)
    return out


def s02():
    """insert, a few bucks a rack: bills tucked under the corner of the wooden triangle, his navy-sleeved hand flat on them;
    a stack of quarters on the near rail below"""
    base, dark = plate('felt', pool=(560, 760, 480, 330))
    tri = triangle(600, 690, 700); b = bills(330, 930, 330, 190, rot=-14)
    hd = insert_hand('flat', (400, 850), 250, -24, cuff=2.6)
    return doc(base + b + tri + dark + hd() + near_rail(1420) + quarters(780, 1440, 52, 4) + quarters(900, 1440, 52, 2))


def s13():
    """insert, racking before you answer: both navy-sleeved hands grip the triangle's back corners and press it tight,
    the 8 in the middle of the frame; the cue ball waits on the felt below"""
    base, dark = plate('felt', pool=(540, 760, 500, 340))
    cx, cy, sd = 540, 700, 760; bl, br = (cx - sd / 2, cy + 0.29 * sd), (cx + sd / 2, cy + 0.29 * sd)
    left = insert_hand('grip', add(bl, (10, 10)), 210, -70, cuff=3.0)
    right = insert_hand('grip', add(br, (-10, 10)), 210, -110, flip=True, cuff=3.0)
    return doc(base + ball(cx, cy + 40, 82, eight=True, digit=True) + triangle(cx, cy, sd) + dark + left() + right() + ball(540, 1470, 70))


def s08():
    """insert, he comes back with a case: the case open on the bar top, his own cue's inlaid butt lifted out in his
    navy-sleeved hand; a pint further down the bar"""
    base, dark = plate('wood', pool=(540, 760, 500, 330))
    a, b = (150, 880), (980, 440)
    shell = cap(add(a, (10, 40)), add(b, (10, 40)), 250, mix(INK, WOOD, 0.3)) + cap(a, b, 200, mix(INK, FELT_D, 0.5))   # open lid edge, felt lining
    shaft = cue(add(a, (90, 10)), add(b, (-60, 40)), w=30, joint=0.0)
    butt = fine_cue((130, 990), (670, 500), 44)
    hd = insert_hand('grip', (190, 915), 240, -48, cuff=2.4)
    return doc(base + shell + shaft + dark + hd('back') + butt + hd('front') + near_rail(1450) + pint(930, 1440, 230))


def s07():
    """outside, he steps out to his car: the Runout's front, door open, window lit, the neon; at the open trunk of his car he
    lifts out a long case, lit from the bar's window behind him"""
    car = (rect(560, 1070, 1160, 1420, INK, r=24) + rpoly([(800, 1070), (850, 930), (1100, 930), (1160, 1070)], 24, INK) +
           rpoly([(880, 1060), (910, 970), (1010, 970), (1010, 1060)], 8, mix(NIGHT, AMBER, 0.12)) +
           ell(700, 1420, 70, 70, INK) + ell(700, 1420, 30, 30, mix(NIGHT, GREY, 0.3)) + ell(1060, 1420, 70, 70, INK))
    car += path('M560,1076 H800 L850,936 H1100 L1160,1076', stroke=mix(INK, AMBER, 0.45), stroke_width=6)    # rim from the bar's light
    trunk = rect(580, 1030, 790, 1062, mix(AMBER, INK, 0.3)) + poly([(580, 1034), (790, 1034), (770, 800), (600, 820)], mix(NIGHT, GREY, 0.12))
    u = 125.0; x = 420
    pose = dict(facing='tq', dir=1, head=-12, lean=8, shoulders=0.2, feet=(-0.35, 0.3), elbowL='down', elbowR='down')
    h, y = placed(Q, x, 600, u, pose); J0 = rig(CAST[Q], x, y, h, pose)
    pose.update(armL=('at', J0['SL'][0] + 1.6 * u, 1000), armR=('at', J0['SR'][0] + 1.5 * u, 1010))
    J0 = rig(CAST[Q], x, y, h, pose)
    man, J = person(Q, x, y, h, pose, shade=((J0['neck'][0] + 1000, J0['neck'][1] - 300), J0['neck'])); KEEP['s07'] = [head_box(J), EXT_NEON]
    cs = case((J['HL'][0] - 60, 1000), (760, 1030), 60)
    pool_ = ell(470, 1395, 260, 34, mix(INK, AMBER, 0.25))
    return doc(exterior(figs=car + trunk + pool_ + cs + man))


def s14():
    """the bar, the regulars stop talking and start betting: four regulars on stools, backs to us, heads all turned to the
    table off frame left; bills slide along the bar top to the bearded barman"""
    bm, BJ = barman(800, 560, 110, dict(facing='front', head=-6, shoulders=0.3, armL=(-0.2, 2.3), armR=(0.3, 2.2)))
    KEEP['s14'] = [head_box(BJ)]
    figs, row = regulars((120, 330, 545, 1000), 610, 0, 'back', BAR_LAMP, roll=-22); CROWDS['s14'] = [(row, 1, 0)]
    top = bills(430, 990, 120, 60, rot=-6, k=2) + bills(670, 992, 120, 60, rot=8, k=2) + bills(880, 994, 110, 56, rot=-4, k=3)
    return doc(bar_view(regulars=crowd(figs, clip='calm'), back=bm, top=top))


def s15():
    """he doesn't even notice: the quiet man in front of the bar, head down over the blue cube on his cue's tip; behind him
    the regulars on their stools, every head on him, bills in front of them on the bar"""
    figs, row = regulars((110, 300, 820, 1010), 650, 1, 'front', BAR_LAMP, roll=10); CROWDS['s15'] = [(row, 1, 0)]
    top = bills(250, 990, 110, 56, rot=-6, k=2) + bills(930, 992, 110, 56, rot=8, k=2)
    u = 230.0; x = 500; cx = 880
    pose = dict(facing='front', head=-24, roll=10, shoulders=0.3, elbowL='down', elbowR='down', armL=(-0.1, 2.5), nohand='L',
                armR=('at', cx - 60, 830), reach={'R': (0.45, 0.85)})
    man, J = quiet_mid('s15', x, 640, u, pose)
    c = fine_cue((cx + 10, 2000), (cx, 790), 18)
    return doc(bar_view(regulars=crowd(figs, clip='calm'), top=top) + c + man + chalk(cx, 780, 92))


def s17():
    """OTS at the bar, you reach behind it: the hero from behind, bent over the counter, one arm reaching down behind it"""
    u = 230.0; x = 470
    pose = dict(facing='back', head=-45, bend=0.6, lean=8, shoulders=0.45, feet=(-0.35, 0.35), nohand='R', mitten=(0.6, 0.32, 0),
                armR=('at', x + 0.75 * u, 1002), armL=('at', x - 1.0 * u, 1006), elbowL='down', elbowR='down')
    h = 7 * u; J0 = rig(CAST['hero'], x, 0, h, dict(pose, arms='')); y = 720 + 0.52 * u - J0['head'][1]
    hero, J = figure('hero', x, y, h, pose, shade=hero_shade(rig(CAST['hero'], x, y, h, pose)))
    H = J['HR']; lip = rect(H[0] - 70, 1000, H[0] + 70, 1036, WOOD) + rect(H[0] - 70, 1000, H[0] + 70, 1006, mix(WOOD, AMBER, 0.4))
    KEEP['s17'] = [head_box(J)]
    return doc(bar_view(front=hero + lip))


def s18():
    """insert, for your own case: his grey-sleeved hands lift a battered case, held level, up from behind the bar counter;
    its corners taped in Cream"""
    base, dark = plate('wood', pool=(540, 850, 480, 360))
    back = rect(0, 0, W, 1330, NIGHT) + ell(540, 850, 500, 400, mix(NIGHT, WOOD, 0.45))
    col = mix(WOOD, INK, 0.3)                      # 70% of the frame wide, y 760-940: level, below the HUD box
    cs = (rect(162, 760, 918, 940, col, r=36) + rect(162, 760, 236, 940, mix(col, INK, 0.5), r=36) + rect(844, 760, 918, 940, mix(col, INK, 0.5), r=36) +
          rect(270, 846, 810, 856, mix(col, AMBER, 0.45)) + rect(236, 760, 844, 772, mix(col, AMBER, 0.25)))      # end caps, the zip, the lit top edge
    tape = ''.join(g(rect(x - 46, y - 13, x + 46, y + 13, CREAM, r=3), transform=f'rotate({r} {x} {y})')
                   for x, y, r in ((186, 784, -45), (186, 916, 45), (894, 784, 45), (894, 916, -45)))
    lf = insert_hand('grip', (330, 760), 240, 0, sleeve=GREY, cuff=2.6)
    rt = insert_hand('grip', (750, 760), 240, 180, flip=True, sleeve=GREY, cuff=2.6)
    counter = rect(-10, 1360, W + 10, 1940, mix(WOOD, NIGHT, 0.55)) + rect(-10, 1340, W + 10, 1380, WOOD) + rect(-10, 1340, W + 10, 1346, mix(WOOD, AMBER, 0.45))
    return doc(back + lf('back') + rt('back') + cs + tape + lf('front') + rt('front') + counter)


def s19():
    """OTS, you don't ask if he minds: the hero's back across the bottom, screwing his two-piece cue together upright;
    across the table the quiet man watches, arms down, his smile gone"""
    u = 180.0
    qp = dict(facing='front', head=-14, shoulders=0.05, armL=(-0.05, 2.55), armR=(-0.05, 2.55))
    h, y = placed(Q, 820, 410, u, qp); J0 = rig(CAST[Q], 820, y, h, qp)
    man, QJ = person(Q, 820, y, h, qp, shade=mid_shade(J0))
    KEEP['s19'] = [head_box(QJ)]
    hu = 250.0
    pose = dict(facing='back', broad=1.5, torso=1.6, slope=0.25, head=-10, shoulders=0.1, elbowL='down', elbowR='down',
                arms='R', armR=('at', 505, 1000), reach={'R': (0.3, 0.9)})
    J0 = rig(CAST['hero'], 0, 0, 7 * hu, dict(pose, arms='')); dx, dy = 230 - J0['head'][0], 1000 - J0['head'][1]
    hero, J = figure('hero', dx, dy, 7 * hu, pose, shade=((dx, -5000), (dx, -4000), 0.55))     # all in the foreground shade, the raised arm too
    shaft = cue((488, 940), (502, 490), w=20, joint=0.0)
    butt = cap((470, 1350), (488, 960), 26, mix(WOOD, INK, 0.45)) + cap((486, 955), (489, 944), 30, AMBER)
    back = poly([(-60, 1300), (1140, 1510), (1140, 1940), (-60, 1940)], INK, opacity=0.45)
    KEEP['s19'].append(head_box(J))
    return doc(stage(OTS, behind=unframe(OTS, man)) + hero + back + butt + shaft)


def s22():
    """wide, hustle or karma: the quiet man alone on a stool at the table's end, his cue upright, glasses in his hand,
    staring at the felt; behind the far rail the regulars count their winnings"""
    s = WIDE[2]; figs = []
    row = crowd_row((300, 430, 560, 690), 620, seed=4, k=1 / s); CROWDS['s22'] = [(row, 1 / s, 0)]
    bl = ''
    for x, b, top in row:
        u = 92; pose = dict(facing='front', head=-18, armL=(-0.05, 2.55), armR=(0.45, 1.6), elbowR='down')
        hh = BUILDS_H[CAST[b]['build']] * u; J0 = rig(CAST[b], x, 0, hh, pose); y = top + 0.52 * u - J0['head'][1]
        f_ = figure(b, x, y, hh, pose, lit=False, bulb=BULB, rim=4 / s); figs.append(f_)
        H = f_[1]['HR']; bl += bills(H[0], H[1] - 6, 30, 20, rot=-10, k=1)
    u = 108.0; x = 225; seat = 1040     # rev: whole in frame (left edge x >= 140)
    pose = dict(facing='tq', dir=1, head=-16, seat=seat, feet=(-0.35, 0.6), shoulders=0.15, elbowL='down', elbowR='down',
                armR=('at', 234, 990), armL=(0.2, 1.7))
    man, J = person(Q, x, 1336, 7 * u, pose, glass_w=0, shade=mid_shade(rig(CAST[Q], x, 1336, 7 * u, pose)))
    c = fine_cue((236, 1336), (238, 600), 9)    # the cue stays left of the caption band (x < 240)
    H = J['HL']; gl = (ell(H[0] - 12, H[1] + 8, 15, 13, 'none', stroke=CREAM, stroke_width=5) + ell(H[0] + 22, H[1] + 8, 15, 13, 'none', stroke=CREAM, stroke_width=5) +
                       cap((H[0] + 3, H[1] + 6), (H[0] + 7, H[1] + 6), 3, CREAM))    # the glasses, big enough to read as glasses
    stl = rect(x - 40, seat + 30, x + 40, seat + 46, WOOD, r=6) + rect(x - 6, seat + 46, x + 6, 1340, WOOD)
    from reels.story.art.props import neon as _n
    nb = _n.__defaults__[:4]
    KEEP['s22'] = [head_box(J, WIDE), (*to_frame(WIDE, nb[:2]), *to_frame(WIDE, nb[2:]))]
    floor = poly([(280, 1340), (840, 1340), (820, 1640), (180, 1640)], mix(NIGHT, WOOD, 0.5))
    fg = rect(-10, 1560, 260, 1600, INK, r=8) + rect(30, 1600, 50, 1920, INK) + rect(200, 1600, 220, 1920, INK)
    return doc(stage(WIDE, behind_dark=crowd(figs) + bl, dark=stl + c + man + gl, floor=floor, door=False, bar_=False) + fg)


INSERTS = ('s02', 's08', 's13', 's18')   # rule 10.5: a second element below layout y 1300
SCENES = {k: v for k, v in sorted(globals().items()) if len(k) == 3 and k[0] == 's' and k[1:].isdigit() and callable(v)}
