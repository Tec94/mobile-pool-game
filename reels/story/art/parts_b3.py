"""Parts for the batch 3 story reels (baby-coming, doubles-ex, put-up-earl, the-song): cast configs on the one rig (the Wife,
Dana, Earl, the Nurse, Dana's new guy), the new props (phone, car seat, hospital room, house key, scoresheet and pencil,
moving box, jukebox, its button rows, record sleeve, the Nurse's bun) and the Runout helpers the four scene files share.
Every cue and chalk cube takes its size from the ball radius of its plane (art-direction.md 11)."""
from .core import *
from .figure import rig, CAST, BUILDS, LEGS, figure, crowd
from .stage import stage, frame, unframe, to_frame, WIDE, MID, BULB, TABLE, LAMP_X, SHADE_Y
from .props import cue, ball, chalk, pint, ball_r
from .insert import hand, plate, to_world
from .parts_never_missed import person, placed, head_box, BLUE      # person(): figure() plus the bob / ponytail add-ons
from .parts_one_shot_back import mid_shade, near_rail, glass, MAROON, HAND_S, R_INS, BOX

GREEN = '#2A8C5A'                       # the Wife's team jacket (the 6 ball)
PURPLE = '#8448C8'                      # Earl's league shirt (the 4 ball)
GREY_HAIR = mix(GREY, CREAM, 0.35)
CAST.update({
    'b3_wife': dict(build='slim', top=GREEN, legs=LEGS, hair=mix(WOOD, INK, 0.7), head='short', add='ponytail', collar=True, sig={'top'}),
    'b3_dana': dict(build='slim', top=BLUE, legs=LEGS, hair=mix(WOOD, AMBER, 0.3), head='short', add='bob', sig={'top'}),
    'b3_dana_y': dict(build='slim', top=BLUE, legs=LEGS, hair=mix(WOOD, INK, 0.35), head='short', add='bob', sig={'top'}),    # Dana in the memory: darker hair, or her head melts into the amber table
    'b3_earl': dict(build='thin', top=PURPLE, legs=LEGS, hair=GREY_HAIR, head='short', collar=True, sig={'top'}),
    'b3_dez': dict(build='tall', top=MAROON, legs=LEGS, hair=mix(WOOD, INK, 0.75), head='short', collar=True, sig={'top'}),     # Earl's reel: Dez, the team's seven, in the 7 ball's maroon
    'b3_nurse': dict(build='slim', top=MAROON, legs=mix(MAROON, INK, 0.3), hair=GREY_HAIR, head='short', add='bun', sig={'top', 'legs'}),
    'b3_guy': dict(build='wide_tall', top='#B08A5A', legs=LEGS, hair=mix(WOOD, INK, 0.75), head='short', collar=True, sig={'top'}),    # Dana's new guy: tall and broad, a tan jacket
    # story-rafe (next10): Rafe, the Banker. Green as his ball in the app (the career card's R token); lean, a mustache, greying
    'b3_rafe': dict(build='lean', top='#2F8F6A', legs=LEGS, hair=mix(GREY, INK, 0.45), head='short', mustache=True, collar=True, sig={'top'}),
})
MIDF = (MID[0], MID[1] - 47, MID[2])     # the mid set 144 px lower: the far rail crosses a chest, not a face (rule 9.8)
LEAVE = (-20, 58, 1.25)                  # the wide moved left: the door whole in frame (stage x -20 to 844)


def who(name, x, y, h, pose, **kw):
    """person() plus the Nurse's bun (a knot of grey hair high on the back of the head)"""
    svg, J = person(name, x, y, h, pose, **kw)
    if 'bun' in CAST[name].get('add', ''):
        u, d, (cx, cy) = J['u'], J['d'], J['head']; back = 0 if J['face'] in ('back', 'front') else -d
        b = (cx + back * 0.32 * u, cy - 0.42 * u + (0.08 * u if back else 0))
        svg += g(ell(*b, 0.27 * u, 0.22 * u, CAST[name]['hair']) + ell(b[0] + 0.05 * u, b[1] - 0.04 * u, 0.1 * u, 0.06 * u, mix(CAST[name]['hair'], CREAM, 0.4)),
                 transform=f'rotate({n(J["tilt"])} {n(cx)} {n(cy)})')
    return svg, J


# ---------------------------------------------------------------- the Runout helpers (wides and mids)
def low_shade(op=0.4, y0=1020, y1=1050):
    """the light falling off below the lamp: one Ink shape over everything under a slanted line above the caption band"""
    N, h = 18, 6; out = poly([(-20, y0), (W + 20, y1), (W + 20, H + 20), (-20, H + 20)], INK, opacity=op, shape_rendering='crispEdges')
    for i in range(N):      # the soft edge above y0: thin strips side by side (not stacked: stacking faint layers tints the picture), no hard line
        t = 1 - (i + 0.5) / N; a, b = y0 - i * h, y1 - i * h
        out += poly([(-20, a - h), (W + 20, b - h), (W + 20, b), (-20, a)], INK, opacity=op * t * t * (3 - 2 * t), shape_rendering='crispEdges')
    return out


def under_ui(y=1530, op=0.72):
    """y 1600-1920 sits under the platform UI: one Ink shape so nothing there stays bright"""
    return poly([(-20, y), (W + 20, y + 30), (W + 20, H + 20), (-20, H + 20)], INK, opacity=op)


