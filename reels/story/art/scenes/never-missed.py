"""story-never-missed: scene id -> drawing (art-direction.md, rev 4 rules). Cast: the hero, Ponytail (named), the boy
(named), the barman (behind his bar). Places: the Runout (wide, mid, OTS, the bar), the bus stop bench, the TV hall and
its commentary booth."""
from reels.story.art.core import *
from reels.story.art.stage import stage, unframe, to_frame, frame, table, lamp, light, WIDE, MID, OTS, BULB, TABLE
from reels.story.art.figure import figure, crowd, rig, CAST, LEGS, says, crowd_row, crowd_check, BUILDS
from reels.story.art.props import cue, ball, chalk, wallet, pint, neon
from reels.story.art.insert import hand, plate, to_world
from reels.story.art.parts_never_missed import (person, placed, head_box, quarters, keys, cue_case, stool, triangle, headset,
                                                BLUE, CHILD_ARMS)

BULB_MID, BULB_OTS = to_frame(MID, BULB), to_frame(OTS, BULB)
CB, EIGHT, POCKET = (668, 903), (843, 807), (1010, 715)     # OTS frame coords on one line (as on-the-eight s01)
BOY_TOP = mix(BLUE, INK, 0.62)
JOINTS, CROWDS, KEEP = {}, {}, {}   # read by test_art.py: hero joints, crowd rows (rule 10.2), boxes kept 60 px inside (rule 10)


def seated(b, x, top, u, pose, floor):
    """pose with the seat (hip y) that puts the head top on y top, for a figure whose feet are on floor"""
    h = BUILDS[CAST[b]['build']]['heads'] * u; J = rig(CAST[b], x, floor, h, dict(pose, seat=0.0))
    return h, dict(pose, seat=top + 0.52 * u - J['head'][1])


def floor_spill(fx, feet, col=None):
    """WIDE floor: light spilling under the table, and a figure's Ink 55% shadow from its feet (rule 9.9)"""
    out = poly([(280, 1340), (840, 1340), (820, 1640), (180, 1640)], col or mix(NIGHT, WOOD, 0.5))
    return out + poly([(fx - 90, feet - 4), (fx + 90, feet - 4), (fx + 210, 1640), (fx - 210, 1640)], INK, opacity=0.55)


def low_shade(op=0.4, y0=1020, y1=1050):
    """the light falling off below the lamp: one Ink shape over everything under a slanted line just above the caption band"""
    return poly([(-20, y0), (W + 20, y1), (W + 20, H + 20), (-20, H + 20)], INK, opacity=op)


def pictures():
    """two plain framed pictures on the back wall, left and right of the lamp (frame coords, below the HUD box)"""
    fr = lambda x0, y0, x1, y1, c: rect(x0, y0, x1, y1, mix(WOOD, INK, 0.35)) + rect(x0 + 14, y0 + 14, x1 - 14, y1 - 14, c)
    return fr(50, 540, 330, 830, mix(FELT_D, INK, 0.4)) + fr(770, 570, 1030, 830, mix(NIGHT, WOOD, 0.3))


def hero_back(x, feet, u=100.0, **kw):
    """the hero from behind in a wide, lit, in his own shade below the neck (the lamp is above and behind him)"""
    pose = dict(facing='back', head=-12, shoulders=0.2, feet=(-0.32, 0.34)); pose.update(kw)
    J0 = rig(CAST['hero'], x, feet, 7 * u, pose); nk = J0['neck']
    return figure('hero', x, feet, 7 * u, pose, shade=((nk[0], nk[1] - 1000), (nk[0], nk[1] - 16), 0.62))


# ---------------------------------------------------------------- OTS
def watchers(n_up=0):
    u = 140 / 1.04; figs = []
    row = crowd_row((140, 330, 540, 740, 940), 530, seed=1); CROWDS['s01'] = [(row, 1, 0)]
    for x, b, top in row:
        t = (CB[0] - x) / 480
        pose = dict(facing='back', head=-22, shoulders=0.55, lean=5 * t, roll=16 * t, armL=(-0.1, 2.4), armR=(-0.1, 2.4))
        h, y = placed(b, x, top, u, pose)
        figs.append(figure(b, x, y, h, pose, lit=False, bulb=BULB_OTS))
    return crowd(figs, clip='calm')


