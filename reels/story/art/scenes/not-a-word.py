"""story-not-a-word: scene id -> drawing (art-direction.md, rev 5 prop scale). Cast: the hero (back views, hands, grey
sleeves) and the Girl: the girl build (5.5 heads), a yellow raincoat with the hood down, a ponytail. Places: the bright hall
(wide and mid: the stage with a Cream cone and audience tiers), the Runout on a Sunday morning, three inserts.
Props-scale: a cue is 4.4 heads and she is 5.5, so her planted cue ends at her chin: it is not taller than she is."""
from reels.story.art.core import *
from reels.story.art.stage import stage, unframe, to_frame, frame, WIDE, MID, BULB
from reels.story.art.figure import figure, crowd, rig, CAST, crowd_row, BUILDS, LEGS
from reels.story.art.props import cue, ball, chalk, ball_r
from reels.story.art.insert import hand, plate
from reels.story.art.parts_never_missed import person, placed, head_box, cue_case
from reels.story.art.parts_the_machine import memory_filter

CAST.setdefault('naw_girl', dict(build='girl', top=YELLOW, legs=LEGS, hair=mix(WOOD, INK, 0.6), head='short', add='ponytail', hood=True, hem=-0.95, sig={'top', 'hood'}))
G = 'naw_girl'
HALL = mix(NIGHT, INK, 0.2)
BULB_MID = to_frame(MID, BULB)
JOINTS, CROWDS, KEEP = {}, {}, {}   # read by the art checks: hero joints, crowd rows (rule 10.2), boxes kept 60 px inside (rule 10)
GU = 106.0                          # her head unit on the stage: 583 px tall beside a 700 px adult


def low_shade(op=0.5, y0=1020, y1=1050):
    """the light falling off below the lamp: one Ink shape over everything under a slanted line just above the caption band"""
    return poly([(-20, y0), (W + 20, y1), (W + 20, H + 20), (-20, H + 20)], INK, opacity=op)


