"""Lenny calls a foul on a close hit. Run back slow: the 2 first, his 11 still a quarter inch away (6.4 mm in the engine). Then the 8 in the side."""
UP = {9: [0.35, 0.85], 14: [1.3, 0.97]}; EIGHT = [0.9724, 0.3338]
T0 = dict(balls={0: [1.4625, 0.5185], 2: [0.7934, 0.4587], 8: EIGHT, 11: [0.7896, 0.5231], **UP}, aim=-177.1714, power=0.32, tip=[0, 0])
T1 = dict(balls={0: [0.682, 0.5946], 8: EIGHT, 11: [0.4777, 0.7165], **UP}, aim=-37.4027, power=0.4, tip=[0, 0])
S = dict(mode='pass', settings={'names': ['You', 'Lenny']})
m = lambda x, y: ((1595.6 - y) / 601.03, (779.9 - x) / 601.03)  # app px to metres
# read off the contact frame: the touch point, and a bar at the cue ball's edge and at the 11's edge with the open gap between them
TOUCH, TICKS = (495.4, 1103.7), [(m(477.2, 1103.2), m(464.7, 1095), 'yellow', 2.5, 7), (m(474.8, 1106.8), m(462.3, 1098.6), 'yellow', 2.5, 7), (m(468.9, 1097.7), m(466.5, 1101.3), 'yellow', 2.5, 7)]
R = dict(takes={'hit': dict(S, **T0, rules={'solids': 0}, pre=0.4, pull_s=0.4, dt=8, frameMs=8, post=0.5, max=20), 'slow': dict(S, **T0, rules={'solids': 0}, pre=0.1, pull_s=0.3, dt=2, frameMs=2, post=0.1, max=14.2, hires=3),
                'eight': dict(S, **T1, rules={'solids': 0, 'call': 4}, pre=0.6, pull_s=0.4, dt=16, frameMs=16, post=40, max=18)},
    film=[
        dict(t='hit', T=[(0, 'hit2-0.8'), (0.35, 'hit2'), (1.95, 'hit2+4')], beat='tick', rings=[((0.7915, 0.4909), 'yellow', 0, 0.35), ('P0', 'yellow', 0, None)], say=[(0, None, 'Lenny calls foul.\n*Nobody was watching.*', 'hook', dict(at=(540, 430), size=84))]),
        dict(t='hit', T=[(0, 'hit2+4'), (1.1, 'pot2'), (1.5, 'pot2+0.8'), (2.8, 'rest+0.3')], loose=True, cam=[(0, 560, 1300, 2.0), (1.0, 620, 1380, 2.0), (2.8, 560, 1340, 2.0)], beat='low', rings=[('P0', 'yellow', 0, 1.1)], trails=[(2, 'b2')], say=[('@pot2~+0.2', None, 'Lenny: *"You hit\nmine first."*', 'hook', dict(at=(600, 500), size=84))]),
        dict(t='hit', T=[(0, 'rest'), (1.0, 'strike-0.05')], beat='low', say=[(0, None, '<<', 'big', dict(at=(540, 640), size=170)), (0, None, '*Run it back.*', 'hook', dict(at=(540, 430), size=92))]),
        dict(t='slow', T=[(0, 'hit2-4'), (1.1, 'hit2-0.07'), (4.3, 'hit2-0.06')], cam=[(0, 484, 1066, 4.6), (1.1, 484, 1106, 12), (4.3, 484, 1106, 12.6)], beat='low', dashes=[(m(*TOUCH), m(508.8, 1095.7), 'white', 1.1, 7)] + TICKS, labels=[('\u2022', m(*TOUCH), 'white', 1.1, None, 120), ('TOUCH', m(513.6, 1089.4), 'white', 1.1, None, 62), ('1/4"', m(456, 1091), 'yellow', 2.5, None, 100)], say=[(1.1, 2.5, 'The 2 *first.*', 'hook', dict(at=(540, 380), size=110)), (2.5, None, 'His 11: *a quarter\ninch* away.', 'hook', dict(at=(540, 380), size=88))]),
        dict(t='slow', T=[(0, 'hit2-0.06'), (1.2, 'hit2+2')], cam=[(0, 484, 1106, 12.6), (1.2, 486, 1112, 7)], beat='low', say=[(0, None, '*Good hit.*', 'hook', dict(at=(540, 380), size=110))]),
        dict(t='eight', T=[(0, 'strike-0.6'), (0.9, 'strike'), (1.2, 'hit8'), (2.0, 'pot8'), (2.4, 'pot8+0.6'), (3.4, 'pot8+2')], cam=[(0, 600, 1060, 1.9), (2.0, 640, 1000, 2.1), (3.4, 645, 990, 2.2)], beat='full', rings=[('P4', 'yellow', 0, 2.0)], trails=[(8, 'yellow')], say=[(0, 1.8, 'Still your shot.\n*8 ball, side.*', 'hook', dict(at=(440, 420), size=88)), ('@pot8~+0.2', None, '*Game.*', 'mid', dict(at=(440, 1160), size=130))]),
        dict(t='eight', T=[(0, 'rest+0.37'), (2.8, 'rest+0.48')], loose=True, cam=[(0, 540, 960, 1.0), (2.8, 540, 940, 1.04)], beat='full', say=[(0.1, None, 'This time *everybody\nwas watching.*', 'hook', dict(at=(540, 930), size=88))])],
    line=(15.2, 1200), cover=dict(shot=3, at=1.05, text='Good *hit?*', xy=(540, 1530), size=150),
    caption='Two balls a finger apart, and he calls a bad hit.\nRun it back: yours first, by a quarter inch.\nGet somebody to watch the hit before you shoot.\nRunout: play it on iPhone. Link in bio.\n#pool #billiards #8ball #barpool #poolleague', comment='Do you get someone to watch the hit, or argue after?')