def s01():
    """OTS, what if you never missed: down on a shot, the watchers behind the far rail holding their breath (shoulders up)"""
    u = 250.0
    pose = dict(facing='back', broad=1.6, torso=1.7, slope=0.25, head=-35, head_dx=-0.36, shoulders=0.1, arms='', nohand='R',
                reach={'R': 0.42}, elbowR=-1, armR=('at', 497, 1035))
    J0 = rig(CAST['hero'], 0, 0, 7 * u, pose); dx, dy = 250 - J0['head'][0], 940 - J0['head'][1]
    nk = add(J0['neck'], (dx, dy))
    hero, J = figure('hero', dx, dy, 7 * u, pose, shade=((nk[0], nk[1] - 1000), nk, 0.6)); JOINTS['s01'] = J
    back = poly([(-60, 1300), (1140, 1510), (1140, 1940), (-60, 1940)], INK, opacity=0.45)
    tip, cdir = (624, 927), (-160 / 182.6, 88 / 182.6)
    rot = math.degrees(math.atan2(-cdir[1], -cdir[0])); s = 82
    mid = mix(GREY, INK, 0.35)
    w = sub((562, 962), sub(to_world(0, 0, s, rot, False, (1.1, -0.42)), (0, 0)))
    bridge_l = lambda layer: g(hand('bridge', *w, s, rot=rot, cuff=0.6, sleeve=mid, layer=layer), clip_path='url(#abv)')
    fore = cap(add(J['SL'], (40, -30)), w, 72, mid)
    cb = cue(add(tip, cdir, 1300), tip, w=20); c = g(cb, mask='url(#cuem)') + g(cb, clip_path='url(#abv)')
    KEEP['s01'] = [head_box(J)]
    top = 960 + (BAND[0] - 960) / 1.08 - 2
    defs = (f'<clipPath id="abv"><rect x="-100" y="-100" width="1300" height="{n(100 + top)}"/></clipPath>'
            f'<mask id="cuem" maskUnits="userSpaceOnUse" x="-100" y="-100" width="1300" height="2200"><rect x="-100" y="-100" width="1300" height="2200" fill="#fff"/>{J["sil"]}</mask>')
    felt = ell(*POCKET, 78, 36, INK) + ball(*EIGHT, 60, eight=True) + ball(*CB, 62)
    return doc(stage(OTS, lit=unframe(OTS, felt), behind_dark=unframe(OTS, watchers())) + hero + back + fore +
               bridge_l('back') + c + bridge_l('front'), defs=defs)


# ---------------------------------------------------------------- the bar
def bar_room(lamp_x=700, pool=(560, 1000, 420, 60)):
    """the bar counter seen square on (frame coords): back wall, a shelf of bottles, the counter top at y 960-1010 and its
    front down to the floor; one lamp off the top over the counter. Returns (back, counter, lighting)"""
    back = rect(0, 0, W, 300, NIGHT) + rect(0, 300, W, 1000, mix(WOOD, INK, 0.3))
    back += rect(560, 640, 1100, 660, WOOD)
    for i, (bw, bh) in enumerate([(54, 170), (60, 140), (48, 196), (64, 150), (52, 180), (58, 130), (50, 170), (60, 150)]):
        x = 610 + i * 62; col = [NIGHT, FELT_D, WOOD, NIGHT, FELT_D, mix(AMBER, INK, 0.5), NIGHT, WOOD][i]
        back += rect(x - bw / 2, 640 - bh, x + bw / 2, 640, col, r=10) + rect(x - 10, 640 - bh - 46, x + 10, 640 - bh + 8, col, r=4)
    counter = rect(-10, 960, W + 10, 1012, WOOD) + rect(-10, 960, W + 10, 966, mix(WOOD, AMBER, 0.45)) + rect(-10, 1012, W + 10, H + 10, mix(WOOD, NIGHT, 0.6))
    counter += rect(-10, 1012, W + 10, 1030, mix(WOOD, INK, 0.6))
    counter += ''.join(rect(30 + i * 270, 1090, 250 + i * 270, 1540, mix(WOOD, NIGHT, 0.72), r=8) for i in range(4))   # panelled front
    counter += rect(-10, 1620, W + 10, 1636, mix(AMBER, INK, 0.62))   # the foot rail
    cone = [(lamp_x - 70, -20), (lamp_x + 70, -20), (pool[0] + pool[2] + 60, pool[1]), (pool[0] - pool[2] - 60, pool[1])]
    return back, counter, light(cone, pool, box=(-20, -20, W + 20, H + 20))


def s04():
    """the whole bar buys you another: the barman slides a pint down the counter to the hero (bottom left, from behind);
    two regulars at the bar, one with his glass up"""
    back, counter, lighting = bar_room()
    u = 150; x = 720
    pose = dict(facing='front', head=-14, lean=-8, shoulders=0.2, armL=(-0.05, 2.5), elbowR='down', armR=('at', 500, 950))
    h, y = placed('nm_barman', x, 560, u, pose)
    J0 = rig(CAST['nm_barman'], x, y, h, pose); m = lerp(J0['hip'], J0['neck'], 0.5)
    barman, BJ = person('nm_barman', x, y, h, pose, shade=((m[0] - 400, m[1] - 900), m, 0.4), apron_=True, over='R')
    KEEP['s04'] = [head_box(BJ)]
    p = pint(400, 960, 230) + ''.join(cap((520 + k * 30, 800 + k * 50), (600 + k * 30, 800 + k * 50), 8, CREAM, opacity=0.3) for k in range(3))   # sliding
    # the regulars on stools at the right, backs to us, Ink with rim; one raises his glass
    figs = []; bulb = (700, -200)
    row = [(880, 'extra_wide', 700), (1010, 'extra_tall', 650)]; CROWDS['s04'] = [(row, 1, 1)]
    for i, (rx, b, top) in enumerate(row):
        up = i == 0
        pz = dict(facing='back', head=-6 if not up else 12, feet=(-0.5, 0.5), armL=(-0.3, 1.6), armR=(-0.3, 1.6), up=up)
        if up: pz.update(armR=(0.1, -2.3), straight='R')
        hh, pz = seated(b, rx, top, 110, pz, 1700)
        figs.append(person(b, rx, 1700, hh, pz, lit=False, bulb=bulb))
    up_hand = figs[0][1]['HR']; glass = pint(up_hand[0], up_hand[1] - 10, 150)
    stools = stool(880, 1300, 1700, 110, mix(WOOD, INK, 0.5)) + stool(1010, 1300, 1700, 110, mix(WOOD, INK, 0.5))
    hero, J = hero_back(270, 1820, 150, head=-4, armR=(-0.2, 2.2)); JOINTS['s04'] = J
    KEEP['s04'].append(head_box(J))
    return doc(back + lighting + barman + counter + p + stools + crowd(figs, clip='calm') + glass + hero)