def floor_spill(fx=None, feet=1470, col=None):
    """WIDE floor: light spilling under the table, and a figure's Ink 55% shadow from its feet (rule 9.9)"""
    out = poly([(280, 1340), (840, 1340), (820, 1640), (180, 1640)], col or mix(NIGHT, WOOD, 0.5))
    if fx is not None: out += poly([(fx - 90, feet - 4), (fx + 90, feet - 4), (fx + 210, 1640), (fx - 210, 1640)], INK, opacity=0.55)
    return out


def house_light(k=1.0):
    """WIDE and LEAVE (stage coords, for stage(floor=)): the room lit on a league night. The lamp's outer cone on the back wall,
    its bounce on the ceiling, the table's rail and front, a wide warm floor. Under the figures, so they stand out against it"""
    wall_, up, floor_ = mix(WOOD, AMBER, 0.42), mix(FELT, CREAM, 0.12), mix(WOOD, AMBER, 0.34)
    out = rect(-600, -600, 1700, 280, up, opacity=0.24 * k) + rect(-600, 280, 1700, 1340, wall_, opacity=0.13 * k)
    out += poly([(LAMP_X - 80, SHADE_Y), (LAMP_X + 80, SHADE_Y), (1180, 900), (20, 900)], wall_, opacity=0.2 * k)
    out += rect(TABLE['x0'], TABLE['near'] + 24, TABLE['x1'], TABLE['body'], wall_, opacity=0.24 * k) + rect(TABLE['x0'], TABLE['near'] + 24, TABLE['x1'], TABLE['near'] + 30, AMBER, opacity=0.5 * k)
    out += rect(-600, 1340, 1700, 2600, floor_, opacity=0.2 * k) + poly([(200, 1340), (920, 1340), (1100, 1640), (0, 1640)], floor_, opacity=0.24 * k)
    return out


def door_light():
    """LEAVE (frame coords, as doorway()): the street light in the open doorway and its patch on the floor"""
    c = mix(DENIM, CREAM, 0.45)
    return rect(14, 556, 156, 1340, c, opacity=0.38) + poly([(14, 1340), (156, 1340), (330, 1640), (0, 1640)], c, opacity=0.16)


def back_view(name, x, fy, u, sh=0.62, **kw):
    """a lit figure from behind in a wide, in its own shade below the neck (the lamp is above and behind)"""
    pose = dict(facing='back', head=-12, shoulders=0.2, feet=(-0.32, 0.34)); pose.update(kw)
    h = BUILDS[CAST[name]['build']]['heads'] * u; nk = rig(CAST[name], x, fy, h, pose)['neck']
    return who(name, x, fy, h, pose, shade=((nk[0], nk[1] - 1000), (nk[0], nk[1] - 16), sh))


def extra(b, x, top, u, pose, bulb=BULB, rim=4 / WIDE[2]):
    """an extra (Ink with the lamp's rim) whose head top sits on y top"""
    hh = BUILDS[CAST[b]['build']]['heads'] * u; J0 = rig(CAST[b], x, 0, hh, pose); y = top + 0.52 * u - J0['head'][1]
    return figure(b, x, y, hh, pose, lit=False, bulb=bulb, rim=rim)


def pictures():
    """two plain framed pictures on the mid's back wall (frame coords, below the HUD box): they break the lit wall (rule 9.6)"""
    fr = lambda x0, y0, x1, y1, c: rect(x0, y0, x1, y1, mix(WOOD, INK, 0.35)) + rect(x0 + 14, y0 + 14, x1 - 14, y1 - 14, c)
    return fr(40, 520, 300, 800, mix(FELT_D, INK, 0.4)) + fr(790, 540, 1040, 800, mix(NIGHT, WOOD, 0.3))


def mid(**kw):
    kw.setdefault('deco', unframe(MIDF, pictures()))
    return stage(MIDF, **kw)


def wall_shadow(J, dx=250):
    """a figure's shadow on the lit wall behind the table (Ink 45%): breaks the wall slab (rule 9.6)"""
    hc = J['head']
    return g(g(J['sil'].replace('#000', INK), transform=f'translate({n(hc[0] + dx)},{n(hc[1] + 20)}) scale(1.5) translate({n(-hc[0])},{n(-hc[1])})', opacity=0.45), clip_path='url(#farrail)')


def planted(u, x, floor, tilt=0.0):
    """a cue planted on the floor beside a figure of head unit u: 4.4 units long, so it ends at the lower chest"""
    r = ball_r(u=u); L = 38.5 * r; tip = (x + tilt * L, floor - L)
    return cue((x, floor), tip, r=r), tip


