"""He rattles the 8 and offers his hand. You need four: two stripes, one past his hanging 8 by a hair, then his 8."""
from ..film import FULL, TABLE
E8 = [2.1577, 0.0371]
T0 = dict(balls={0: [0.9224, 0.307], 8: [1.6205, 0.2129], 11: [1.5152, 0.4931], 13: [1.8613, 0.7878], 14: [2.077, 0.2048]}, aim=-6.5443, power=0.5817, tip=[0, 0])
T1 = dict(balls={0: [1.7583, 0.7081], 8: E8, 11: [1.5152, 0.4931], 13: [1.8613, 0.7878], 14: [2.077, 0.2048]}, aim=-141.2567, power=0.4357, tip=[0, -0.2])
T2 = dict(balls={0: [1.2602, 0.6538], 8: E8, 13: [1.8613, 0.7878], 14: [2.077, 0.2048]}, aim=9.753, power=0.3055, tip=[0, 0])
T3 = dict(balls={0: [1.9524, 0.4245], 8: E8, 14: [2.077, 0.2048]}, aim=-65.0965, power=0.3, tip=[0, -0.2])
T4 = dict(balls={0: [1.9851, 0.0919], 8: E8}, aim=-15.1145, power=0.36, tip=[0, -0.4])
S = dict(mode='pass', settings={'names': ['You', 'Benji']}); ME = {'solids': 1}
R = dict(takes={'his': dict(S, **T0, rules={'turn': 1, 'solids': 1, 'call': 1}, pre=0.2, pull_s=0.3, dt=8, frameMs=8, post=1.5, max=25),
                'a': dict(S, **T1, rules=ME, pre=0.4, pull_s=0.3, post=0.3), 'b': dict(S, **T2, rules=ME, pre=0.3, pull_s=0.3, post=0.3),
                'c': dict(S, **T3, rules=ME, pre=3.0, pull_s=0.5, dt=8, frameMs=8, aims=[[0, -61], [1.2, -65.6], [1.8, -65.0965]], post=0.1, max=8),
                'd': dict(S, **T4, rules={'solids': 1, 'call': 1}, pre=0.5, pull_s=0.4, dt=8, frameMs=8, post=40, max=14)},
    film=[
        dict(t='his', T=[(0, 'strike-0.1'), (0.25, 'strike'), (0.55, 'hit8'), (1.25, 'rail8'), (2.4, 'rail8#4'), (3.3, 'rail8+4.3')], loose=True, cam=[(0, 540, 960, 1.0), (0.35, 540, 960, 1.0), (1.1, 640, 560, 2.4), (3.3, 655, 525, 2.6)], beat='tick', rings=[(8, 'yellow', 0, 1.1)], trails=[(8, 'yellow')], say=[(0, 1.75, 'He was already\n*shaking hands.*', 'hook', dict(at=(600, 1230), size=92)), (1.75, None, 'It *didn\'t drop.*', 'hook', dict(at=(600, 1230), size=92))]),
        dict(t='a', T=[(0, 'strike-0.1'), (0.1, 'strike'), (1.1, 'pot11'), (1.7, 'pot11+0.5')], cam=[(0, 540, 780, 1.7), (1.7, 570, 800, 1.8)], beat='low', trails=[(11, 'b11')], count=dict(at=(300, 1340), name='TO GO', size=210, keys=[(0, '4'), ('@pot11~', '3')]), say=[(0, None, 'You need *four.*', 'mid', dict(at=(600, 400), size=84))]),
        dict(t='b', T=[(0, 'strike-0.1'), (0.1, 'strike'), (1.4, 'pot13'), (2.0, 'pot13+0.5')], cam=[(0, 320, 700, 1.75), (2.0, 300, 650, 1.9)], beat='low', trails=[(13, 'b13')], count=dict(at=(300, 1340), name='TO GO', size=210, keys=[(0, '3'), ('@pot13~', '2')])),
        dict(t='c', T=[(0, 1.1), (1.1, 2.3)], cam=[(0, 600, 650, 1.9), (1.1, 640, 560, 2.4)], beat='hold', rings=[(8, 'yellow', 0, None)], count=dict(at=(300, 1340), name='TO GO', size=210, keys=[(0, '2')]), say=[(0, None, '*Past* the 8.', 'hook', dict(at=(710, 1180), size=96))]),
        dict(t='c', T=[(0, 'strike-0.3'), (0.3, 'strike'), (0.9, 'hit14'), (2.7, 'pot14'), (3.2, 'pot14+0.7'), (4.4, 'pot14+1.5')], cam=[(0, 640, 560, 2.4), (0.9, 690, 440, 3.5), (2.0, 720, 364, 4.6), (4.4, 720, 362, 4.7)], beat='full', trails=[(14, 'b14')], count=dict(at=(190, 480), name='TO GO', size=150, keys=[(0, '2'), ('@pot14~', '1')]), say=[(0, 2.1, 'Knock the 8 in,\n*you lose.*', 'hook', dict(at=(540, 1360), size=96)), ('@pot14~+0.4', None, '*Never touched it.*', 'mid', dict(at=(540, 1400), size=100))]),
        dict(t='d', T=[(0, 'strike-0.3'), (0.3, 'strike'), (1.0, 'pot8'), (1.5, 'pot8+0.8'), (2.6, 'rest-0.1')], cam=(640, 560, 2.4), beat='full', count=dict(at=(190, 480), name='TO GO', size=150, keys=[(0, '1'), ('@pot8~', '0')]), say=[(0, 1.3, 'Last one:\n*the 8.*', 'hook', dict(at=(540, 1180), size=96)), (1.3, None, '*Game.*', 'mid', dict(at=(540, 1180), size=130))]),
        dict(t='d', T=[(0, 'rest+0.5'), (2.7, 'rest+0.9')], loose=True, cam=[(0, 540, 960, 1.0), (2.7, 540, 930, 1.08)], beat='full', say=[(0.1, None, '*Now* we\nshake hands.', 'hook', dict(at=(540, 930), size=92))])],
    line=(15.7, 1200), cover=dict(shot=0, at=3.0, text='You need\n*four*', xy=(540, 1050), size=150),
    caption='He rattled the 8 and stuck his hand out.\nYou still needed four, and one had to go past the 8.\nNobody shakes hands that early.\nRunout: play it on iPhone. Link in bio.\n#pool #billiards #8ball #barpool #poolleague', comment='Shake hands early, or wait for the 8?')
