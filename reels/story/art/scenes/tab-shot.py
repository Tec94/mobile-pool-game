"""story-tab-shot: scene id -> drawing (art-direction.md, rev 5 prop scale). New Year's Eve at the Runout: the bartender's
one shot for your bar tab. Cast: the hero (back, hands), the Bartender (named: bald, grey beard, Ink apron), extras
(the regular with his pint, the league captain with his cue case, the crowd). Drawings: the slate (4 uses), the Runout
wide (2), the shooter from behind (2), the 8 by the rail (2), the Bartender mid (2), the envelope."""
from reels.story.art.core import *
from reels.story.art.stage import stage, unframe, to_frame, frame, WIDE, MID, OTS, BULB
from reels.story.art.figure import figure, crowd, rig, CAST, BUILDS, says, crowd_row, crowd_check
from reels.story.art.props import cue, ball, chalk, pint, neon, ball_r
from reels.story.art.insert import hand, plate, to_world
from reels.story.art.parts_never_missed import person, placed, head_box
from reels.story.art.parts_hasnt_played import envelope, near_rail, case

BM = 'nm_barman'
SHIRT = CAST[BM]['top']
BULB_OTS, BULB_W = to_frame(OTS, BULB), to_frame(WIDE, BULB)
JOINTS, CROWDS, KEEP = {}, {}, {}   # read by test_art.py: hero joints, crowd rows (rule 10.2), boxes kept 60 px inside (rule 10)


UNDER = rect(-10, 1590, W + 10, H + 10, INK)    # y 1600-1920 sits under the platform UI: dark, no rim light


def hand_at(pose, p, target, s, rot, flip=False, **kw):
    """an insert hand placed so its own point p (hand coords) lands on the frame point target"""
    w = sub(target, to_world(0, 0, s, rot, flip, p)); return lambda layer='all': hand(pose, *w, s, rot=rot, flip=flip, layer=layer, **kw)


# ---------------------------------------------------------------- the slate
ROWS = ((590, 4), (690, 7), (790, 14), (890, 19))    # row y, tallies: the regular, the captain and, longest, yours
TX = 380


def tally(x, y, n_, h=60, w=8, gap=16):
    """n_ tally marks from (x, y) top-left: groups of four uprights and a slash"""
    out = ''; gx = x
    while n_ > 0:
        k = min(n_, 5)
        for i in range(min(k, 4)): out += cap((gx + i * gap, y), (gx + i * gap, y + h), w, CREAM)
        if k == 5: out += cap((gx - gap * 0.6, y + h * 0.8), (gx + gap * 3.6, y + h * 0.2), w, CREAM)
        gx += gap * 6.2; n_ -= k
    return out


def scrawl(x, y, w=130):
    """a chalked name as one zigzag stroke (no lettering, art-direction 7)"""
    k = w / 6; d = f'M{n(x)},{n(y + 44)}' + ''.join(f' l{n(k)},{-34 if i % 2 == 0 else 34}' for i in range(6))
    return path(d, stroke=CREAM, stroke_width=8, stroke_linecap='round', stroke_linejoin='round')


def smear(x0, x1, y, op=0.13):
    """where a rag went over chalk: a pale band"""
    return cap((x0, y + 30), (x1, y + 30), 86, CREAM, opacity=op)