def down_on_shot(name, u=178.0, hip=(880, 1130), lean=66, head=34):
    """mid: a named player side-on, down on the shot to the left: bent at the hip over the felt, chin over the cue, the bridge on
    the cloth, the cue ball ahead of the tip. Returns (doc, joints)"""
    h = BUILDS[CAST[name]['build']]['heads'] * u; feet = hip[1] + 4.3 * u
    p = dict(facing='side', dir=-1, lean=lean, head=head, seat=hip[1], feet=(-0.7, 1.0), knee=1, elbowL='down', elbowR='down')
    S = rig(CAST[name], hip[0], feet, h, p)['SR']; bridge = (S[0] - 1.75 * u, 1030); grip = (hip[0] - 0.1 * u, hip[1] - 0.42 * u)      # d = -1: L is the near arm, the grip
    p.update(armR=('at', *bridge), armL=('at', *grip)); J0 = rig(CAST[name], hip[0], feet, h, p)
    fig, J = who(name, hip[0], feet, h, p, shade=mid_shade(J0, -1, op=0.3), over='L')
    r = ball_r(u=u); v = sub(bridge, grip); k = math.hypot(*v); v = (v[0] / k, v[1] / k); tip = add(bridge, v, 0.55 * u)
    tip = (tip[0], tip[1] - 0.1 * u); v = sub(tip, grip); k = math.hypot(*v); v = (v[0] / k, v[1] / k)
    c = cue(add(tip, v, -38.5 * r), tip, r=r)
    near = ''.join(f(col) for col, f in ((SKIN, lambda q: ell(J['HL'][0], J['HL'][1] + 0.04 * u, 0.2 * u, 0.2 * u, q)),))      # the grip hand closed over the butt
    b = ball(tip[0] - 1.2 * r - r, tip[1] + 0.1 * r, r)
    return doc(mid(behind=unframe(MIDF, wall_shadow(J, 200))) + b + fig + c + near + low_shade(0.4, 1060, 1070) + under_ui()), J


def wide_shooter(name, x=738, hip_y=955, u=100, sh=0.25):
    """WIDE (stage coords): a player side-on in front of the table, down on the shot to the left: bent at the hip, chin over the
    cue, the bridge on the cloth. Returns (svg with the cue, joints)"""
    hip = (x, hip_y); p = dict(facing='side', dir=-1, lean=64, head=32, seat=hip[1], feet=(-0.7, 0.9), knee=1, elbowL='down', elbowR='down')
    S = rig(CAST[name], hip[0], 1478, BUILDS[CAST[name]['build']]['heads'] * u, p)['SR']; bridge = (S[0] - 1.7 * u, hip_y - 73); grip = (hip[0] - 0.1 * u, hip[1] - 0.42 * u)
    fig, J = back_view(name, hip[0], 1478, u, sh=sh, **dict(p, armR=('at', *bridge), armL=('at', *grip)))
    v = sub(bridge, grip); k = math.hypot(*v); v = (v[0] / k, v[1] / k); r = ball_r(u=u); tip = add(bridge, v, 0.6 * u)
    return fig + cue(add(tip, v, -38.5 * r), tip, r=r) + ell(J['HL'][0], J['HL'][1] + 4, 20, 20, SKIN), J


def neon_box():
    from .props import neon
    nb = neon.__defaults__[:4]; return (*to_frame(WIDE, nb[:2]), *to_frame(WIDE, nb[2:]))


def doorway(rain=True, lit=False):
    """LEAVE framing (frame coords): the open front door, rain in it (or the afternoon, lit), the leaf swung in"""
    sky = mix(NIGHT, GREY, 0.34) if not lit else mix(CREAM, AMBER, 0.35)
    way = rect(14, 556, 156, 1340, sky)
    if rain: way += ''.join(cap((x, y), (x - 6, y + 34), 5, mix(GREY, CREAM, 0.3), opacity=0.6) for x, y in ((40, 640), (120, 700), (70, 820), (135, 930), (36, 1010), (100, 1130), (140, 1240), (58, 1250)))
    leaf = poly([(156, 556), (214, 590), (214, 1372), (156, 1340)], mix(NIGHT, WOOD, 0.45))
    floor = poly([(14, 1340), (156, 1340), (300, 1640), (40, 1640)], mix(NIGHT, GREY if not lit else AMBER, 0.16 if not lit else 0.2))
    return way + leaf, floor


def phone(J, s='L', glow=True):
    """a phone in a hand: a blank Cream rectangle (the lit screen, no detail), tilted with the forearm"""
    u = J['u']; H_ = J['H' + s]; a = math.degrees(math.atan2(H_[0] - J['E' + s][0], -(H_[1] - J['E' + s][1])))
    gl = ell(H_[0], H_[1] - 0.3 * u, 0.6 * u, 0.6 * u, CREAM, opacity=0.12) if glow else ''
    return gl + g(rect(H_[0] - 0.24 * u, H_[1] - 0.72 * u, H_[0] + 0.24 * u, H_[1] + 0.12 * u, CREAM, r=max(3, 0.05 * u)) + rect(H_[0] - 0.24 * u, H_[1] - 0.02 * u, H_[0] + 0.24 * u, H_[1] + 0.12 * u, mix(CREAM, INK, 0.25), r=max(3, 0.05 * u)),
                  transform=f'rotate({n(a * 0.5)} {n(H_[0])} {n(H_[1])})')


# ---------------------------------------------------------------- props
def phone_flat(x, y, w, rot=0, lit=True):
    """a phone lying face up (insert scale): Ink body, the screen lit Cream and blank, a soft spill of its light"""
    h = 2.05 * w; out = ''
    body = rect(x - w / 2 + 14, y - h / 2 - 10, x + w / 2 + 14, y + h / 2 - 10, INK, r=0.16 * w, opacity=0.5)
    body += rect(x - w / 2, y - h / 2, x + w / 2, y + h / 2, mix(INK, GREY, 0.14), r=0.16 * w)
    body += rect(x - w / 2 + 0.07 * w, y - h / 2 + 0.07 * w, x + w / 2 - 0.07 * w, y + h / 2 - 0.07 * w, CREAM if lit else NIGHT, r=0.1 * w)
    return out + g(body, transform=f'rotate({n(rot)} {n(x)} {n(y)})' if rot else None)


