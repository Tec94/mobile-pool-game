"""story-one-shot-year (batch 4, T4): scene id -> drawing. Three drawn shots between the table shots. Cast: your team (three men
of different builds and hats) across the table, the hero from behind (grey). Place: the Runout's wide room; one insert, your bridge."""
from reels.story.art.core import *
from reels.story.art.figure import rig, CAST, BUILDS, LEGS
from reels.story.art.parts_b3 import who, mid_shade, back_view, GREEN, MAROON
from reels.story.art.parts_b4 import ease, sway, bridge, wide, JOINTS, CROWDS, KEEP

CAST.update({'b4_left': dict(build='wide', top=MAROON, legs=LEGS, hair=mix(GREY, CREAM, 0.2), head='short', mustache=True, collar=True, sig={'top'}),
             'b4_right': dict(build='tall', top=GREEN, legs=LEGS, hair=mix(WOOD, AMBER, 0.4), head='short', sig={'top'})})
TEAM = (('b4_left', 385), ('buddy', 548), ('b4_right', 706))


def team(t, poses, dy=(0, 0, 0)):
    """the three across the table, front on; dy lowers a man into his chair behind the table"""
    out = ''
    for (name, x), p0, d in zip(TEAM, poses, dy):
        u = 62; h = BUILDS[CAST[name]['build']]['heads'] * u; p = dict(facing='front', head=-4, armL=(-0.05, 2.4), armR=(-0.05, 2.4)); p.update(p0)
        out += who(name, x, 975 + d, h, p, shade=mid_shade(rig(CAST[name], x, 975 + d, h, p), 1, op=0.3))[0]
    return out


def o01(t=None):
    """your team calls it the shot nobody needs: three across the table, shaking their heads, one hand thrown out; you from behind. Moving: heads shake, the hand waves it off"""
    k = ease(t, 0.3, 0.7); shake = lambda ph: 0 if t is None else 7 * math.sin(2 * math.pi * 1.5 * t + ph)
    fig = team(t, (dict(roll=shake(0)), dict(roll=shake(2), up=True, armR=(0.1 + 1.0 * k, 2.2 - 1.5 * k + sway(t, 0.25, 1.2)), flat={'R': (0.3, 0.16)}), dict(roll=shake(4))))
    hero, J = back_view('hero', 560, 1478, 100, head=-10, shoulders=0.2, roll=sway(t, 1.5, 0.5))
    return wide('o01', hero, J, behind=fig)


def o02(t=None):
    """you get down: your bridge hand, the cue sliding through it"""
    return bridge('o02', GREY, SKIN, t)


def o03(t=None):
    """your whole team stands up: the three rise from their chairs across the table, arms up; you from behind, still. Moving: they come up one after the other"""
    ks = [ease(t, a, a + 0.35) for a in (0.15, 0.0, 0.25)]; bob = lambda ph: 0 if t is None else 6 * abs(math.sin(2 * math.pi * 1.8 * t + ph))
    arm = lambda k: dict(up=k > 0.3, armL=(0.1 + 0.6 * k, 2.3 - 4.6 * k), armR=(0.1 + 0.6 * k, 2.3 - 4.6 * k), head=-4 + 8 * k)
    fig = team(t, [arm(k) for k in ks], [135 * (1 - k) - bob(i * 1.3) * (k > 0.9) for i, k in enumerate(ks)])
    hero, J = back_view('hero', 560, 1478, 100, head=-4, shoulders=0.2)
    return wide('o03', hero, J, behind=fig)


ANIM = {'o01': 2.8, 'o02': 2.4, 'o03': 2.2}
INSERTS = ('o02',)
SCENES = {k: v for k, v in sorted(globals().items()) if k[0] == 'o' and k[1:3].isdigit() and callable(v)}