# ---------------------------------------------------------------- Ponytail
def s05():
    """a hustler bets his truck: Ponytail in front of the table, three-quarter back, cocky (weight on a hip, head back),
    cue planted in one hand, his truck keys dangling over the felt from the other"""
    u = 236.0; x = 600
    tip = (880, 560); cd = polar(6, 1)
    pose = dict(facing='tq', dir=-1, hip=-0.4, head=16, shoulders=0.15, feet=(-0.35, 0.35), elbowR=1, elbowL=-1, reach={'L': 0.68})   # a short, cocky crook
    pose.update(armR=('at', *add(tip, cd, 440 / cd[1])), armL=('at', 170, 860))
    h, y = placed('nm_ponytail', x, 520, u, pose)
    J0 = rig(CAST['nm_ponytail'], x, y, h, pose); m = lerp(J0['hip'], J0['neck'], 0.5)
    pt, J = person('nm_ponytail', x, y, h, pose, shade=((m[0] + 1000, m[1] - 350), m), over='L')
    KEEP['s05'] = [head_box(J)]
    c = cue(add(tip, cd, 1416), tip, w=14)
    H = J['HL']; k = keys(H[0] - 6, H[1] + 10, 170, rot=8)
    wall_sh = g(g(J['sil'].replace('#000', INK), transform=f'translate({n(J["head"][0] - 260)},{n(J["head"][1] + 20)}) scale(1.5) translate({n(-J["head"][0])},{n(-J["head"][1])})',
                  opacity=0.45), clip_path='url(#farrail)')
    f = (MID[0], MID[1] + 20, MID[2])   # the felt sits above the caption band
    return doc(stage(f, behind=unframe(f, wall_sh)) + c + pt + k)


def rain(box, seed=3, k=38, op=0.22):
    """rain strokes (Cream, 6 px, slanted) in a frame box, clipped out of the calm zones"""
    x0, y0, x1, y1 = box; out = ''; r = seed
    for i in range(k):
        r = (r * 1103515245 + 12345) % 2 ** 31; x = x0 + (r % 1000) / 1000 * (x1 - x0)
        r = (r * 1103515245 + 12345) % 2 ** 31; y = y0 + (r % 1000) / 1000 * (y1 - y0)
        out += cap((x, y), (x - 14, y + 70), 6, CREAM)
    return g(g(out, opacity=op), clip_path='url(#calm)')


def bench_plate(lamp_x=880, head_y=420, pool=(560, 1260, 420, 70)):
    """the bench plate (rev 2 'elsewhere'): a wet street at night, a pole lamp, a bus shelter, a kerb. Returns (back, lighting, pole)"""
    back = rect(0, 0, W, H, mix(NIGHT, INK, 0.4)) + rect(0, 1000, W, 1080, mix(NIGHT, FELT_D, 0.3))     # far kerb, the street
    back += rect(0, 1080, W, H, NIGHT) + rect(0, 1080, W, 1090, mix(NIGHT, CREAM, 0.12))
    for x in (60, 330, 600, 870):    # empty parking bays across the street: Cream lines, no truck
        back += poly([(x, 1000), (x + 12, 1000), (x - 18, 1076), (x - 34, 1076)], mix(NIGHT, CREAM, 0.35))
    back += rect(-10, 900, W + 10, 1000, mix(NIGHT, INK, 0.2))      # the far side: a dark row of shopfronts
    back += rect(120, 700, 380, 900, mix(NIGHT, WOOD, 0.25)) + rect(700, 680, 1000, 900, mix(NIGHT, WOOD, 0.2))
    cone = [(lamp_x - 40, head_y + 10), (lamp_x + 40, head_y + 10), (pool[0] + pool[2] + 40, pool[1]), (pool[0] - pool[2] - 40, pool[1])]
    pole = rect(lamp_x - 10, head_y, lamp_x + 10, 1500, mix(NIGHT, GREY, 0.3)) + rpoly([(lamp_x - 80, head_y - 30), (lamp_x + 40, head_y - 30), (lamp_x + 40, head_y), (lamp_x - 80, head_y)], 6, NIGHT)
    pole += ell(lamp_x - 20, head_y + 4, 44, 10, AMBER)
    return back, light(cone, pool, box=(-20, -20, W + 20, H + 20)), pole


