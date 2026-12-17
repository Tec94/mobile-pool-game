"""story-slop: scene id -> drawing (art-direction.md 8-10). The stranger (tall, long tan coat) is the subject; the hero shows
only as his back, his hands and his grey sleeves; the bearded barman keeps the house rule."""
import math
from reels.story.art.core import *
from reels.story.art.stage import stage, unframe, to_frame, WIDE, MID, OTS, BULB
from reels.story.art.figure import figure, crowd, rig, CAST, crowd_row
from reels.story.art.props import cue, ball, chalk, wallet, pint, neon
from reels.story.art.insert import plate
from reels.story.art.parts_hasnt_played import (TAN, person, placed, head_box, bills, envelope, case, bar_view, BAR_LAMP, exterior,
                                                EXT_NEON, DOOR, photo, insert_hand, near_rail, BUILDS_H, barman)

S, B = 'sl_stranger', 'hp_barman'
JOINTS, CROWDS, KEEP = {}, {}, {}     # filled as scenes draw: checked in test_art.py (rules 10.2 and 10)


def coat_shade(x, y0=1040, op=0.6):
    """the shade over everything below frame y y0 (the table's shadow): keeps the tan coat out of the caption band"""
    return ((x, y0 - 1000), (x, y0), op)


def stranger(sid, x, top, u, pose, y0=1040, **kw):
    """the stranger lit, head top on frame y top; returns (svg, joints)"""
    h, y = placed(S, x, top, u, pose)
    svg, J = person(S, x, y, h, pose, shade=coat_shade(x, y0), **kw); KEEP[sid] = [head_box(J)]; JOINTS[sid] = J
    return svg, J


def watchers(sid, xs, top, seed, u=130.0, head=-12, f=MID):
    """regulars standing behind the far rail facing us, unlit (Ink with the lamp's rim), no two alike (rule 10.2)"""
    row = crowd_row(xs, top, seed=seed); CROWDS[sid] = [(row, 1, 0)]; figs = []; bulb = to_frame(f, BULB)
    for i, (x, b, t) in enumerate(row):
        pose = dict(facing='front', head=head, roll=(-1) ** i * 6, shoulders=0.25, armL=(-0.05, 2.55), armR=(-0.05, 2.55))
        h, y = placed(b, x, t, u, pose); figs.append(figure(b, x, y, h, pose, lit=False, bulb=bulb))
    return unframe(f, crowd(figs, clip='calm'))


def s01():
    """mid, the rule: the stranger bent over the table calls his shot, cue level, its tip on the far corner; behind the far
    rail the regulars watch in silence"""
    u = 210.0; x = 330
    pose = dict(facing='tq', dir=1, head=-4, bend=0.3, lean=6, shoulders=0.3, feet=(-0.4, 0.35), elbowL='down', elbowR='down',
                armL=('at', 250, 1006), armR=('at', 560, 902))
    man, J = stranger('s01', x, 560, u, pose)
    c = cue((90, 1060), (980, 760), w=14)
    return doc(stage(MID, behind=watchers('s01', (120, 560, 770, 975), 430, 0), chalkboard=False, deco=photo()) + c + man)


