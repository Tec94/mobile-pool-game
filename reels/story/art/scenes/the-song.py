"""story-the-song (batch 3, arm A): scene id -> drawing (art-direction.md rev 5: every cue, ball and chalk cube takes its size
from the ball radius of its plane). Cast: the hero (back views, grey sleeve), the Nurse (named: older, slim, maroon scrubs,
grey hair in a bun), the regulars (extras), the bartender (an Ink extra, a hand only). Places: the Runout wide with the
jukebox on the corner spot, the door (LEAVE), the Nurse's mid, and the inserts (the button rows, the record sleeve)."""
from reels.story.art.core import *
from reels.story.art.stage import stage, unframe, to_frame, WIDE, BULB
from reels.story.art.figure import figure, crowd, rig, CAST, BUILDS
from reels.story.art.props import cue, ball, chalk, ball_r, pint
from reels.story.art.insert import hand, plate, to_world
from reels.story.art.parts_the_machine import memory_filter
from reels.story.art.parts_b3 import (who, head_box, mid_shade, low_shade, under_ui, floor_spill, house_light, down_on_shot, notes, door_light, back_view, extra, mid, wall_shadow,
                                      neon_box, doorway, jukebox, jukebox_glow, buttons, sleeve, MIDF, LEAVE, R_INS, JB, MAROON)

JOINTS, CROWDS, KEEP = {}, {}, {}   # read by the art checks: hero joints, crowd rows (rule 10.2), boxes kept 60 px inside (rule 10)
NU = 'b3_nurse'
BALLS = ball(705, 870, 13) + ball(640, 905, 13, eight=True)      # above the caption band's top (stage y 922)
B7 = (1, 6)                                                      # her button on the panel insert (no lettering: the finger says which)


JB_LIT = [(200, 806)] + [(300 - 100 * math.cos(math.pi * i / 16), 660 - 100 * math.sin(math.pi * i / 16)) for i in range(17)] + [(400, 806)]      # the cabinet above the table's rail: it lights itself, so the room's dark is cut out over it


def room(sid, dark, J, f=WIDE, keep=(), behind='', lit=BALLS, glow=1.0, **kw):
    """the Runout with the jukebox lit on the corner spot (stage coords, behind the table)"""
    JOINTS[sid] = J; KEEP[sid] = [head_box(J, f), *keep] + ([neon_box()] if f == WIDE else [])
    kw.setdefault('door', f != WIDE); kw.setdefault('stools', False)
    jb = jukebox_glow(0.1 * glow) + jukebox(glow=glow, shade=0.35)
    return doc(stage(f, lit=lit, dark=dark, behind=jb + behind, cut=[JB_LIT], floor=kw.pop('floor', floor_spill() + house_light()), rack_=False, **kw) + low_shade(0.3, 1060, 1070))


def regulars(sid, look, mood='watch', row=None):
    """the regulars in front of the table, backs to us, right of the jukebox; heads rolled toward stage x look. mood 'drop':
    heads down, the second with a flat hand on top of his skull; 'up': one pair of arms up; 'lean': leaning in toward look"""
    row = row or [(640, 'extra_tall', 770), (780, 'extra_wide', 812), (930, 'extra_avg', 780)]
    figs = []
    for i, (x, b, t) in enumerate(row):
        roll = max(-16, min(16, (look - x) / 22))
        pose = dict(facing='back', head=-6, shoulders=0.25, roll=roll, armL=(-0.02, 2.55), armR=(-0.02, 2.55))
        if mood == 'drop':
            pose.update(head=-40, roll=0, shoulders=0.5)
            if i == 1: pose.update(up=True, armR=('at', x + 6, t - 4), elbowR=1)
        if mood == 'up' and i == 1: pose.update(up=True, head=10, armL=('at', x - 60, t - 250), armR=('at', x + 50, t - 260), elbowL='down', elbowR='down')
        if mood == 'lean':
            pose.update(facing='tq', dir=-1, lean=14, head=0, roll=0, feet=(-0.4, 0.35))
            if i == 0: pose.update(up=True, armL=('at', x - 70, t - 150), elbowL='down')
        figs.append(extra(b, x, t, 98, pose))
    CROWDS[sid] = [(row, 1 / WIDE[2], 1 if mood in ('up', 'lean') or mood == 'drop' else 0)]
    return crowd(figs)


# ---------------------------------------------------------------- the Runout, wide (s02, s08, s09, s13, s14)
def s02():
    """the jukebox takes no quarters: the jukebox lit on the corner spot, the regulars at the table"""
    hero, J = back_view('hero', 470, 1478, 100, head=-6, roll=-10, armL=(-0.02, 2.55), armR=(-0.02, 2.55))
    return room('s02', regulars('s02', 560) + hero, J)