def s07():
    """he takes the bus home: Ponytail alone on the bus-stop bench in the rain, cue case across his knees, head down, the
    parking bays across the street empty"""
    back, lighting, pole = bench_plate()
    shelter = rect(150, 560, 990, 600, mix(NIGHT, GREY, 0.25)) + rect(170, 600, 190, 1440, mix(NIGHT, GREY, 0.25)) + rect(950, 600, 970, 1440, mix(NIGHT, GREY, 0.25))
    shelter += rect(190, 640, 950, 1060, mix(NIGHT, CREAM, 0.06))       # the glass back pane, just catching the lamp
    bench = rect(240, 1230, 900, 1262, WOOD) + rect(240, 1150, 900, 1180, WOOD) + rect(280, 1262, 300, 1440, mix(WOOD, INK, 0.4)) + rect(840, 1262, 860, 1440, mix(WOOD, INK, 0.4))
    u = 128.0; x = 600
    pose = dict(facing='side', dir=-1, seat=1215, head=-40, lean=16, shoulders=0.1, feet=(1.1, 1.3), armL=(1.1, 1.7), armR=(1.25, 1.75))
    h = BUILDS['lean']['heads'] * u
    J0 = rig(CAST['nm_ponytail'], x, 1440, h, pose); m = lerp(J0['hip'], J0['neck'], 0.5)
    pt, J = person('nm_ponytail', x, 1440, h, pose, shade=((m[0] + 1000, m[1] - 900), m, 0.4), over='LR')
    KEEP['s07'] = [head_box(J)]
    K = lerp(J['KL'], J['KR'], 0.5); case = cue_case((K[0] - 300, K[1] - 18), (K[0] + 300, K[1] - 46), 46)
    ground = poly([(x - 180, 1440), (x + 200, 1440), (x + 300, 1600), (x - 260, 1600)], INK, opacity=0.55)
    return doc(back + shelter + bench + ground + lighting + pt + case + pole + rain((0, 300, W, 1500)) + low_shade(0.35))


# ---------------------------------------------------------------- the TV hall
HALL_WALL = mix(NIGHT, INK, 0.2)


