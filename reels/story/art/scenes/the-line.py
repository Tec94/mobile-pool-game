"""story-the-line: scene id -> drawing (art-direction.md, rev 4 rules). Cast: the hero and her (named: the red scarf).
Places: the Runout (wide, mid, OTS, the bar), its street front, a sidewalk, the regional hall, the coast. The line: 6 px
Cream over a 24 px copy at 30% (parts_the_line.glow), the one thing this reel adds."""
from reels.story.art.core import *
from reels.story.art.stage import stage, unframe, to_frame, light, WIDE, MID, OTS, BULB
from reels.story.art.figure import figure, crowd, rig, CAST, says, crowd_row, crowd_check, BUILDS
from reels.story.art.props import cue, ball, chalk, pint, neon
from reels.story.art.insert import hand, plate, to_world
from reels.story.art.parts_never_missed import person, placed, head_box, triangle, stool
from reels.story.art.parts_the_line import (HER, HALL_WALL, glow, seated, low_shade, edge_dark, hero_back, floor_spill, rain,
                                            audience, trophy, flowers, car, front, beach, pictures)

BULB_MID, BULB_OTS = to_frame(MID, BULB), to_frame(OTS, BULB)
CB = (668, 903)                       # OTS frame coords (as on-the-eight s01)
HER_TOP = mix(GREY, INK, 0.45)
JOINTS, CROWDS, KEEP = {}, {}, {}   # read by test_art.py: hero joints, crowd rows (rule 10.2), boxes kept 60 px inside (rule 10)
LIFT = (WIDE[0], 260, WIDE[2])        # the wide lifted 202 stage px: the floor meets the wall at frame y 1350, above the IG bar


def her(x, top, u, pose, shade_dir=1, op=0.45, over='LR'):
    """her, lit, in a mid: (svg, J), with the Ink shade on the half away from the lamp"""
    h, y = placed(HER, x, top, u, pose)
    J0 = rig(CAST[HER], x, y, h, pose); m = lerp(J0['hip'], J0['neck'], 0.5)
    return person(HER, x, y, h, pose, shade=((m[0] + shade_dir * 1000, m[1] - 350), m, op), over=over)


def neon_keep(f=WIDE):
    nb = neon.__defaults__[:4]; return (*to_frame(f, nb[:2]), *to_frame(f, nb[2:]))


# ---------------------------------------------------------------- OTS
def ots_hero(head=-35, sid='s01'):
    """the OTS hero down on a shot (on-the-eight s01's pose): (hero, back, fore, bridge, cue, defs)"""
    u = 250.0
    pose = dict(facing='back', broad=1.6, torso=1.7, slope=0.25, head=head, head_dx=-0.36, shoulders=0.1, arms='', nohand='R',
                reach={'R': 0.42}, elbowR=-1, armR=('at', 497, 1035))
    J0 = rig(CAST['hero'], 0, 0, 7 * u, pose); dx, dy = 250 - J0['head'][0], 940 - J0['head'][1]
    nk = add(J0['neck'], (dx, dy))
    hero, J = figure('hero', dx, dy, 7 * u, pose, shade=((nk[0], nk[1] - 1000), nk, 0.6)); JOINTS[sid] = J
    back = poly([(-60, 1300), (1140, 1510), (1140, 1940), (-60, 1940)], INK, opacity=0.45)
    tip, cdir = (624, 927), (-160 / 182.6, 88 / 182.6)
    rot = math.degrees(math.atan2(-cdir[1], -cdir[0])); s = 82
    mid = mix(GREY, INK, 0.35)
    w = sub((562, 962), sub(to_world(0, 0, s, rot, False, (1.1, -0.42)), (0, 0)))
    bridge = lambda layer: g(hand('bridge', *w, s, rot=rot, cuff=0.6, sleeve=mid, layer=layer), clip_path='url(#abv)')
    fore = cap(add(J['SL'], (40, -30)), w, 72, mid)
    cb = cue(add(tip, cdir, 1300), tip, w=20); c = g(cb, mask='url(#cuem)') + g(cb, clip_path='url(#abv)')
    KEEP[sid] = [head_box(J)]
    top = 960 + (BAND[0] - 960) / 1.08 - 2
    defs = (f'<clipPath id="abv"><rect x="-100" y="-100" width="1300" height="{n(100 + top)}"/></clipPath>'
            f'<mask id="cuem" maskUnits="userSpaceOnUse" x="-100" y="-100" width="1300" height="2200"><rect x="-100" y="-100" width="1300" height="2200" fill="#fff"/>{J["sil"]}</mask>')
    return hero + back + fore + bridge('back') + c + bridge('front'), defs