def slate(rows=ROWS, wiped=(), extra='', hand_='', ledge=''):
    """insert: the tab slate on the brick wall, one row a name (a scrawl) and its tallies; the far rail of the table and
    the felt across the bottom (the second element). wiped: {row index: x up to which the rag has been}"""
    wiped = dict(wiped)
    out = rect(0, 0, W, 300, NIGHT) + rect(0, 300, W, 1300, mix(WOOD, INK, 0.3))
    out += ''.join(rect(-10, y, W + 10, y + 4, mix(WOOD, INK, 0.5)) for y in range(372, 1300, 72))     # brick courses
    out += rect(120, 500, 960, 1052, WOOD, r=6) + rect(150, 530, 930, 1022, INK)
    marks = ''
    for i, (y, k) in enumerate(rows):
        row = scrawl(196, y) + tally(TX, y, k)
        if i in wiped:
            cid = uid('wipe'); x = wiped[i]
            marks += f'<defs><clipPath id="{cid}"><rect x="{n(x)}" y="0" width="2000" height="2000"/></clipPath></defs>' + g(row, clip_path=f'url(#{cid})')
        else: marks += row
    out += g(marks, opacity=0.72) + ''.join(smear(190, x, rows[i][0]) for i, x in wiped.items()) + extra
    out += rect(120, 1040, 960, 1064, mix(WOOD, AMBER, 0.25)) + rect(770, 1020, 846, 1042, CREAM, r=6) + ledge     # ledge, a stub of chalk
    out += rect(-10, 1300, W + 10, 1940, NIGHT) + rect(-10, 1470, W + 10, 1940, FELT_D)
    rail = rect(-10, 1360, W + 10, 1470, mix(WOOD, INK, 0.2)) + rect(-10, 1360, W + 10, 1368, mix(WOOD, AMBER, 0.35))
    rail += ball(250, 1532, 48)       # a cue ball left on the felt: the table is waiting
    hole = 'M90,780 A470,330 0 1,0 1030,780 A470,330 0 1,0 90,780 Z'
    dark = path(f'M-10,-10 H{W + 10} V{H + 10} H-10 Z {hole}', INK, fill_rule='evenodd', opacity=0.62) + ell(560, 780, 420, 300, 'url(#pool)')
    return doc(out + dark + rail + hand_)


def s02():
    """miss, and it doubles: the Bartender's hand chalks one more mark at the end of a row"""
    y, k = ROWS[1]; x = TX + 16 * 6.2 + 16 * 2 + 34          # after the row's last mark
    hd = hand_at('pinch', (1.4, -0.58), (x, y + 6), 205, 160, flip=True, sleeve=SHIRT, cuff=2.6)
    stick = cap((x, y + 4), (x + 30, y - 34), 20, CREAM)
    dust = ''.join(ell(x + dx, y + 70 + dy, r, r, CREAM, opacity=0.55) for dx, dy, r in ((-10, 0, 5), (8, 26, 4), (-4, 52, 3)))
    return slate(extra=g(cap((x, y + 4), (x, y + 60), 8, CREAM), opacity=0.9) + dust, hand_=hd('back') + stick + hd('front'))


def s10():
    """you owe nine hundred and twelve: his finger under the one long row"""
    y, k = ROWS[3]
    hd = hand_at('point', (1.78, -0.36), (610, y + 96), 240, 178, sleeve=SHIRT, cuff=2.6)
    return slate(hand_=hd())


def rag(x, y, s=1.0, rot=0):
    """a bar rag: a bunched pale cloth with one fold"""
    c = mix(CREAM, GREY, 0.45)
    body = rpoly([(x - 90 * s, y - 50 * s), (x + 80 * s, y - 62 * s), (x + 100 * s, y + 40 * s), (x - 70 * s, y + 60 * s)], 24 * s, c)
    return g(body + cap((x - 40 * s, y - 30 * s), (x + 30 * s, y + 34 * s), 10 * s, mix(c, INK, 0.3)), transform=f'rotate({n(rot)} {n(x)} {n(y)})' if rot else None)


def s16():
    """he wipes your name off the slate: the rag half way along your row"""
    y, k = ROWS[3]; x = 600
    hd = hand_at('grip', (1.1, 0.0), (x + 40, y + 30), 250, 180, flip=True, sleeve=SHIRT, cuff=2.6)
    return slate(wiped={3: x}, hand_=rag(x, y + 30, 1.0, -8) + hd())


