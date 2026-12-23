"""story-rafe (next10, arm A): scene id -> drawing (art-direction.md rev 5: every cue, key and chalk cube takes its size
from the ball radius of its plane). Cast: Rafe (named: green shirt, mustache, the Banker cue: honey forearm, dark leather
wrap, light butt sleeve), the hero (back views, grey sleeve), the regulars (extras). Places: the Runout (wide, mid), its
memory (the league final nine years ago, Amber and Ink only), three inserts (the scoresheet, the rack, the 8 at the pocket)."""
import re
from reels.story.art.core import *
from reels.story.art.stage import stage, unframe, WIDE
from reels.story.art.figure import crowd, rig, CAST, BUILDS
from reels.story.art.props import cue, ball, chalk, ball_r, TIP, BUTT, CUE_LEN
from reels.story.art.insert import hand, plate, to_world
from reels.story.art.parts_hasnt_played import case
from reels.story.art.parts_the_machine import memory_filter
from reels.story.art.parts_b3 import (who, head_box, mid_shade, near_rail, low_shade, under_ui, floor_spill, back_view, extra,
                                      mid, wall_shadow, neon_box, scoresheet, scrawl, pencil, MIDF, R_INS)
from reels.story.art.parts_one_shot_back import mid_shade as mshade

JOINTS, CROWDS, KEEP = {}, {}, {}   # read by the art checks: hero joints, crowd rows (rule 10.2), boxes kept 60 px inside (rule 10)
RF = 'b3_rafe'; SHIRT = CAST[RF]['top']
HONEY, LEATHER, SLEEVE = mix(AMBER, WOOD, 0.3), mix(WOOD, INK, 0.6), mix(AMBER, CREAM, 0.25)
# the last-rack leave on the stage felt: the 8 near the right corner, your two balls (red and yellow) on his bank lines
LEAVE = ball(800, 880, 13, eight=True) + ball(700, 905, 13, col=RED) + ball(610, 872, 13, col=YELLOW)
OPEN_ = ball(800, 880, 13, eight=True) + ball(470, 900, 13, col=RED) + ball(380, 875, 13, col=YELLOW)


def banker(butt, tip, r, fore=1.0):
    """Rafe's Banker cue (src/render/cues/art.ts): the in-game taper and length of props.cue (it logs the prop for the scale
    check), banded honey forearm, dark leather wrap, light butt sleeve"""
    cue(butt, tip, r=r, fore=fore)
    tw = max(6.0, TIP * r); bw = tw * BUTT / TIP; L = CUE_LEN * r * fore
    d = sub(butt, tip); k = math.hypot(*d) or 1; d = (d[0] / k, d[1] / k); nrm = (-d[1], d[0])
    def band(t0, t1, col):
        q = []
        for t, s in ((t0, 1), (t1, 1), (t1, -1), (t0, -1)):
            c = add(tip, d, t * L); q.append(add(c, nrm, s * (tw + (bw - tw) * t) / 2))
        return poly(q, col)
    t0 = 0.008 if r >= 20 else 0.0
    bands = [(0.0, t0, INK)] * (t0 > 0) + [(t0, 0.5, CREAM), (0.5, 0.72, HONEY), (0.72, 0.89, LEATHER), (0.89, 1.0, SLEEVE)]
    return ''.join(band(*b) for b in bands)


def bplanted(u, x, floor, tilt=0.0):
    """the Banker planted on the floor beside a figure of head unit u: 4.4 units long, so it ends at the lower chest"""
    r = ball_r(u=u); L = 38.5 * r; tip = (x + tilt * L, floor - L)
    return banker((x, floor), tip, r), tip


def wide(sid, dark, J, keep=(), lit=LEAVE, **kw):
    JOINTS[sid] = J; KEEP[sid] = [head_box(J, WIDE), *keep, neon_box()]
    kw.setdefault('door', False); kw.setdefault('stools', False)
    return stage(WIDE, lit=lit, dark=dark, floor=kw.pop('floor', floor_spill()), **kw) + low_shade(0.3, 1060, 1070)


