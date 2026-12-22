"""story-one-shot-back (hybrid test, arm A): scene id -> drawing (art-direction.md rev 5: every cue and chalk cube takes its
size from the ball radius of its plane). Cast: the hero (at sixteen, then grown: back views and his grey sleeve), Buddy
(named: orange beanie, forty years on). Places: the bright hall, the Runout (mid, wide), its front in the rain, and three
insert sets (the chalk on the rail, the bills, the glass at the bar's edge)."""
from reels.story.art.core import *
from reels.story.art.stage import stage, unframe, to_frame, frame, WIDE, MID, BULB
from reels.story.art.figure import figure, crowd, rig, CAST, BUILDS, crowd_row, crowd_check
from reels.story.art.props import cue, ball, chalk, neon, ball_r
from reels.story.art.insert import hand, plate
from reels.story.art.parts_hasnt_played import bills, exterior, EXT_NEON, case
from reels.story.art.parts_one_shot_back import (placed, head_box, mid_shade, hand_at, near_rail, glass, pickup, carton, BOX, HAND_S, R_INS)

JOINTS, CROWDS, KEEP = {}, {}, {}   # read by the art checks: hero joints, crowd rows (rule 10.2), boxes kept 60 px inside (rule 10)
B = 'osb_buddy'
HALL_WALL = mix(NIGHT, INK, 0.2)


def low_shade(op=0.4, y0=1020, y1=1050):
    """the light falling off below the lamp: one Ink shape over everything under a slanted line just above the caption band"""
    return poly([(-20, y0), (W + 20, y1), (W + 20, H + 20), (-20, H + 20)], INK, opacity=op)


def floor_spill(fx, feet, col=None):
    """WIDE floor: light spilling under the table, and a figure's Ink 55% shadow from its feet (rule 9.9)"""
    out = poly([(280, 1340), (840, 1340), (820, 1640), (180, 1640)], col or mix(NIGHT, WOOD, 0.5))
    return out + poly([(fx - 90, feet - 4), (fx + 90, feet - 4), (fx + 210, 1640), (fx - 210, 1640)], INK, opacity=0.55)


def under_ui(y=1530, op=0.72):
    """y 1600-1920 sits under the platform UI: one Ink shape so nothing there stays bright (a planted cue's Cream shaft)"""
    return poly([(-20, y), (W + 20, y + 30), (W + 20, H + 20), (-20, H + 20)], INK, opacity=op)


def back_view(name, x, feet, u, **kw):
    """a lit figure from behind in a wide, in his own shade below the neck (the lamp is above and behind him)"""
    pose = dict(facing='back', head=-12, shoulders=0.2, feet=(-0.32, 0.34)); pose.update(kw)
    h = BUILDS[CAST[name]['build']]['heads'] * u; nk = rig(CAST[name], x, feet, h, pose)['neck']
    return figure(name, x, feet, h, pose, shade=((nk[0], nk[1] - 1000), (nk[0], nk[1] - 16), 0.62))


# ---------------------------------------------------------------- the chalk on the rail (s04, s09, s16, s22)
CUBE = (500, 1000)     # the cube's spot on the rail (frame coords)


def rail_set(pool=(560, 960, 520, 250)):
    """the insert set: the dark floor beyond at the top, the far rail across y 900-1140, the felt below under the lamp, the
    cue ball and the near rail in the lower third (the second element, rule 10.5). One plane: ball radius 100"""
    base, dark = plate('felt', pool=pool)
    rail = rect(-10, -10, W + 10, 900, NIGHT) + rect(-10, 900, W + 10, 1140, mix(WOOD, INK, 0.1)) + rect(-10, 1130, W + 10, 1146, mix(WOOD, INK, 0.5))
    rail += rect(-10, 900, W + 10, 908, mix(WOOD, AMBER, 0.35)) + ''.join(poly([(x - 14, 1020), (x, 1006), (x + 14, 1020), (x, 1034)], mix(CREAM, WOOD, 0.4)) for x in (150, 930))
    return base + rail, dark, ball(850, 1410, R_INS) + near_rail(1530, 100)