def notes(ps, col=None):
    """music notes in the air: [(x, y, size, tilt)] (frame coords)"""
    col = col or mix(AMBER, CREAM, 0.35)
    return ''.join(g(ell(x, y, 0.32 * k, 0.24 * k, col, rot=-20) + cap((x + 0.29 * k, y - 0.06 * k), (x + 0.29 * k, y - 1.15 * k), 0.09 * k, col) +
                     path(f'M{n(x + 0.29 * k)},{n(y - 1.15 * k)} Q{n(x + 0.45 * k)},{n(y - 0.8 * k)} {n(x + 0.72 * k)},{n(y - 0.62 * k)}', stroke=col, stroke_width=n(0.13 * k), stroke_linecap='round'),
                     transform=f'rotate({n(a)} {n(x)} {n(y)})') for x, y, k, a in ps)


def car_seat(x, y, s, hand_=False, rim=True):
    """an infant car seat from the side, bottom centre (x, y), s wide, the head end to the left: an Ink shell, a Cream blanket
    over the baby, the carry handle arched over it; hand_ = one small Skin hand on the blanket's edge"""
    P = lambda a, b: (x + a * s, y + b * s)
    shell = path(f'M{n(P(-0.5, -0.62)[0])},{n(P(-0.5, -0.62)[1])} Q{n(P(-0.56, 0)[0])},{n(P(-0.56, 0)[1])} {n(P(-0.1, 0)[0])},{n(P(-0.1, 0)[1])} '
                 f'H{n(P(0.36, 0)[0])} Q{n(P(0.52, 0)[0])},{n(P(0.52, 0)[1])} {n(P(0.5, -0.3)[0])},{n(P(0.5, -0.3)[1])} '
                 f'L{n(P(0.36, -0.3)[0])},{n(P(0.36, -0.3)[1])} L{n(P(-0.3, -0.22)[0])},{n(P(-0.3, -0.22)[1])} L{n(P(-0.36, -0.62)[0])},{n(P(-0.36, -0.62)[1])} Z', mix(INK, GREY, 0.12))
    blanket = path(f'M{n(P(-0.36, -0.5)[0])},{n(P(-0.36, -0.5)[1])} Q{n(P(-0.36, -0.24)[0])},{n(P(-0.36, -0.24)[1])} {n(P(-0.24, -0.24)[0])},{n(P(-0.24, -0.24)[1])} '
                   f'L{n(P(0.38, -0.3)[0])},{n(P(0.38, -0.3)[1])} Q{n(P(0.2, -0.46)[0])},{n(P(0.2, -0.46)[1])} {n(P(-0.12, -0.42)[0])},{n(P(-0.12, -0.42)[1])} Z', CREAM)
    head = ell(*P(-0.3, -0.42), 0.1 * s, 0.11 * s, mix(CREAM, AMBER, 0.25))       # the knit cap on the baby's head
    fold = path(f'M{n(P(-0.18, -0.38)[0])},{n(P(-0.18, -0.38)[1])} Q{n(P(0.08, -0.33)[0])},{n(P(0.08, -0.33)[1])} {n(P(0.3, -0.33)[0])},{n(P(0.3, -0.33)[1])}', stroke=mix(CREAM, INK, 0.25), stroke_width=n(max(3, 0.015 * s)))
    hd = ''.join(ell(*P(px, py), 0.035 * s, 0.03 * s, SKIN) for px, py in ((-0.1, -0.41), (-0.06, -0.43), (-0.075, -0.385))) if hand_ else ''
    handle = path(f'M{n(P(-0.44, -0.3)[0])},{n(P(-0.44, -0.3)[1])} Q{n(P(-0.02, -1.1)[0])},{n(P(-0.02, -1.1)[1])} {n(P(0.42, -0.24)[0])},{n(P(0.42, -0.24)[1])}', stroke=mix(INK, GREY, 0.18), stroke_width=n(0.065 * s), stroke_linecap='round')
    hub = ell(*P(-0.44, -0.3), 0.05 * s, 0.05 * s, mix(INK, GREY, 0.3)) + ell(*P(0.42, -0.24), 0.05 * s, 0.05 * s, mix(INK, GREY, 0.3))
    edge = path(f'M{n(P(-0.5, -0.62)[0])},{n(P(-0.5, -0.62)[1])} Q{n(P(-0.56, 0)[0])},{n(P(-0.56, 0)[1])} {n(P(-0.1, 0)[0])},{n(P(-0.1, 0)[1])} H{n(P(0.36, 0)[0])}',
                stroke=mix(INK, AMBER, 0.5), stroke_width=n(max(3, 0.012 * s))) if rim else ''
    return shell + edge + blanket + fold + head + hd + handle + hub