def down(name, x=560, fy=1478, u=100, sh=0.62):
    """from behind, down on the shot at the near rail: bent over, both arms out to the cue on the table"""
    return back_view(name, x, fy, u, sh=sh, head=-30, bend=0.5, shoulders=0.55, armL=(-0.5, 1.5), armR=(0.35, 1.7))


def standing(name, x, fy, u, d=-1, tilt=0.0, sh=0.55, bank=False, **kw):
    """a lit figure standing three-quarter back beside the table, weight on one hip, both hands stacked on a planted cue"""
    pose = dict(facing='tq', dir=d, hip=-0.3 * d, head=-4, shoulders=0.12, feet=(-0.32, 0.3), elbowL='down', elbowR='down'); pose.update(kw)
    cx = x + 0.55 * u * d
    if bank: c, tip = bplanted(u, cx, fy, tilt)
    else:
        r = ball_r(u=u); tip = (cx + tilt * 38.5 * r, fy - 38.5 * r); c = cue((cx, fy), tip, r=r)
    c = g(c, opacity=0.45)      # the shaft held under the caption band's ceiling
    pose.setdefault('armR', ('at', tip[0] + 2, tip[1] + 0.35 * u)); pose.setdefault('armL', ('at', tip[0] - 2, tip[1] + 0.75 * u))
    fig, J = back_view(name, x, fy, u, sh=sh, **pose)
    return (fig + c if d < 0 else c + fig), J


def regulars(sid, xs, look, k=0):
    """extras at the far side, backs to us, heads turned toward stage x look"""
    figs = []; rows = []
    for (x, b, t), lk in zip(xs, look):
        roll = max(-16, min(16, (lk - x) / 18)); rows.append((x, b, t))
        figs.append(extra(b, x, t, 98, dict(facing='back', head=-6, shoulders=0.25, roll=roll, armL=(-0.02, 2.55), armR=(-0.02, 2.55))))
    CROWDS[sid] = [(rows, 1 / WIDE[2], k)]
    H_ = figs[0][1]['HR']; cs = case((H_[0] + 4, H_[1] + 150), (H_[0] + 16, H_[1] - 170), 24, col=mix(INK, WOOD, 0.3))
    return crowd(figs) + cs


# ---------------------------------------------------------------- the Runout, wide (s02, s04)
def falloff(svg, y0, y1, op=0.62, k=12):
    """the lamp's light falling off down a figure (and what it holds): the same shapes in Ink, faded in over y0-y1 by a stepped
    mask (k bands, then full). The room's low_shade drawn over a figure lined its 22 px steps up with the table's edges, so the
    table read as showing through him"""
    ink = re.sub(r'(fill|stroke)="#[0-9A-Fa-f]{6}"', lambda m: f'{m.group(1)}="{INK}"', svg)
    dy = (y1 - y0) / k; mid_ = uid('fall')
    bands = ''.join(rect(-10, y0 + i * dy, W + 10, y0 + (i + 1) * dy + 1, '#{0:02X}{0:02X}{0:02X}'.format(round(255 * (i + 0.5) / k))) for i in range(k)) + rect(-10, y1, W + 10, H + 10, '#FFFFFF')
    return f'<defs><mask id="{mid_}" maskUnits="userSpaceOnUse" x="-10" y="-10" width="{W + 20}" height="{H + 20}">{bands}</mask></defs>' + g(g(ink, mask=f'url(#{mid_})'), opacity=op)