def s17():
    """then he wipes every name on it: the slate blank, the rag's arcs across it, chalk dust falling; the rag on the ledge"""
    arcs = ''.join(path(f'M{190 + 20 * i},{y + 70} Q{560},{y - 60 + 30 * (i % 2)} {900 - 16 * i},{y + 50}', stroke=CREAM, stroke_width=84, stroke_linecap='round', opacity=0.1)
                   for i, (y, _) in enumerate(ROWS))
    dust = ''.join(ell(x, y, r, r, CREAM, opacity=0.5) for x, y, r in ((240, 980, 5), (330, 1000, 4), (470, 990, 5), (560, 1008, 3), (650, 985, 4), (720, 1004, 5), (410, 960, 3), (880, 1000, 4)))
    return slate(rows=(), extra=arcs + dust, ledge=rag(300, 1012, 0.62, 6))


# ---------------------------------------------------------------- the Runout, wide
def floor_spill(fx, feet):
    """WIDE floor: light spilling under the table, and a figure's Ink 55% shadow from its feet (rule 9.9)"""
    out = poly([(280, 1340), (840, 1340), (820, 1640), (180, 1640)], mix(NIGHT, WOOD, 0.5))
    return out + poly([(fx - 90, feet - 4), (fx + 90, feet - 4), (fx + 210, 1640), (fx - 210, 1640)], INK, opacity=0.55)


def low_shade(op=0.4, y0=1020, y1=1050):
    return poly([(-20, y0), (W + 20, y1), (W + 20, H + 20), (-20, H + 20)], INK, opacity=op)


def clock(x, y, r):
    """the wall clock (frame coords): the night's place prop, a Cream face in a Wood ring, both hands straight up, no numerals"""
    ticks = ''.join(cap(add((x, y), polar(a, r * 0.74)), add((x, y), polar(a, r * 0.86)), 6, mix(CREAM, INK, 0.55)) for a in range(0, 360, 30))
    return (ell(x, y, r + 12, r + 12, WOOD) + ell(x, y, r, r, CREAM) + ticks + cap((x, y), (x, y - r * 0.5), 14, INK) +
            cap((x, y), (x, y - r * 0.8), 8, INK) + ell(x, y, 9, 9, INK))


def pictures():
    """two plain framed pictures on the back wall (frame coords, below the HUD box): they break the lit wall (rule 9.6)"""
    fr = lambda x0, y0, x1, y1, c: rect(x0, y0, x1, y1, mix(WOOD, INK, 0.35)) + rect(x0 + 14, y0 + 14, x1 - 14, y1 - 14, c)
    return fr(60, 530, 330, 690, mix(FELT_D, INK, 0.4)) + fr(430, 520, 640, 690, mix(NIGHT, WOOD, 0.3)) + fr(860, 300, 1040, 520, mix(NIGHT, WOOD, 0.3))


def wall_deco():
    """the mid's wall: the clock (the night's prop, right of his head) and one picture"""
    fr = lambda x0, y0, x1, y1, c: rect(x0, y0, x1, y1, mix(WOOD, INK, 0.35)) + rect(x0 + 14, y0 + 14, x1 - 14, y1 - 14, c)
    return fr(70, 520, 360, 700, mix(FELT_D, INK, 0.4)) + clock(920, 590, 96)


def behind_row(sid, xs, top, seed, look=0.0, up=0):
    """extras behind the table, Ink with rims, heads rolled toward stage x look (0: straight down at the felt)"""
    s = WIDE[2]; figs = []; row = crowd_row(xs, top, seed=seed, k=1 / s); CROWDS.setdefault(sid, []).append((row, 1 / s, up))
    for x, b, t in row:
        roll = 0 if not look else max(-20, min(20, (look - x) / 14))
        pose = dict(facing='front', head=-10, roll=roll, shoulders=0.3, armL=(-0.1, 2.45), armR=(-0.1, 2.45))
        hh = BUILDS[CAST[b]['build']]['heads'] * 92; J0 = rig(CAST[b], x, 0, hh, pose); y = t + 0.52 * 92 - J0['head'][1]
        figs.append(figure(b, x, y, hh, pose, lit=False, bulb=BULB, rim=4 / s))
    return figs