def key(x, y, s, rot=0):
    """a house key, brass: the round bow with its hole at (x, y), the blade s long toward +x, cut teeth on one edge"""
    br = mix(AMBER, WOOD, 0.2)
    out = ell(x, y, 0.3 * s, 0.3 * s, br) + ell(x - 0.06 * s, y, 0.1 * s, 0.1 * s, mix(WOOD, INK, 0.5))
    out += rect(x + 0.22 * s, y - 0.07 * s, x + s, y + 0.07 * s, br, r=0.03 * s)
    out += poly([(x + 0.5 * s, y + 0.07 * s), (x + 0.58 * s, y + 0.17 * s), (x + 0.66 * s, y + 0.07 * s), (x + 0.74 * s, y + 0.15 * s), (x + 0.84 * s, y + 0.15 * s), (x + 0.92 * s, y + 0.07 * s)], br)
    out += rect(x + 0.3 * s, y - 0.015 * s, x + 0.95 * s, y + 0.015 * s, mix(br, INK, 0.3))
    return g(out, transform=f'rotate({n(rot)} {n(x)} {n(y)})' if rot else None)


def scrawl(x, y, w, h=26, sw=6, col=INK, seed=0):
    """a written name as one zigzag pencil stroke (no lettering, art-direction 7)"""
    k = 9 + seed % 3; ps = [(x + w * i / k, y + (h / 2 if (i + seed) % 2 else -h / 2) * (0.6 + 0.4 * ((i * 7 + seed) % 5) / 4)) for i in range(k + 1)]
    return path('M' + ' L'.join(f'{n(a)},{n(b)}' for a, b in ps), stroke=col, stroke_width=n(sw), stroke_linejoin='round', stroke_linecap='round')


def scoresheet(x0, y0, x1, y1, rows=6, names=(), rot=0):
    """a league scoresheet: Cream, ruled rows and a column rule (no lettering); names = [(row, width, seed)] scribbled in"""
    rh = (y1 - y0 - 60) / rows; out = rect(x0 + 12, y0 + 16, x1 + 12, y1 + 16, INK, opacity=0.45) + rect(x0, y0, x1, y1, CREAM, r=6)
    out += rect(x0, y0, x1, y0 + 60, mix(CREAM, GREY, 0.35), r=6)
    out += ''.join(rect(x0 + 20, y0 + 60 + i * rh, x1 - 20, y0 + 63 + i * rh, mix(CREAM, GREY, 0.5)) for i in range(1, rows + 1))
    cx = x0 + 0.68 * (x1 - x0); out += rect(cx, y0 + 60, cx + 3, y1 - 10, mix(CREAM, GREY, 0.5))
    out += ''.join(scrawl(x0 + 40, y0 + 60 + (r + 0.5) * rh, w, h=min(30, rh * 0.45), seed=sd) for r, w, sd in names)
    return g(out, transform=f'rotate({n(rot)} {n((x0 + x1) / 2)} {n((y0 + y1) / 2)})' if rot else None)


def pencil(tip, d, L, w):
    """a yellow pencil from its point at tip along unit d (toward the eraser), L long, w wide"""
    q = (-d[1], d[0]); a = add(tip, d, 0.12 * L); b = add(tip, d, L)
    cone = poly([tip, add(a, q, w / 2), add(a, q, -w / 2)], mix(WOOD, AMBER, 0.55)) + poly([tip, add(add(tip, d, 0.04 * L), q, w / 6), add(add(tip, d, 0.04 * L), q, -w / 6)], INK)
    body = poly([add(a, q, w / 2), add(b, q, w / 2), add(b, q, -w / 2), add(a, q, -w / 2)], YELLOW)
    band = poly([add(add(b, d, -0.1 * L), q, w / 2), add(b, q, w / 2), add(b, q, -w / 2), add(add(b, d, -0.1 * L), q, -w / 2)], GREY)
    return body + band + poly([add(add(a, d, 0.02 * L), q, w / 6), add(add(b, d, -0.1 * L), q, w / 6), add(add(b, d, -0.1 * L), q, 0), add(add(a, d, 0.02 * L), q, 0)], mix(YELLOW, WOOD, 0.3)) + cone


def writing_hand(tip, sleeve, skin=SKIN, s=270, rot=128):
    """a hand writing with a yellow pencil whose point is on tip: the pencil held between thumb and index, the sleeve running off
    the frame's top right corner"""
    d = (0.5, -0.866); pc = pencil(tip, d, 330, 26); w = sub(add(tip, d, 105), to_world(0, 0, s, rot, False, (1.36, -0.5)))
    h_ = lambda layer: hand('pinch', *w, s, rot=rot, sleeve=sleeve, cuff=4.4, skin=skin, layer=layer)
    return h_('back') + pc + h_('front')


def cue_case(x0, x1, y, w, rot=0, tag=PURPLE):
    """a leather cue case lying across from x0 to x1 (centre y, w thick): the cue's butt out of its open left end, the capped right
    end, two buckled bands, its owner's shirt colour on the luggage tag"""
    col = mix(WOOD, INK, 0.25); h = w / 2; L = x1 - x0; dk = mix(INK, WOOD, 0.25); br = mix(WOOD, AMBER, 0.75)
    out = rect(x0 - 150, y - 17, x0 + 20, y + 17, br, r=8) + rect(x0 - 150, y - 17, x0 - 128, y + 17, INK, r=6) + rect(x0 - 70, y - 17, x0 - 58, y + 17, CREAM)      # the butt: bumper, wood, a ring
    out += rect(x0, y - h, x1, y + h, col, r=16) + rect(x0, y - h, x1, y - h + 0.24 * w, mix(col, AMBER, 0.4), r=12) + rect(x0 - 6, y - h - 5, x0 + 34, y + h + 5, dk, r=8) + rect(x1 - 80, y - h - 5, x1 + 8, y + h + 5, dk, r=18)
    for k in (0.24, 0.76): bx = x0 + k * L; out += rect(bx - 16, y - h - 4, bx + 16, y + h + 4, mix(WOOD, INK, 0.55), r=4) + rect(bx - 12, y - 14, bx + 12, y + 14, br, r=4)
    tx = x0 + 0.76 * L; out += cap((tx, y + h), (tx + 8, y + h + 46), 5, CREAM) + rect(tx - 26, y + h + 44, tx + 42, y + h + 150, tag, r=10) + ell(tx + 8, y + h + 60, 7, 7, INK)
    return g(out, transform=f'rotate({n(rot)} {n((x0 + x1) / 2)} {n(y)})' if rot else None)


