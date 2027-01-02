"""Duck first and the cue ball is left with no pocket for the 2; the 2 first, the duck is still there, and the 8 follows."""
from ..film import COL, TABLE
P = {8: [1.25, 0.2], 12: [0.75, 0.12], 15: [0.55, 0.85]}
B = {0: [1.1379, 0.9842], 2: [1.9369, 0.0775], 5: [2.2063, 1.1026], **P}
S = dict(rules={'solids': 0})
W0, TWO, GH = (1.1379, 0.9842), (1.9369, 0.0775), (1.8815, 0.0919)                                # GH: where the cue ball must touch the 2 for the top right corner
ROUTE = [(W0, (2.19, 1.10), 'yellow'), (W0, TWO, 'sky'), (TWO, (2.2, 0.01), 'sky')]; NAME = [('Hanger', (2.13, 0.83), 'yellow'), ('The 2', (2.0, 0.27), 'sky')]
R = dict(takes={'a': dict(S, balls=B, aim=6.324, power=0.35, pre=1.9, pull_s=0.45, aims=[[0, 6.324], [0.3, 6.324], [0.9, -50.392], [1.35, -50.392], [1.8, 6.324]], dt=16, frameMs=16, post=0.2, max=11),
                'a2': dict(S, balls={0: [2.003, 0.9549], 2: B[2], **P}, aim=-97.8, power=0.4, pre=0.9, pull_s=0.4, aims=[[0, -92.5], [0.8, -97.8]], post=1.6),
                'b': dict(S, balls=B, aim=-50.392, power=0.3, pre=0.5, pull_s=0.3, post=0.3),
                'b2': dict(S, balls={0: [1.96, 0.4593], 5: B[5], **P}, aim=66.05, power=0.35, pre=0.5, pull_s=0.3, post=0.3),
                'b3': dict(balls={0: [1.5815, 0.8673], **P}, aim=-116.2, power=0.35, tip=[0, -0.3], rules={'solids': 0, 'call': 4}, pre=0.5, pull_s=0.4, post=3.0)},
    film=[
        dict(t='a', T=[(0, 0.0), (2.25, 'strike-0.1'), (2.35, 'strike'), (2.5, 'strike')], beat='tick', dashes=ROUTE, labels=[(*n, 0, None, 56) for n in NAME], say=[(0, None, '*Hanger* first,\nor the 2?\nMedium. No spin.', 'hook', dict(at=(470, 690), size=62))]),
        dict(t='a', T=[(0, 'strike+0.05'), (0.9, 'pot5'), (2.0, 'rest'), (2.6, 'rest+0.1')], beat='low', rack='@pot5~+0.2', trails=[(0, 'white')], say=[('@pot5', None, 'Hanger gone.\n*Cue ball runs on.*', 'mid', dict(at=(380, 1060), size=68))]),
        dict(t='a2', T=[(0, 'strike+0.034'), (1.6, 'strike+0.034')], cam=[(0, *TABLE), (1.6, 431, 880, 1.25)], beat='low', dashes=[((2.003, 0.9549), GH, 'white', 0.2), (TWO, (2.2, 0.01), 'sky', 0.2)], marks=[(GH, 'white', 0.2)], say=[(0, None, 'Too thin.\n*83 degrees.*', 'mid', dict(at=(470, 700), size=84))]),
        dict(t='a2', T=[(0, 'strike+0.05'), (0.9, 'hit2+0.7'), (2.0, 'rest-0.03')], cam=[(0, *TABLE), (0.5, 554, 698, 1.75), (2.0, 554, 698, 1.78)], beat='low', trails=[(0, 'white'), (2, 'b2')], say=[(0.7, None, 'Miss.\n*His turn.*', 'mid', dict(at=(330, 1260), size=96))]),
        dict(t='a2', T=[(0, 'rest-0.03'), (0.3, 'strike-0.05')], beat='low', say=[(0, None, '<<', 'big', dict(at=(470, 1390), size=150))]),
        dict(t='a', T=[(0, 'rest'), (0.3, 'strike-0.05')], beat='low', say=[(0, None, '<<', 'big', dict(at=(470, 1390), size=150))]),
        dict(t='b', T=[(0, 'strike-0.4'), (0.4, 'strike'), (1.4, 'pot2'), (2.2, 'rest')], beat='low', rack='@pot2~+0.2', trails=[(0, 'white'), (2, 'b2')], say=[(0, None, 'Again.\n*The 2 first.*', 'mid', dict(at=(545, 1425), size=76))]),
        dict(t='b2', T=[(0, 'strike-0.4'), (0.4, 'strike'), (1.0, 'pot5'), (1.9, 'rest')], beat='low', rack='@pot5~+0.2', trails=[(0, 'white'), (5, 'b5')], rings=[(5, 'yellow', -1, 0.8)], say=[(0, None, 'Now\n*the hanger.*', 'mid', dict(at=(470, 1000), size=84))]),
        dict(t='b3', T=[(0, 'strike-0.4'), (0.4, 'strike'), (1.3, 'pot8'), (4.4, 'rest-0.05')], loose=True, cam=[(0, 540, 960, 1.0), (0.4, 540, 960, 1.0), (1.3, 520, 840, 1.6), (4.4, 520, 835, 1.68)], beat='full', jolt='@pot8', rings=[(8, 'yellow', -1, 1.0)], trails=[(0, 'white'), (8, 'yellow')], say=[(0, '@pot8', 'Then *the 8.*', 'mid', dict(at=(470, 1000), size=84)), ('@pot8~+0.2', '@pot8~+1.3', '8 ball.\n*Game.*', 'mid', dict(at=(440, 520), size=130)), ('@pot8~+1.35', None, 'Who shoots the\neasy one *first?*', 'hook', dict(at=(440, 560), size=70))])],
    line=(14.6, 1400), cover=dict(shot=0, at=0.3, text='Hanger\nfirst?', xy=(470, 660), size=100),
    caption='Two balls left before the 8. One is hanging.\nWhich do you shoot first?\nRoll it in and the cue ball runs on to the corner. Stop it dead and the 2 is still too thin.\nRunout: play it on iPhone. Link in bio.\n#pool #billiards #8ball #poolquiz #poolleague', comment='Hanger first or hanger last?')