def fore(b, x, top, u=170.0, **kw):
    """a watcher in the foreground from behind (frame coords), Ink with the lamp's rim, cut by the frame's bottom"""
    pose = dict(facing='back', head=-4, shoulders=0.2, armL=(-0.1, 2.45), armR=(-0.1, 2.45)); pose.update(kw)
    h, y = placed(b, x, top, u, pose); return figure(b, x, y, h, pose, lit=False, bulb=BULB_W, rim=5)


def s03():
    """every New Year's Eve the bartender sets up one shot: the Bartender behind the table sets the 8 on the felt, the bar
    packed round him; the wall clock at midnight"""
    s = WIDE[2]
    pose = dict(facing='front', head=-22, shoulders=0.2, lean=0, elbowL='down', elbowR='down', armL=(-0.1, 2.3), armR=('at', 668, 880))
    bh = BUILDS[CAST[BM]['build']]['heads'] * 96; J0 = rig(CAST[BM], 590, 1340, bh, pose); m = J0['neck']
    bm, BJ = person(BM, 590, 1340, bh, pose, shade=((m[0] - 1000, m[1] - 300), m, 0.3), apron_=True, over='R')
    figs = behind_row('s03', (300, 400, 780, 870), 650, 2)
    balls = ball(690, 892, 12, eight=True) + ball(470, 898, 12)
    f1 = fore('extra_avg', 130, 1190)
    f2 = fore('extra_wide', 960, 1330)
    glass = pint(905, 1052, 62)       # a pint on the bar: the night's other prop
    CROWDS['s03'].append(([(130, 'extra_avg', 1190), (960, 'extra_wide', 1330)], 4, 0))
    KEEP['s03'] = [head_box(BJ, WIDE)]
    nb = neon.__defaults__[:4]; KEEP['s03'].append((*to_frame(WIDE, nb[:2]), *to_frame(WIDE, nb[2:])))
    body = stage(WIDE, behind=bm, lit=balls, behind_dark=crowd(figs), floor=floor_spill(560, 1340), door=False, rack_=False, stools=False)
    return doc(body + clock(200, 690, 92) + low_shade(0.4) + crowd([f1, f2], clip='calm') + glass + UNDER)


def hero_back(x, floor, u=100.0, **kw):
    """the hero from behind in a wide, lit, in his own shade below the neck (the lamp is above and behind him)"""
    op = kw.pop('op', 0.62); pose = dict(facing='back', head=-12, shoulders=0.2, feet=(-0.32, 0.34)); pose.update(kw)
    J0 = rig(CAST['hero'], x, floor, 7 * u, pose); nk = J0['neck']
    return figure('hero', x, floor, 7 * u, pose, shade=((nk[0], nk[1] - 1000), (nk[0], nk[1] - 16), op))


def s13():
    """so you walk the whole table: the hero from behind, mid-stride round the far end, his cue upright in his hand; every
    head behind the rail turned to him"""
    s = WIDE[2]; x = 780; feet = 1490
    figs = behind_row('s13', (300, 410, 520, 630), 640, 4, look=x)
    hero, J = hero_back(x, feet, 100, head=-4, feet=(-0.55, 0.3), liftR=0.12, armL=(-0.25, 2.3), armR=('at', x + 96, 1130), elbowR='down', op=0.5); JOINTS['s13'] = J
    r = ball_r(u=100); H = J['HR']; tip = (H[0] + 4, H[1] - 0.42 * 38.5 * r)
    c = cue((H[0], H[1] + 400), tip, r=r)
    balls = ball(700, 888, 12, eight=True) + ball(520, 898, 12)
    KEEP['s13'] = [head_box(J, WIDE)]
    nb = neon.__defaults__[:4]; KEEP['s13'].append((*to_frame(WIDE, nb[:2]), *to_frame(WIDE, nb[2:])))
    return doc(stage(WIDE, lit=balls, behind_dark=crowd(figs), dark=c + hero, floor=floor_spill(J['hip'][0], feet), door=False, rack_=False) +
               clock(200, 690, 92) + low_shade(0.45))