def moving_box(x, y, w, h, rot=0):
    """a taped moving box, bottom centre (x, y): a flat cardboard face, a Cream tape strip down its middle and over the lid"""
    col = BOX
    out = rect(x - w / 2, y - h, x + w / 2, y, col, r=4) + rect(x - w / 2, y - h, x + w / 2, y - h + 10, mix(col, INK, 0.25))
    out += rect(x - w * 0.08, y - h, x + w * 0.08, y - 0.55 * h, mix(CREAM, AMBER, 0.15)) + rect(x - w * 0.08, y - 0.55 * h, x + w * 0.08, y - 0.5 * h, mix(CREAM, AMBER, 0.4))
    out += rect(x - w / 2, y - 0.08 * h, x + w / 2, y, mix(col, INK, 0.3))
    return g(out, transform=f'rotate({n(rot)} {n(x)} {n(y - h / 2)})' if rot else None)


# ---------------------------------------------------------------- the jukebox (stage coords, on the corner machine's spot)
JB = dict(cx=300, floor=1340, w=200, top=560)       # stage: x 200-400, top y 560 (frame y 627 in the wide, under the HUD box)


def jukebox(glow=1.0, dark=None, shade=0.0):
    """the jukebox (stage coords): a rounded-top Wood cabinet, an Amber glow arch at the top, a panel of Cream button
    squares, a speaker grille below, a plinth. No lettering. dark = (row, col) of a button gone Night (the pulled record)"""
    cx, fl, w, top = JB['cx'], JB['floor'], JB['w'], JB['top']; x0, x1 = cx - w / 2, cx + w / 2
    out = ell(cx, fl - 4, w * 0.75, 18, INK, opacity=0.5)
    body = path(f'M{x0},{fl - 20} V{top + w / 2} A{w / 2},{w / 2} 0 0,1 {x1},{top + w / 2} V{fl - 20} Z', mix(WOOD, AMBER, 0.12))
    body += rect(x0 - 8, fl - 26, x1 + 8, fl, mix(WOOD, INK, 0.45), r=6)
    iw = w * 0.36
    arch = path(f'M{cx - iw},{top + w / 2 + 70} V{top + w / 2} A{iw},{iw} 0 0,1 {cx + iw},{top + w / 2} V{top + w / 2 + 70} Z', mix(AMBER, CREAM, 0.25 * glow) if glow else mix(WOOD, INK, 0.4))
    arch += ''.join(rect(cx - iw + 12 + i * (2 * iw - 24) / 4, top + w / 2 - 10, cx - iw + 18 + i * (2 * iw - 24) / 4, top + w / 2 + 60, mix(AMBER, WOOD, 0.35)) for i in range(5))
    py = top + w / 2 + 96; panel = rect(x0 + 22, py, x1 - 22, py + 96, mix(WOOD, INK, 0.55), r=6)
    for r in range(3):
        for c in range(7):      # A1 to C7, as buttons()
            bx = x0 + 32 + c * (w - 64) / 6.7; by = py + 12 + r * 28
            panel += rect(bx, by, bx + 14, by + 16, NIGHT if dark == (r, c) else CREAM, r=3)
    grille = ''.join(rect(x0 + 34, gy, x1 - 34, gy + 8, mix(WOOD, INK, 0.5), r=4) for gy in range(int(py + 130), int(fl - 60), 22))
    out += body + arch + panel + grille
    if shade:
        cid = uid('jb'); sil = path(f'M{x0},{fl} V{top + w / 2} A{w / 2},{w / 2} 0 0,1 {x1},{top + w / 2} V{fl} Z', '#fff')
        out += f'<defs><clipPath id="{cid}">{sil}</clipPath></defs>' + g(rect(x0 - 10, top - 10, cx - 20, fl + 10, INK, opacity=shade), clip_path=f'url(#{cid})')
    return out


def jukebox_glow(op=0.16):
    """the jukebox's Amber light on the floor and wall round it (stage coords)"""
    cx, fl, top = JB['cx'], JB['floor'], JB['top']
    return ell(cx, top + 60, 230, 170, AMBER, opacity=op * 0.8) + ell(cx, fl, 260, 40, AMBER, opacity=op)