def s08():
    """everybody hates B7: s02 framing, heads dropped, one flat hand on top of a skull"""
    hero, J = back_view('hero', 470, 1478, 100, head=-30, armL=(-0.02, 2.55), armR=(-0.02, 2.55))
    return room('s08', regulars('s08', 560, 'drop') + hero, J)


def s09():
    """seven slow minutes about a bus station: the song's own picture, Amber and Ink only: a woman alone on a bench under the station
    lamp, her suitcase beside her, the road empty, the clock over her, slow notes"""
    body = rect(-10, -10, W + 10, 1330, mix(NIGHT, GREY, 0.12)) + ''.join(rect(a, t, b, 1330, mix(NIGHT, GREY, 0.18)) for a, b, t in ((-10, 210, 480), (210, 420, 600), (420, 700, 430), (700, 880, 560), (880, W + 10, 380)))      # the town behind
    body += rect(-10, 1330, W + 10, H + 210, mix(NIGHT, GREY, 0.24)) + rect(-10, 1330, W + 10, 1342, mix(GREY, CREAM, 0.1))
    body += rect(90, 640, 990, 668, mix(GREY, INK, 0.35)) + rect(130, 668, 154, 1330, mix(GREY, INK, 0.45)) + rect(926, 668, 950, 1330, mix(GREY, INK, 0.45))      # the shelter
    lx = 640; body += poly([(lx - 60, 700), (lx + 60, 700), (lx + 330, 1330), (lx - 330, 1330)], mix(AMBER, WOOD, 0.35), opacity=0.55) + rpoly([(lx - 40, 676), (lx + 40, 676), (lx + 62, 700), (lx - 62, 700)], 4, INK) + ell(lx, 704, 40, 9, CREAM)
    body += ell(280, 820, 74, 74, INK) + ell(280, 820, 62, 62, CREAM) + cap((280, 820), (280, 776), 8, INK) + cap((280, 820), (312, 838), 8, INK)      # the clock
    body += rect(430, 1160, 850, 1188, mix(WOOD, AMBER, 0.4), r=8) + rect(430, 1040, 850, 1066, mix(WOOD, AMBER, 0.3), r=8) + ''.join(rect(x, 1040, x + 14, 1330, mix(WOOD, INK, 0.3)) for x in (456, 810))
    u = 92.0; h = BUILDS[CAST[NU]['build']]['heads'] * u; pose = dict(facing='side', dir=-1, seat=1140, head=-22, lean=6, shoulders=0.2, feet=(1.35, 1.6), knee=1, armL=(0.95, 1.95), armR=(0.95, 1.95), elbowL='down', elbowR='down')
    her, J = who(NU, 660, 1318, h, pose); x0, y0, x1, y1 = head_box(J); KEEP['s09'] = [(x0, y0 - 165, x1, y1 - 165)]
    bag = rect(735, 1210, 880, 1326, mix(WOOD, AMBER, 0.55), r=10) + rect(735, 1252, 880, 1264, mix(WOOD, INK, 0.3)) + path('M780,1210 V1186 H836 V1210', stroke=mix(WOOD, INK, 0.2), stroke_width=12)
    rain = ''.join(cap((x, y), (x - 8, y + 44), 4, mix(GREY, CREAM, 0.2), opacity=0.4) for x, y in ((60, 420), (190, 520), (330, 380), (520, 500), (700, 390), (860, 530), (1010, 430), (60, 900), (1020, 860), (70, 1180), (1010, 1150)))
    return doc(g(g(body + rain + bag + her + notes([(470, 800, 60, -10), (380, 1010, 46, 8), (840, 830, 52, 10)], CREAM), transform='translate(0 -165)'), filter='url(#mem)') + low_shade(0.5, 1062, 1068) + under_ui(1560, 0.4), defs=memory_filter(gain=2.2))


def s13():
    """the bar goes nuts: s02 framing, one pair of arms up, every head toward the jukebox"""
    hero, J = back_view('hero', 470, 1478, 100, head=4, roll=-14, armL=(-0.02, 2.55), armR=(-0.02, 2.55))
    return room('s13', regulars('s13', JB['cx'], 'up') + hero, J)


