"""Your last ball hangs behind two of his: the gap is 2 inches, a ball 2 1/4. Through = his 12 first, a foul. Off one rail, the 6 drops."""
from ..film import COL, TABLE
B = {0: [1.0882, 0.6676], 6: [2.1874, 0.0699], 8: [1.1133, 0.4144], 9: [1.6331, 0.4327], 10: [1.7092, 0.1663], 12: [1.5771, 0.3404], 14: [1.2866, 0.1938], 15: [0.075, 1.0089]}
S = dict(balls=B, power=0.45, tip=[0, 0], rules={'solids': 0}); W0, SIX, RAIL = (1.0882, 0.6676), (2.1874, 0.0699), (1.367, 1.089)
WAY = [(W0, SIX, 'yellow', 0), (W0, RAIL, 'sky', 0), (RAIL, SIX, 'sky', 0)]
BAR = [((1.6183 + d * -0.5187, 0.4083 + d * -0.855), (1.5919, 0.3648), 'red', 0) for d in (0, 0.006, 0.012)]     # the gap, from skin to skin: 2 inches
A, K = -28.537, 56.5
R = dict(takes={'slow': dict(S, aim=A, pre=1.9, pull_s=0.45, aims=[[0, A], [0.3, A], [0.9, K], [1.35, K], [1.8, A]], dt=8, frameMs=8, post=0.1, max=6.9), 'thru': dict(S, aim=A, pre=0.1, pull_s=0.3, post=1.6), 'kick': dict(S, power=0.58, aim=K, pre=0.5, pull_s=0.4, post=3.0)},
    film=[
        dict(t='slow', T=[(0, 0.0), (2.25, 'strike-0.1'), (2.35, 'strike'), (2.5, 'strike')], beat='tick', dashes=WAY, rings=[(6, 'yellow', -1, None)], say=[(0, None, '*Through the gap,*', 'hook', dict(at=(431, 1110), size=84)), (0, None, '*or go around?*', 'hook', dict(at=(431, 1245), size=84, lit=COL['sky']))]),
        dict(t='slow', T=[(0, 'strike+0.05'), (1.1, 'hit12-0.1')], loose=True, cam=[(0, 540, 960, 1.0), (1.1, 431, 918, 1.25)], beat='tick', trails=[(0, 'yellow')], say=[(0, None, '*Through...*', 'mid', dict(at=(431, 1140), size=96))]),
        dict(t='slow', T=[(0, 'hit12-0.1'), (1.2, 'hit12+0.1'), (3.0, 'hit12+1.9')], cam=[(0, 431, 918, 1.25), (0.5, 548, 660, 2.6), (3.0, 548, 660, 2.6)], hud=False, beat='low', rings=[(12, 'red', '@hit12', None)], trails=[(0, 'yellow')], say=[('@hit12', None, 'Clips *the 12.*\nFoul.', 'mid', dict(at=(400, 360), size=100, lit=COL['red']))]),
        dict(t='thru', T=[(0, 'rest-0.1'), (1.0, 'rest+0.5')], loose=True, cam=[(0, 540, 960, 1.0), (1.0, 530, 940, 1.03)], beat='low', say=[(0, None, '*Ball in hand.*', 'mid', dict(at=(431, 1140), size=88))]),
        dict(t='thru', T=[(0, 'hit12'), (0.45, 'strike-0.05')], cam=TABLE, beat='low', say=[(0, None, '<<', 'big', dict(at=(431, 1140), size=150))]),
        dict(t='slow', T=[(0, 'strike+0.05'), (2.1, 'strike+0.3')], cam=[(0, 548, 640, 2.3), (1.0, 548, 640, 2.6), (2.1, 548, 640, 2.6)], hud=False, beat='low', dashes=BAR, marks=[((1.541, 0.4255), 'white', 0.3)], say=[(0.1, None, 'Gap: *2 inches.*\nBall: *2.25.*', 'mid', dict(at=(400, 400), size=100))]),
        dict(t='kick', T=[(0, 'strike-0.3'), (0.3, 'strike'), (2.2, 'pot6'), (3.2, 'pot6+0.45')], cam=TABLE, beat='full', rack='@pot6~+0.2', trails=[(0, 'sky'), (6, 'b6')], say=[('@pot6~+0.15', None, '*It drops.*', 'mid', dict(at=(431, 1140), size=120)), (0, '@pot6', 'Off one rail.\n*Around.*', 'mid', dict(at=(330, 1300), size=96, lit=COL['sky']))]),
        dict(t='kick', T=[(0, 'pot6+0.45'), (2.5, 'rest-0.05')], loose=True, cam=[(0, 540, 960, 1.0), (2.5, 520, 930, 1.05)], beat='full', rack='0', say=[(0, None, 'Who always swears\n*it fits?*', 'hook', dict(at=(431, 1190), size=76))])],
    line=(13.0, 1400), cover=dict(shot=0, at=0.3, text='Does\nit fit?', xy=(431, 1140)),
    caption='Your last ball hangs behind two of his.\nThe gap is 2 inches. A ball is 2 and a quarter.\nThrough it is a foul. Around it is one rail.\nWho do you know that always swears it fits?\nRunout: play it on iPhone. Link in bio.\n#pool #billiards #8ball #poolquiz #poolleague', comment='Be honest: did you think it fit?')
