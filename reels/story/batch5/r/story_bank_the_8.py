"""The 8 dead straight and the stroke already started, but in this bar the 8 has to bank. It does."""
from ..film import FULL, TABLE
UP = {9: [1.38, 0.17], 11: [0.5, 0.3], 12: [1, 0.16], 14: [1.3, 0.97]}
B = {0: [1.8985, 0.5301], 8: [2.0507, 0.7865], **UP}
S = dict(mode='pass', settings={'names': ['You', 'Benji']}); EASY, BANK = 59.3106, 53.2529
HOOK, AT = 'House rule:\nthe 8 *has to bank.*', dict(at=(450, 1145), size=84)
R = dict(takes={'easy': dict(S, balls=B, aim=EASY, power=0.45, tip=[0, 0], rules={'solids': 0, 'call': 3}, pre=0.1, pull_s=1.3, post=0.1, max=0.2),
                'bank': dict(S, balls=B, aim=BANK, power=0.7, tip=[0, -0.3], rules={'solids': 0, 'call': 1}, pre=1.9, pull_s=0.4, aims=[[0, EASY], [0.3, EASY], [1.3, BANK - 0.4], [1.6, BANK]], dt=8, frameMs=8, post=40, max=29)},
    film=[
        dict(t='easy', T=[(0, 0.1), (1.1, 1.25)], loose=True, cam=[(0, 540, 960, 1.0), (0.2, 540, 960, 1.0), (1.1, 300, 580, 2.2)], beat='tick', rings=[(8, 'yellow', 0, None)], say=[(0, None, HOOK, 'hook', AT)]),
        dict(t='bank', T=[(0, 0.3), (0.85, 1.7), (1.15, 'strike')], cam=[(0, 300, 580, 2.2), (1.15, 300, 575, 2.3)], beat='hold', rings=[(8, 'yellow', 0, None)], say=[(0, 0.9, HOOK, 'hook', AT)]),
        dict(t='bank', T=[(0, 'strike'), (0.2, 'hit8'), (1.1, 'rail8'), (4.2, 'pot8'), (4.7, 'pot8+0.75'), (5.3, 'pot8+1.7'), (6.3, 'rest')], loose=True, cam=[(0, 300, 575, 2.3), (1.2, 290, 570, 2.3), (3.7, 640, 570, 2.3), (5.2, 650, 550, 2.4), (5.9, 540, 960, 1.0)], beat='full', rings=[('P1', 'yellow', 2.4, 4.2)], trails=[(8, 'yellow')], say=[(0.1, 2.6, 'Straight in\n*doesn\'t count.*', 'hook', dict(at=(540, 1330), size=92)), ('@pot8~+0.3', 5.25, '*Banked.*', 'mid', dict(at=(560, 700), size=130))]),
        dict(t='bank', T=[(0, 'rest'), (0.4, 'rest+0.35'), (3.0, 'rest+0.9')], loose=True, cam=[(0, 540, 960, 1.0), (3.0, 540, 930, 1.08)], beat='full', say=[(0.3, None, 'Whose bar has\n*this rule?*', 'hook', dict(at=(540, 930), size=92))])],
    line=(9.4, 1200), cover=dict(shot=0, at=0.1, text='The 8 has\n*to bank?*', xy=(440, 1148), size=90),
    caption='You had a straight-in 8 to win.\nThen he told you about the house rule.\nIn this bar the 8 has to bank.\nRunout: play it on iPhone. Link in bio.\n#pool #billiards #8ball #barpool #poolleague', comment='Is "bank the 8" a rule where you play?')