def s14():
    """everybody's yelling songs: the hero at the jukebox from behind, in its glow; the regulars behind him leaning in, one
    flat hand up"""
    hero, J = back_view('hero', 420, 1380, 86, sh=0.45, head=-8, roll=-8, armL=(-0.02, 2.55), armR=(-0.4, 1.6), elbowR='down')
    return room('s14', regulars('s14', JB['cx'], 'lean', row=[(640, 'extra_wide', 770), (770, 'extra_tall', 735), (900, 'extra_avg', 770)]) + hero, J, glow=1.3)


# ---------------------------------------------------------------- the door (LEAVE: s04, s22)
def nurse_at_door(pose, u=84, x=96, fy=1352):
    h = BUILDS[CAST[NU]['build']]['heads'] * u
    p = dict(facing='front', head=-6, shoulders=0.15, feet=(-0.3, 0.3), armL=(-0.1, 2.5), armR=(0.1, 2.5)); p.update(pose)
    return who(NU, x, fy, h, p, shade=mid_shade(rig(CAST[NU], x, fy, h, p), 1, op=0.3))


def s04():
    """Thursday at midnight a nurse walks in: the door open on the rain, the Nurse (maroon scrubs) stepping in, the regulars'
    heads turning to the door"""
    f = LEAVE; deco, fl = doorway()
    nu, NJ = nurse_at_door(dict(liftR=0.16, armL=(-0.25, 2.4), armR=(0.3, 2.4)), u=104, x=150, fy=1420)   # in front of the door, big enough to read
    row = [(600, 'extra_tall', 770), (740, 'extra_wide', 812), (880, 'extra_avg', 780)]
    hero, J = back_view('hero', 450, 1478, 100, head=-4, roll=-14, armL=(-0.02, 2.55), armR=(-0.02, 2.55))
    return room('s04', nu + regulars('s04', 0, row=row) + hero, J, f=f, keep=[head_box(NJ, f)], floor=floor_spill() + house_light() + unframe(f, door_light() + fl),
                neon_on=None, deco=unframe(f, deco))


def s24():
    """she leaves: the Nurse side-on, walking out of the open door into the rain, the lit jukebox behind her"""
    f = NEAR; deco, fl = doorway(); x, u, fy = 150, 98, 1350
    nu, NJ = back_view(NU, x, fy, u, sh=0.0, facing='side', dir=-1, lean=5, head=-6, feet=(0.75, -0.7), liftR=0.12, armL=(-0.5, 2.3), armR=(0.55, 2.3), knee=1)
    JOINTS['s24'] = NJ; KEEP['s24'] = [head_box(NJ, f)]
    return doc(stage(f, behind=jukebox_glow(0.14) + jukebox(glow=1.3), dark=nu, cut=[JB_LIT], floor=floor_spill() + house_light() + unframe(LEAVE, door_light() + fl), rack_=False, chalkboard=False, stools=False, neon_on=None,
                     deco=unframe(LEAVE, deco)) + low_shade(0.3, 1060, 1070))


NEAR = (-34, 300, 2.1)      # the door and the jukebox filling the frame: the end


def s22():
    """she stays to the end: the Nurse stopped just inside the open door, her head turned to the lit jukebox, a hand at her ear, its
    notes coming to her across the floor"""
    f = NEAR; deco, fl = doorway(); s = f[2]
    x, u = 100, 104; fy = 1372
    h = BUILDS[CAST[NU]['build']]['heads'] * u
    p = dict(facing='tq', dir=1, head=-4, roll=9, shoulders=0.1, feet=(-0.3, 0.3), armL=(-0.05, 2.5), up=True, elbowR='down')
    J0 = rig(CAST[NU], x, fy, h, p); p['armR'] = ('at', J0['head'][0] + 0.5 * u, J0['head'][1] + 0.08 * u); p['flat'] = {'R': (0.26, 0.44)}
    nu, NJ = who(NU, x, fy, h, p, shade=mid_shade(rig(CAST[NU], x, fy, h, p), 1, op=0.25), over='R')
    JOINTS['s22'] = NJ; KEEP['s22'] = [head_box(NJ, f)]
    H_ = NJ['HL']; col = mix(DENIM, GREY, 0.45); coat = rpoly([(H_[0] - 26, H_[1] - 20), (H_[0] + 40, H_[1] - 26), (H_[0] + 58, H_[1] + 210), (H_[0] - 44, H_[1] + 220)], 8, col) + poly([(H_[0] - 26, H_[1] - 24), (H_[0] + 40, H_[1] - 30), (H_[0] + 10, H_[1] + 70)], mix(col, INK, 0.4))      # her coat over her arm
    jb = jukebox_glow(0.14) + jukebox(glow=1.3)
    fly = unframe(f, notes([(470, 655, 80, 8), (690, 490, 72, -8), (850, 440, 64, 12)]))
    return doc(stage(f, behind=jb, dark=nu + coat + fly, cut=[JB_LIT], floor=floor_spill() + house_light() + unframe(LEAVE, door_light() + fl), rack_=False, chalkboard=False, stools=False, neon_on=None,
                     deco=unframe(LEAVE, deco)) + low_shade(0.3, 1060, 1070))