def s01():
    """OTS, what if you saw every shot: down on a shot, the line runs from his cue ball across the felt and bends off the
    far cushion"""
    body, defs = ots_hero()
    line = glow([CB, (872, 716), (1100, 930)], smooth=False)
    return doc(stage(OTS, lit=unframe(OTS, ball(*CB, 62)), deco=unframe(OTS, pictures(((60, 40, 300, 220), (360, 60, 560, 200))))) + line + body, defs=defs)


def s17():
    """so you close your eyes: the same OTS, his head bowed low over the cue, the lines round the table faded to nothing,
    the dark closing in from the edges"""
    body, defs = ots_hero(head=-58, sid='s17')
    faint = glow([CB, (872, 716), (1100, 930)], w=5, op=0.12, smooth=False) + glow([(520, 760), (760, 690), (980, 700)], w=5, op=0.08)
    return doc(stage(OTS, lit=unframe(OTS, ball(*CB, 62))) + faint + body + edge_dark(0.72), defs=defs)


# ---------------------------------------------------------------- her
def s03():
    """you bet a girl in a red scarf a drink: her mid, arms crossed, the cue leaning on her shoulder, head tilted, amused"""
    u = 220.0; x = 560
    pose = dict(facing='front', head=10, roll=-7, hip=0.35, shoulders=0.2, feet=(-0.32, 0.34), elbowL='down', elbowR='down',
                armL=('at', x + 0.62 * u, 1010), armR=('at', x - 0.62 * u, 990), reach={'L': (0.75, 0.75), 'R': (0.75, 0.75)})
    (h_, J) = her(x, 520, u, pose)
    KEEP['s03'] = [head_box(J)]
    c = cue((x - 330, 2000), (x - 150, 570), w=15, joint=0.72)
    f = (MID[0], MID[1] - 47, MID[2])
    return doc(stage(f, chalkboard=True, deco=unframe(f, pictures())) + c + h_ + low_shade(0.3))


def s10():
    """then one night, you see her line: she laughs at the end of the table; a line starts at her feet and runs off across
    the dark floor to the door (the wide lifted so the floor shows above the IG bar)"""
    s = LIFT[2]; u = 92.0; x = 760; feet = 1440
    pose = dict(facing='tq', dir=-1, head=18, roll=8, shoulders=0.5, lean=-6, feet=(-0.3, 0.3), armL=(0.5, 1.6), armR=('at', 710, 1250), elbowR='down')
    h = BUILDS[CAST[HER]['build']]['heads'] * u
    J0 = rig(CAST[HER], x, feet, h, pose); nk = J0['neck']
    g_, J = person(HER, x, feet, h, pose, shade=((nk[0] + 600, nk[1] - 1000), nk, 0.45))
    KEEP['s10'] = [head_box(J, LIFT)]
    fl = poly([(x - 60, feet - 4), (x + 60, feet - 4), (x + 180, 1560), (x - 120, 1560)], INK, opacity=0.5)
    a = to_frame(LIFT, (x - 40, feet - 6)); b = to_frame(LIFT, (100, 1342))
    line = glow([a, (a[0] - 260, a[1] + 40), (b[0] + 260, b[1] + 30), b])
    return doc(stage(LIFT, dark=g_ + fl, door=True) + line)


# ---------------------------------------------------------------- the door
def floorboards(y0, vp=(560, 300), col=None, k=9):
    """a wooden floor from y0 down, its boards running to a vanishing point"""
    col = col or mix(WOOD, NIGHT, 0.55); out = rect(-10, y0, W + 10, H + 10, col)
    for i in range(-k, k + 1):
        bx = vp[0] + i * 170
        top = lerp(vp, (bx, H + 10), (y0 - vp[1]) / (H + 10 - vp[1]))
        out += path(f'M{n(top[0])},{n(y0)} L{n(bx)},{n(H + 10)}', stroke=mix(col, INK, 0.4), stroke_width=4)
    return out


