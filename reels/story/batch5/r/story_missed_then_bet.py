"""He rattles a hanger, then bets twenty. You miss one, and he makes a long cut, the hanger, and banks the 8 cross side."""
from ..film import FULL, TABLE
UP = {1: [1.45, 0.12], 4: [0.2, 0.75], 6: [0.85, 0.12]}
T0 = dict(balls={0: [1.8001, 0.6341], 2: [0.6787, 0.9805], 8: [1.6308, 0.6358], 9: [2.0705, 0.1982], 10: [0.934, 0.9165], **UP}, aim=-60.5174, power=0.85, tip=[0, 0])
T1 = dict(balls={0: [1.1766, 1.0421], 2: [0.6787, 0.9805], 8: [1.6308, 0.6358], 9: [2.1764, 0.0575], 10: [0.934, 0.9165], **UP}, aim=-169.5821, power=0.45, tip=[0, 0])
T2 = dict(balls={0: [0.3821, 0.1611], 2: [0.4781, 0.856], 8: [1.6308, 0.6358], 9: [2.1764, 0.0575], 10: [0.934, 0.9165], **UP}, aim=56.4893, power=0.55, tip=[0, 0])
T3 = dict(balls={0: [1.1116, 0.4391], 2: [0.4781, 0.856], 8: [1.6308, 0.6358], 9: [2.1764, 0.0575], **UP}, aim=-18.4412, power=0.55, tip=[0, -0.25])
T4 = dict(balls={0: [1.7829, 0.2771], 2: [0.4781, 0.856], 8: [1.6308, 0.6358], **UP}, aim=114.1724, power=0.72, tip=[0, 0])
S = dict(mode='pass', settings={'names': ['You', 'Benji']}); HE = {'turn': 1, 'solids': 0}
R = dict(money=True, takes={'his': dict(S, **T0, rules=HE, pre=0.2, pull_s=0.3, dt=16, post=0.5), 'you': dict(S, **T1, rules={'solids': 0}, pre=0.4, pull_s=0.3, post=0.8),
                'cut': dict(S, **T2, rules=HE, pre=0.7, pull_s=0.4, post=0.3), 'tap': dict(S, **T3, rules=HE, pre=0.3, pull_s=0.3, post=0.3),
                'bank': dict(S, **T4, rules={**HE, 'call': 4}, pre=1.0, pull_s=0.5, dt=8, frameMs=8, aims=[[0, 117], [0.7, 114.1724]], post=40, max=20.5)},
    film=[
        dict(t='his', T=[(0, 'strike-0.1'), (0.25, 'hit9'), (0.9, 'rail9+0.2'), (3.2, 'rest-1.5'), (4.3, 'rest')], loose=True, cam=[(0, 540, 960, 1.0), (2.4, 540, 960, 1.0), (3.3, 640, 570, 2.3), (4.3, 650, 550, 2.4)], beat='tick', rings=[(9, 'yellow', 0, 1.0)], trails=[(9, 'b9')], say=[(0, 2.5, 'He bets *$20* after\nthis. *You in?*', 'hook', dict(at=(625, 1270), size=84)), (3.1, None, 'Left it *hanging.*', 'mid', dict(at=(470, 880), size=84))]),
        dict(t='you', T=[(0, 'strike-0.1'), (0.3, 'hit2'), (1.6, 'hit2+1.4'), (2.7, 'hit2+2.6')], beat='low', trails=[(2, 'b2')], say=[(0, 1.7, 'You said *sure.*', 'mid', dict(at=(470, 440), size=84)), (1.7, None, 'Then you *missed.*', 'mid', dict(at=(470, 440), size=84))]),
        dict(t='cut', T=[(0, 'strike-0.4'), (0.4, 'strike'), (0.9, 'hit10'), (2.6, 'pot10'), (3.0, 'pot10+0.4')], beat='low', trails=[(10, 'b10')], say=[(0, None, 'Then his stroke\n*changed.*', 'hook', dict(at=(500, 440), size=76))]),
        dict(t='tap', T=[(0, 'strike-0.2'), (1.1, 'pot9'), (1.5, 'pot9+0.35'), (2.5, 'pot9+1.2')], loose=True, cam=[(0, 540, 960, 1.0), (0.2, 540, 960, 1.0), (1.1, 640, 570, 2.3), (2.5, 650, 550, 2.4)], beat='low', rings=[(9, 'yellow', 0, 1.0)], say=[('@pot9~+0.4', None, 'No more *rattles.*', 'mid', dict(at=(470, 880), size=84))]),
        dict(t='bank', T=[(0, 0.3), (1.0, 1.3), (1.3, 'strike'), (1.9, 'rail8'), (3.9, 'pot8'), (4.6, 'pot8+0.7'), (6.0, 'rest')], beat='full', rings=[((1.1176, -0.065), 'yellow', 0, 1.3)], trails=[(8, 'yellow')], say=[(0, 2.2, '8 ball. *Cross side.*', 'mid', dict(at=(440, 380), size=76)), ('@pot8~+0.7', None, 'There goes *$20.*', 'mid', dict(at=(440, 380), size=90))]),
        dict(t='bank', T=[(0, 'rest'), (0.4, 'rest+0.35'), (3.0, 'rest+0.9')], loose=True, cam=[(0, 540, 960, 1.0), (3.0, 540, 930, 1.08)], beat='full', say=[(0.3, None, 'Who still bets\n*this guy?*', 'hook', dict(at=(540, 930), size=92))])],
    line=(19.4, 1200), cover=dict(shot=0, at=1.2, text='Then he\n*bet $20*', xy=(437, 850), size=106),
    caption='He missed one a foot from the pocket.\nThen he put twenty on the rack.\nYou know how this ends.\nRunout: play it on iPhone. Link in bio.\n#pool #billiards #8ball #barpool #poolleague', comment='Pay up and leave, or play him again?')