# ---------------------------------------------------------------- the Nurse, mid (s05, s15, s18)
def s05():
    """one game, she wins: the Nurse side-on, down on the shot, chin over the cue"""
    out, J = down_on_shot(NU); KEEP['s05'] = [head_box(J)]
    return out


def s15():
    """she reaches for her coat: her coat on its hook on the wall, the Nurse side-on, her hand on its collar"""
    u = 215.0; x = 400; hx, hy = 800, 640; col = mix(DENIM, GREY, 0.45); dk = mix(col, INK, 0.35)
    coat = rect(600, hy - 40, 1010, hy - 8, mix(WOOD, AMBER, 0.2), r=8) + ell(hx, hy - 10, 14, 14, AMBER)
    coat += rpoly([(hx - 60, hy + 26), (hx + 60, hy + 26), (hx + 128, hy + 90), (hx + 150, 1190), (hx - 150, 1190), (hx - 128, hy + 90)], 10, col)
    coat += cap((hx + 118, hy + 96), (hx + 158, hy + 400), 62, dk) + cap((hx - 118, hy + 96), (hx - 150, hy + 400), 62, dk)
    coat += poly([(hx - 56, hy + 14), (hx + 56, hy + 14), (hx + 4, hy + 210)], mix(col, INK, 0.55)) + poly([(hx - 60, hy + 10), (hx - 14, hy + 30), (hx - 2, hy + 230), (hx - 84, hy + 120)], mix(col, CREAM, 0.12)) + poly([(hx + 60, hy + 10), (hx + 14, hy + 30), (hx + 6, hy + 230), (hx + 84, hy + 120)], mix(col, CREAM, 0.12))
    coat += rect(hx - 3, hy + 230, hx + 5, 1190, dk) + ''.join(ell(hx + 26, y, 8, 8, dk) for y in (hy + 280, hy + 360, hy + 440))
    pose = dict(facing='tq', dir=1, head=4, lean=6, shoulders=0.2, feet=(-0.3, 0.34), armL=(-0.05, 2.5), up=True, elbowR='down', armR=('at', hx - 66, hy + 96))
    h = BUILDS[CAST[NU]['build']]['heads'] * u; J0 = rig(CAST[NU], x, 0, h, pose); y = 600 + 0.52 * u - J0['head'][1]
    nu, J = who(NU, x, y, h, pose, shade=mid_shade(rig(CAST[NU], x, y, h, pose), 1, op=0.3), over='R'); KEEP['s15'] = [head_box(J)]
    frame_ = rect(40, 530, 230, 760, mix(WOOD, INK, 0.35)) + rect(54, 544, 216, 746, mix(FELT_D, INK, 0.4))      # one picture breaks the lit wall
    return doc(mid(deco=unframe(MIDF, frame_)) + g(coat) + nu + low_shade(0.5, 1064, 1070) + under_ui())


def s18():
    """that's her on B7: the record sleeve held up in the hero's hand beside the Nurse herself, both in maroon, both with their hair
    up: the singer, and the singer forty years on, turned to the door"""
    u = 215.0; x = 800
    pose = dict(facing='tq', dir=-1, head=-6, shoulders=0.15, feet=(-0.3, 0.32), armL=(-0.05, 2.5), armR=(0.05, 2.5))
    h = BUILDS[CAST[NU]['build']]['heads'] * u; J0 = rig(CAST[NU], x, 0, h, pose); fy = 560 + 0.52 * u - J0['head'][1]
    nu, J = back_view(NU, x, fy, u, sh=0.0, **pose); KEEP['s18'] = [head_box(J)]
    sc = (320, 790); sz = 470; s_ = 330; rot = -76
    w = sub((sc[0] - 0.12 * sz, sc[1] + 0.5 * sz - 20), to_world(0, 0, s_, rot, False, (1.3, -0.3)))
    you = lambda layer: hand('pinch', *w, s_, rot=rot, sleeve=GREY, cuff=3.6, layer=layer)
    return doc(mid(deco='') + nu + low_shade(0.4, 1060, 1070) + you('back') + sleeve(*sc, sz, rot=-4, record=False) + you('front') + low_shade(0.5, 1064, 1070))