def rafe_down(sid, behind='', u=178.0, hip=(880, 1130), lean=66, head=34, **mk):
    """mid: Rafe side-on, down on the shot to the left with the Banker (parts_b3.down_on_shot), but the room's low shade drawn
    under him: drawn over him, its steps lined up with the table's edges and read as the table through his body"""
    h = BUILDS[CAST[RF]['build']]['heads'] * u; feet = hip[1] + 4.3 * u
    p = dict(facing='side', dir=-1, lean=lean, head=head, seat=hip[1], feet=(-0.7, 1.0), knee=1, elbowL='down', elbowR='down')
    S = rig(CAST[RF], hip[0], feet, h, p)['SR']; bridge = (S[0] - 1.75 * u, 1030); grip = (hip[0] - 0.1 * u, hip[1] - 0.42 * u)
    p.update(armR=('at', *bridge), armL=('at', *grip)); J0 = rig(CAST[RF], hip[0], feet, h, p)
    fig, J = who(RF, hip[0], feet, h, p, shade=mshade(J0, -1, op=0.3), over='L'); KEEP[sid] = [head_box(J)]
    r = ball_r(u=u); v = sub(bridge, grip); k = math.hypot(*v); v = (v[0] / k, v[1] / k); tip = add(bridge, v, 0.55 * u)
    tip = (tip[0], tip[1] - 0.1 * u); v = sub(tip, grip); k = math.hypot(*v); v = (v[0] / k, v[1] / k)
    c = banker(add(tip, v, -38.5 * r), tip, r)
    near = ell(J['HL'][0], J['HL'][1] + 0.04 * u, 0.2 * u, 0.2 * u, SKIN)      # the grip hand closed over the butt
    b = ball(tip[0] - 2.2 * r, tip[1] + 0.1 * r, r)
    body = b + fig + c + near
    return mid(behind=unframe(MIDF, wall_shadow(J, 200) + behind), **mk) + low_shade(0.4, 1060, 1070) + body + falloff(body, 1000, 1080) + under_ui()


def s02():
    """Rafe does: Rafe down on a shot, side-on, the Banker on the bridge, the cue ball ahead of the tip"""
    return doc(rafe_down('s02'))


def s04():
    """everybody thinks he's showing off: Rafe upright at the right end, the Banker planted; two regulars at the left end,
    backs to us, heads turned to him"""
    rafe, J = standing(RF, 800, 1460, 98, d=-1, bank=True, head=-2)
    tm = regulars('s04', [(250, 'extra_avg', 800), (400, 'extra_wide', 830)], [800, 800])
    return doc(wide('s04', tm + rafe, J, lit=OPEN_))


# s16 (the wide of both ends at l15) removed 12-22: l15 is now the game leave held, your two balls ringed (Sound off rule)


# ---------------------------------------------------------------- the memory: the league final, nine years ago (s05)
def s05():
    """league final, nine years ago (memory, Amber and Ink): young Rafe down on the straight 8, from behind; both teams
    behind the table, every head on the shot"""
    old = CAST[RF]['hair']; CAST[RF]['hair'] = INK                        # nine years younger: dark hair, not today's grey
    try: body = rafe_down('s05', u=170.0, hip=(860, 1130))
    finally: CAST[RF]['hair'] = old
    return doc(g(body, filter='url(#mem)'), defs=memory_filter(gain=2.1))


# ---------------------------------------------------------------- Rafe, mid (s07, s13, s14)
def close_collar(svg, u):
    """fill the neck between the collar and the shirt: figure.py's collar tilts with the head but the neckline does not, so skin
    showed under it; a shirt-coloured oval under every collar copy (colour layer and its masks), kept local to this reel"""
    top = CAST[RF]['top']; shade = mix(top, INK, 0.3)
    def sub(m):
        cx, cy, fill = float(m.group(1)), float(m.group(2)), m.group(3)
        return f'<ellipse cx="{n(cx)}" cy="{n(cy + 0.13 * u)}" rx="{n(0.29 * u)}" ry="{n(0.175 * u)}" fill="{top if fill.upper() == shade.upper() else fill}"/>' + m.group(0)
    out, k = re.subn(rf'<ellipse cx="([\d.]+)" cy="([\d.]+)" rx="{n(0.5 * u)}" ry="{n(0.2 * u)}" fill="(#[0-9A-Fa-f]{{6}})"[^>]*/>', sub, svg)
    assert k, 'no collar found'
    return out


