"""Your last ball hangs behind two of his: the gap is 2 inches, a ball 2 1/4. Through = his 12 first, a foul. Off one rail, the 6 drops."""
from ..film import FULL, TABLE
B = {0: [1.0882, 0.6676], 6: [2.1874, 0.0699], 8: [1.1133, 0.4144], 9: [1.6331, 0.4327], 10: [1.7092, 0.1663], 12: [1.5771, 0.3404], 14: [1.2866, 0.1938], 15: [0.075, 1.0089]}
S = dict(balls=B, power=0.45, tip=[0, 0], rules={'solids': 0}); W0, GAP, SIX, RAIL = (1.0882, 0.6676), (1.6051, 0.38655), (2.1874, 0.0699), (1.367, 1.089)
WAY = [(W0, SIX, 'yellow', 0), (W0, RAIL, 'sky', 0), (RAIL, SIX, 'sky', 0)]
R = dict(takes={'slow': dict(S, aim=-28.537, pre=0.2, pull_s=0.3, dt=8, frameMs=8, post=0.1, max=5), 'thru': dict(S, aim=-28.537, pre=0.1, pull_s=0.3, post=1.6), 'kick': dict(S, aim=56.5, pre=0.5, pull_s=0.4, post=3.0)},
    film=[
        dict(t='slow', T=[(0, 0.03), (1.1, 'strike'), (2.2, 'hit12-0.3'), (3.0, 'hit12-0.1')], loose=True, cam=[(0, 540, 960, 1.0), (3.0, 520, 930, 1.06)], beat='tick', dashes=WAY, rings=[(6, 'yellow', 0, None)], say=[(0, None, 'Through the gap,\nor *go around?*', 'hook', dict(at=(431, 1140), size=84))]),
        dict(t='slow', T=[(0, 'hit12-0.1'), (1.2, 'hit12+0.1'), (3.0, 'hit12+1.9')], cam=[(0, 530, 900, 1.25), (0.5, 548, 660, 2.6), (3.0, 548, 660, 2.6)], hud=False, beat='low', trails=[(0, 'white')], say=[('@hit12', None, 'The 12 *first.*', 'mid', dict(at=(400, 400), size=110))]),
        dict(t='thru', T=[(0, 'rest-0.1'), (1.7, 'rest+0.9')], loose=True, cam=[(0, 540, 960, 1.0), (1.7, 530, 940, 1.03)], beat='low', say=[(0, None, '*Foul.* He gets\nball in hand.', 'mid', dict(at=(431, 1140), size=88))]),
        dict(t='thru', T=[(0, 'rest'), (0.45, 'strike-0.05')], beat='hold', say=[(0, None, '<<', 'big', dict(at=(431, 1140), size=150))]),
        dict(t='kick', T=[(0, 'strike-0.3'), (0.3, 'strike'), (2.2, 'pot6'), (3.2, 'pot6+0.45')], cam=TABLE, beat='full', trails=[(0, 'white'), (6, 'b6')], say=[('@pot6~+0.15', None, '*It drops.*', 'mid', dict(at=(431, 1140), size=120)), (0, '@pot6', 'Off one rail.\n*Around.*', 'mid', dict(at=(431, 1140), size=96))]),
        dict(t='kick', T=[(0, 'pot6+0.45'), (2.2, 'pot6+0.85')], cam=[(0, 548, 640, 2.3), (2.2, 548, 640, 2.6)], hud=False, beat='low', marks=[(GAP, 'yellow', 0.2)], say=[(0, None, 'Gap: *2 inches.*\nBall: *2.25.*', 'mid', dict(at=(450, 480), size=100))]),
        dict(t='kick', T=[(0, 'pot6+0.85'), (2.5, 'rest-0.05')], loose=True, cam=[(0, 540, 960, 1.0), (2.5, 520, 930, 1.05)], beat='full', marks=[(GAP, 'yellow', 0)], say=[(0, None, 'Who always swears\n*it fits?*', 'hook', dict(at=(431, 1190), size=76))])],
    line=(14.0, 1400), cover=dict(shot=0, at=0.6, text='Does\nit fit?', xy=(431, 1140)),
    caption='Your last ball hangs behind two of his.\nThe gap is 2 inches. A ball is 2 and a quarter.\nThrough it is a foul. Around it is one rail.\nWho do you know that always swears it fits?\nRunout: play it on iPhone. Link in bio.\n#pool #billiards #8ball #poolquiz #poolleague', comment='Be honest: did you think it fit?')