# ---------------------------------------------------------------- the shooter from behind (OTS)
CB, EIGHT, POCKET = (668, 903), (843, 807), (1010, 715)     # OTS frame coords on one line


def shooter(sid, b, prop):
    """an extra hunched over the shot from behind, Ink with the lamp's rim (extras never take a colour): his cue through a
    bridge to the cue ball, the 8 up by the rail and the pocket; prop = the one thing that says who he is"""
    u = 250.0; heads = BUILDS[CAST[b]['build']]['heads']
    pose = dict(facing='back', broad=1.5 if b == 'extra_wide' else 1.7, torso=1.7, slope=0.25, head=-35, head_dx=-0.36, shoulders=0.1, arms='')
    J0 = rig(CAST[b], 0, 0, heads * u, pose); dx, dy = 250 - J0['head'][0], 940 - J0['head'][1]
    man = figure(b, dx, dy, heads * u, pose, lit=False, bulb=BULB_OTS, rim=6); J = man[1]
    tip, cdir = (624, 927), (-160 / 182.6, 88 / 182.6)
    rot = math.degrees(math.atan2(-cdir[1], -cdir[0])); s = 82; dk = mix(INK, GREY, 0.14)
    w = sub((562, 962), to_world(0, 0, s, rot, False, (1.1, -0.42)))
    br = lambda layer: hand('bridge', *w, s, rot=rot, cuff=0.6, sleeve=dk, skin=mix(SKIN, INK, 0.45), layer=layer)
    arm = cap(add(J['SL'], (40, -30)), w, 72, dk)
    c = cue(add(tip, cdir, 1300), tip, r=62, fore=0.6, butt_k=1.28)
    felt = ell(*POCKET, 78, 36, INK) + ball(*EIGHT, 60, eight=True) + ball(*CB, 62)
    return doc(stage(OTS, lit=unframe(OTS, felt), chalkboard=False, rack_=False, deco=unframe(OTS, pictures())) + prop + arm + br('back') + c + br('front') + crowd([man], clip='calm') + UNDER)


def s05():
    """a regular owes sixty: hunched over the shot, his pint parked on the far rail"""
    return shooter('s05', 'extra_wide', pint(740, 702, 210))


def s07():
    """a league captain owes four hundred: taller, his cue case stood against the far rail"""
    return shooter('s07', 'extra_tall', case((690, 716), (790, 330), 62, mix(WOOD, AMBER, 0.22)))


# ---------------------------------------------------------------- the 8 by the rail (insert)
def eight_plate():
    """insert set: the dark floor at the top, the wooden rail across y 560-800, the felt below under the lamp, the 8 where
    it has sat all night, a chalk cube on the near rail"""
    base, dark = plate('felt', pool=(520, 860, 500, 230))
    rail = rect(-10, -10, W + 10, 560, NIGHT) + rect(-10, 560, W + 10, 800, mix(WOOD, INK, 0.1)) + rect(-10, 790, W + 10, 806, mix(WOOD, INK, 0.5))
    rail += rect(-10, 560, W + 10, 568, mix(WOOD, AMBER, 0.35)) + ''.join(poly([(x - 14, 680), (x, 666), (x + 14, 680), (x, 694)], mix(CREAM, WOOD, 0.4)) for x in (180, 620, 1010))
    return base + rail, dark, ball(330, 920, 98, eight=True, digit=True), near_rail(1430) + chalk(800, 1430 - 0.385 * 98, r=98)