def cube(x=CUBE[0], y=CUBE[1] - 20, rot=0, shadow=True):
    sh = ell(x + 8, y + 36, 50, 14, INK, opacity=0.5) if shadow else ''
    return sh + chalk(x, y, r=R_INS, rot=rot)


def s04():
    """you don't use it: the hero's hand (grey sleeve) sets an unused chalk cube down on the rail"""
    base, dark, low = rail_set()
    hd = hand_at('chalk', (CUBE[0], CUBE[1] - 52), 150, cuff=2.6)
    return doc(base + dark + low + hd('back') + cube() + hd('front'))


def s09():
    """you save it: the same hand closed over the cube on the rail, only a blue corner showing"""
    base, dark, low = rail_set()
    hd = hand_at('grip', (CUBE[0] + 56, CUBE[1] - 165), 150, cuff=2.6, at=(1.12, 0.12))
    return doc(base + dark + low + cube(CUBE[0] - 36, CUBE[1] - 10) + hd())


def s16():
    """nobody said it had to be your shot: the hand lifts the cube off the rail, its shadow and two specks of dust left behind"""
    base, dark, low = rail_set()
    up = (CUBE[0] + 70, CUBE[1] - 130)
    hd = hand_at('chalk', (up[0], up[1] - 30), 150, cuff=2.6)
    left = ell(CUBE[0] + 6, CUBE[1] + 30, 56, 16, INK, opacity=0.5) + ell(CUBE[0] - 50, CUBE[1] + 44, 9, 6, CHALK) + ell(CUBE[0] + 64, CUBE[1] + 50, 7, 5, CHALK)
    return doc(base + dark + low + left + hd('back') + cube(*up, rot=-8, shadow=False) + hd('front'))


def s22():
    """you spent it on his: the cube alone on the rail, worn down, blue dust around it. The last still"""
    base, dark, low = rail_set()
    dust = ''.join(ell(CUBE[0] + dx, CUBE[1] + dy, rx, ry, CHALK, opacity=0.9) for dx, dy, rx, ry in ((-78, 40, 12, 6), (70, 46, 9, 5), (104, 30, 6, 4), (-110, 22, 6, 4), (30, 58, 16, 6)))
    return doc(base + dark + low + dust + cube())


# ---------------------------------------------------------------- Buddy at the table (s11, s15, s20)
MIDF = (MID[0], MID[1] - 47, MID[2])     # the set 144 px lower: the far rail crosses his chest, not his face (rule 9.8)
CUE_X = 960                              # his cue stands right of the caption column


def buddy_mid(pose, x=560, top=560, u=240.0, side=-1, over='R'):
    h, y = placed(B, x, top, u, pose); J0 = rig(CAST[B], x, y, h, pose)
    return figure(B, x, y, h, pose, shade=mid_shade(J0, side), over=over), (h, y)


def planted(u, x=CUE_X, floor=None, tilt=0.0):
    """a cue planted on the floor beside a figure of head unit u: 4.4 units long, so it ends at his lower chest"""
    r = ball_r(u=u); L = 38.5 * r; tip = (x + tilt * L, floor - L)
    return cue((x, floor), tip, r=r), tip


def wall_shadow(J, dx=250):
    """his shadow on the lit wall behind the table (Ink 45%): breaks the wall slab (rule 9.6)"""
    hc = J['head']
    return g(g(J['sil'].replace('#000', INK), transform=f'translate({n(hc[0] + dx)},{n(hc[1] + 20)}) scale(1.5) translate({n(-hc[0])},{n(-hc[1])})', opacity=0.45), clip_path='url(#farrail)')


def s11():
    """forty years on this table: Buddy in front of it, three-quarter back, weight on one hip, both hands stacked on the top
    of his planted cue"""
    u = 240.0; x = 700     # right of the two-row counter
    pose = dict(facing='tq', dir=1, hip=-0.35, head=12, shoulders=0.12, feet=(-0.35, 0.35), elbowL='down', elbowR='down')
    h, y = placed(B, x, 610, u, pose); c, tip = planted(u, floor=y)
    pose.update(armR=('at', tip[0] - 4, tip[1] + 60), armL=('at', tip[0] - 60, tip[1] + 150))
    (bud, J), _ = buddy_mid(pose, x, 610, u, over='LR'); KEEP['s11'] = [head_box(J)]
    return doc(stage(MIDF, behind=unframe(MIDF, wall_shadow(J))) + c + bud + under_ui())