def s02():
    """the house rule: the bald, bearded barman, stern, taps his chalk on a small chalkboard on the wall beside the table,
    where a chalk ball, an arrow and a ringed pocket say it (no letters)"""
    wall = rect(-10, -10, W + 10, 300, NIGHT) + rect(-10, 300, W + 10, 1340, mix(WOOD, INK, 0.3))
    wall += ''.join(rect(-10, y, W + 10, y + 4, mix(WOOD, INK, 0.5)) for y in range(372, 1340, 72))     # brick courses
    bx0, by0, bx1, by1 = 600, 520, 1010, 860
    board = rect(bx0, by0, bx1, by1, WOOD, r=6) + rect(bx0 + 16, by0 + 16, bx1 - 16, by1 - 16, INK) + ell(bx0 + 30, by0 + 30, 6, 6, GREY) + ell(bx1 - 30, by0 + 30, 6, 6, GREY)
    sk = (ell(690, 770, 30, 30, 'none', stroke=CREAM, stroke_width=6) + path('M730,750 Q820,640 900,620', stroke=CREAM, stroke_width=6) +
          path('M872,604 L904,618 L884,648', stroke=CREAM, stroke_width=6, stroke_linejoin='round') +
          path('M930,560 A40,40 0 0,1 970,600', stroke=CREAM, stroke_width=8) + ell(956, 584, 52, 52, 'none', stroke=CREAM, stroke_width=4))
    board += g(sk, opacity=0.6)
    table = (rect(560, 1330, W + 10, 1370, mix(WOOD, AMBER, 0.2)) + rect(600, 1370, W + 10, 1600, FELT_D) + rect(560, 1370, 600, 1940, WOOD) +
             ell(600, 1360, 46, 30, INK) + rect(-10, 1340, 560, 1940, INK) + rect(560, 1600, W + 10, 1940, mix(WOOD, INK, 0.5)))
    u = 230.0; x = 330
    pose = dict(facing='tq', dir=1, head=2, shoulders=0.3, feet=(-0.35, 0.3), elbowL='down', elbowR='down', armL=(0.15, 2.4),
                armR=('at', 612, 712), reach={'R': (0.4, 0.85)})
    bm, J = barman(x, 600, u, pose); KEEP['s02'] = [head_box(J)]
    H = J['HR']; ch = rect(H[0] + 4, H[1] - 30, H[0] + 26, H[1] - 6, CHALK)
    cone = [(840, 300), (960, 300), (W + 200, 1340), (300, 1340)]
    return doc(wall + board + table + light(cone, (820, 1420, 300, 60)) + bm + ch + ell(H[0] + 30, H[1] - 26, 4, 4, CHALK) + ell(H[0] + 36, H[1] - 8, 3, 3, CHALK))


def face_shade(J, op=0.42):
    """the far half of a front-facing head in shadow (Ink, the head ellipse's half away from the lamp)"""
    (cx, cy), u = J['head'], J['u']; rx, ry = 0.44 * u, 0.55 * u
    y0 = cy - 0.08 * u; x0 = cx + rx * math.sqrt(1 - ((y0 - cy) / ry) ** 2)     # from under the cap's brim: the flat cap stays whole
    return path(f'M{n(cx)},{n(y0)} L{n(x0)},{n(y0)} A{n(rx)},{n(ry)} 0 0,1 {n(cx)},{n(cy + ry)} Z', INK, opacity=op)


def s03():
    """mid, low, unhurried: the stranger faces us and chalks his cue held upright beside him, half his face in shadow; the
    regulars behind the far rail, dark"""
    u = 230.0; x = 470; cx = 890
    pose = dict(facing='front', head=-8, roll=4, shoulders=0.3, elbowL='down', elbowR='down', armL=(-0.1, 2.5), nohand='L',
                armR=('at', cx - 60, 830), reach={'R': (0.45, 0.85)})
    man, J = stranger('s03', x, 600, u, pose)
    c = cue((cx + 10, 2000), (cx, 790), w=18)
    return doc(stage(MID, behind=watchers('s03', (130, 330, 650, 990), 440, 1), chalkboard=False, deco=photo()) + c + man + face_shade(J) +
               chalk(cx, 780, 92))


def rail_view(pool=(560, 800, 520, 300)):
    """insert set: the far floor dark at the top, the wooden rail across y 700-940, the felt below under the lamp"""
    base, dark = plate('felt', pool=pool)
    rail = rect(-10, -10, W + 10, 700, NIGHT) + rect(-10, 700, W + 10, 940, mix(WOOD, INK, 0.1)) + rect(-10, 930, W + 10, 946, mix(WOOD, INK, 0.5))
    rail += rect(-10, 700, W + 10, 708, mix(WOOD, AMBER, 0.35)) + ''.join(poly([(x - 14, 820), (x, 806), (x + 14, 820), (x, 834)], mix(CREAM, WOOD, 0.4)) for x in (180, 900))
    return base + rail, dark


def s06():
    """insert, the rent on the rail: his grey-sleeved hand lays a thick white envelope on the wooden rail; the cue ball on
    the felt below"""
    base, dark = rail_view()
    hd = insert_hand('flat', (520, 800), 240, 4, sleeve=GREY, cuff=2.4)
    return doc(base + envelope(640, 820, 420, 200, rot=-4) + dark + hd() + ball(760, 1360, 60) + near_rail(1450))


