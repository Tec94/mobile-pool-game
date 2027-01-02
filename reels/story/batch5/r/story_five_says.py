"""A five dollar bank: a hair off it misses, then double or nothing and it drops. Even, then the long bank for twenty rattles out too."""
from ..film import FULL, TABLE
B = {0: [0.7602, 0.7045], 2: [1.97, 0.64], 5: [1.1635, 0.3697], 8: [1.55, 0.85], 10: [1.12, 0.93], 12: [1.8, 0.2], 13: [0.95, 0.17]}
S = dict(balls=B, power=0.5769, tip=[0, 0], mode='pass', settings={'names': ['You', 'Benji']}, rules={'solids': 0})
MISS, TRUE, TWENTY = -37.08, -37.3644, 28.68
DOUBLE, LONG = ('Double\n*or nothing.*', 'hook', dict(at=(755, 1415), size=80)), ('Long bank.\n*$20.*', 'hook', dict(at=(600, 1330), size=92))
R = dict(money=True, takes={'miss': dict(S, aim=MISS, pre=0.3, pull_s=0.3, dt=8, frameMs=8, post=1.5, max=27), 'true': dict(S, aim=TRUE, pre=1.4, pull_s=0.5, aims=[[0, -33.5], [1.0, TRUE]], post=3.5), 'drop': dict(S, aim=TRUE, pre=0.2, pull_s=0.3, dt=8, frameMs=8, post=0.1, max=15),
                'twenty': dict(S, balls={0: [1.7148, 0.5234], **{i: p for i, p in B.items() if i not in (0, 5)}}, aim=TWENTY, power=0.6, tip=[0, 0.3], pre=1.2, pull_s=0.3, dt=16, frameMs=16, aims=[[0, 24], [0.8, TWENTY]], post=0.5, max=14)},
    film=[
        dict(t='miss', T=[(0, 'strike-0.1'), (0.25, 'strike'), (0.55, 'hit5'), (1.0, 'rail5'), (1.9, 'rail5#2-0.5'), (2.6, 'rail5#2+1.6'), (3.6, 'rail5#2+6')], loose=True, cam=[(0, 540, 960, 1.0), (1.0, 540, 960, 1.0), (1.9, 240, 568, 2.35), (3.6, 230, 560, 2.5)], beat='tick', rings=[(5, 'yellow', 0, 1.0), ('P3', 'yellow', 0, 1.2)], trails=[(5, 'b5')], say=[(0, 1.6, '$5 says you\n*can\'t bank it.*', 'hook', dict(at=(440, 1300), size=92)), (2.35, None, '*Missed.*', 'mid', dict(at=(540, 1020), size=110))]),
        dict(t='miss', T=[(0, 'rest'), (0.5, 'strike-0.05')], beat='hold', say=[(0, None, '<<', 'big', dict(at=(300, 1330), size=150)), (0, None, *DOUBLE)]),
        dict(t='true', T=[(0, 0.9), (0.4, 1.4), (0.6, 'strike'), (1.9, 'pot5-0.9')], cam=[(0, 440, 815, 1.45), (1.9, 400, 800, 1.5)], beat='tick', rings=[('P3', 'yellow', 0, None)], trails=[(5, 'b5')], say=[(0, None, *DOUBLE)]),
        dict(t='drop', T=[(0, 'pot5-1.3'), (0.8, 'pot5'), (1.2, 'pot5+0.85'), (2.4, 'pot5+2.1')], cam=[(0, 240, 560, 2.35), (2.4, 225, 530, 2.6)], beat='full', trails=[(5, 'b5')], say=[('@pot5~+0.3', None, 'You\'re *even.*', 'mid', dict(at=(540, 1000), size=110))]),
        dict(t='twenty', T=[(0, 0.1), (0.5, 0.5)], beat='tick', rings=[(2, 'yellow', 0, None), ('P2', 'yellow', 0, None)], say=[(0, None, *LONG)]),
        dict(t='twenty', T=[(0, 0.5), (0.4, 1.2), (0.6, 'strike'), (1.5, 'rail2+0.6')], cam=[(0, 430, 590, 2.1), (1.5, 400, 600, 2.1)], beat='tick', rings=[(2, 'yellow', 0, 0.6)], trails=[(2, 'b2')], say=[(0, None, *LONG)]),
        dict(t='twenty', T=[(0, 'rail2+0.6'), (1.8, 'rail2#2'), (2.4, 'rail2#2+1'), (5.2, 'rest-0.05')], loose=True, cam=dict(ball=2, z=[(0, 2.1), (5.2, 2.35)], box=(250, 590, 640, 1480)), beat='full', rings=[('P2', 'yellow', 0, None)], trails=[(2, 'b2')], say=[(0.1, 1.6, 'In or *out?*', 'mid', dict(at=(690, 1340), size=120)), (2.25, 3.6, '*Down 20.*', 'hook', dict(at=(600, 560), size=120)), (3.6, None, 'Who can\'t quit\n*while even?*', 'hook', dict(at=(560, 560), size=88))])],
    line=(13.6, 860), cover=dict(shot=0, at=1.2, text='$5 says\n*you can\'t*', xy=(430, 1290)),
    caption='Five bucks says you can\'t bank it.\nThe first one missed, so you went double or nothing.\nYou were even, and you still said yes to twenty.\nRunout: play it on iPhone. Link in bio.\n#pool #billiards #8ball #barpool #poolleague', comment='Even again: sit down, or play for twenty?')