def rafe_mid(sid, pose, x=640, top=620, u=230.0, cue_=True, tilt=0.0, lit=''):
    p = dict(facing='tq', dir=-1, hip=0.32, head=-6, shoulders=0.12, feet=(-0.32, 0.34), elbowL='down', elbowR='down'); p.update(pose)
    h = BUILDS[CAST[RF]['build']]['heads'] * u; J0 = rig(CAST[RF], x, 0, h, p); y = top + 0.52 * u - J0['head'][1]
    c = ''
    if cue_:
        c, tip = bplanted(u, x - 0.4 * u, y, tilt)
        p.setdefault('armL', ('at', tip[0] + 2, tip[1] + 0.3 * u)); p.setdefault('armR', ('at', tip[0] - 4, tip[1] + 0.75 * u))
    J0 = rig(CAST[RF], x, y, h, p)
    fig, J = who(RF, x, y, h, p, shade=mid_shade(J0, 1, op=0.4), over='LR'); fig = close_collar(fig, u); KEEP[sid] = [head_box(J)]
    return doc(mid(behind=unframe(MIDF, wall_shadow(J, 240)), lit=lit) + low_shade(0.64, 1040, 1060) + fig + c + falloff(fig + c, 990, 1080, 0.66) + under_ui())


def s07():
    """he hasn't shot one straight since: Rafe alone, three-quarter back, both hands on the planted Banker, head down"""
    return rafe_mid('s07', dict(head=-22, shoulders=0.2))


def s13():
    """he looks at your two balls: Rafe upright beside the table, turned to it, head down and toward the felt (frame left)"""
    return rafe_mid('s13', dict(facing='tq', dir=-1, head=-34, lean=14, hip=0.2, shoulders=0.3), x=780, top=660)


def s14():
    """then at you: Rafe turned square to the hero (to us), chin level, both hands on the planted Banker"""
    return rafe_mid('s14', dict(facing='front', dir=-1, head=4, hip=0.3, shoulders=0.05), x=690, cue_=False)   # no cue: its hands read as lumps at the waist   # x 690: head clear of the counter plate


# ---------------------------------------------------------------- inserts (s08, s18, s21)
def bar_plate(pool=(540, 800, 500, 270)):
    """the bar top under its lamp (lit above the caption band), the bar's front edge at y 1300, the dark below"""
    base, dark = plate('wood', pool=pool)
    edge = rect(-10, 1300, W + 10, 1346, WOOD) + rect(-10, 1300, W + 10, 1306, mix(WOOD, AMBER, 0.45)) + rect(-10, 1346, W + 10, H + 10, mix(WOOD, NIGHT, 0.7))
    return base, dark, edge


def s08():
    """league night, you draw him: the scoresheet on the bar, two names scribbled on one row against each other, an Ink hand
    with a pencil ticking the second"""
    base, dark, edge = bar_plate()
    sh = scoresheet(230, 590, 820, 1020, rows=6, names=[(1, 260, 3), (2, 170, 1)], rot=-4)
    sh += g(scrawl(470, 804, 130, h=26, seed=4), transform='rotate(-4 525 805)')   # his name across from yours, same row
    tip = (604, 796); d = (0.55, -0.83); pc = pencil(tip, d, 300, 26)
    ink = mix(INK, GREY, 0.14)
    w = sub(add(tip, d, 120), to_world(0, 0, 260, 125, False, (1.1, 0)))
    hd = hand('pinch', *w, 260, rot=125, sleeve=INK, cuff=1.6, skin=ink, rim=(-5, -5)).replace(mix(SKIN, WOOD, 0.3), INK).replace(mix(ink, INK, 0.22), INK)
    return doc(base + g(sh + hd + pc, transform='translate(0 80)') + dark + edge + chalk(880, 1250, r=R_INS))   # down 80: clear of the counter plate