def door_plate(gap=0.0):
    """the front door square on (frame coords): Night wall, the door at x 680 to past the right edge, from y 300 to the floor
    at 1180 (beside the caption column); gap: px of rainy street showing at its latch side. Returns (wall, door)"""
    wall = rect(0, 0, W, 1180, mix(NIGHT, INK, 0.3)) + rect(0, 1150, W, 1180, mix(WOOD, INK, 0.6))
    x0, x1 = 680, 1100
    frame = rect(x0 - 24, 280, x1, 1180, mix(WOOD, INK, 0.55))
    out = ''
    if gap:
        out += rect(x0, 300, x0 + gap, 1180, mix(NIGHT, FELT_D, 0.25)) + g(''.join(cap((x0 + 12 + (i * 23) % (gap - 20), 360 + i * 130), (x0 + 6 + (i * 23) % (gap - 20), 410 + i * 130), 4, CREAM) for i in range(6)), opacity=0.35)
    leaf = rect(x0 + gap, 300, x1, 1180, mix(WOOD, INK, 0.3)) + rect(x0 + gap + 40, 340, x1 - 40, 700, mix(WOOD, INK, 0.45)) + rect(x0 + gap + 40, 740, x1 - 40, 1120, mix(WOOD, INK, 0.45))
    leaf += ell(x0 + gap + 30, 760, 9, 9, mix(NIGHT, AMBER, 0.5))
    return wall + frame, out + leaf


def s11(gap=60):
    """it runs out the door: the line across the bar's floorboards, under the door that stands a crack open on the rain;
    the neon's red glow lies on the wet floor"""
    wall, door = door_plate(gap=gap)
    fl = floorboards(1180, vp=(630, 400))
    redglow = ell(860, 1300, 200, 34, RED, opacity=0.1) + ell(860, 1300, 110, 16, RED, opacity=0.12)
    line = glow([(-20, 1580), (400, 1480), (840, 1450), (920, 1330), (730, 1184)])
    KEEP['s11'] = []
    return doc(wall + door + fl + redglow + line + low_shade(0.25, 1040, 1040))


def s16b():
    """you see her line: the s11 floor tonight, her line out under a door that stands wider open"""
    return s11(gap=140)


def s14():
    """the line just gets brighter: close on the floor, the line burning twice as bright, straight to the bottom of the
    closed door"""
    wall, door = door_plate()
    fl = floorboards(1180, vp=(630, 400))
    line = glow([(1000, 1570), (940, 1360), (900, 1180)], w=6, halo=0.6, smooth=False)    # Cream 100% over its 24 px copy at 60%: brighter than s11
    spill = ell(900, 1180, 80, 10, CREAM, opacity=0.4)
    KEEP['s14'] = []
    return doc(wall + door + fl + low_shade(0.2, 1040, 1040) + line + spill)


# ---------------------------------------------------------------- the regional
def s06():
    """you win the regional: the hall under a Cream cone, the audience on its feet in two tiers, the hero from behind with
    the cup held up over his head"""
    s = WIDE[2]; u = 100.0; x = 560; feet = 1500
    hero, J = hero_back(x, feet, u, head=10, shoulders=0.6, up=True, armL=('at', x - 70, 690), armR=('at', x + 70, 690),
                        elbowL=-1, elbowR=1); JOINTS['s06'] = J
    cup = trophy(x, 700, 0.9 / s)
    KEEP['s06'] = [head_box(J, WIDE)]
    floor = floor_spill(J['hip'][0], feet, mix(NIGHT, GREY, 0.3))
    c = [(615, 0), (735, 0), (1000, 1210), (110, 1210)]
    body = stage(WIDE, behind_dark=audience('s06', CROWDS, up=(0, 2)), dark=hero + cup, floor=floor, door=False, chalkboard=False, rack_=False, bar_=False,
                 neon_on=None, wall_col=HALL_WALL, cone=CREAM)
    return doc(body + low_shade(0.5))


# ---------------------------------------------------------------- the street
def s07():
    """soon the lines are everywhere: the street outside the Runout, cars passing, each with a line on the road ahead of it
    bending where it will turn; the hero on the sidewalk, from behind, watching"""
    back, sign, defs = front(window=False)
    road = rect(-10, 1352, W + 10, H + 10, mix(NIGHT, INK, 0.3)) + rect(-10, 1352, W + 10, 1366, mix(NIGHT, CREAM, 0.2))
    cars = car(300, 1560, 0.8, 1) + car(860, 1460, 0.6, -1)
    lines = glow([(500, 1520), (760, 1520), (930, 1490), (1010, 1380)]) + glow([(700, 1420), (430, 1420), (250, 1410), (120, 1370)])
    hero, J = hero_back(200, 1600, 104, head=-6, armL=(-0.1, 2.4), armR=(-0.1, 2.4)); JOINTS['s07'] = J
    KEEP['s07'] = [head_box(J), (690 - 30, 330 - 26, 900 + 30, 400 + 26)]
    return doc(back + sign + road + cars + lines + hero + rain((0, 0, W, 1600), seed=5, op=0.16), defs=defs)


