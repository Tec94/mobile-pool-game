"""One ball from winning, the 8 dead straight, and a house rule nobody mentioned: the 8 has to bank. It does."""
from ..film import FULL, TABLE
UP = {9: [1.38, 0.17], 11: [0.5, 0.3], 12: [1, 0.16], 14: [1.3, 0.97]}
A = {0: [1.3553, 0.4548], 3: [1.7228, 0.3199], 8: [2.0507, 0.7865], **UP}; B = {0: [1.8985, 0.5301], 8: [2.0507, 0.7865], **UP}
S = dict(mode='pass', settings={'names': ['You', 'Benji']}); EASY, BANK = 59.3106, 53.2529
R = dict(takes={'last': dict(S, balls=A, aim=-18.0188, power=0.4369, tip=[0, 0.2], rules={'solids': 0}, pre=0.3, pull_s=0.3, post=0.8),
                'easy': dict(S, balls=B, aim=EASY, power=0.3, tip=[0, 0], rules={'solids': 0, 'call': 3}, pre=2.6, pull_s=0.3, aims=[[0, 62], [0.7, EASY - 0.8], [1.2, EASY], [2.6, EASY]], post=0.1, max=0.3),
                'bank': dict(S, balls=B, aim=BANK, power=0.7, tip=[0, -0.3], rules={'solids': 0, 'call': 1}, pre=1.9, pull_s=0.4, aims=[[0, EASY], [0.3, EASY], [1.3, BANK - 0.4], [1.6, BANK]], dt=8, frameMs=8, post=40, max=29)},
    film=[
        dict(t='last', T=[(0, 'strike-0.1'), (0.35, 'hit3'), (1.1, 'pot3'), (2.3, 'rest-0.5'), (2.8, 'rest')], beat='tick', rings=[(8, 'yellow', 0, None)], trails=[(3, 'b3')], say=[(0, None, 'House rule:\nthe 8 *has to bank.*', 'hook', dict(at=(440, 1145), size=84))]),
        dict(t='easy', T=[(0, 0.5), (1.5, 1.9)], cam=[(0, 300, 580, 2.2), (1.5, 290, 560, 2.35)], beat='low', say=[(0, None, 'It\'s straight in\n*to win.*', 'hook', dict(at=(540, 1230), size=92))]),
        dict(t='bank', T=[(0, 0.2), (1.6, 1.8)], beat='low', rings=[((2.2652, -0.03), 'yellow', 0.6, None)], say=[(0, None, 'Benji: "Not here.\n*Bank it."*', 'hook', dict(at=(440, 1145), size=84))]),
        dict(t='bank', T=[(0, 'strike-0.4'), (0.4, 'strike'), (1.2, 'rail8'), (3.7, 'pot8'), (4.2, 'pot8+0.75'), (5.0, 'pot8+1.7'), (6.1, 'rest')], loose=True, cam=[(0, 540, 960, 1.0), (1.2, 540, 960, 1.0), (3.2, 640, 570, 2.3), (4.9, 650, 550, 2.4), (5.6, 540, 960, 1.0)], beat='full', rings=[((2.2652, -0.03), 'yellow', 0, 1.2)], trails=[(8, 'yellow')], say=[('@pot8~+0.4', 4.95, '*Banked.*', 'mid', dict(at=(560, 700), size=130))]),
        dict(t='bank', T=[(0, 'rest'), (0.4, 'rest+0.35'), (3.0, 'rest+0.9')], loose=True, cam=[(0, 540, 960, 1.0), (3.0, 540, 930, 1.08)], beat='full', say=[(0.3, None, 'Whose bar has\n*this rule?*', 'hook', dict(at=(540, 930), size=92))])],
    line=(12.9, 1200), cover=dict(shot=0, at=1.2, text='The 8 has\n*to bank?*', xy=(440, 1148), size=90),
    caption='You had a straight-in 8 to win.\nThen he told you about the house rule.\nIn this bar the 8 has to bank.\nRunout: play it on iPhone. Link in bio.\n#pool #billiards #8ball #barpool #poolleague', comment='Is "bank the 8" a rule where you play?')