def s15():
    """insert, hesitating: the same hand rests on the envelope, half closed, its fingers lifted off the paper"""
    base, dark = rail_view()
    hd = insert_hand('grip', (500, 790), 240, -8, sleeve=GREY, cuff=2.4)
    return doc(base + envelope(640, 820, 420, 200, rot=-4) + dark + hd() + ball(760, 1360, 60) + near_rail(1450) + chalk(300, 1420, 80))


def s08():
    """the bar, turned around: the regulars on their stools face the table (us), pints forgotten at their chests"""
    u = 100.0; feet = 1560; seat = 1190
    row = crowd_row((110, 310, 540, 770, 985), 620, seed=2); CROWDS['s08'] = [(row, 1, 0)]; figs = []; pints = ''
    for i, (x, b, t) in enumerate(row):
        hold = i in (0, 2, 4); s = 'R' if x < 540 else 'L'
        pose = dict(facing='front', head=-6, roll=(-1) ** i * 8, seat=seat, feet=(-0.5, 0.45), shoulders=0.25, elbowL='down', elbowR='down',
                    armL=(-0.3, 1.6), armR=(-0.3, 1.6))
        h = BUILDS_H[CAST[b]['build']] * u; J0 = rig(CAST[b], x, feet, h, pose); dy = t + 0.52 * u - J0['head'][1]; pose['seat'] = seat + dy
        if hold:
            J0 = rig(CAST[b], x, feet + dy, h, pose); gx = x + (0.4 if s == 'R' else -0.4) * u; gy = J0['neck'][1] + 0.8 * u
            pose['arm' + s] = ('at', gx + (-0.22 if s == 'R' else 0.22) * u, gy)
        fig = figure(b, x, feet + dy, h, pose, lit=False, bulb=BAR_LAMP); figs.append(fig)
        if hold: pints += pint(gx, gy + 56, 110)
    return doc(bar_view(regulars=crowd(figs, clip='calm') + pints))


F10 = (163, 528, 2.6)     # the far left corner of the table on frame (200, 760): the pocket he calls


def s10():
    """mid, the call: the stranger leans over the table and rests his cue tip on the leather of the far corner pocket,
    calm; the regulars behind the far rail, dark"""
    pk = to_frame(F10, (240, 820))
    u = 200.0; x = 700
    pose = dict(facing='tq', dir=-1, head=-6, bend=0.4, lean=6, shoulders=0.3, feet=(-0.35, 0.4), elbowL='down', elbowR='down',
                armL=('at', 470, 870), armR=('at', 780, 960))
    man, J = stranger('s10', x, 560, u, pose)
    tip = add(pk, (22, 8)); c = cue((1060, 1010), tip, w=14)
    return doc(stage(F10, behind=watchers('s10', (420, 640, 860, 1030), 420, 2, f=F10), door=False, chalkboard=False) + c + man)


def s11():
    """wide, the bar gone still: the regulars frozen behind the far rail, the barman by the door with a glass and towel
    motionless, the stranger at the table's end with his cue planted; every head on the felt"""
    s = WIDE[2]; figs = []
    row = crowd_row((300, 430, 560, 690), 620, seed=5, k=1 / s); CROWDS['s11'] = [(row, 1 / s, 0)]
    for x, b, top in row:
        u = 92; pose = dict(facing='front', head=-20, armL=(-0.05, 2.55), armR=(-0.05, 2.55))
        hh = BUILDS_H[CAST[b]['build']] * u; J0 = rig(CAST[b], x, 0, hh, pose); y = top + 0.52 * u - J0['head'][1]
        figs.append(figure(b, x, y, hh, pose, lit=False, bulb=BULB, rim=4 / s))
    su = 100.0; sx = 820
    sp = dict(facing='tq', dir=-1, head=-18, shoulders=0.2, feet=(-0.3, 0.35), elbowL='down', elbowR='down', armL=('at', 770, 1000), armR=(0.1, 2.3))
    man, J = person(S, sx, 1336, 7.6 * su, sp, shade=((sx + 1000, 600), (sx, 1000)))
    c = cue((772, 1336), (766, 640), w=9)
    bp = dict(facing='front', head=-14, shoulders=0.2, elbowL='down', elbowR='down', armL=('at', 155, 960), armR=('at', 205, 975))
    bm, BJ = person(B, 175, 1336, 6.4 * 104, bp, lit=False, bulb=BULB, rim=4 / s)
    gl = pint(165, 1000, 60 / s) + rect(195, 944, 229, 1000, mix(CREAM, INK, 0.35), r=6)
    nb = neon.__defaults__[:4]
    KEEP['s11'] = [head_box(J, WIDE), head_box(BJ, WIDE), (*to_frame(WIDE, nb[:2]), *to_frame(WIDE, nb[2:]))]
    return doc(stage(WIDE, behind_dark=crowd(figs), dark=bm + gl, lit=c + man, door=False))


