"""story-doubles-ex (batch 3, arm A): scene id -> drawing (art-direction.md rev 5: every cue, key and chalk cube takes its size
from the ball radius of its plane). Cast: the hero (back views, grey sleeve), Dana (named: blue cardigan), her new guy (an
extra, tall and broad, Ink), the team (extras). Places: the Runout (wide, the wide moved to the door, mid), its memory
(Amber and Ink only), four inserts (the key on the bar, the scoresheet, the chalk handed over, the chalk alone)."""
from reels.story.art.core import *
from reels.story.art.stage import stage, unframe, WIDE, BULB
from reels.story.art.figure import crowd, rig, CAST, BUILDS
from reels.story.art.props import cue, ball, chalk, ball_r
from reels.story.art.insert import hand, plate, to_world
from reels.story.art.parts_hasnt_played import case
from reels.story.art.parts_the_machine import memory_filter
from reels.story.art.parts_b3 import (who, head_box, mid_shade, near_rail, glass, low_shade, under_ui, floor_spill, house_light, down_on_shot, wide_shooter, door_light, back_view, extra,
                                      mid, wall_shadow, planted, neon_box, doorway, key, scoresheet, writing_hand, BLUE, MIDF, LEAVE, R_INS)

JOINTS, CROWDS, KEEP = {}, {}, {}   # read by the art checks: hero joints, crowd rows (rule 10.2), boxes kept 60 px inside (rule 10)
DN = 'b3_dana'
BALLS = ball(705, 870, 13) + ball(640, 905, 13, eight=True)      # both above the caption band's top (stage y 922)


def wide(sid, dark, J, f=WIDE, keep=(), lit=BALLS, **kw):
    JOINTS[sid] = J; KEEP[sid] = [head_box(J, f), *keep] + ([neon_box()] if f == WIDE else [])
    kw.setdefault('door', f != WIDE); kw.setdefault('stools', False)
    return stage(f, lit=lit, dark=dark, floor=kw.pop('floor', floor_spill() + house_light()), **kw) + low_shade(0.33, 1060, 1070)


def standing(name, x, fy, u, d=-1, tilt=0.0, sh=0.55, **kw):
    """a lit figure standing three-quarter back beside the table, weight on one hip, both hands stacked on a planted cue"""
    pose = dict(facing='tq', dir=d, hip=-0.3 * d, head=-4, shoulders=0.12, feet=(-0.32, 0.3), elbowL='down', elbowR='down'); pose.update(kw)
    cx = x + 0.55 * u * d; c, tip = planted(u, cx, fy, tilt); c = g(c, opacity=0.45)      # the shaft held under the caption band's ceiling
    pose.setdefault('armR', ('at', tip[0] + 2, tip[1] + 0.35 * u)); pose.setdefault('armL', ('at', tip[0] - 2, tip[1] + 0.75 * u))
    fig, J = back_view(name, x, fy, u, sh=sh, **pose)
    return (fig + c if d < 0 else c + fig), J


def team(sid, xs, look, k=0):
    """extras between two people, backs to us, heads split toward stage x look (a list: one target each)"""
    figs = []; rows = []
    for (x, b, t), lk in zip(xs, look):
        roll = max(-16, min(16, (lk - x) / 18)); rows.append((x, b, t))
        f_ = extra(b, x, t, 98, dict(facing='back', head=-6, shoulders=0.25, roll=roll, armL=(-0.02, 2.55), armR=(-0.02, 2.55))); figs.append(f_)
    CROWDS[sid] = [(rows, 1 / WIDE[2], k)]
    H_ = figs[0][1]['HR']; cs = case((H_[0] + 4, H_[1] + 150), (H_[0] + 16, H_[1] - 170), 24, col=mix(INK, WOOD, 0.3))
    return crowd(figs) + cs


def guy(x, fy, pose=None, u=106):
    """her new guy: tall and broad in a tan jacket, the one new colour in the room, so he is the same man in s07 and s20"""
    p = dict(facing='tq', dir=-1, head=-4, shoulders=0.12, feet=(-0.34, 0.34), armL=(-0.02, 2.55), armR=(-0.02, 2.55)); p.update(pose or {})
    return back_view('b3_guy', x, fy, u, sh=0.4, **p)


# ---------------------------------------------------------------- the Runout, wide (s02, s07, s10, s20, s21)
def s02():
    """scotch doubles: the hero side-on, down on the shot; Dana at the other end, her cue planted, waiting for her turn"""
    hero, J = wide_shooter('hero')
    dana, DJ = standing(DN, 205, 1450, 96, d=1)
    return doc(wide('s02', dana + hero, J, keep=[head_box(DJ, WIDE)], lit=ball(302, 866, 13) + ball(420, 840, 13, eight=True)))