def buttons(dark=None, lit=None, x0=100, y0=670, x1=980, y1=1035, rows=3, cols=7):
    """insert, the wall: the jukebox's button panel close up: Wood frame, Night panel, Cream button squares (no lettering),
    dark = (row, col) gone Night (a pulled record), lit = (row, col) pressed and glowing Amber. The lit Amber title strip
    below y 1300 is the second element (rule 10.5). Returns {(row, col): centre}"""
    out = rect(-10, -10, W + 10, H + 10, mix(WOOD, INK, 0.5)) + rect(-10, 0, W + 10, 300, mix(WOOD, INK, 0.62))
    out += rect(x0 - 40, y0 - 40, x1 + 40, y1 + 40, mix(WOOD, AMBER, 0.12), r=24) + rect(x0, y0, x1, y1, mix(NIGHT, WOOD, 0.3), r=14)
    bw = (x1 - x0) / cols; bh = (y1 - y0) / rows; at = {}
    for r in range(rows):
        for c in range(cols):
            cx, cy = x0 + (c + 0.5) * bw, y0 + (r + 0.5) * bh; at[(r, c)] = (cx, cy); s = min(bw, bh) * 0.32
            col = NIGHT if dark == (r, c) else (AMBER if lit == (r, c) else CREAM)
            out += rect(cx - s + 6, cy - s + 8, cx + s + 6, cy + s + 8, INK, r=10, opacity=0.5) + rect(cx - s, cy - s, cx + s, cy + s, col, r=10)
            if lit == (r, c): out += ell(cx, cy, s * 1.9, s * 1.9, AMBER, opacity=0.18)
    strip = rect(60, 1360, 1020, 1500, mix(WOOD, AMBER, 0.12), r=20) + rect(90, 1385, 990, 1475, mix(AMBER, CREAM, 0.2), r=12)
    strip += ''.join(rect(130 + i * 170, 1395, 270 + i * 170, 1465, mix(AMBER, WOOD, 0.25), r=6) for i in range(5))     # the title cards, blank
    out += rect(-10, 1080, W + 10, 1300, mix(WOOD, INK, 0.62)) + strip + rect(-10, 1560, W + 10, H + 10, INK)
    return out, at


def sleeve(x, y, s, rot=0, record=True):
    """a square record sleeve, centre (x, y), side s: Amber, a thin inner border, the silhouette of a woman at a microphone
    stand in a maroon dress, hair up (no lettering); record = the black disc showing at its open edge"""
    h = s / 2; out = rect(x - h + 14, y - h + 18, x + h + 14, y + h + 18, INK, opacity=0.5)
    if record: out += ell(x + h * 0.86, y, h * 0.94, h * 0.94, mix(INK, GREY, 0.1)) + ell(x + h * 0.86, y, h * 0.3, h * 0.3, mix(RED, AMBER, 0.4)) + ell(x + h * 0.86, y, h * 0.04, h * 0.04, INK)
    out += rect(x - h, y - h, x + h, y + h, AMBER, r=4) + rect(x - h * 0.9, y - h * 0.9, x + h * 0.9, y + h * 0.9, 'none', stroke=mix(AMBER, WOOD, 0.4), stroke_width=n(max(3, s * 0.012)))
    P = lambda a, b: (x + a * h, y + b * h)
    ink = mix(INK, WOOD, 0.2)
    stand = cap(P(0.3, -0.25), P(0.3, 0.8), max(3, s * 0.012), ink) + cap(P(0.18, 0.8), P(0.42, 0.8), max(3, s * 0.014), ink) + cap(P(0.3, -0.25), P(0.12, -0.36), max(3, s * 0.012), ink)
    mic = ell(*P(0.1, -0.37), s * 0.025, s * 0.035, ink, rot=-30)
    dress = path(f'M{n(P(-0.22, -0.16)[0])},{n(P(-0.22, -0.16)[1])} L{n(P(-0.05, -0.16)[0])},{n(P(-0.05, -0.16)[1])} L{n(P(0.06, 0.8)[0])},{n(P(0.06, 0.8)[1])} '
                 f'L{n(P(-0.36, 0.8)[0])},{n(P(-0.36, 0.8)[1])} Z', MAROON)
    torso = rpoly([P(-0.25, -0.3), P(-0.03, -0.3), P(-0.05, -0.1), P(-0.22, -0.1)], s * 0.02, MAROON)
    head = ell(*P(-0.12, -0.42), s * 0.06, s * 0.07, ink) + ell(*P(-0.16, -0.51), s * 0.045, s * 0.04, ink)
    arm = cap(P(-0.05, -0.27), P(0.07, -0.34), s * 0.022, ink)
    out += stand + dress + torso + head + arm + mic
    return g(out, transform=f'rotate({n(rot)} {n(x)} {n(y)})' if rot else None)


# ---------------------------------------------------------------- the hospital room (elsewhere template, frame coords)
LAMP = (980, 480)