def audience(sid, rows=((170, 330, 520, 710), (250, 430, 640)), tops=(300, 470), u=70):
    """the audience on two tiers of bleachers behind the table (stage coords), facing us, Ink with rims; each tier's
    front hides their legs (rule 10.2: at most 7, two rows, not clones)"""
    figs, fronts = [], ''; CROWDS[sid] = []
    for i, (xs, top) in enumerate(zip(rows, tops)):
        row = crowd_row(xs, top, seed=i + 2, k=1 / WIDE[2]); CROWDS[sid].append((row, 1 / WIDE[2], 0))
        for x, b, t in row:
            pose = dict(facing='front', head=-8, shoulders=0.3, armL=(-0.1, 2.5), armR=(-0.1, 2.5))
            hh = BUILDS[CAST[b]['build']]['heads'] * u; J0 = rig(CAST[b], x, 0, hh, pose); y = t + 0.52 * u - J0['head'][1]
            figs.append(figure(b, x, y, hh, pose, lit=False, bulb=BULB, rim=4 / WIDE[2]))
        ft = top + 2.5 * u
        fronts += rect(-600, ft, 1700, ft + 150, mix(NIGHT, GREY, 0.12)) + rect(-600, ft, 1700, ft + 5, mix(NIGHT, CREAM, 0.3))
    return crowd(figs[:len(rows[0])]) + fronts[:len(fronts) // 2] + crowd(figs[len(rows[0]):]) + fronts[len(fronts) // 2:]


def tv_camera(x, y, s=1.0, col=INK):
    """a broadcast camera on a tripod (frame coords), lens facing left: the hall's place prop"""
    body = rpoly([(x - 120 * s, y - 70 * s), (x + 150 * s, y - 70 * s), (x + 150 * s, y + 70 * s), (x - 120 * s, y + 70 * s)], 10 * s, col)
    lens = rect(x - 210 * s, y - 46 * s, x - 110 * s, y + 46 * s, col, r=8) + ell(x - 214 * s, y, 18 * s, 46 * s, mix(CREAM, INK, 0.62))
    hood = rect(x - 60 * s, y - 110 * s, x + 90 * s, y - 70 * s, col, r=6)
    legs = cap((x, y + 70 * s), (x - 150 * s, y + 520 * s), 16 * s, col) + cap((x, y + 70 * s), (x + 150 * s, y + 520 * s), 16 * s, col) + cap((x, y + 70 * s), (x, y + 540 * s), 16 * s, col)
    rim = g(rpoly([(x - 120 * s, y - 70 * s), (x + 150 * s, y - 70 * s), (x + 150 * s, y + 70 * s), (x - 120 * s, y + 70 * s)], 10 * s, CREAM), transform=f'translate(5 -5)', opacity=0.3)
    return rim + body + lens + hood + legs


def s08():
    """a final on TV: the table under a Cream cone in a dark hall, the audience in two rows, the opponent in his chair by
    the table with a towel on his shoulder, the hero at the table from behind, a TV camera in the foreground"""
    s = WIDE[2]
    opp_pose = dict(facing='tq', dir=-1, seat=1180, feet=(-0.7, -0.4), head=-10, armL=(0.5, 1.5), armR=(0.6, 1.6))
    opp = person('extra_tall', 690, 1340, 7.6 * 92, opp_pose, lit=False, bulb=BULB, rim=4 / s)
    oj = opp[1]; towel = rpoly([add(oj['neck'], (-30, 6)), add(oj['neck'], (38, 0)), add(oj['neck'], (44, 150)), add(oj['neck'], (6, 160))], 8, mix(CREAM, NIGHT, 0.55))   # unlit towel: pale, under the caption band's luminance cap
    ox = -210    # rev: the chair moved in so he sits whole in frame (x <= 900), drawn above the low shade
    chair = rect(840 + ox, 1170, 990 + ox, 1196, mix(NIGHT, GREY, 0.3)) + rect(960 + ox, 1010, 984 + ox, 1340, mix(NIGHT, GREY, 0.3)) + rect(850 + ox, 1196, 866 + ox, 1340, mix(NIGHT, GREY, 0.3))
    hero, J = hero_back(420, 1478, 100, armR=('at', 520, 1110), elbowR='down'); JOINTS['s08'] = J
    c = cue((524, 1476), (530, 860), w=10 / s)
    KEEP['s08'] = [head_box(J, WIDE)]
    floor = floor_spill(J['hip'][0], 1478, mix(NIGHT, CREAM, 0.12))
    lights = ''.join(ell(x, 120, 50, 22, CREAM) + rect(x - 60, 60, x + 60, 112, NIGHT) for x in (300, 600, 900))
    body = stage(WIDE, lit=c, behind_dark=audience('s08'), dark=hero, floor=floor, neon_on=None, door=False,
                 chalkboard=False, bar_=False, rack_=False, wall_col=HALL_WALL, cone=CREAM, deco=unframe(WIDE, '') )
    return doc(body + low_shade(0.55) + frame(WIDE, chair + crowd([opp]) + towel) + tv_camera(200, 1330, 1.25, mix(NIGHT, GREY, 0.3)))


def s09():
    """the announcers run out of words: two headset backs in the commentary booth over the bright table far below; one with
    his hands on his head, one gone still, their boom mics hanging"""
    out = rect(0, 0, W, H, mix(NIGHT, INK, 0.5))
    win = (40, 520, 1040, 1080)
    out += rect(*win, mix(NIGHT, INK, 0.1))
    # the hall far below through the glass: the table under its Cream cone, the audience a dark band
    tx, ty = 560, 930
    view = rect(win[0], 900, win[2], win[3], mix(NIGHT, INK, 0.3)) + poly([(tx - 70, 560), (tx + 70, 560), (tx + 250, 880), (tx - 250, 880)], CREAM, opacity=0.14)
    view += rect(tx - 230, ty - 50, tx + 230, ty + 40, WOOD) + rect(tx - 210, ty - 44, tx + 210, ty + 20, FELT) + ell(tx, ty - 12, 150, 22, mix(FELT, CREAM, 0.2))
    view += ''.join(ell(x, 1010 + (i % 2) * 18, 24, 28, INK) for i, x in enumerate(range(80, 1040, 64)))
    out += g(view, clip_path='url(#win)')
    out += rect(win[0] - 30, win[1] - 30, win[2] + 30, win[1], NIGHT) + rect(win[0] - 30, win[1], win[0], win[3], NIGHT) + rect(win[2], win[1], win[2] + 30, win[3], NIGHT) + rect(530, win[1], 550, win[3], NIGHT)
    desk = rect(-10, 1060, W + 10, 1110, WOOD) + rect(-10, 1060, W + 10, 1066, mix(WOOD, CREAM, 0.3)) + rect(-10, 1110, W + 10, H + 10, mix(WOOD, NIGHT, 0.7))
    desk += ''.join(rect(40 + i * 345, 1170, 350 + i * 345, 1560, mix(WOOD, NIGHT, 0.82), r=8) for i in range(3))   # the desk's front panels
    figs = []; u = 150.0
    for i, (x, top) in enumerate(((280, 690), (800, 650))):
        b = ('extra_avg', 'extra_wide')[i]; yy = 1900
        hh, pose = seated(b, x, top, u, dict(facing='back', head=10 if i == 0 else -4, shoulders=0.5 if i == 0 else 0.1, roll=-6 if i else 4), yy)
        if i == 0:
            J0 = rig(CAST[b], x, yy, hh, pose); hc = J0['head']
            pose.update(up=True, elbowL='down', elbowR='down', armL=('at', hc[0] - 0.3 * u, hc[1] - 0.45 * u), armR=('at', hc[0] + 0.3 * u, hc[1] - 0.45 * u),
                        flat={'L': (0.36, 0.62), 'R': (0.36, 0.62)}, reach={'L': (0.8, 0.9), 'R': (0.8, 0.9)})
        else: pose.update(armL=(-0.2, 2.3), armR=(-0.2, 2.3))
        figs.append(person(b, x, yy, hh, pose, lit=False, bulb=(560, 600), rim=5))
    CROWDS['s09'] = [([(280, 'extra_avg', 690), (800, 'extra_wide', 650)], 1, 1)]
    sets = ''.join(headset(J) + cap(add(J['head'], (0.47 * J['u'] * sg, 0.1 * J['u'])), add(J['head'], (0.2 * J['u'] * sg, 1.2 * J['u'])), 10, CREAM) +
                   ell(*add(J['head'], (0.2 * J['u'] * sg, 1.24 * J['u'])), 20, 26, CREAM) for (_, J), sg in zip(figs, (1, -1)))
    clip = f'<clipPath id="win"><rect x="{win[0]}" y="{win[1]}" width="{win[2] - win[0]}" height="{win[3] - win[1]}"/></clipPath>'
    return doc(out + desk + crowd(figs, clip='calm') + sets, defs=clip)


# ---------------------------------------------------------------- the Runout, nobody plays you
def players_turning(sid, xs=(330, 520, 740), top=640, seed=4, cues_away=False):
    """league regulars behind the table, backs to us, heads turned away from the door (stage coords)"""
    figs = []; row = crowd_row(xs, top, seed=seed, k=1 / WIDE[2]); CROWDS[sid] = [(row, 1 / WIDE[2], 0)]
    for x, b, t in row:
        pose = dict(facing='back', head=-8, roll=18, head_dx=0.12, armL=(-0.1, 2.45), armR=(-0.2, 2.4))
        hh = BUILDS[CAST[b]['build']]['heads'] * 92; J0 = rig(CAST[b], x, 0, hh, pose); y = t + 0.52 * 92 - J0['head'][1]
        figs.append(figure(b, x, y, hh, pose, lit=False, bulb=BULB, rim=4 / WIDE[2]))
    return figs


def s11():
    """then nobody will play you: the hero walks in with his cue case (foreground, from behind); the regulars at the table
    turn their backs, one racks his cue on the wall"""
    s = WIDE[2]; figs = players_turning('s11')
    rackman = figure('extra_wide', 250, 1340, 6.4 * 96, dict(facing='tq', dir=-1, head=-4, armL=(0.4, 1.4), elbowL=-1, armR=(0.2, 2.3)), lit=False, bulb=BULB, rim=4 / s)
    rj = rackman[1]; slid = cue((rj['HL'][0], rj['HL'][1] + 60), (rj['HL'][0] + 4, 600), w=9 / s)
    hero, J = hero_back(560, 1520, 108, head=-2, armL=(-0.15, 1.6), elbowL=1); JOINTS['s11'] = J
    H = J['HL']; case = cue_case((H[0] - 10, H[1] + 170), (H[0] + 30, H[1] - 430), 34 / s)
    KEEP['s11'] = [head_box(J, WIDE)]
    nb = neon.__defaults__[:4]; KEEP['s11'].append((*to_frame(WIDE, nb[:2]), *to_frame(WIDE, nb[2:])))
    floor = floor_spill(J['hip'][0], 1520)
    return doc(stage(WIDE, behind_dark=crowd(figs), dark=crowd([rackman]) + slid + case + hero, floor=floor, door=False))


def s13():
    """people put their cues away: the table lit and empty; the regulars at the bar with their backs to it, one zipping his
    cue into its case, one with a case on his shoulder walking out"""
    s = WIDE[2]; figs = []
    row = [(820, 'extra_tall', 700), (930, 'extra_avg', 740), (1040, 'extra_wide', 776)]; crowd_check(row, 1 / s); CROWDS['s13'] = [(row, 1 / s, 0)]
    for x, b, t in row:
        hh, pose = seated(b, x, t, 96, dict(facing='back', head=-14, feet=(-0.5, 0.5), armL=(-0.5, 1.2), armR=(-0.5, 1.2)), 1340)
        figs.append(figure(b, x, 1340, hh, pose, lit=False, bulb=BULB, rim=4 / s))
    zp = dict(facing='tq', dir=1, head=-20, armL=(0.6, 1.5), armR=(0.7, 1.7), elbowL=1)
    zipper = figure('extra_avg', 320, 1350, 7 * 96, zp, lit=False, bulb=BULB, rim=4 / s); zj = zipper[1]
    case = cue_case((zj['HR'][0] + 20, zj['HR'][1] + 120), (zj['HR'][0] + 40, zj['HR'][1] - 260), 30 / s)
    cu = cue((zj['HR'][0] + 34, zj['HR'][1] - 180), (zj['HR'][0] + 44, zj['HR'][1] - 470), w=9 / s)
    lp = dict(facing='tq', dir=-1, head=-6, armL=(0.1, 1.4), elbowL=-1, armR=(0.0, 2.5))
    leaver = figure('extra_tall', 140, 1350, 7.6 * 96, lp, lit=False, bulb=BULB, rim=4 / s); lj = leaver[1]
    case2 = cue_case(add(lj['SL'], (40, 230)), add(lj['SL'], (-60, -190)), 30 / s)
    ball_ = ball(470, 900, 16) + ball(640, 880, 16)
    return doc(stage(WIDE, lit=ball_, dark=crowd([zipper, leaver] + figs) + case + cu + case2, door=True, stools=True) + low_shade(0.5))


def s14():
    """you play yourself until closing: the neon off, the stools upside down on the bar, the hero bent over a shot at the
    left end of the table under the one lamp"""
    s = WIDE[2]; u = 100.0; feet = 1430; x = 210
    tip = (480, 985); butt = (110, 1075)
    pose = dict(facing='tq', dir=1, lean=34, bend=0.15, head=-20, shoulders=0.3, feet=(-0.5, 0.45), elbowR='down', elbowL='down')
    J0 = rig(CAST['hero'], x, feet, 7 * u, pose)
    pose.update(armR=('at', *lerp(butt, tip, 0.25)), armL=('at', *lerp(butt, tip, 0.85)))
    J0 = rig(CAST['hero'], x, feet, 7 * u, pose); nk = J0['neck']; JOINTS['s14'] = J0
    hero, J = figure('hero', x, feet, 7 * u, pose, shade=((nk[0] + 600, nk[1] - 1000), nk, 0.5), over='R')
    hero = hero.replace(GREY, mix(GREY, INK, 0.25)).replace(SKIN, mix(SKIN, INK, 0.3))   # hoodie and hands a step darker: reads off the felt, under the caption band's luminance cap
    c = cue(butt, tip, w=10 / s); balls = ball(530, 980, 16) + ball(720, 960, 16, eight=True)
    KEEP['s14'] = [head_box(J, WIDE)]
    ups = ''.join(stool(xx, 885, 740, 76, mix(WOOD, AMBER, 0.15), upside=True) for xx in (850, 960, 1070))
    floor = floor_spill(J['hip'][0], feet)
    return doc(stage(WIDE, lit=balls + c, floor=floor, neon_on=False, door=False, stools=False, deco=ups) + low_shade(0.56) + frame(WIDE, hero))   # the hoodie above the shade


# ---------------------------------------------------------------- the boy
def s12():
    """not for money, not for beer: the hero's hand sets a stack of quarters on the rail; nobody steps up (an empty stool)"""
    base, dark = plate('wood', pool=(560, 900, 470, 300))
    felt = rect(-10, -10, W + 10, 640, FELT_D) + rect(-10, 640, W + 10, 700, mix(FELT_D, INK, 0.3))
    rail = rect(-10, 700, W + 10, 1060, mix(WOOD, INK, 0.25)) + rect(-10, 700, W + 10, 708, mix(WOOD, AMBER, 0.4)) + rect(-10, 1060, W + 10, H + 10, mix(WOOD, NIGHT, 0.65))
    stack = quarters(520, 1000, 120, 6)
    hd = hand('pinch', 880, 480, 300, rot=128, sleeve=GREY, cuff=2.0)
    st = stool(820, 1390, 2000, 320, mix(WOOD, INK, 0.2)) + cap((664, 1391), (976, 1391), 6, mix(WOOD, AMBER, 0.5))
    cs = cue_case((60, 1960), (600, 1220), 96, mix(WOOD, AMBER, 0.25))   # his case leaning on the rail: the night's only other thing
    return doc(felt + rail + dark + st + cs + stack + hd)


def boy_mid(x, top, u, pose, shade_dir=1):
    h, y = placed('nm_boy', x, top, u, pose)
    p = dict(pose, reach={s: CHILD_ARMS for s in 'LR'} | pose.get('reach', {}))
    J0 = rig(CAST['nm_boy'], x, y, h, p); m = lerp(J0['hip'], J0['neck'], 0.5)
    return person('nm_boy', x, y, h, pose, shade=((m[0] + shade_dir * 1000, m[1] - 350), m), over='LR'), (h, y)


def s15():
    """a kid in a blue cap wants a game: the boy by the table, looking up at you, a house cue taller than he is planted in
    one hand, a fist of quarters held out in the other"""
    tip = (860, 330)
    pose = dict(facing='tq', dir=-1, head=22, shoulders=0.3, feet=(-0.3, 0.3), elbowR=1, armR=('at', 860, 1040), armL=('at', 300, 1030), elbowL=-1)
    (boy, J), _ = boy_mid(560, 640, 260, pose)
    KEEP['s15'] = [head_box(J)]
    c = cue((tip[0] + 6, 2000), tip, w=16, joint=0.6)
    H = J['HL']; q = quarters(H[0] - 10, H[1] - 30, 64, 4)
    f = (MID[0], MID[1] - 47, MID[2])
    return doc(stage(f, chalkboard=True, deco=unframe(f, pictures())) + c + boy + q)


def s16():
    """he has no idea who you are: insert, the boy's small hands push the racked balls up into the wooden triangle"""
    base, dark = plate('felt', pool=(540, 720, 480, 360))
    tri = triangle(540, 690, 640, balls=mix(FELT, CREAM, 0.14))
    hs = lambda layer: hand('flat', 270, 960, 190, rot=-62, sleeve=BOY_TOP, cuff=2.2, layer=layer) + hand('flat', 810, 960, 190, rot=-118, flip=True, sleeve=BOY_TOP, cuff=2.2, layer=layer)
    rail = rect(-10, 1460, W + 10, 1580, mix(WOOD, INK, 0.2)) + rect(-10, 1460, W + 10, 1466, mix(WOOD, AMBER, 0.45))
    return doc(base + tri + dark + hs('all') + rail + quarters(820, 1455, 70, 5) + chalk(300, 1405, 100))


def s18():
    """he still hasn't touched the table: the boy on a tall bar stool by the table, legs dangling, cue upright, waiting"""
    u = 200.0; x = 520
    pose = dict(facing='side', dir=1, head=-14, shoulders=0.05, seat=1250, feet=(0.75, 0.95), armL=('at', 617, 990), armR=('at', 624, 890), elbowL='down', elbowR='down')
    h = BUILDS['child']['heads'] * u; feet = 1530
    p = dict(pose, reach={s: CHILD_ARMS for s in 'LR'})
    J0 = rig(CAST['nm_boy'], x, feet, h, p); m = lerp(J0['hip'], J0['neck'], 0.5)
    boy, J = person('nm_boy', x, feet, h, pose, shade=((m[0] - 1000, m[1] - 350), m), over='LR')
    KEEP['s18'] = [head_box(J)]
    c = cue((640, 1900), (626, 360), w=14, joint=0.6)
    st = stool(x - 10, 1262, 1990, 240, WOOD)
    f = (MID[0], MID[1] - 47, MID[2])
    return doc(stage(f, chalkboard=True, deco=unframe(f, pictures())) + st + boy + c + low_shade(0.3))


def s21():
    """it takes him twenty minutes to win: the boy, both arms up with the cue held over his head, heels off the floor"""
    u = 230.0; x = 540
    pose = dict(facing='front', head=14, shoulders=0.7, up=True, feet=(-0.4, 0.4), liftL=0.25, liftR=0.25,
                armL=('at', 250, 650), armR=('at', 830, 650), elbowL='down', elbowR='down')
    (boy, J), _ = boy_mid(x, 650, u, pose, shade_dir=-1)
    KEEP['s21'] = [head_box(J)]
    c = cue((170, 675), (960, 635), w=16, joint=0.4)
    f = (MID[0], MID[1] - 47, MID[2])
    return doc(stage(f, chalkboard=True, deco=unframe(f, pictures())) + boy + c + ''.join(f_(SKIN) for s in 'LR' for k, f_ in J['arm'][s] if k == 'skin'))


def s22():
    """he's already racking the next one: the boy across the table sets the triangle on the felt and looks up at the hero
    (his hood and shoulder in the foreground)"""
    u = 196.0; x = 600
    pose = dict(facing='front', head=18, shoulders=0.2, roll=-8, armL=('at', 470, 905), armR=('at', 730, 905), elbowL='down', elbowR='down')
    (boy, J), _ = boy_mid(x, 560, u, pose)
    KEEP['s22'] = [head_box(J)]
    tri = triangle(600, 930, 330, balls=mix(FELT, CREAM, 0.12))
    lu = 260.0; lpose = dict(facing='back', head=10, shoulders=0.2, arms='')
    lh, ly = placed('hero', 150, 1360, lu, lpose)
    hero, LJ = figure('hero', 150, ly, lh, lpose, shade=((150, -5000), (150, -4000), 0.6))
    return doc(stage(MID, behind=unframe(MID, ''), chalkboard=False, deco=unframe(MID, pictures())) + boy + tri + hero)


def s24():
    """forty thousand shots: closing time, the hero (from behind) and the boy across the table under the one lamp; the rest
    of the bar empty"""
    s = WIDE[2]
    bp = dict(facing='front', head=-6, armL=('at', 520, 965), armR=('at', 660, 965), elbowL='down', elbowR='down')
    bu = 104; bh = BUILDS['child']['heads'] * bu      # on a crate behind the table (hidden by it)
    J0 = rig(CAST['nm_boy'], 590, 1050, bh, dict(bp, reach={'L': CHILD_ARMS, 'R': CHILD_ARMS})); m = J0['neck']
    boy, BJ = person('nm_boy', 590, 1050, bh, bp, shade=((m[0] - 1000, m[1] - 300), m, 0.3))
    tri = triangle(590, 950, 120, balls=mix(FELT, CREAM, 0.12))
    hero, J = hero_back(400, 1470, 100, head=4, armR=('at', 470, 1070), elbowR='down'); JOINTS['s24'] = J
    c = cue((476, 1468), (482, 850), w=10 / s)
    KEEP['s24'] = [head_box(J, WIDE), head_box(BJ, WIDE)]
    nb = neon.__defaults__[:4]; KEEP['s24'].append((*to_frame(WIDE, nb[:2]), *to_frame(WIDE, nb[2:])))
    floor = floor_spill(J['hip'][0], 1470)
    return doc(stage(WIDE, behind=boy, lit=tri + c, dark=hero, floor=floor, door=False))


INSERTS = ('s12', 's16')
SCENES = {'s01': s01, 's04': s04, 's05': s05, 's07': s07, 's08': s08, 's09': s09, 's11': s11, 's12': s12, 's13': s13,
          's14': s14, 's15': s15, 's16': s16, 's18': s18, 's21': s21, 's22': s22, 's24': s24}