def s08():
    """on cars, on strangers, on every argument: a sidewalk crowd at night, each walker with a line running ahead of his
    feet; two in the middle arguing, a line arcing between their mouths"""
    back = rect(0, 0, W, H, NIGHT) + rect(-10, 200, W + 10, 1240, mix(NIGHT, INK, 0.25))
    back += rect(60, 560, 420, 980, mix(NIGHT, AMBER, 0.18)) + rect(640, 520, 1020, 980, mix(NIGHT, FELT, 0.25))     # shop windows
    back += rect(60, 500, 420, 540, mix(RED, NIGHT, 0.55)) + rect(640, 460, 1020, 500, mix(CREAM, NIGHT, 0.6))     # shop signs, no words
    back += rect(-10, 1240, W + 10, H + 10, mix(NIGHT, GREY, 0.14)) + rect(-10, 1240, W + 10, 1250, mix(NIGHT, CREAM, 0.15))
    back += ''.join(rect(-10, y, W + 10, y + 5, mix(NIGHT, INK, 0.4)) for y in (1330, 1450, 1600, 1780))      # paving joints
    back += ''.join(rect(x, y0, x + 5, y1, mix(NIGHT, INK, 0.4)) for x0, y0, y1 in ((0, 1250, 1330), (130, 1335, 1450), (60, 1455, 1600), (190, 1605, 1780)) for x in range(x0, W, 260))
    back += ell(240, 1520, 160, 18, mix(NIGHT, AMBER, 0.3), opacity=0.5) + ell(840, 1680, 180, 20, mix(NIGHT, CREAM, 0.2), opacity=0.5)   # puddles
    figs = []; u = 86.0; lines = ''
    row = crowd_row((80, 230, 860, 1010), 720, seed=1); CROWDS['s08'] = [(row, 1, 0)]
    dirs = (1, -1, 1, -1)
    for (x, b, t), d in zip(row, dirs):
        pose = dict(facing='side', dir=d, head=-4, feet=(-0.6, 0.5), armL=(0.5, 2.2), armR=(-0.45, 2.2))
        hh = BUILDS[CAST[b]['build']]['heads'] * u; J0 = rig(CAST[b], x, 0, hh, pose); y = t + 0.52 * u - J0['head'][1]
        f = figure(b, x, y, hh, pose, lit=False, bulb=(540, 300), rim=4); figs.append(f)
        lines += glow([(x + d * 30, y + 6), (x + d * 260, y + 40), (x + d * 520, y + 20)], w=5)
    # the two arguing, facing each other, each with an open hand by the chin
    pair = []
    for x, b, d, top in ((400, 'extra_tall', 1, 690), (700, 'extra_wide', -1, 730)):
        hh = BUILDS[CAST[b]['build']]['heads'] * 92; J0 = rig(CAST[b], x, 0, hh, dict(facing='side', dir=d)); y = top + 0.52 * 92 - J0['head'][1]
        pz = says(b, x, y, hh, dict(facing='side', dir=d, feet=(-0.3, 0.3)))
        pair.append(figure(b, x, y, hh, pz, lit=False, bulb=(540, 300), rim=4))
    CROWDS['s08'].append(([(400, 'extra_tall', 690), (700, 'extra_wide', 730)], 1, 0))
    m1 = add(pair[0][1]['head'], (60, 30)); m2 = add(pair[1][1]['head'], (-60, 30))
    arc = glow([m1, ((m1[0] + m2[0]) / 2, min(m1[1], m2[1]) - 150), m2], w=5)
    return doc(back + crowd(figs + pair) + lines + arc + rain((0, 0, W, 1240), seed=9, k=20, op=0.1))