# ---------------------------------------------------------------- inserts (s06, s16, s17, s19, s20, s21, s23)
def press(at, sleeve_col, skin=None):
    """a finger pressing a button on the panel insert: a pointing hand from below right, the fingertip on the button"""
    s = 370; rot = 128; tipk = (1.78, -0.36)     # from above right: the arm leaves the top edge right of the HUD box, clear of the caption band
    w = sub((at[0] - 116 * s / 300, at[1] + 103 * s / 300), to_world(0, 0, s, rot, False, tipk))     # measured: the drawn fingertip sits 116, -103 px off the chain's end
    kw = dict(sleeve=sleeve_col, cuff=3.4)
    if skin: kw['skin'] = skin
    hd = hand('point', *w, s, rot=rot, **kw)
    return hd


def s06():
    """she plays B7: the jukebox's button rows, a maroon-cuffed finger pressing one (the lit strip below)"""
    pan, at = buttons()
    return doc(pan + press(at[B7], MAROON, skin=mix(SKIN, GREY, 0.2)))


def s19():
    """the owner pulls any record nobody picks: s06 framing, one slot gone dark where a record was pulled"""
    pan, _ = buttons(dark=(2, 1))
    return doc(pan)


def s21():
    """you press B7: s06 framing, the hero's grey-sleeved finger on the same button, lit"""
    pan, at = buttons(dark=(2, 1), lit=B7)
    return doc(pan + press(at[B7], GREY))


def bar_plate(pool=(540, 800, 500, 270)):
    """the bar top under its lamp (lit above the caption band), the bar's front edge at y 1300, the dark below"""
    base, dark = plate('wood', pool=pool)
    edge = rect(-10, 1300, W + 10, 1346, WOOD) + rect(-10, 1300, W + 10, 1306, mix(WOOD, AMBER, 0.45)) + rect(-10, 1346, W + 10, H + 10, mix(WOOD, NIGHT, 0.7))
    return base, dark, edge


def ink_hand(*a, **kw):
    """the bartender's hand: an Ink extra's hand (Ink skin, no detail)"""
    ink = mix(INK, GREY, 0.14)
    return hand(*a, skin=ink, rim=(-5, -5), **kw).replace(mix(ink, INK, 0.22), INK)


def s16():
    """the bartender slides you a record sleeve: his hand (dark sleeve, off the frame's right edge) holding the sleeve by its edge,
    thumb on top, pushing it along the bar; a pint in the dark below the bar's edge"""
    base, dark, edge = bar_plate((560, 820, 520, 280))
    sc = (450, 800); sz = 440; s_ = 380; rot = 172
    w = sub((sc[0] + 0.5 * sz - 40, sc[1] + 40), to_world(0, 0, s_, rot, True, (1.25, -0.3)))
    his = lambda layer: hand('pinch', *w, s_, rot=rot, flip=True, sleeve=mix(INK, GREY, 0.2), cuff=3.0, skin=mix(SKIN, WOOD, 0.3), layer=layer)
    motion = ''.join(cap((sc[0] - sz / 2 - 150, sc[1] - 120 + i * 80), (sc[0] - sz / 2 - 40, sc[1] - 120 + i * 80), 6, mix(WOOD, AMBER, 0.45), opacity=0.7) for i in range(4))     # it slides left, toward you
    return doc(base + his('back') + sleeve(*sc, sz, rot=-6, record=False) + motion + his('front') + dark + edge + g(pint(150, 1500, 210), opacity=0.35))


def lit_sleeve(*a, pool=(540, 780, 520, 290), **kw):
    """the record sleeve close on the bar, drawn over the lamp's dark (it was under it: its edges outside the pool of light looked
    see-through)"""
    base, dark, edge = bar_plate(pool)
    return doc(base + dark + sleeve(*a, **kw) + edge)


def s17():
    """a woman at a microphone, her: the sleeve close on the bar, the record showing at its edge"""
    return lit_sleeve(520, 780, 520, rot=-4)


def s20():
    """she's the only one who picks it: s17 framing pushed in on the silhouette"""
    return lit_sleeve(540, 784, 548, pool=(540, 780, 560, 330), rot=-3, record=False)


def s23():
    """would you tell the bar it's her: s17 framing, the sleeve alone on the bar (the record is on)"""
    return lit_sleeve(540, 590, 520, pool=(540, 590, 520, 300), rot=-4, record=False)      # high, so the question sits under the singer


INSERTS = ('s06', 's16', 's17', 's19', 's20', 's21', 's23')
SCENES = {k: v for k, v in sorted(globals().items()) if len(k) == 3 and k[0] == 's' and k[1:].isdigit() and callable(v)}