def s15():
    """he laughs it off: head thrown back, his free hand flung out, the cue loose in the other"""
    u = 240.0; x = 690
    pose = dict(facing='tq', dir=1, lean=-7, head=30, shoulders=0.3, feet=(-0.4, 0.35), elbowL='down', elbowR='down', armL=(-1.05, 1.9))
    h, y = placed(B, x, 600, u, pose); c, tip = planted(u, floor=y, tilt=0.05)
    pose.update(armR=('at', tip[0] - 20, tip[1] + 120))
    (bud, J), _ = buddy_mid(pose, x, 600, u, over='LR'); KEEP['s15'] = [head_box(J)]
    return doc(stage(MIDF, behind=unframe(MIDF, wall_shadow(J, 220))) + c + bud + under_ui())


def s20():
    """he beats you: both arms up, heels off the floor, the cue held up in one fist"""
    u = 230.0; x = 700     # under and right of the two-row counter
    pose = dict(facing='tq', dir=1, head=18, shoulders=0.7, up=True, feet=(-0.4, 0.4), liftL=0.22, liftR=0.22,
                armL=('at', 430, 770), armR=('at', 965, 650), elbowL='down', elbowR='down')
    (bud, J), (h, y) = buddy_mid(pose, x, 690, u, over='LR'); KEEP['s20'] = [head_box(J)]
    r = ball_r(u=u); H_ = J['HR']; tip = (H_[0] + 70, H_[1] - 0.3 * 38.5 * r)
    c = cue((H_[0] - 60, H_[1] + 600), tip, r=r)
    return doc(stage(MIDF, behind=unframe(MIDF, wall_shadow(J, 200))) + c + bud + low_shade(0.3, 1040, 1060) + under_ui(op=0.6))