# ---------------------------------------------------------------- bending it
def bar_back():
    """the bar seen square on (frame coords): back wall, one shelf of bottles, counter top at y 960-1010, its front"""
    back = rect(0, 0, W, 300, NIGHT) + rect(0, 300, W, 1000, mix(WOOD, INK, 0.3)) + rect(560, 640, 1100, 660, WOOD)
    for i, (bw, bh) in enumerate([(54, 170), (60, 140), (48, 196), (64, 150), (52, 180), (58, 130), (50, 170)]):
        x = 640 + i * 62; col = [NIGHT, FELT_D, WOOD, NIGHT, FELT_D, mix(AMBER, INK, 0.5), NIGHT][i]
        back += rect(x - bw / 2, 640 - bh, x + bw / 2, 640, col, r=10) + rect(x - 10, 640 - bh - 46, x + 10, 640 - bh + 8, col, r=4)
    counter = rect(-10, 960, W + 10, 1012, WOOD) + rect(-10, 960, W + 10, 966, mix(WOOD, AMBER, 0.45)) + rect(-10, 1012, W + 10, H + 10, mix(WOOD, NIGHT, 0.6))
    counter += ''.join(rect(30 + i * 270, 1090, 250 + i * 270, 1540, mix(WOOD, NIGHT, 0.72), r=8) for i in range(4))
    cone = [(700 - 70, -20), (700 + 70, -20), (1040, 1000), (360, 1000)]
    return back, counter, light(cone, (700, 1000, 380, 60), box=(-20, -20, W + 20, H + 20))


def s12():
    """so you try to bend it: at the bar, the hero's shoulder in the foreground, holding out flowers; she smiles"""
    back, counter, lighting = bar_back()
    u = 150.0; x = 740
    pose = dict(facing='tq', dir=-1, head=10, roll=-6, shoulders=0.15, armL=('at', 620, 950), armR=(-0.1, 2.3), elbowL='down')
    h_, J = her(x, 470, u, pose, shade_dir=1, op=0.35, over='L')
    KEEP['s12'] = [head_box(J)]
    lu = 280.0; lpose = dict(facing='back', head=-6, shoulders=0.2, arms='R', armL=('at', 430, 860), elbowL='down', reach={'L': (0.9, 0.9)})
    lh, ly = placed('hero', 205, 1000, lu, lpose)
    J0 = rig(CAST['hero'], 205, ly, lh, lpose); nk = J0['neck']
    hero, LJ = figure('hero', 205, ly, lh, lpose, shade=((nk[0], nk[1] - 1000), (nk[0], nk[1] - 16), 0.6), over='L')
    KEEP['s12'].append(head_box(LJ))
    fl = flowers(LJ['HL'][0] + 30, LJ['HL'][1] + 10, 0.85, rot=28)
    return doc(back + lighting + h_ + counter + hero + fl)


def s13():
    """a trip to the coast: two backs side by side on the sand at sunset, and a line in the sand leading away from her down
    the shore"""
    out = beach()
    figs = []; u = 120.0
    for x, b, top, kw in ((360, 'hero', 900, {}), (620, HER, 930, dict(roll=-6))):
        hh, pose = seated(b, x, top, u, dict(facing='back', head=-6, feet=(-0.4, 0.4), armL=(-0.3, 1.4), armR=(-0.3, 1.4), **kw), 1420)
        f = figure(b, x, 1420, hh, pose, lit=False, bulb=(770, 860), rim=5) if b == 'hero' else person(b, x, 1420, hh, pose, lit=False, bulb=(770, 860), rim=5)
        figs.append(f)
    KEEP['s13'] = [head_box(figs[0][1]), head_box(figs[1][1])]
    line = glow([(700, 1470), (860, 1450), (960, 1340), (1100, 1300)])
    sh = ''.join(ell(J['hip'][0], 1430, 150, 22, INK, opacity=0.5) for _, J in figs)
    ink = ''.join(g(J['sil'].replace('#000', INK) + ''.join(f_(INK) for sd in 'LR' for _k, f_ in J['arm'][sd]), opacity=0.55) for _, J in figs)
    return doc(out + sh + crowd(figs, clip='calm') + ink + line)