def s07():
    """league night: the hero at the near end (left), Dana at the bar end (right), the team between them, heads split both
    ways; beside Dana, her new guy, his arm round her, a pint in his other hand"""
    hero, J = standing('hero', 250, 1470, 100, d=1, head=-10, roll=8)
    dana, DJ = standing(DN, 690, 1450, 96, d=-1, head=-2)
    gy, GJ = guy(812, 1462, dict(armL=('at', DJ['SR'][0] - 6, DJ['SR'][1] + 14), elbowL='down', armR=(0.1, 2.3), elbowR='down'))      # his arm round her
    pint = glass(GJ['HR'][0] - 4, GJ['HR'][1] + 20, r=ball_r(u=98)); arm = ''.join(f('#B08A5A' if k.startswith('top') else SKIN) for k, f in GJ['arm']['L'])
    tm = team('s07', [(400, 'extra_avg', 800), (530, 'extra_wide', 830)], [250, 760])
    return doc(wide('s07', tm + gy + pint + dana + g(arm, opacity=0.9) + hero, J, keep=[head_box(DJ, WIDE), head_box(GJ, WIDE)]))


def s10():
    """you don't look at each other: the hero and Dana at either end of the table, shoulders turned away from each other;
    the team behind the table, every head on them"""
    hero, J = standing('hero', 230, 1470, 100, d=-1, head=-8, roll=-6)
    dana, DJ = standing(DN, 826, 1450, 96, d=1, head=-6)
    s = WIDE[2]; figs = []; row = [(450, 'extra_tall', 585), (580, 'extra_avg', 625), (705, 'extra_wide', 592)]
    for x, b, t in row:
        lk = 230 if x < 560 else 826
        figs.append(extra(b, x, t, 84, dict(facing='front', head=-6, shoulders=0.25, roll=max(-14, min(14, (lk - x) / 18)), armL=(-0.1, 2.5), armR=(-0.1, 2.5))))
    CROWDS['s10'] = [(row, 1 / s, 0)]
    return doc(wide('s10', dana + hero, J, keep=[head_box(DJ, WIDE)], behind_dark=crowd(figs)))


def s20():
    """she leaves with her new guy: Dana in the open door, the guy holding it for her; the hero at the table, from behind"""
    f = LEAVE; deco, fl = doorway()
    dana, DJ = back_view(DN, 96, 1352, 84, sh=0.5, head=-4, lean=-4, feet=(-0.5, 0.3), liftR=0.14, armL=(-0.2, 2.35), armR=(0.3, 2.35))
    gy, GJ = guy(212, 1346, dict(head=-8, armL=('at', DJ['SR'][0] - 4, DJ['SR'][1] + 30), elbowL='down'), u=94)
    hero, J = back_view('hero', 560, 1478, 100, head=-14, roll=-8, armL=(-0.02, 2.55), armR=(-0.02, 2.55))
    return doc(wide('s20', gy + dana + hero, J, f=f, keep=[head_box(DJ, f)], floor=floor_spill() + house_light() + unframe(f, door_light() + fl), neon_on=None, deco=unframe(f, deco)))


def s21():
    """best partner you ever had: the hero alone at the table, the door shut, rain on its window; chairs up"""
    f = LEAVE
    rain = ''.join(cap((x, y), (x - 4, y + 22), 3, mix(GREY, CREAM, 0.3), opacity=0.6) for x, y in ((62, 612), (92, 640), (110, 612), (70, 676), (102, 690)))
    hero, J = standing('hero', 560, 1478, 100, d=1, head=-22, shoulders=0.05)
    return doc(wide('s21', hero, J, f=f, neon_on=None, deco=rain, stools=True))


# ---------------------------------------------------------------- the memory: their first date (s04)
def memory(sid, dana, hero, J, DJ, balls=ball(440, 880, 13) + ball(640, 960, 13, eight=True)):
    body = stage(WIDE, lit=balls, dark=hero + dana, floor=floor_spill() + house_light(), door=False, stools=False)
    JOINTS[sid] = J; KEEP[sid] = [head_box(J, WIDE), head_box(DJ, WIDE), neon_box()]
    return doc(g(body, filter='url(#mem)') + low_shade(0.6, 1060, 1070), defs=memory_filter(gain=2.4))   # brighter: a memory, not a night scene; the band shaded after the filter


def s04():
    """they met on this table (memory, Amber and Ink): young Dana side-on, down on the shot, showing him; the hero leaning in to watch"""
    dana, DJ = wide_shooter(DN + '_y', sh=0.0, u=96)
    hero, J = back_view('hero', 200, 1470, 100, sh=0.2, facing='tq', dir=1, lean=8, head=-16, armL=(-0.02, 2.5), armR=(-0.02, 2.5))
    return memory('s04', hero + dana, '', J, DJ, balls=ball(322, 866, 13) + ball(430, 840, 13, eight=True))


