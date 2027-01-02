"""Two corners for the last stripe: the easier one sends the cue ball into the hanging 8 (loss), the other one leaves it alone and the 8 wins."""
P = {1: [0.6, 0.1], 3: [0.14, 0.25], 6: [0.13, 0.85]}; TEN = (0.6597, 0.4204)
B = {0: [0.3916, 0.431], 8: [1.1583, 1.1241], 10: list(TEN), **P}
S = dict(rules={'solids': 1}, power=0.48, balls=B); A, C = 1.5, -9.3        # A top right (the trap), C top left (the answer)
A_, B_ = ('A', 1, [(0, 0.6), (1.5, 2.25)], (-118, 4)), ('B', 3, [(0.6, 1.5)], (122, 4))
R = dict(takes={'a': dict(S, aim=A, pre=1.9, pull_s=0.45, aims=[[0, A], [0.3, A], [0.9, C], [1.35, C], [1.8, A]], dt=16, frameMs=16, post=3.0, max=16), 'b': dict(S, aim=C, pre=0.5, pull_s=0.4, post=0.5),
                'k': dict(balls={0: [1.6555, 0.824], 8: B[8], **P}, aim=149.14, power=0.3, tip=[0, -0.3], rules={'solids': 1, 'call': 'x'}, pre=0.5, pull_s=0.4, post=1.0)},
    film=[
        dict(t='a', T=[(0, 0.0), (2.25, 'strike-0.1'), (2.35, 'strike'), (2.7, 'strike')], beat='tick', dashes=[(TEN, (2.17, 0.04), 'white'), (TEN, (2.17, 1.08), 'white')], rings=[(8, 'yellow', -1, 0.5), (8, 'yellow', 0.5, 1.0), (8, 'yellow', 1.0, None)], chips=[A_, B_],
             say=[(0, 2.2, 'One of these\nsinks the 8 *early.*', 'hook', dict(at=(431, 440), size=70)), (2.2, None, 'Same speed.\nNo spin.', 'mid', dict(at=(466, 430), size=72))]),
        dict(t='a', T=[(0, 'strike+0.05'), (1.3, 'pot10'), (3.5, 'pot8'), (4.2, 'pot8+0.7'), (4.9, 'pot8+0.7')], loose=True, cam=[(0, 540, 960, 1.0), (2.4, 530, 950, 1.05), (3.1, 290, 905, 2.0), (4.9, 285, 905, 2.1)], beat='tick', trails=[(0, 'white'), (10, 'b2')], rings=[(8, 'yellow', -1, '@pot10')], chips=[('A', 1, [(0, None)], (-118, 4))],
             say=[('@pot10~+0.2', 2.9, 'The 10 is *in...*', 'mid', dict(at=(330, 560), size=70)), ('@pot8~+0.2', None, 'So is\n*the 8.*', 'mid', dict(at=(680, 560), size=120))]),
        dict(t='a', T=[(0, 'end-0.5'), (1.2, 'end')], loose=True, cam=[(0, 540, 330, 1.0), (1.2, 540, 340, 1.04)], beat='low', say=[(0, None, 'You *lose.*', 'mid', dict(at=(540, 480), size=140))]),
        dict(t='a', T=[(0, 'rest'), (0.4, 'strike-0.05')], beat='low', say=[(0, None, '<<', 'big', dict(at=(430, 420), size=150))]),
        dict(t='b', T=[(0, 'strike-0.5'), (0.5, 'strike'), (0.85, 'strike'), (2.1, 'pot10'), (4.3, 'rest')], beat='low', rack='@pot10~+0.2', trails=[(0, 'white'), (10, 'b2')], rings=[(8, 'yellow', -1, None)], chips=[('B', 3, [(0, None)], (122, 4))],
             say=[(0, 1.9, 'Same speed.\n*Other corner.*', 'mid', dict(at=(505, 430), size=72)), ('@pot10~+0.2', None, 'The 8 *stays.*', 'mid', dict(at=(505, 430), size=84))]),
        dict(t='k', T=[(0, 'strike-0.4'), (0.4, 'strike'), (0.65, 'strike'), (1.4, 'pot8'), (4.7, 'rest-0.05')], loose=True, cam=[(0, 540, 960, 1.0), (0.5, 540, 960, 1.0), (1.4, 345, 900, 1.6), (4.7, 340, 965, 1.66)], beat='full', jolt='@pot8', rings=[(8, 'yellow', -1, 1.2)], trails=[(0, 'white')],
             say=[(0, '@pot8', '*Now* the 8.', 'mid', dict(at=(620, 620), size=84)), ('@pot8~+0.3', '@pot8~+1.5', 'You *win.*', 'mid', dict(at=(660, 560), size=150)), ('@pot8~+1.55', None, 'Who always loses\n*on the 8?*', 'hook', dict(at=(640, 540), size=70))])],
    line=(16.0, 1400), cover=dict(shot=0, at=0.3, text="Don't touch\nthe 8", xy=(430, 440), size=80),
    caption='The 8 is hanging. You have one ball left.\nTwo pockets make it. One of them loses the game.\nWhich one?\nRunout: play it on iPhone. Link in bio.\n#pool #billiards #8ball #poolquiz #poolleague', comment='Ever lost a game this way?')