def s15():
    """tonight she racks one more game: insert, her hands lift the wooden triangle off the racked balls, the red scarf's
    tail hanging between them"""
    base, dark = plate('felt', pool=(540, 900, 480, 360))
    dy = 180    # rev: the hands and the scarf below the HUD box
    tri = triangle(540, 740 + dy, 560, balls=mix(FELT, CREAM, 0.12))
    sl = HER_TOP
    hs = hand('grip', 270, 560 + dy, 190, rot=8, sleeve=sl, cuff=2.0) + hand('grip', 810, 560 + dy, 190, rot=172, flip=True, sleeve=sl, cuff=2.0)
    scarf = cap((740, -20), (730, 560 + dy), 64, RED) + cap((730, 560 + dy), (744, 680 + dy), 58, mix(RED, INK, 0.2)) + ''.join(cap((712 + k * 16, 680 + dy), (708 + k * 16, 730 + dy), 6, RED) for k in range(4))
    rail = rect(-10, 1460, W + 10, 1580, mix(WOOD, INK, 0.2)) + rect(-10, 1460, W + 10, 1466, mix(WOOD, AMBER, 0.45))
    return doc(base + tri + dark + hs + scarf + rail + chalk(300, 1405, 100) + cue((60, 1700), (1100, 1395), w=18))


def s19():
    """she laughs, she racks again: folded over the far rail laughing, one hand flat on the felt, the other reaching for the
    triangle"""
    u = 196.0; x = 540
    pose = dict(facing='front', lean=8, head=28, roll=12, shoulders=0.7, armR=('at', 360, 960), armL=('at', 700, 1010), elbowL='down', elbowR='down',
                flat={'R': (0.36, 0.62)})
    h_, J = her(x, 470, u, pose)
    KEEP['s19'] = [head_box(J)]
    tri = triangle(760, 1040, 220, rot=8, balls=None)
    cols = {'top': HER_TOP, 'topshade': mix(HER_TOP, INK, 0.3), 'skin': SKIN}
    arms = ''.join(f_(cols[k]) for sd in 'LR' for k, f_ in J['arm'][sd] if k in cols)    # over the felt: she leans across the far rail
    f = (MID[0], MID[1] - 47, MID[2])
    return doc(stage(f, chalkboard=True, deco=unframe(f, pictures()), behind=unframe(f, h_)) + tri + arms + low_shade(0.3))


def s21():
    """for the first time you don't know what's next: the wide, the hero from behind and her across the table, racking
    together; no lines anywhere. She stands behind the far rail (cut at the hip by it), her head right of the lamp shade"""
    x, top, u = 735, 432, 100.0; tc = (690, 905)
    bp = dict(facing='front', head=-12, armL=('at', tc[0] - 50, tc[1] + 8), armR=('at', tc[0] + 50, tc[1] + 8), elbowL='down', elbowR='down')
    hr, BJ = her(x, top, u, bp, shade_dir=-1, op=0.4, over='')
    cols = {'top': HER_TOP, 'topshade': mix(HER_TOP, INK, 0.3), 'skin': SKIN}
    arms = ''.join(f_(cols[k]) for sd in 'LR' for k, f_ in BJ['arm'][sd] if k in cols)    # over the felt: her hands on the rack
    tri = triangle(*tc, 120, balls=mix(FELT, CREAM, 0.12))
    hero, J = hero_back(400, 1470, 100, head=4, armR=('at', 520, 1060), elbowR='down'); JOINTS['s21'] = J
    KEEP['s21'] = [head_box(J, WIDE), head_box(BJ, WIDE), neon_keep()]
    floor = floor_spill(J['hip'][0], 1470)
    return doc(stage(WIDE, behind=hr, lit=tri + arms, dark=hero, floor=floor, door=False))


def s22():
    """would you want the line: the Runout from the rainy street, the neon over the door, a warm window with two figures at
    a table inside"""
    back, sign, defs = front()
    wet = rect(-10, 1352, W + 10, H + 10, mix(NIGHT, INK, 0.25)) + ell(675, 1420, 260, 26, RED, opacity=0.08) + ell(300, 1430, 300, 24, AMBER, opacity=0.08)
    KEEP['s22'] = [(690 - 30, 330 - 26, 900 + 30, 400 + 26)]
    return doc(back + sign + wet + rain((0, 0, W, 1600), seed=7, op=0.18) + low_shade(0.3, 1040, 1040), defs=defs)


INSERTS = ('s15',)
SCENES = {'s01': s01, 's03': s03, 's06': s06, 's07': s07, 's08': s08, 's10': s10, 's11': s11, 's12': s12, 's13': s13,
          's14': s14, 's15': s15, 's16b': s16b, 's17': s17, 's19': s19, 's21': s21, 's22': s22}
