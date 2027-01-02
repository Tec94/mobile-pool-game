"""Two straight combos, each with the cue ball dead in line and its far corner ahead. The 6 touches the 4; the 2 is two inches short of the 5. Dead straight, both drop. Both are shot with the same mistake, mirrored like the table: half a degree toward the middle, which is a quarter inch (0.27 and 0.28) where the cue ball arrives. The 5 is 1.96 in off its dead straight path when it hits the end rail and bounces away; the 4 is 0.50 in off at the same distance and drops clean. hunt/skill-dead-combo-both.mjs: the same story with the mistake to the other side, at 0.4 to 0.6 degrees and +-10% speed (57 of 60 strokes). Under about 0.15 degrees the gapped one still goes."""
import math
B = {0: [0.6251, 0.5588], 2: [1.401, 0.2968], 4: [1.5033, 0.8403], 5: [1.5033, 0.2623], 6: [1.4488, 0.8228], 8: [0.7636, 0.1309], 9: [0.1617, 0.7272], 13: [0.5242, 0.2414], 14: [0.3922, 0.0902]}
A6, A2, OFF = 17.7709, -18.6584, 0.5      # dead straight, and the mistake (toward the middle)
S = dict(mode='pass', balls=B, power=0.45, tip=[0, 0], rules={'solids': 0}, pull_s=0.7, post=0.1, max=9)
SLOW = dict(dt=8, frameMs=8); NEAR = dict(dt=4, frameMs=4, hires=3, pre=0.1, pull_s=0.3, max=6.2)
# where the cue ball is at the hit: dead straight, and with the mistake (engine)
HIT = {2: ((1.3469, 0.3151), (1.3494, 0.3214)), 6: ((1.3944, 0.8054), (1.3970, 0.7986))}
def back(p, d): a = math.atan2(p[1] - B[0][1], p[0] - B[0][0]); return (p[0] - d * math.cos(a), p[1] - d * math.sin(a))
def aims(b, w=9): return [(tuple(B[0]), HIT[b][0], 'white', -1, w), (tuple(B[0]), HIT[b][1], 'red', -1, w)]
def gap(b, d): return [(back(HIT[b][0], d), back(HIT[b][1], d), 'yellow', -1, 16)]
# the dead straight road of each front ball, and how far off it the ball is: both about 74 cm on, at the corner
R5, R4 = (tuple(B[5]), (2.2289, 0.0178), 'white'), (tuple(B[4]), (2.2304, 1.0740), 'white')
OFF5, OFF4 = ((2.1922, 0.0302), (2.2081, 0.0773), 'yellow'), ((2.2079, 1.0665), (2.2041, 1.0785), 'yellow')
APP, END = (540, 960, 1.0), (444, 960)
say = lambda a, b, x, at, size=80: (a, b, x, 'hook', dict(at=at, size=size))
R = dict(takes={'gap': dict(S, **SLOW, aim=A2 + OFF, pre=0.5), 'touch': dict(S, **SLOW, aim=A6 - OFF, pre=0.3), 'gapnear': dict(S, **{**NEAR, 'aim': A2 + OFF}), 'touchnear': dict(S, **{**NEAR, 'aim': A6 - OFF}), 'end': dict(S, aim=A6 - OFF, dt=32, frameMs=16, pre=0.3, post=1.5, max=14)},
    film=[
        dict(t='gap', T=[(0, 'strike-0.35'), (0.4, 'strike'), (1.5, 'hit2-0.3')], beat='tick', dashes=aims(2, 5), labels=[('2 inches apart', (1.62, 0.262), 'yellow', -1, None, 56), ('Touching', (1.62, 0.862), 'sky', -1, None, 56)], say=[say(-1, None, 'Same mistake.\n*One still drops.*', (444, 400), 62)]),
        dict(t='gapnear', T=[(0, 'hit2-1.1'), (0.7, 'hit2-0.02'), (1.6, 'hit2+0.05')], cam=[(0, 596, 800, 7.6), (1.6, 596, 800, 8.2)], hud=False, beat='low', dashes=aims(2) + gap(2, 0.05), marks=[(HIT[2][0], 'white', 0)], say=[say(0, None, 'Aimed\n*1/4 inch off.*', (735, 1270), 66)]),
        dict(t='gap', T=[(0, 'hit2'), (0.15, 'hit5+0.05'), (0.95, 'rail5-0.03'), (1.3, 'rail5+0.15'), (2.5, 'rail5+2.2')], cam=[(0, 657, 536, 2.6), (2.5, 660, 532, 2.66)], hud=False, beat='low', dashes=[R5, (*OFF5, '@rail5', 16)], trails=[(5, 'b5')], say=[say('@rail5', None, 'Misses.\n*2 inches wide.*', (345, 600), 66)]),
        dict(t='gap', T=[(0, 'rail5+2.2'), (0.45, 'strike-0.05')], cam=(660, 532, 2.66), beat='low', hud=False, say=[(0, None, '<<', 'big', dict(at=(375, 600), size=170))]),
        dict(t='touchnear', T=[(0, 'hit6-1.1'), (0.7, 'hit6-0.02'), (1.5, 'hit6+0.05')], cam=[(0, 297, 771, 7.6), (1.5, 297, 771, 8.2)], hud=False, beat='low', dashes=aims(6) + gap(6, 0.05), marks=[(HIT[6][0], 'white', 0)], labels=[('Touching', (1.478, 0.768), 'sky', -1, None, 76)], say=[say(0, None, 'Same\n*1/4 inch off.*', (330, 1270), 66)]),
        dict(t='touch', T=[(0, 'hit6'), (0.15, 'hit6+0.1'), (1.1, 'pot4'), (2.8, 'pot4+0.5')], cam=[(0, 231, 536, 2.6), (2.8, 228, 532, 2.66)], hud=False, beat='full', jolt='@pot4', dashes=[R4, (*OFF4, '@pot4', 16)], trails=[(4, 'b4')], say=[say('@pot4~+0.22', None, 'Still *drops.*', (715, 600), 72)]),
        dict(t='end', T=[(0, 'rest-0.4'), (0.3, 'rest-0.03'), (3.75, 'rest')], loose=True, cam=[(0, *APP), (3.75, 540, 950, 1.03)], beat='full', rack=(0, 12, 143), dashes=[R5, R4], trails=[(4, 'b4')], ghosts=[('gap', 5, 'b5', 'rail5+0.02')], labels=[('Misses', (1.94, 0.345), 'b5', 0, None, 60), ('Drops', (1.94, 0.80), 'sky', 0, None, 60)],
             say=[say(0, 1.75, 'Touching and lined up?\n*Shoot it.*', END, 54), say(1.75, None, 'Who passes\n*these up?*', END, 88)])],
    line=(12.1, 1180), cover=dict(shot=0, at=0.3, text='Same mistake.\n*One drops.*', xy=(444, 1420), size=88),
    caption='Two straight combos, same mistake on both: a quarter inch off where the cue ball lands.\nTwo inches apart: the 5 gets to the corner two inches wide. Touching: the 4 is half an inch wide, and still drops.\nSend this to the teammate who passes these up.\nRunout: play it on iPhone. Link in bio.\n#pool #billiards #8ball #pooltips #poolleague', comment='Who on your team still passes these up?')