def s16():
    """mid, no argument: the stranger gives a small nod and unscrews his cue, the shaft up in one hand, the butt down in
    the other, the joint open at his chest"""
    u = 240.0; x = 560
    pose = dict(facing='front', head=-15, shoulders=0.25, feet=(-0.35, 0.35), elbowL='down', elbowR='down')
    h, y = placed(S, x, 590, u, pose); J0 = rig(CAST[S], x, y, h, pose)
    hl, hr = (J0['SL'][0] - 0.35 * u, J0['neck'][1] + 0.5 * u), (J0['SR'][0] + 0.3 * u, J0['neck'][1] + 0.6 * u)
    pose.update(armL=('at', *hl), armR=('at', *hr), reach={'L': (0.5, 0.85), 'R': (0.5, 0.85)})
    man, J = stranger('s16', x, 590, u, pose)
    HL, HR = J['HL'], J['HR']
    shaft = cue((HL[0] + 8, HL[1] + 40), (HL[0] - 40, 500), w=16, joint=0.0) + cap((HL[0] + 8, HL[1] + 40), (HL[0] + 9, HL[1] + 56), 8, GREY)
    butt = cap((HR[0] + 60, 1900), (HR[0] + 4, HR[1] - 50), 24, mix(WOOD, INK, 0.45)) + cap((HR[0] + 4, HR[1] - 50), (HR[0] + 3, HR[1] - 62), 28, AMBER)
    return doc(stage(MID, deco=photo()) + butt + shaft + man + ell(*HL, 0.17 * u, 0.22 * u, SKIN) + ell(*HR, 0.17 * u, 0.22 * u, SKIN))


def s17():
    """OTS, paying anyway: the hero's back across the bottom, his arm out over the table with his wallet and the folded
    bills; across the table the stranger, hands at his sides"""
    u = 180.0
    qp = dict(facing='front', head=-8, shoulders=0.05, armL=(-0.05, 2.55), armR=(-0.05, 2.55))
    h, y = placed(S, 780, 410, u, qp); J0 = rig(CAST[S], 780, y, h, qp)
    man, QJ = person(S, 780, y, h, qp, shade=((-220, J0['neck'][1] - 350), lerp(J0['hip'], J0['neck'], 0.5)))
    hu = 250.0
    pose = dict(facing='back', broad=1.5, torso=1.6, slope=0.25, head=-6, shoulders=0.1, elbowL='down', elbowR='down',
                arms='R', armR=('at', 560, 1000), reach={'R': (0.3, 0.9)})
    J0 = rig(CAST['hero'], 0, 0, 7 * hu, dict(pose, arms='')); dx, dy = 250 - J0['head'][0], 1010 - J0['head'][1]
    hero, J = figure('hero', dx, dy, 7 * hu, pose, shade=((dx, -5000), (dx, -4000), 0.55))
    H = J['HR']
    money = wallet(H[0] + 40, H[1] - 20, 120, 80, rot=-10) + bills(H[0] + 60, H[1] - 60, 120, 60, rot=-18, k=2)
    KEEP['s17'] = [head_box(QJ), head_box(J)]
    back = poly([(-60, 1300), (1140, 1510), (1140, 1940), (-60, 1940)], INK, opacity=0.45)
    return doc(stage(OTS, behind=unframe(OTS, man), chalkboard=False, deco=photo()) + hero + back + money + ell(*H, 0.17 * hu, 0.22 * hu, mix(SKIN, INK, 0.3)))


