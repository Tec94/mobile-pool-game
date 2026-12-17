"""The Runout: one side-on stage drawn once (art-direction.md 5), its lamp and lighting, and the framings cut from it."""
from .core import *
from .props import neon, cue, pint

LAMP_X, SHADE_Y = 600, 480                      # cord from the top at x 600, shade bottom edge at y 480
TABLE = dict(x0=240, x1=880, far=820, near=1000, body=1120, floor=1340)
CONE = [(LAMP_X - 72, SHADE_Y), (LAMP_X + 72, SHADE_Y), (TABLE['x1'] + 10, TABLE['near']), (TABLE['x0'] - 10, TABLE['near'])]
POOL_E = (LAMP_X - 30, 893, 300, 72)            # where the cone lands on the felt (rev 2: smaller, bright centre above frame y 1060 in the wide)
WALL = mix(WOOD, INK, 0.3)                      # rev 2: darker than the Wood rails and table body so they separate
BULB = (LAMP_X, SHADE_Y + 2)


def rack():
    """wall cue rack (rev 2): x 250-400, y 560-860, four two-tone cues standing in it"""
    out = ''.join(cue((x, 850), (x, 572), w=8) for x in (282, 318, 354, 390))
    return rect(250, 600, 410, 616, WOOD) + out + rect(250, 820, 410, 860, WOOD)


def wall(door=True, chalkboard=True, rack_=True, col=WALL):
    out = rect(-600, -600, 1700, 280, NIGHT) + rect(-600, 280, 1700, 900, col) + rect(-600, 900, 1700, 1340, NIGHT)
    out += rect(-600, 894, 1700, 906, mix(WOOD, INK, 0.5)) + rect(-600, 1340, 1700, 2600, INK)       # dado gap, floor
    if door:
        out += rect(-20, 520, 190, 1340, mix(NIGHT, WOOD, 0.35)) + rect(14, 556, 156, 1340, NIGHT) + rect(48, 600, 122, 720, INK)
        out += ell(132, 940, 9, 9, mix(NIGHT, AMBER, 0.4))
    if chalkboard:   # tally marks in Cream 60% (rev 2: blank reads as a screen)
        out += rect(700, 520, 900, 680, WOOD) + rect(712, 532, 888, 668, INK)
        marks = ''.join(cap((x0 + i * 11, 566), (x0 + i * 11, 624), 5, CREAM) for x0 in (730, 800) for i in range(4))
        marks += cap((724, 614), (768, 576), 5, CREAM) + cap((794, 614), (838, 576), 5, CREAM) + cap((862, 566), (862, 624), 5, CREAM)
        out += g(marks, opacity=0.6)
    return out + (rack() if rack_ else '')


def bar(stools=True):
    """bar counter on the right: top at y 900, one shelf of bottle shapes"""
    out = rect(920, 744, 1700, 756, WOOD)
    for i, (bw, bh) in enumerate([(26, 80), (30, 64), (24, 92), (32, 70), (26, 84)]):
        x = 944 + i * 30; col = [NIGHT, FELT_D, WOOD, NIGHT, FELT_D][i]
        out += rect(x - bw / 2, 744 - bh, x + bw / 2, 744, col, r=8) + rect(x - 5, 744 - bh - 22, x + 5, 744 - bh + 4, col, r=3)
    out += pint(892, 900, 46) + rect(780, 900, 1700, 930, WOOD) + rect(780, 936, 1700, 1340, mix(WOOD, NIGHT, 0.55))
    if stools:
        for x in (840, 950, 1060):
            out += rect(x - 34, 1060, x + 34, 1078, WOOD, r=8) + rect(x - 6, 1078, x + 6, 1340, WOOD) + rect(x - 26, 1250, x + 26, 1258, WOOD)
    return out