# ---------------------------------------------------------------- the bright hall (s03, s08)
def audience(sid, rows=((170, 330, 520, 710), (250, 430, 640)), tops=(300, 470), u=70):
    """the crowd on two tiers of bleachers behind the table (stage coords), facing us, Ink with rims; each tier's front hides
    their legs (rule 10.2: at most 7, two rows, not clones)"""
    figs, fronts = [], ''; CROWDS[sid] = []
    for i, (xs, top) in enumerate(zip(rows, tops)):
        row = crowd_row(xs, top, seed=i + 1, k=1 / WIDE[2]); CROWDS[sid].append((row, 1 / WIDE[2], 0))
        for x, b, t in row:
            pose = dict(facing='front', head=-8, shoulders=0.3, armL=(-0.1, 2.5), armR=(-0.1, 2.5))
            hh = BUILDS[CAST[b]['build']]['heads'] * u; J0 = rig(CAST[b], x, 0, hh, pose); y = t + 0.52 * u - J0['head'][1]
            figs.append(figure(b, x, y, hh, pose, lit=False, bulb=BULB, rim=4 / WIDE[2]))
        ft = top + 2.5 * u
        fronts += rect(-600, ft, 1700, ft + 150, mix(NIGHT, GREY, 0.12)) + rect(-600, ft, 1700, ft + 5, mix(NIGHT, CREAM, 0.3))
    return crowd(figs[:len(rows[0])]) + fronts[:len(fronts) // 2] + crowd(figs[len(rows[0]):]) + fronts[len(fronts) // 2:]


def trophy(x, y, s=1.0):
    """the county cup on its stand (stage coords, bottom centre of the stand at (x, y)): an Amber cup with two handles on a
    Night pedestal. The hall's place prop (rule 10.3)"""
    A = AMBER; ped = rect(x - 44 * s, y - 250 * s, x + 44 * s, y, mix(NIGHT, GREY, 0.22)) + rect(x - 54 * s, y - 262 * s, x + 54 * s, y - 244 * s, mix(NIGHT, GREY, 0.35))
    cy = y - 262 * s
    cup = rect(x - 26 * s, cy - 18 * s, x + 26 * s, cy, mix(A, INK, 0.3)) + rect(x - 7 * s, cy - 56 * s, x + 7 * s, cy - 14 * s, A)
    cup += path(f'M{n(x - 46 * s)},{n(cy - 150 * s)} H{n(x + 46 * s)} Q{n(x + 46 * s)},{n(cy - 56 * s)} {n(x)},{n(cy - 52 * s)} Q{n(x - 46 * s)},{n(cy - 56 * s)} {n(x - 46 * s)},{n(cy - 150 * s)} Z', A)
    for sg in (-1, 1):
        cup += path(f'M{n(x + sg * 44 * s)},{n(cy - 138 * s)} Q{n(x + sg * 84 * s)},{n(cy - 132 * s)} {n(x + sg * 40 * s)},{n(cy - 84 * s)}', stroke=A, stroke_width=n(9 * s))
    return ped + cup


def hall(sid, lit='', dark='', floor='', over=''):
    lights = ''.join(ell(x, 120, 50, 22, CREAM) + rect(x - 60, 60, x + 60, 112, NIGHT) for x in (300, 600, 900))
    body = stage(WIDE, lit=lit, behind_dark=audience(sid), dark=dark, floor=floor, neon_on=None, door=False, chalkboard=False, bar_=False,
                 rack_=False, wall_col=HALL_WALL, cone=CREAM)
    return body + low_shade(0.5) + over


def s03():
    """at sixteen, the county final: the boy from behind at the bright table, head dropped, arms hanging; the crowd in two
    rows; the cup on its stand, not his"""
    hero, J = back_view('osb_teen', 470, 1478, 100, head=-34, shoulders=0.05, armL=(-0.02, 2.6), armR=(-0.02, 2.6)); JOINTS['s03'] = J
    KEEP['s03'] = [head_box(J, WIDE)]
    floor = floor_spill(J['hip'][0], 1478, mix(NIGHT, CREAM, 0.12))
    return doc(hall('s03', lit=ball(600, 900, 13), floor=floor, over=frame(WIDE, trophy(840, 1400, 1.25) + hero)))


def s08():
    """at thirty, a miss keeps your team out of Vegas: four backs in a row in front of the bright table, cue cases on their
    shoulders, every head dropped"""
    s = WIDE[2]; figs = []
    row = [(250, 'extra_tall', 870), (620, 'extra_wide', 925), (800, 'extra_avg', 880)]; CROWDS['s08'] = [(row[:1], 1 / s, 0), (row[1:], 1 / s, 0)]
    cases = ''
    for x, b, t in row:
        pose = dict(facing='back', head=-30, shoulders=0.05, armL=(-0.02, 2.55), armR=(-0.02, 2.55))
        hh = BUILDS[CAST[b]['build']]['heads'] * 96; J0 = rig(CAST[b], x, 0, hh, pose); y = t + 0.52 * 96 - J0['head'][1]
        f_ = figure(b, x, y, hh, pose, lit=False, bulb=BULB, rim=4 / s); figs.append(f_)
        H_ = f_[1]['HR']; cases += case((H_[0] + 4, H_[1] + 150), (H_[0] + 22, H_[1] - 170), 24, col=mix(INK, WOOD, 0.3))
    hero, J = back_view('hero', 435, 1492, 96, head=-32, shoulders=0.05, armL=(-0.02, 2.55), armR=(-0.02, 2.55)); JOINTS['s08'] = J
    H_ = J['HR']; hc = case((H_[0] + 4, H_[1] + 150), (H_[0] + 22, H_[1] - 170), 24, col=mix(WOOD, INK, 0.35))
    KEEP['s08'] = [head_box(J, WIDE)]
    floor = floor_spill(J['hip'][0], 1492, mix(NIGHT, CREAM, 0.12))
    return doc(hall('s08', floor=floor, over=frame(WIDE, crowd(figs, clip='calmS') + cases + hero + hc)))


# ---------------------------------------------------------------- the bills (s06)
def s06():
    """two thousand dollars: the fold of bills on the rail, another man's hand (out of the light) closing on it"""
    base, dark, low = rail_set()
    money = bills(470, 975, 430, 150, rot=-4, k=4)
    ink = mix(INK, GREY, 0.14); w = (1040, 735)
    hd = hand('grip', *w, HAND_S, rot=160, sleeve=INK, cuff=2.2, skin=ink, rim=(-5, -5)).replace(mix(SKIN, WOOD, 0.3), INK).replace(mix(ink, INK, 0.22), INK)
    return doc(base + money + dark + low + hd)


# ---------------------------------------------------------------- the Runout's front (s10)
def s10():
    """your oldest friend packs his truck: the Runout's front in the rain, his pickup at the kerb with boxes in the bed,
    Buddy carrying one more to it"""
    u = 125.0; x = 380
    pose = dict(facing='tq', dir=1, head=-8, lean=6, shoulders=0.25, feet=(-0.4, 0.35), elbowL='down', elbowR='down')
    h, y = placed(B, x, 640, u, pose); J0 = rig(CAST[B], x, y, h, pose)
    bx = (J0['neck'][0] + 1.15 * u, J0['neck'][1] + 1.75 * u)
    pose.update(armL=('at', bx[0] - 0.5 * u, bx[1] - 0.45 * u), armR=('at', bx[0] + 0.55 * u, bx[1] - 0.3 * u))
    bud, J = figure(B, x, y, h, pose, shade=((J0['neck'][0] + 1000, J0['neck'][1] - 300), J0['neck']), over='LR'); KEEP['s10'] = [head_box(J), EXT_NEON]
    box = carton(*bx, 1.5 * u, 1.1 * u, rot=4)
    dk = mix(BOX, INK, 0.5)
    truck = carton(640, 1175, 150, 120, col=dk) + carton(790, 1175, 130, 160, col=mix(BOX, INK, 0.58)) + carton(650, 1058, 110, 90, rot=-5, col=mix(BOX, INK, 0.62)) + pickup(640, 1425, col=mix(INK, GREY, 0.13))
    pool_ = ell(x + 20, y - 6, 250, 32, mix(INK, AMBER, 0.25))
    arm = ''.join(f(SKIN) for sd in 'LR' for k, f in J['arm'][sd] if k == 'skin')     # his hands over the box
    return doc(exterior(figs=truck + pool_ + bud + box + arm))


# ---------------------------------------------------------------- the glass (s13, s18)
EDGE = (520, 930)     # the end of the bar top (frame coords)


def bar_end(pool=(660, 800, 520, 360)):
    """the insert set: the bar seen from its end. The top runs in from the left and stops at EDGE; under it the bar's end
    panel; right of it the dark room and the floor. One pool of light, no cone (inserts)"""
    ex, ey = EDGE; cx, cy, rx, ry = pool
    back = rect(-10, -10, W + 10, 1400, mix(WOOD, INK, 0.55)) + ell(cx, cy, rx, ry, mix(WOOD, INK, 0.3)) + rect(-10, 1400, W + 10, H + 10, mix(NIGHT, WOOD, 0.25))
    back += rect(-10, 1400, W + 10, 1408, mix(WOOD, INK, 0.7))
    top = rect(-10, ey, ex, ey + 54, WOOD) + rect(-10, ey, ex, ey + 7, mix(WOOD, AMBER, 0.45)) + rect(-10, ey + 54, ex - 26, H + 10, mix(WOOD, NIGHT, 0.6))
    top += rect(-10, ey + 54, ex - 26, ey + 70, mix(WOOD, INK, 0.6)) + ''.join(rect(40 + i * 280, ey + 150, 270 + i * 280, 1560, mix(WOOD, NIGHT, 0.74), r=8) for i in range(2))
    hole = f'M{n(cx - rx)},{n(cy)} A{n(rx)},{n(ry)} 0 1,0 {n(cx + rx)},{n(cy)} A{n(rx)},{n(ry)} 0 1,0 {n(cx - rx)},{n(cy)} Z'
    dark = path(f'M-10,-10 H{W + 10} V{H + 10} H-10 Z {hole}', INK, fill_rule='evenodd', opacity=0.55) + ell(cx, cy, rx * 0.9, ry * 0.9, 'url(#pool)')
    return back + top, dark


def drops(pts, col=AMBER):
    return ''.join(ell(x, y, rx, ry, col, rot=rot) for x, y, rx, ry, rot in pts)


def s13():
    """a glass breaks behind the bar: a pint tipping off the end of the bar top, beer leaving it; on the floor below, where
    it lands, the shards"""
    back, dark = bar_end()
    gl = glass(EDGE[0] + 6, EDGE[1], rot=52)
    spill = drops(((900, 640, 34, 20, 30), (950, 730, 20, 30, 10), (965, 830, 14, 26, 0), (935, 575, 14, 10, 0)))
    wh = ''.join(cap((x, y), (x + 34, y - 54), 8, CREAM, opacity=0.28) for x, y in ((560, 520), (620, 460), (500, 600)))     # the tip-over
    sh = mix(CREAM, INK, 0.3)
    shards = ''.join(poly([(x, y), (x + a, y - b), (x + c, y + 6)], sh) for x, y, a, b, c in ((880, 1470, 40, 70, 74), (960, 1484, 20, 46, 50), (800, 1480, 30, 34, 60), (1010, 1462, 14, 40, 36), (740, 1490, 16, 22, 34)))
    puddle = ell(900, 1492, 190, 20, mix(AMBER, INK, 0.55))
    stool = ''
    return doc(back + stool + dark + puddle + shards + wh + gl + spill)


def s18():
    """this time, you catch the glass: the same pint tipping off the bar's end, the hero's hand (grey sleeve) closed round it"""
    back, dark = bar_end()
    gl = glass(EDGE[0] + 6, EDGE[1], rot=34)
    w = (960, 770); hd = lambda layer: hand('grip', *w, HAND_S, rot=176, flip=True, sleeve=GREY, cuff=2.4, layer=layer)
    spill = drops(((700, 440, 16, 10, 20), (760, 390, 10, 8, 0)))
    stool = ''
    return doc(back + stool + dark + hd('back') + gl + spill + hd('front'))


# ---------------------------------------------------------------- the Runout, his last night (s21)
LEAVE = (-20, 58, 1.25)     # the wide moved left: the door whole in frame (stage x -20 to 844)


def s21():
    """he'll never know how: Buddy in the open door with his cue case, turned for a last look; the hero at the table, from
    behind, his cue planted"""
    f = LEAVE; s = f[2]
    way = rect(14, 556, 156, 1340, mix(NIGHT, GREY, 0.34)) + ''.join(cap((x, y), (x - 6, y + 34), 5, mix(GREY, CREAM, 0.3), opacity=0.6) for x, y in ((40, 640), (120, 700), (70, 820), (135, 930), (36, 1010), (100, 1130), (140, 1240), (58, 1250)))
    leaf = poly([(156, 556), (214, 590), (214, 1372), (156, 1340)], mix(NIGHT, WOOD, 0.45))
    bp = dict(facing='tq', dir=1, head=-4, shoulders=0.15, feet=(-0.3, 0.3), armL=(0.05, 2.4), armR=(-0.3, 2.35))
    bud, BJ = figure(B, 104, 1352, 6.4 * 92, bp, lit=False, bulb=BULB, rim=4 / s)
    H_ = BJ['HL']; cs = case((H_[0] - 30, H_[1] + 150), (H_[0] + 14, H_[1] - 210), 24, col=mix(WOOD, INK, 0.2))
    hero, J = back_view('hero', 590, 1478, 100, head=-6, armR=('at', 668, 1140), elbowR='down'); JOINTS['s21'] = J
    r = ball_r(u=100); c = cue((672, 1476), (672, 1476 - 38.5 * r), r=r)
    KEEP['s21'] = [head_box(J, f), head_box(BJ, f)]
    floor = floor_spill(J['hip'][0], 1478) + poly([(14, 1340), (156, 1340), (300, 1640), (40, 1640)], mix(NIGHT, GREY, 0.16))
    return doc(stage(f, lit=ball(520, 880, 13) + c, dark=crowd([(bud, BJ)]) + cs + hero, floor=floor, door=True, deco=way + leaf, neon_on=None))


INSERTS = ('s04', 's09', 's16', 's22')
SCENES = {k: v for k, v in sorted(globals().items()) if len(k) == 3 and k[0] == 's' and k[1:].isdigit() and callable(v)}
