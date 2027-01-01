"""Two corners for the last stripe: the easier one sends the cue ball into the hanging 8 (loss), the thinner one leaves it alone and the 8 wins."""
P = {1: [0.6, 0.1], 3: [0.14, 0.25], 6: [0.13, 0.85]}
B = {0: [0.543, 0.6979], 8: [1.1583, 1.1241], 10: [0.8039, 0.6417], **P}
S = dict(rules={'solids': 1})
TL, TR = (2.269, 1.15), (2.269, -0.03)
A_, B_ = ('A', 1, [], (-118, 4)), ('B', 3, [], (122, 4))
R = dict(takes={'a': dict(S, balls=B, aim=-8.547, power=0.55, pre=0.5, pull_s=0.5, dt=16, frameMs=16, post=3.0, max=14), 'b': dict(S, balls=B, aim=-19.954, power=0.55, pre=0.5, pull_s=0.4, post=0.5),
                'k': dict(balls={0: [1.8386, 0.9877], 8: B[8], **P}, aim=171.94, power=0.3, tip=[0, -0.3], rules={'solids': 1, 'call': 5}, pre=0.5, pull_s=0.4, post=1.0)},
    film=[
        dict(t='a', T=[(0, 0.0), (1.15, 'strike'), (2.8, 'pot10'), (5.0, 'pot8'), (6.5, 'pot8+1.6')], loose=True, cam=[(0, 540, 960, 1.0), (1.15, 535, 955, 1.03), (2.5, 530, 950, 1.05), (3.5, 290, 905, 2.0), (6.5, 285, 905, 2.1)], beat='tick', trails=[(0, 'white'), (10, 'b2')],
             rings=[(8, 'yellow', -1, 2.6), (TL, 'yellow', -1, 1.6), (TR, 'yellow', -1, 1.6)], chips=[('A', 1, [('@pot10', None)], (-118, 4)), B_],
             say=[(0, 2.6, 'One of these\nsinks the 8 *early.*', 'hook', dict(at=(430, 420), size=54)), (0, 2.1, 'Same speed, no spin', 'small', dict(at=(430, 545), size=42)), ('@pot10~+0.2', '@pot8~+0.2', 'The 10 is *in...*', 'mid', dict(at=(680, 560), size=84)), ('@pot8~+0.2', None, 'So is\n*the 8.*', 'mid', dict(at=(680, 560), size=120))]),
        dict(t='a', T=[(0, 'end-0.5'), (0.8, 'end')], loose=True, cam=[(0, 540, 330, 1.0), (0.8, 540, 340, 1.04)], beat='low', say=[(0, None, 'You *lose.*', 'mid', dict(at=(540, 480), size=140))]),
        dict(t='a', T=[(0, 'rest'), (0.4, 'strike-0.05')], beat='hold', say=[(0, None, '<<', 'big', dict(at=(430, 420), size=150))]),
        dict(t='b', T=[(0, 'strike-0.2'), (0.2, 'strike'), (1.6, 'pot10'), (3.2, 'rest')], beat='low', trails=[(10, 'b2')], rings=[(8, 'yellow', -1, None)], chips=[A_, ('B', 3, [('@pot10', None)], (122, 4))], say=[(0, None, 'Other corner.\nCue ball *stays away.*', 'mid', dict(at=(470, 1405), size=64))]),
        dict(t='k', T=[(0, 'strike-0.2'), (0.2, 'strike'), (1.2, 'pot8'), (4.3, 'rest-0.05')], loose=True, cam=[(0, 540, 960, 1.0), (0.2, 540, 960, 1.0), (1.2, 345, 930, 1.6), (4.3, 340, 1005, 1.66)], beat='full', rings=[(8, 'yellow', -1, 1.0)], trails=[(8, 'yellow')],
             say=[(0, '@pot8', '*Now* the 8.', 'mid', dict(at=(640, 620), size=92)), (1.6, 2.4, 'You *win.*', 'mid', dict(at=(640, 620), size=120)), (2.4, None, 'Who always loses\n*on the 8?*', 'hook', dict(at=(640, 560), size=70))])],
    line=(13.0, 1400), cover=dict(shot=0, at=0.3, text="Don't touch\nthe 8", xy=(430, 440), size=80),
    caption='The 8 is hanging. You have one ball left.\nTwo pockets make it. One of them loses the game.\nWhich one?\nRunout: play it on iPhone. Link in bio.\n#pool #billiards #8ball #poolquiz #poolleague', comment='Ever lost a game this way?')