def rack_tri(cx, by, r):
    """a tight wooden triangle rack, apex up, its bottom edge's outer side at y by, centred on x cx: 15 balls of radius r,
    each touching its neighbours, the outer ones touching the frame's inner edge on all three sides (the 8 in the middle of
    the third row)"""
    cols = [YELLOW, BLUE_, RED, mix(RED, AMBER, 0.4), ORANGE, mix(GREEN_, INK, 0.1), MAROON_, YELLOW, BLUE_, RED, ORANGE, mix(GREEN_, INK, 0.1), MAROON_, YELLOW, RED]
    s3 = math.sqrt(3); w = 0.45 * r; inr = 4 * r / s3 + r         # inner edge: the ball centres' triangle (side 8r) grown by r
    gy = by - w - inr                                              # the centroid
    out = ''; k = 0
    for row in range(5):
        for j in range(row + 1):
            x = cx + (j - row / 2) * 2 * r; y = gy - 8 * r / s3 + row * s3 * r
            out += ball(x, y, r, eight=(row == 2 and j == 1), digit=(row == 2 and j == 1), col=cols[k]); k += 1
    R = 2 * (inr + w / 2)                                          # the stroke's centre line, w / 2 out from the inner edge
    pts = [(cx, gy - R), (cx + R * s3 / 2, gy + R / 2), (cx - R * s3 / 2, gy + R / 2)]
    frame_ = path('M' + ' L'.join(f'{n(x)},{n(y)}' for x, y in pts) + ' Z', stroke=mix(WOOD, AMBER, 0.35), stroke_width=n(w), stroke_linejoin='round')
    return out + frame_


BLUE_, GREEN_, MAROON_ = '#4B98EE', '#2A8C5A', '#A8323F'


def s18():
    """he racks for you: on the felt, the full rack; Rafe's green-sleeved hands either side of the triangle, setting it"""
    base, dark = plate('felt', pool=(540, 885, 480, 300))     # rack 100 lower than first drawn: its apex ball clear of the counter plate
    tri = rack_tri(540, 1078, 41)
    L_ = hand('grip', 118, 1000, 190, rot=-30, sleeve=SHIRT, cuff=2.2)      # curled on the frame: the flat pose read as rakes; fingertips stop on the frame, off the balls
    R_ = hand('grip', 962, 1000, 190, rot=-150, flip=True, sleeve=SHIRT, cuff=2.2)
    return doc(base + tri + L_ + R_ + dark + near_rail(1310, 200))


def s21():
    """last still: the 8 a few inches from a corner pocket cut into the rails, straight in; the cue ball behind it on the same
    line. All of it above the question card (y 780 down) and lit by the pool"""
    base, dark = plate('felt', pool=(600, 470, 520, 330))
    cx, cy = 900, 230                                       # the corner: inner edges of the top rail (y 230) and the right rail (x 900)
    rails = (rect(-10, -10, W + 10, 110, NIGHT) + rect(1030, -10, W + 10, H + 10, NIGHT) + rect(-10, 110, 1030, cy, mix(WOOD, INK, 0.1)) +
             rect(cx, 110, 1030, H + 10, mix(WOOD, INK, 0.1)) + rect(-10, cy - 10, cx, cy, mix(WOOD, INK, 0.5)) + rect(cx, cy, cx + 10, H + 10, mix(WOOD, INK, 0.5)))
    hole = ell(cx, cy, 150, 140, mix(WOOD, INK, 0.55)) + ell(cx, cy, 118, 110, INK)
    e = (700, 450); d = (cx - e[0], cy - e[1]); k = math.hypot(*d); d = (d[0] / k, d[1] / k)
    cb = add(e, d, -2.9 * R_INS)                             # the cue ball on the line from the pocket through the 8
    return doc(base + rails + hole + ball(*e, R_INS, eight=True, digit=True) + ball(*cb, R_INS) + dark + near_rail(1310, 200))


INSERTS = ('s08', 's18', 's21')
SCENES = {k: v for k, v in sorted(globals().items()) if len(k) == 3 and k[0] == 's' and k[1:].isdigit() and callable(v)}