# ---------------------------------------------------------------- Dana, mid (s03, s13, s15)
def dana_mid(sid, pose, x=640, top=620, u=230.0, cue_=True, tilt=0.0):
    p = dict(facing='tq', dir=-1, hip=0.32, head=-6, shoulders=0.12, feet=(-0.32, 0.34), elbowL='down', elbowR='down'); p.update(pose)
    h = BUILDS[CAST[DN]['build']]['heads'] * u; J0 = rig(CAST[DN], x, 0, h, p); y = top + 0.52 * u - J0['head'][1]
    c = ''
    if cue_:
        c, tip = planted(u, x - 0.4 * u, y, tilt)
        p.setdefault('armL', ('at', tip[0] + 2, tip[1] + 0.3 * u)); p.setdefault('armR', ('at', tip[0] - 4, tip[1] + 0.75 * u))
    J0 = rig(CAST[DN], x, y, h, p)
    fig, J = who(DN, x, y, h, p, shade=mid_shade(J0, 1, op=0.4), over='LR'); KEEP[sid] = [head_box(J)]
    return doc(mid(behind=unframe(MIDF, wall_shadow(J, 240))) + fig + c + low_shade(0.64, 1040, 1060) + under_ui())


def s03():
    """Dana: three-quarter back, weight on one hip, both hands on her planted cue"""
    return dana_mid('s03', dict())


def s13():
    """never played this well: Dana side-on, down on the shot, chin over the cue"""
    out, J = down_on_shot(DN); KEEP['s13'] = [head_box(J)]
    return out


def s15():
    """she just smiles: Dana three-quarter to the hero (camera left), chin up, head tipped back, both hands easy on the planted cue: no
    drawn face, the pose is the smile"""
    return dana_mid('s15', dict(head=18, roll=-6, lean=-5, hip=0.42, shoulders=0.0), x=640, top=665)


# ---------------------------------------------------------------- inserts (s06, s09, s19, s22)
def bar_plate(pool=(540, 800, 500, 260)):
    """the bar top under its lamp (lit above the caption band), the bar's front edge at y 1300, the dark below"""
    base, dark = plate('wood', pool=pool)
    edge = rect(-10, 1300, W + 10, 1346, WOOD) + rect(-10, 1300, W + 10, 1306, mix(WOOD, AMBER, 0.45)) + rect(-10, 1346, W + 10, H + 10, mix(WOOD, NIGHT, 0.7))
    return base, dark, edge


def s06():
    """the divorce split everything: a blue-sleeved hand setting a house key down on the bar; the hero's grey sleeve on the
    bar's edge below"""
    base, dark, edge = bar_plate()
    s = 300; kp = (440, 890); k = key(kp[0] - 1.1 * R_INS, kp[1], 1.35 * R_INS, rot=0)
    w = sub(kp, to_world(0, 0, s, 163, True, (1.25, 0)))       # in from the right, all of it under the HUD box
    her = lambda layer: hand('pinch', *w, s, rot=163, flip=True, sleeve=BLUE, cuff=3.2, layer=layer)
    you = hand('flat', 40, 1470, 240, rot=-4, sleeve=GREY, cuff=1.6)
    return doc(base + her('back') + k + her('front') + dark + edge + you)


def writing(names, tip):
    """the scoresheet on the bar, the captain's hand (dark sleeve) with a pencil on it at tip"""
    base, dark, edge = bar_plate((540, 850, 500, 270))
    sh = scoresheet(230, 622, 820, 1030, rows=6, names=names, rot=-4)
    return doc(base + sh + writing_hand(tip, mix(INK, GREY, 0.2), skin=mix(SKIN, WOOD, 0.3)) + dark + edge + chalk(820, 1440, r=R_INS))


def s09():
    """your captain writes your name: the first scribble, the pencil still on it"""
    return writing([(1, 210, 2)], (482, 772))


def s17():
    """then hers: a second scribble under the first"""
    return writing([(1, 300, 2), (2, 150, 5)], (440, 818))


CC = (560, 836)      # the chalk in his palm (s19, s22)


def palm(x=430, y=1086, s=330):
    """the hero's open grey-sleeved hand, palm up, fingers away from us (into the light)"""
    return hand('flat', x, y, s, rot=-78, sleeve=GREY, cuff=3.6)      # the arm runs off the bottom of the frame, over the rail


def s19():
    """she hands you the chalk: a blue-sleeved hand placing the chalk cube in the hero's open palm"""
    base, dark = plate('felt', pool=(560, 800, 490, 300))
    s = 300; w = sub((CC[0] + 6, CC[1] - 0.3 * R_INS), to_world(0, 0, s, 132, True, (1.36, -0.55)))
    her = lambda layer: hand('pinch', *w, s, rot=132, flip=True, sleeve=BLUE, cuff=3.4, layer=layer)
    return doc(base + near_rail(1310, 200) + palm() + her('back') + her('front') + chalk(*CC, r=R_INS) + dark + low_shade(0.35, 1050, 1056))


def s22():
    """best partner you ever had: the chalk cube alone in the hero's open palm, held up clear of the question"""
    base, dark = plate('felt', pool=(560, 560, 500, 300)); up = 250
    return doc(base + near_rail(1310, 200) + palm(y=1086 - up) + chalk(CC[0], CC[1] - up, r=R_INS) + dark + low_shade(0.2, 1060, 1070))


INSERTS = ('s06', 's09', 's17', 's19', 's22')
SCENES = {k: v for k, v in sorted(globals().items()) if len(k) == 3 and k[0] == 's' and k[1:].isdigit() and callable(v)}