def hospital(rain=True):
    """elsewhere, a hospital room at night: a dark wall, one window left of centre under the HUD box (night, rain), a pole lamp
    at the right with its cone over the bed, the bed along the right (head end right, rails). Returns (room, bed, side rail,
    light, pole): the scene puts its figures between bed and light"""
    wall = rect(-10, -10, W + 10, 1300, mix(DENIM, FELT, 0.35)) + rect(-10, -10, W + 10, 210, mix(DENIM, NIGHT, 0.45)) + rect(-10, 210, W + 10, 222, mix(DENIM, GREY, 0.3)) + rect(-10, 1300, W + 10, H + 10, mix(DENIM, NIGHT, 0.35)) + rect(-10, 1296, W + 10, 1310, mix(DENIM, GREY, 0.4))
    wx0, wy0, wx1, wy1 = 330, 560, 700, 960
    win = rect(wx0 - 18, wy0 - 18, wx1 + 18, wy1 + 18, mix(GREY, DENIM, 0.3)) + rect(wx0, wy0, wx1, wy1, mix(DENIM, CHALK, 0.4))
    win += ''.join(ell(x, y, 7, 7, AMBER, opacity=0.7) for x, y in ((400, 900), (470, 920), (640, 890), (560, 880)))          # far street lights
    if rain: win += ''.join(cap((x, y), (x - 8, y + 40), 4, mix(GREY, CREAM, 0.3), opacity=0.55) for x, y in ((360, 600), (440, 660), (570, 600), (650, 720), (400, 790), (520, 770), (620, 840), (480, 580)))
    win += rect(wx0 + (wx1 - wx0) / 2 - 6, wy0, wx0 + (wx1 - wx0) / 2 + 6, wy1, mix(GREY, DENIM, 0.3)) + rect(wx0, 760, wx1, 770, mix(GREY, DENIM, 0.3))
    rail = rect(-10, 1150, W + 10, 1162, mix(DENIM, GREY, 0.45))            # the wall's bumper rail
    room = wall + win + rail
    bx0, bx1, my = 430, 1100, 1040        # the bed: head end at the right, mattress top y 1040, steel frame and side rail
    bed = rect(bx1 - 40, 820, bx1 + 20, 1500, mix(NIGHT, GREY, 0.42), r=14)
    bed += rect(bx0, my, bx1, my + 70, mix(CREAM, GREY, 0.45), r=18) + rect(bx0, my + 70, bx1, my + 120, mix(NIGHT, GREY, 0.45))
    bed += ''.join(rect(x, my + 120, x + 18, 1560, mix(NIGHT, GREY, 0.35)) for x in (bx0 + 30, bx1 - 80)) + ''.join(ell(x + 9, 1566, 22, 14, INK) for x in (bx0 + 30, bx1 - 80))
    side = rect(bx0 + 40, my - 70, bx0 + 320, my - 56, mix(GREY, INK, 0.2), r=7) + ''.join(rect(x, my - 70, x + 12, my + 10, mix(GREY, INK, 0.2)) for x in (bx0 + 50, bx0 + 300))
    ly = LAMP[1]; pole = rect(LAMP[0] - 7, ly - 60, LAMP[0] + 7, 1560, mix(DENIM, GREY, 0.4)) + rpoly([(LAMP[0] - 24, ly - 60), (LAMP[0] + 24, ly - 60), (LAMP[0] + 50, ly - 6), (LAMP[0] - 50, ly - 6)], 6, mix(DENIM, GREY, 0.4))
    pole += ell(LAMP[0], ly - 4, 30, 9, AMBER) + rect(LAMP[0] - 60, 1556, LAMP[0] + 60, 1570, mix(DENIM, GREY, 0.4), r=6)
    cone = [(LAMP[0] - 46, ly - 4), (LAMP[0] + 46, ly - 4), (1300, 1300), (60, 1300)]
    lt = light(cone, (720, 1120, 420, 80))
    glow = mix(AMBER, CREAM, 0.3)       # the lamp's bounce: its outer cone on the wall, a warm patch of floor under the bed
    lt += poly([(LAMP[0] - 60, LAMP[1] - 4), (LAMP[0] + 60, LAMP[1] - 4), (1500, 1300), (-420, 1300)], glow, opacity=0.07) + poly([(240, 1310), (1120, 1310), (1300, 1720), (20, 1720)], glow, opacity=0.13)
    return room, bed, side, lt, pole


def bassinet(x, y, s):
    """a clear hospital bassinet on a cart, the Cream bundle in it (stage of the hospital room, frame coords): bottom centre of the tub at (x, y)"""
    tub = lambda c, op: rpoly([(x - s / 2, y - 0.42 * s), (x + s / 2, y - 0.42 * s), (x + 0.44 * s, y), (x - 0.44 * s, y)], 0.05 * s, c, opacity=op)     # clear plastic: the bundle shows through it
    bundle = ell(x + 0.06 * s, y - 0.2 * s, 0.33 * s, 0.17 * s, CREAM) + ell(x - 0.28 * s, y - 0.27 * s, 0.125 * s, 0.125 * s, SKIN)
    bundle += path(f'M{n(x - 0.4 * s)},{n(y - 0.3 * s)} A{n(0.125 * s)},{n(0.125 * s)} 0 0,1 {n(x - 0.16 * s)},{n(y - 0.31 * s)} Z', mix(CREAM, CHALK, 0.45))      # the knit cap
    cart = rect(x - 0.06 * s, y, x + 0.06 * s, y + 1.2 * s, mix(NIGHT, GREY, 0.35)) + rect(x - 0.4 * s, y + 1.2 * s, x + 0.4 * s, y + 1.26 * s, mix(NIGHT, GREY, 0.35), r=5)
    rim = rect(x - s / 2, y - 0.44 * s, x + s / 2, y - 0.4 * s, mix(GREY, CREAM, 0.2), r=4)
    return cart + tub(mix(DENIM, INK, 0.3), 1) + bundle + tub(mix(CREAM, CHALK, 0.3), 0.16) + rim