def s18():
    """insert, he pushes it back: the hero's wallet, bills sticking out, on the felt; the stranger's tan-sleeved hand lies
    palm down flat on it and pushes it back toward the hero's open grey-sleeved hand; the cue ball and chalk below"""
    base, dark = plate('felt', pool=(540, 800, 500, 320))
    yours = insert_hand('flat', (190, 990), 220, 10, sleeve=GREY, cuff=2.4)
    push = insert_hand('flat', (560, 800), 250, 196, flip=True, sleeve=TAN, cuff=2.4)
    money = bills(420, 800, 220, 110, rot=-10, k=3) + wallet(440, 850, 300, 180, rot=-10)
    return doc(base + dark + yours() + money + push() + ball(780, 1360, 60) + chalk(330, 1400, 80) + near_rail(1450))


def side_pocket(cx=540, y0=660, y1=840):
    """insert set: the rail across the top with a side pocket cut in its felt edge, the felt below"""
    base, dark = plate('felt', pool=(cx, 940, 520, 280))
    rail = rect(-10, -10, W + 10, y0, NIGHT) + rect(-10, y0, W + 10, y1, mix(WOOD, INK, 0.1)) + rect(-10, y0, W + 10, y0 + 8, mix(WOOD, AMBER, 0.35))
    hole = ell(cx, y1 - 10, 170, 110, mix(WOOD, INK, 0.55)) + ell(cx, y1 - 18, 140, 92, INK)
    return base + rail + hole, dark


def s19():
    """insert, the fix: tan-sleeved fingers lift the 8 out of the leather side pocket"""
    base, dark = side_pocket()
    hd = insert_hand('pinch', (580, 720), 300, 145, sleeve=TAN, cuff=2.4)
    return doc(base + dark + hd('back') + ball(545, 790, 100, eight=True, digit=True) + hd('front') + ball(300, 1360, 60) + near_rail(1450))


def s20():
    """insert, the called corner: an open tan-sleeved hand lets the 8 fall into the leather corner pocket"""
    base, dark = plate('felt', pool=(480, 900, 520, 340))
    rails = (rect(-10, -10, W + 10, 520, NIGHT) + rect(900, -10, W + 10, 1940, NIGHT) + rect(-10, 520, 900, 660, mix(WOOD, INK, 0.1)) +
             rect(760, 520, 900, 1940, mix(WOOD, INK, 0.1)) + rect(-10, 652, 760, 664, mix(WOOD, INK, 0.5)) + rect(752, 660, 764, 1940, mix(WOOD, INK, 0.5)))
    hole = ell(770, 650, 150, 140, mix(WOOD, INK, 0.55)) + ell(770, 650, 118, 110, INK)
    hd = insert_hand('flat', (760, 520), 280, 90, sleeve=TAN, cuff=2.4)
    return doc(base + rails + hole + dark + ball(760, 660, 92, eight=True, digit=True) + hd() + ball(330, 1360, 60) + near_rail(1450))


def s21():
    """outside, he leaves: the stranger walks out of the lit door into the rain, his case in his hand; in the doorway the
    hero, a silhouette, watches him go; the neon over it all"""
    u = 104.0; x = 700     # right of centre, walking off toward the lot; body x <= 860, clear of the IG right column
    pose = dict(facing='tq', dir=1, head=-10, lean=4, shoulders=0.15, feet=(-0.45, 0.5), elbowL='down', elbowR='down',
                armL=(0.1, 2.35), armR=(-0.25, 2.35))
    h, y = placed(S, x, 560, u, pose); J0 = rig(CAST[S], x, y, h, pose)
    man, J = person(S, x, y, h, pose, shade=coat_shade(x, 1040, 0.6)); KEEP['s21'] = [head_box(J), EXT_NEON]
    H = J['HL']; cs = case(add(H, (-70, 300)), add(H, (26, -150)), 54, col=mix(WOOD, AMBER, 0.15)) + ell(*H, 0.17 * u, 0.21 * u, SKIN)     # hung from his near hand
    hp = dict(facing='front', head=-6, armL=(-0.05, 2.5), armR=(-0.05, 2.5))
    hh, hy = placed('hero', 124, 900, 62, hp); hero = figure('hero', 124, hy, hh, hp, lit=False)[0]
    return doc(exterior(figs=hero + cs + man))


def s22():
    """the s21 picture held still under the last line (review A5: hold the last still)"""
    return s21()


INSERTS = ('s06', 's15', 's18', 's19', 's20')   # rule 10.5: a second element below layout y 1300
SCENES = {k: v for k, v in sorted(globals().items()) if len(k) == 3 and k[0] == 's' and k[1:].isdigit() and callable(v)}