def audience(sid, rows=((170, 330, 520, 710), (250, 430, 640)), tops=(300, 470), u=70, up=None):
    """the audience on two tiers behind the table (stage coords), Ink with rims, each tier's front hiding their legs; up = the
    index in the front row of the one figure with raised arms"""
    figs, fronts = [], ''; CROWDS[sid] = []
    for i, (xs, top) in enumerate(zip(rows, tops)):
        row = crowd_row(xs, top, seed=i + 2, k=1 / WIDE[2]); CROWDS[sid].append((row, 1 / WIDE[2], int(up is not None and i == 1)))
        for j, (x, b, t) in enumerate(row):
            pose = dict(facing='front', head=-8, shoulders=0.3, armL=(-0.1, 2.5), armR=(-0.1, 2.5))
            if up == j and i == 1: pose.update(up=True, head=10, shoulders=0.7, armL=(-0.7, -2.2), armR=(-0.7, -2.2), straight='LR')
            hh = BUILDS[CAST[b]['build']]['heads'] * u; y = t + 0.52 * u - rig(CAST[b], x, 0, hh, pose)['head'][1]
            figs.append(figure(b, x, y, hh, pose, lit=False, bulb=BULB, rim=4 / WIDE[2]))
        ft = top + 2.5 * u
        fronts += rect(-600, ft, 1700, ft + 150, mix(NIGHT, GREY, 0.12)) + rect(-600, ft, 1700, ft + 5, mix(NIGHT, CREAM, 0.3))
    k = len(rows[0])
    return crowd(figs[:k]) + fronts[:len(fronts) // 2] + crowd(figs[k:]) + fronts[len(fronts) // 2:]


def girl(x, y, h, pose, split=0.72, op=0.76, **kw):
    """the Girl lit, her raincoat in shade below the chest (it is the caption backdrop, and Yellow is too bright for the band)"""
    J0 = rig(CAST[G], x, y, h, pose); m = lerp(J0['hip'], J0['neck'], split)
    return person(G, x, y, h, pose, shade=((m[0], m[1] - 1000), m, op), **kw)


def rope():
    """the rope line between the seats and the table (frame coords): two posts and a sagging rope, the hall's place prop"""
    post = lambda x: rect(x - 9, 1330, x + 9, 1600, mix(AMBER, INK, 0.55)) + ell(x, 1326, 20, 20, mix(AMBER, INK, 0.4))
    sag = lambda a, b: path(f'M{a},1350 Q{(a + b) / 2},1440 {b},1350', stroke=mix(RED, INK, 0.45), stroke_width=12, stroke_linecap='round')
    return sag(-40, 430) + sag(430, 900) + sag(900, 1300) + post(430) + post(900)


def seat(sid, stand=False):
    """the hero in the front row, bottom left, from behind (frame coords): seated, or on his feet for the last scene"""
    u = 150.0; x = 200; top = 1010 if not stand else 900
    pose = dict(facing='back', head=-6 if not stand else 6, shoulders=0.25, armL=(-0.2, 2.2), armR=(-0.2, 2.2))
    h, y = placed('hero', x, top, u, pose); nk = rig(CAST['hero'], x, y, h, pose)['neck']
    fig, J = figure('hero', x, y, h, pose, shade=((nk[0], nk[1] - 1000), (nk[0], nk[1] - 16), 0.62)); JOINTS[sid] = J
    KEEP.setdefault(sid, []).append(head_box(J))
    chair = '' if stand else rect(x - 190, top + 2.6 * u, x + 190, top + 2.6 * u + 26, mix(NIGHT, GREY, 0.3), r=8)
    return fig + chair


def hall(sid, behind='', lit='', dark='', up=None, stand=False, tops=(300, 470), front=''):
    body = stage(WIDE, behind=behind, lit=lit, behind_dark=audience(sid, tops=tops, up=up), dark=dark, neon_on=None, door=False, chalkboard=False, bar_=False,
                 rack_=False, wall_col=HALL, cone=CREAM)
    return body + low_shade() + rope() + front + seat(sid, stand)


def by_table(sid, x=560, fy=1440, air=0, **kw):
    """the Girl in front of the table (stage coords, drawn above the low shade): small beside it, her coat in shade below the chest"""
    pose = dict(facing='back', head=-4, shoulders=0.15, feet=(-0.25, 0.25), armL=(-0.1, 2.3), armR=(-0.1, 2.3)); pose.update(kw)
    fig, J = girl(x, fy - air, 5.5 * GU, pose, split=1.2, op=0.62)   # air: off the floor in a leap, her shadow stays on it; KEEP.setdefault(sid, []).append(head_box(J, WIDE))
    sh = poly([(x - 70, fy - 4), (x + 70, fy - 4), (x + 130, fy + 120), (x - 130, fy + 120)], INK, opacity=0.55)
    return frame(WIDE, sh + fig), J


# ---------------------------------------------------------------- the bright hall, wide
def s02():
    """in this tournament one word from you is a foul: one table under a Cream cone, the audience in two tiers, a rope line,
    you in the front row from behind"""
    return doc(hall('s02', lit=ball(520, 872, 13) + ball(650, 862, 13, eight=True)))


def s08():
    """now it's the final: the Girl small at the table from behind, her cue upright in her hand; a tall opponent in his chair with a cue case"""
    r = ball_r(u=GU); cx = 752
    fig, J = by_table('s08', x=652, armR=('at', cx - 4, 1440 - 38.5 * r + 150), elbowR='down')
    c = frame(WIDE, cue((cx, 1440), (cx, 1440 - 38.5 * r), r=r))
    opp, OJ = figure('extra_tall', 850, 1340, 7.6 * 92, dict(facing='tq', dir=-1, seat=1180, feet=(-0.7, -0.4), head=-10, armL=(0.5, 1.5), armR=(0.6, 1.6)), lit=False, bulb=BULB, rim=3.2)
    chair = rect(790, 1170, 940, 1196, mix(NIGHT, GREY, 0.3)) + rect(910, 1010, 934, 1340, mix(NIGHT, GREY, 0.3)) + rect(800, 1196, 816, 1340, mix(NIGHT, GREY, 0.3))
    K = lerp(OJ['KL'], OJ['KR'], 0.5); case = cue_case((K[0] - 150, K[1] - 6), (K[0] + 130, K[1] - 30), 26, mix(WOOD, AMBER, 0.2))
    return doc(hall('s08', lit=ball(600, 870, 13, eight=True), front=frame(WIDE, chair + crowd([(opp, OJ)]) + case) + fig + c))


def s11():
    """you fell for it in your own first final (memory: Amber and Ink only): the same hall, you at twenty at the table, head dropped"""
    hero, J = figure('hero', 520, 1478, 7 * 96, dict(facing='back', head=-52, shoulders=-0.05, feet=(-0.3, 0.3)), shade=((520, 0), (520, 700), 0.35))
    KEEP['s11'] = [head_box(J, WIDE)]
    body = stage(WIDE, lit=ball(700, 868, 13, eight=True), behind_dark=audience('s11'), dark=hero, neon_on=None, door=False, chalkboard=False, bar_=False, rack_=False, wall_col=HALL, cone=CREAM)
    return doc(g(body + low_shade(0.35) + rope(), filter='url(#mem)'), defs=memory_filter())


def s17():
    """the room stands up: both tiers on their feet, one pair of arms up; the Girl already walking away from the table"""
    fig, J = by_table('s17', x=770, facing='tq', dir=1, head=-8, feet=(-0.45, 0.35), armL=(0.3, 2.2), armR=(0.2, 2.3))
    return doc(hall('s17', up=1, tops=(250, 420), front=fig))


def s21():
    """now you're allowed to talk: the Girl in front of the table, mid-leap with both arms up, coming to you; you on your feet, from behind"""
    fig, J = by_table('s21', x=720, air=150, facing='front', head=12, shoulders=0.7, up=True, feet=(-0.45, 0.3), liftR=0.35,
                      armL=('at', 620, 650), armR=('at', 820, 650), elbowL='down', elbowR='down')
    return doc(hall('s21', stand=True, front=fig))


# ---------------------------------------------------------------- the hall, mid: the Girl in front of the table
X, TOP, U = 640, 640, 236.0
R_MID = ball_r(u=U)


def girl_mid(sid, pose, cx=None, xs=(130, 330, 990), seed=1):
    """the Girl in front of the table under the Cream cone, the audience behind the rail; her cue planted at cx ends at her chin"""
    h, y = placed(G, X, TOP, U, pose); fig, J = girl(X, y, h, pose); KEEP[sid] = [head_box(J)]
    u = 140 / 1.04; figs = []; row = crowd_row(xs, 540, seed=seed); CROWDS[sid] = [(row, 1, 0)]
    for x, b, t in row:
        p = dict(facing='front', head=-10, shoulders=0.3, armL=(-0.1, 2.4), armR=(-0.1, 2.4)); hh, yy = placed(b, x, t, u, p)
        figs.append(figure(b, x, yy, hh, p, lit=False, bulb=BULB_MID))
    c = cue((cx, y), (cx, y - 38.5 * R_MID), r=R_MID) if cx else ''
    ban = mix(HALL, INK, 0.45); deco = unframe(MID, rect(50, 30, 350, 250, ban) + rect(730, 30, 1030, 250, ban))   # two dark banners break the wall (rule 9.6)
    st = stage(MID, deco=deco, behind_dark=unframe(MID, crowd(figs, clip='calm')), chalkboard=False, rack_=False, bar_=False, door=False, wall_col=HALL, cone=CREAM)
    return doc(st + c + fig + ''.join(f(SKIN) for s in 'LR' for k, f in J['arm'].get(s, []) if k == 'skin' and cx))


def s03():
    """she's eleven: the Girl three-quarter back, one hand on the cue planted beside her; its tip is level with her chin"""
    cx = 930; pose = dict(facing='tq', dir=-1, head=8, shoulders=0.1, feet=(-0.3, 0.3), elbowR=1)
    _, y = placed(G, X, TOP, U, pose); pose['armR'] = ('at', cx - 4, y - 38.5 * R_MID + 150)
    return girl_mid('s03', pose, cx)


def s09():
    """then she stops: from behind, upright and still, arms down, the cue upright in her fist; the room behind the rail on her"""
    cx = 900; pose = dict(facing='back', head=0, shoulders=0.3, feet=(-0.25, 0.25), armL=(-0.05, 2.5), elbowR='down')
    _, y = placed(G, X, TOP, U, pose); pose['armR'] = ('at', cx - 6, y - 38.5 * R_MID + 230)
    return girl_mid('s09', pose, cx, xs=(130, 330), seed=2)


def s13():
    """she looks over at you: square to us, her head tipped, the cue held in to her shoulder"""
    cx = 880; pose = dict(facing='front', head=6, roll=-9, shoulders=0.35, feet=(-0.3, 0.3), armL=(-0.05, 2.5), elbowR='down')
    _, y = placed(G, X, TOP, U, pose); pose['armR'] = ('at', cx - 6, y - 38.5 * R_MID + 200)
    return girl_mid('s13', pose, cx, xs=(130, 330), seed=3)


# ---------------------------------------------------------------- the Runout, Sunday morning
def s04():
    """you taught her on Sunday mornings: the door open on daylight, the bar closed, you at the table from behind and the
    Girl beside you with the cue in her hand"""
    f = (-30, 58, 1.25); day = mix(CREAM, AMBER, 0.25)
    door = rect(14, 556, 156, 1330, day) + rect(14, 1180, 156, 1330, mix(day, WOOD, 0.5))
    leaf = poly([(156, 556), (236, 590), (236, 1310), (156, 1340)], mix(NIGHT, WOOD, 0.45)) + rect(196, 680, 222, 800, mix(day, INK, 0.5))
    spill = poly([(14, 1340), (156, 1340), (420, 1640), (40, 1640)], day, opacity=0.16)
    r = ball_r(u=GU); cx = 806       # she holds the cue, planted: it ends at her chin
    pose = dict(facing='back', head=-8, roll=-8, shoulders=0.3, feet=(-0.25, 0.25), armL=(-0.1, 2.3), armR=('at', cx - 4, 1470 - 38.5 * r + 150), elbowR='down')
    gf, GJ = girl(710, 1470, 5.5 * GU, pose, split=1.2, op=0.62)
    nk = rig(CAST['hero'], 520, 1478, 700, dict(facing='back'))['neck']
    hp = dict(facing='back', head=-10, roll=10, shoulders=0.2, feet=(-0.32, 0.34), armR=('at', 620, 1040), elbowR='down')
    hero, J = figure('hero', 520, 1478, 700, hp, shade=((nk[0], nk[1] - 1000), (nk[0], nk[1] - 16), 0.62)); JOINTS['s04'] = J
    KEEP['s04'] = [head_box(J, f), head_box(GJ, f)]
    c = cue((cx, 1470), (cx, 1470 - 38.5 * r), r=r)
    fl = poly([(280, 1340), (840, 1340), (820, 1640), (180, 1640)], mix(NIGHT, WOOD, 0.5)) + poly([(430, 1474), (610, 1474), (730, 1640), (310, 1640)], INK, opacity=0.55)
    return doc(stage(f, lit=ball(730, 850, 13), dark=door + leaf + hero + c + gf, floor=fl + spill, door=False, neon_on=None, stools=False))


# ---------------------------------------------------------------- inserts
def rail(y=1400):
    return rect(-10, y, W + 10, y + 120, mix(WOOD, INK, 0.2)) + rect(-10, y, W + 10, y + 6, mix(WOOD, AMBER, 0.45))


def s06():
    """she beats a man three times her age: over the rail, his large hand (a dark sleeve) shakes her small one (a yellow cuff)"""
    base, dark = plate('felt', pool=(540, 800, 480, 330))
    big = lambda layer: hand('grip', 930, 770, 330, rot=180, flip=True, sleeve=mix(INK, GREY, 0.3), skin=mix(SKIN, INK, 0.18), cuff=1.4, layer=layer)
    small = hand('grip', 300, 835, 215, rot=0, sleeve=YELLOW, cuff=1.4)
    return doc(base + big('back') + small + big('front') + dark + rail() + chalk(830, 1400 - 0.385 * 76 * 1.3, r=76, near=1.3))


def s14():
    """you look at your shoes: your own two shoes on the hall floor, your hands (grey sleeves) clasped above your knees"""
    base, dark = plate('floor', pool=(540, 560, 430, 330))
    shoe = lambda x: (ell(x, 520, 92, 170, mix(GREY, INK, 0.5)) + ell(x, 430, 78, 76, mix(GREY, INK, 0.3)) +
                      ''.join(rect(x - 40, 500 + i * 44, x + 40, 510 + i * 44, mix(CREAM, INK, 0.62), r=4) for i in range(3)))
    knees = ''.join(cap((x0, 2100), (x1, 1330), 250, LEGS) for x0, x1 in ((40, 250), (1040, 830)))
    sl = mix(GREY, INK, 0.3)
    left = hand('grip', 300, 905, 250, rot=-12, sleeve=sl, cuff=2.2)
    right = hand('grip', 800, 905, 250, rot=192, flip=True, sleeve=sl, cuff=2.2)
    return doc(base + shoe(430) + shoe(650) + dark + knees + right + left)


def s18():
    """she's already unscrewing her cue: her small hands (yellow cuffs) twist the shaft out of the butt, the brass pin between them"""
    base, dark = plate('felt', pool=(540, 760, 500, 330))
    r = 60.0; y = 760; L = 38.5 * r; x0 = 520 - 0.66 * L                    # the tip far off frame left: the Cream shaft ends at x 520
    whole = cue((x0 + L, y), (x0, y), r=r)
    defs = '<clipPath id="shaft"><rect x="-200" y="0" width="720" height="1920"/></clipPath><clipPath id="butt"><rect x="520" y="0" width="900" height="1920"/></clipPath>'
    shaft = g(g(whole, clip_path='url(#shaft)'), transform='translate(-34 0) rotate(-3 300 760)')
    butt = g(g(whole, clip_path='url(#butt)'), transform='translate(34 0)')
    pin = rect(520, y - 9, 558, y + 9, AMBER, r=3)
    s = 215
    lh = lambda layer: hand('grip', 150, 1010, s, rot=-48, sleeve=YELLOW, cuff=1.5, layer=layer)
    rh = lambda layer: hand('grip', 930, 1010, s, rot=228, flip=True, sleeve=YELLOW, cuff=1.5, layer=layer)
    return doc(base + lh('back') + rh('back') + pin + shaft + butt + lh('front') + rh('front') + dark + rail() + chalk(540, 1400 - 0.385 * r * 1.3, r=r, near=1.3), defs=defs)


INSERTS = ('s06', 's14', 's18')
SCENES = {'s02': s02, 's03': s03, 's04': s04, 's06': s06, 's08': s08, 's09': s09, 's11': s11, 's13': s13, 's14': s14, 's17': s17, 's18': s18, 's21': s21}