def s06():
    """he misses: the 8 has not moved; his flat hand comes down on the rail"""
    base, dark, eight, near = eight_plate()
    hd = hand_at('flat', (1.0, 0.0), (790, 672), 250, 102, sleeve=mix(INK, GREY, 0.2), cuff=2.4)
    lines = ''.join(cap(add((790, 700), polar(a, 250)), add((790, 700), polar(a, 300)), 8, CREAM, opacity=0.3) for a in (-70, -100, 70))
    return doc(base + eight + dark + hd() + lines + near)


def s08():
    """he misses too: the 8 still there; a hand hanging off the rail, limp"""
    base, dark, eight, near = eight_plate()
    hd = hand_at('grip', (0.0, 0.0), (800, 590), 250, 96, sleeve=mix(INK, GREY, 0.2), cuff=2.4)
    return doc(base + eight + dark + hd() + near)


# ---------------------------------------------------------------- the Bartender (mid)
def barman_mid(sid, extra=None):
    """the Bartender in front of the table, turned to the hero (whose hood and shoulder fill the near left corner), an
    open hand beside his chin: he is speaking"""
    u = 236.0; x = 640
    base = dict(facing='front', dir=-1, head=-6, shoulders=0.2, feet=(-0.35, 0.35), armR=(-0.1, 2.45))
    h, y = placed(BM, x, 520, u, base); pose = dict(says(BM, x, y, h, base), lean=5)       # says leans 12: too far for a wide man in an apron
    h, y = placed(BM, x, 520, u, pose); hc = rig(CAST[BM], x, y, h, pose)['head']; pose['armL'] = ('at', hc[0] - 0.57 * u, hc[1] + 0.5 * u)
    J0 = rig(CAST[BM], x, y, h, pose); m = lerp(J0['hip'], J0['neck'], 0.5)
    bm, J = person(BM, x, y, h, pose, shade=((m[0] + 1000, m[1] - 350), m), apron_=True, over='L')
    KEEP[sid] = [head_box(J)]
    lu = 260.0; lpose = dict(facing='back', head=10, shoulders=0.2, arms='')
    lh, ly = placed('hero', 130, 1380, lu, lpose)
    hero, LJ = figure('hero', 130, ly, lh, lpose, shade=((130, -5000), (130, -4000), 0.62)); JOINTS[sid] = LJ
    return doc(stage(MID, chalkboard=False, rack_=False, deco=unframe(MID, wall_deco())) + bm + (extra(J) if extra else '') + hero)


def s09():
    """then the bartender calls your name"""
    return barman_mid('s09')


def s18():
    """house rule since 1987: the rag over his shoulder"""
    def over(J):
        a = add(J['SR'], (-30, -62)); c = mix(CREAM, GREY, 0.45)
        return rpoly([add(a, (-40, 0)), add(a, (44, 4)), add(a, (50, 250)), add(a, (-34, 236))], 16, c) + cap(add(a, (-26, 190)), add(a, (40, 196)), 10, mix(c, INK, 0.3))
    return barman_mid('s18', over)


# ---------------------------------------------------------------- the envelope (insert)
def s11():
    """rent is due on the first: the rent envelope on the bar under the hero's hand"""
    base, dark = plate('wood', pool=(540, 800, 480, 250))
    hd = hand_at('flat', (1.3, 0.0), (500, 800), 250, 8, sleeve=GREY, cuff=2.4)
    edge = rect(-10, 1380, W + 10, 1420, mix(WOOD, AMBER, 0.35)) + rect(-10, 1420, W + 10, H + 10, mix(WOOD, NIGHT, 0.7))
    return doc(base + envelope(640, 820, 440, 210, rot=-4) + dark + hd() + edge + pint(940, 1400, 220))


INSERTS = ('s02', 's06', 's08', 's10', 's11', 's16', 's17')
SCENES = {'s02': s02, 's03': s03, 's05': s05, 's06': s06, 's07': s07, 's08': s08, 's09': s09, 's10': s10, 's11': s11,
          's13': s13, 's16': s16, 's17': s17, 's18': s18}