def table(pool=True, s=1.0):
    """side elevation: felt top y 820-1000, rail and body 1000-1120, legs to the floor; s = frame px per stage px"""
    t = TABLE; x0, x1, far, near = t['x0'], t['x1'], t['far'], t['near']
    out = ell((x0 + x1) / 2, t['floor'] + 4, (x1 - x0) * 0.55, 26, INK)                                # floor shadow
    for x in (x0 + 70, x1 - 70): out += poly([(x - 34, t['body']), (x + 34, t['body']), (x + 24, t['floor']), (x - 24, t['floor'])], mix(WOOD, INK, 0.3))
    out += poly([(x0 + 22, far - 14), (x1 - 22, far - 14), (x1, near + 24), (x0, near + 24)], WOOD)    # rails around the felt
    # rev 2: the far rail's top edge, 6 frame px, lit where it is inside the cone
    out += g(rect(x0 + 22, far - 14, x1 - 22, far - 14 + 6 / s, mix(WOOD, AMBER, 0.4)), clip_path='url(#conec)')
    out += poly([(x0 + 44, far + 4), (x1 - 44, far + 4), (x1 - 26, near), (x0 + 26, near)], FELT_D)
    if pool: out += ell(*POOL_E[:2], POOL_E[2] * 0.92, POOL_E[3] * 0.92, FELT)                           # lit felt: a cut-paper pool
    for x, y in ((x0 + 44, far + 6), ((x0 + x1) / 2, far + 2), (x1 - 44, far + 6)): out += ell(x, y, 22, 11, INK)
    for x, y in ((x0 + 28, near - 2), ((x0 + x1) / 2, near + 2), (x1 - 28, near - 2)): out += ell(x, y, 26, 13, INK)
    out += rect(x0, near + 24, x1, near + 30, mix(WOOD, INK, 0.6)) + rect(x0, near + 30, x1, t['body'], WOOD)
    return out


def lamp():
    """drawn over the darkness: Ink cord, Night shade, Amber bulb"""
    return (cap((LAMP_X, -600), (LAMP_X, SHADE_Y - 80), 4, INK) +
            rpoly([(LAMP_X - 18, SHADE_Y - 74), (LAMP_X + 18, SHADE_Y - 74), (LAMP_X + 64, SHADE_Y - 8), (LAMP_X - 64, SHADE_Y - 8)], 8, NIGHT) +
            ell(LAMP_X, SHADE_Y + 2, 34, 10, AMBER))


def lighting(cut=(), col=AMBER):
    return light(CONE, POOL_E, cut, col=col)


# framings: (x0, y0, scale) mapping stage coords into the 1080x1920 frame
WIDE = (60, 58, 1.25)       # rev 3: floor line on frame y 1602, felt 952-1177, bulb at 675, 530 (under the HUD box of s17 and s09's pan)
MID = (424, 567, 3.07)      # rev 2 mid and OTS: far rail top on frame y ~735, lamp and table corners off frame, cone only
OTS = (424, 587, 3.07)      # rev 3: the mid lifted 61 px so the shot (bridge, cue, balls) sits above the caption band


def frame(f, body):
    x0, y0, s = f
    return g(body, transform=f'scale({n(s)}) translate({n(-x0)} {n(-y0)})')


def unframe(f, body):
    """frame-coord drawing placed inside a stage group (so it can sit between the set's layers)"""
    x0, y0, s = f
    return g(body, transform=f'translate({n(x0)} {n(y0)}) scale({n(1 / s)})')


def to_frame(f, p): return ((p[0] - f[0]) * f[2], (p[1] - f[1]) * f[2])


def stage(f, lit='', dark='', behind='', behind_dark='', floor='', door=True, chalkboard=True, bar_=True, stools=True, neon_on=True, cut=(),
          rack_=True, wall_col=WALL, cone=AMBER, deco=''):
    """the set drawn flat and lit; figures behind the table (lit), the table, figures in front (lit), the lighting overlay,
    floor light (above it), figures in the dark (behind ones clipped at the far rail top so the table hides their legs),
    then lamp and neon on top. 'calmS' clips rim light out of the calm zones in stage coords. Another room (rev 3): no rack,
    another wall colour, a Cream cone, deco (string lights, a cake) on the wall"""
    defs = (f'<clipPath id="farrail"><rect x="-4000" y="-4000" width="8000" height="{4000 + TABLE["far"] - 14}"/></clipPath>'
            f'<clipPath id="conec">{poly(CONE, INK)}</clipPath>' + calm_clip('calmS', f))
    body = (f'<defs>{defs}</defs>' + wall(door, chalkboard, rack_, wall_col) + deco + (bar(stools) if bar_ else '') + behind + table(s=f[2]) + lit + lighting(cut, cone) +
            floor + g(behind_dark, clip_path='url(#farrail)') + dark + lamp())
    if f == WIDE and neon_on is not None: body += neon(on=neon_on, s=f[2])
    return frame(f, body)
