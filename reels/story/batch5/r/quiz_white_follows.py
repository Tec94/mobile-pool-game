"""Pot or foul: the easy corner drops and the white drops with it; the harder side pocket keeps it on the table."""
from ..film import FULL, TABLE
B = {0: [0.4693, 0.5508], 3: [1.1075, 0.1923], 8: [1.7049, 0.8758], 12: [0.7061, 0.9655]}
A, C = -30.852, -25.456                                                   # A top right (the trap), C the right side (the answer)
L = (335, 765)
R = dict(takes={'ask': dict(balls=B, aim=C, power=0.45, pre=1.6, pull_s=0.4, aims=[[0, A], [0.3, A], [1.2, C]], post=1.0), 'trap': dict(balls=B, aim=A, power=0.45, pre=0.6, pull_s=0.4, post=2.0), 'slow': dict(balls=B, aim=A, power=0.45, pre=0.3, pull_s=0.3, dt=8, frameMs=8, post=0.1, max=9)},
    film=[
        dict(t='slow', T=[(0, 'strike-0.1'), (1.3, 'hit3-0.12'), (3.5, 'hit3-0.1'), (6.3, 'pot0'), (7.2, 'pot0+0.4')], loose=True, cam=[(0, 540, 960, 1.0), (1.3, 540, 960, 1.0), (3.5, 520, 955, 1.05), (4.3, 590, 950, 1.7), (7.2, 600, 930, 1.9)], beat='tick', trails=[(0, 'white'), (3, 'b3')], say=[(0, 3.5, 'Pot or\n*foul?*', 'hook', dict(at=L, size=108)), ('@pot0', None, 'White\n*drops.*', 'mid', dict(at=(300, 620), size=110))]),
        dict(t='trap', T=[(0, 'pot3-0.5'), (1.0, 'pot3+0.3'), (1.4, 'rest+0.5'), (2.6, 'rest+1.7')], beat='low', say=[(0.1, None, 'Red too. Still a *foul.*', 'mid', dict(at=(444, 760), size=62))]),
        dict(t='ask', T=[(0, 0.1), (1.3, 1.3), (1.5, 'strike'), (3.9, 'strike+2.4')], beat='full', trails=[(0, 'white'), (3, 'b3')], say=[(0, 1.6, 'Same red.\n*Side pocket.*', 'mid', dict(at=L, size=84)), ('@pot3', None, 'White\n*stays up.*', 'mid', dict(at=L, size=96))]),
        dict(t='ask', T=[(0, 'rest-0.2'), (2.6, 'rest+0.8')], loose=True, cam=[(0, 540, 960, 1.0), (2.6, 510, 900, 1.07)], beat='full', say=[(0, None, 'Who takes\nthe corner\n*every time?*', 'hook', dict(at=(610, 640), size=62))])],
    line=(14.2, 1440), cover=dict(shot=0, at=1.2, text='Pot or\nfoul?', xy=L),
    caption='The corner is the easy pot. It also costs you the white.\nPlay this red in the side and the white runs up the table and stays on it.\nWhich one do you play?\nRunout: play it on iPhone. Link in bio.\n#pool #billiards #8ball #poolquiz #poolleague', comment='Corner or side: which did you see first?')
