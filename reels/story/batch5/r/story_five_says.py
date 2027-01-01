"""A five dollar bank: a hair off it hangs on the lip, then double the bet and it drops. He wants twenty."""
from ..film import FULL, TABLE
B = {0: [0.7602, 0.7045], 2: [1.97, 0.64], 5: [1.1635, 0.3697], 8: [1.55, 0.85], 10: [1.12, 0.93], 12: [1.8, 0.2], 13: [0.95, 0.17]}
S = dict(balls=B, power=0.5769, tip=[0, 0], mode='pass', settings={'names': ['You', 'Benji']}, rules={'solids': 0})
MISS, TRUE = -37.2444, -37.3644
R = dict(money=True, takes={'miss': dict(S, aim=MISS, pre=0.3, pull_s=0.3, dt=8, frameMs=8, post=1.5, max=27), 'true': dict(S, aim=TRUE, pre=1.4, pull_s=0.5, aims=[[0, -33.5], [1.0, TRUE]], post=3.5), 'drop': dict(S, aim=TRUE, pre=0.2, pull_s=0.3, dt=8, frameMs=8, post=0.1, max=15), 'third': dict(S, aim=-37.3, pre=1.2, pull_s=0.3, dt=8, frameMs=8, aims=[[0, -35], [0.8, -37.3]], post=0.1, max=14)},
    film=[
        dict(t='miss', T=[(0, 'strike-0.1'), (0.5, 'hit5'), (1.1, 'rail5'), (2.5, 'rail5#2-0.5'), (3.9, 'rail5#2+1.6'), (5.0, 'rail5#2+6')], loose=True, cam=[(0, 540, 960, 1.0), (1.5, 540, 960, 1.0), (2.6, 240, 560, 2.35), (5.0, 230, 535, 2.5)], beat='tick', rings=[(5, 'yellow', 0, 1.3), ((2.2652, 1.1476), 'yellow', 0, 1.5)], trails=[(5, 'b5')], say=[(0, 1.95, '$5 says you\n*can\'t bank it.*', 'hook', dict(at=(440, 1300), size=92)), (3.4, None, '*That close.*', 'mid', dict(at=(540, 1070), size=92))]),
        dict(t='miss', T=[(0, 'rest'), (0.5, 'strike-0.05')], beat='hold', say=[(0, None, '<<', 'big', dict(at=(440, 1250), size=150))]),
        dict(t='true', T=[(0, 0.3), (1.2, 1.4), (1.5, 'strike'), (3.0, 'pot5-1.0')], beat='tick', rings=[((2.2652, 1.1476), 'yellow', 0, None)], trails=[(5, 'b5')], say=[(0, None, 'Again. *$10.*', 'hook', dict(at=(440, 1300), size=92))]),
        dict(t='drop', T=[(0, 'pot5-2.0'), (1.2, 'pot5'), (1.7, 'pot5+0.85'), (3.3, 'pot5+2.1')], cam=[(0, 240, 560, 2.35), (3.3, 225, 530, 2.6)], beat='full', trails=[(5, 'b5')], say=[(2.4, None, '*Pay up.*', 'mid', dict(at=(540, 1070), size=120))]),
        dict(t='third', T=[(0, 0.2), (1.1, 1.2), (1.4, 'strike'), (2.5, 'rail5+1.5')], beat='tick', rings=[((2.2652, 1.1476), 'yellow', 0, None)], trails=[(5, 'b5')], say=[(0, None, 'You\'re up five.\nHe wants *$20.*', 'hook', dict(at=(440, 1300), size=92))]),
        dict(t='third', T=[(0, 'pot5-4.6'), (2.6, 'pot5-0.95')], cam=[(0, 260, 590, 2.2), (2.6, 230, 535, 2.5)], beat='full', trails=[(5, 'b5')], say=[(0.1, None, 'In or *out?*', 'mid', dict(at=(540, 930), size=130))])],
    line=(14.8, 1430), cover=dict(shot=0, at=1.2, text='$5 says\n*you can\'t*', xy=(430, 1290)),
    caption='Five bucks says you can\'t bank it.\nThe first one hung on the lip, so you made it ten.\nNow he wants to go again for twenty.\nRunout: play it on iPhone. Link in bio.\n#pool #billiards #8ball #barpool #poolleague', comment='Up five: take it and sit down, or play for twenty?')
