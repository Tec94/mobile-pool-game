"""The close side pocket is half a pocket from a steep angle and spits the 4 out; the long corner takes it. Straight on, the side is fine."""
B = {0: [1.7788, 0.8584], 4: [1.4505, 1.003], 2: [1.16, 0.33], 6: [0.6, 0.35], 8: [0.8, 0.52], 11: [2.05, 1.0], 14: [0.95, 0.16]}
S = dict(rules={'solids': 0})
C = {k: v for k, v in B.items() if k != 4} | {0: [1.1691, 0.6153]}
FOUR = (1.4505, 1.003); ROUTE = [(FOUR, (1.125, 1.108), 'white'), (FOUR, (0.03, 1.09), 'yellow')]; NAME = [('Side', (1.06, 0.79), 'white'), ('Corner', (0.08, 0.84), 'yellow')]
PK = [(1.1175, 1.183), (-0.0306, 1.148)]                          # the two pockets, as the app draws them
JAW = [(FOUR, (1.1826, 1.1176), 'white', '@hit4'), (FOUR, (1.0526, 1.1176), 'white', '@hit4')]      # the lines from the ball to the side pocket's two jaws: what is open from here
R = dict(takes={'a': dict(S, balls=B, aim=154.75, power=0.42, pre=2.15, pull_s=0.45, aims=[[0, 154.75], [0.75, 154.75], [1.05, 152.56], [1.75, 152.56], [2.05, 154.75]], dt=8, frameMs=8, post=0.1, max=8), 'miss': dict(S, balls=B, aim=154.75, power=0.42, pre=0.3, pull_s=0.3, post=1.5), 'b': dict(S, balls=B, aim=152.56, power=0.42, pre=0.5, pull_s=0.4, post=0.5),
                'c': dict(S, balls=C, aim=-90.5, power=0.3, tip=[0, -0.3], pre=0.5, pull_s=0.4, post=0.6)},
    film=[
        dict(t='a', T=[(0, 0.0), (1.0, 1.0)], beat='tick', dashes=ROUTE[:1], labels=[(*NAME[0], 0, None, 56)], rings=[(4, 'yellow', -1, None), (PK[0], 'white', 0.05, 0.9)], say=[(0, None, 'Side pocket or\n*long corner?*', 'hook', dict(at=(570, 650), size=62))]),
        dict(t='a', T=[(0, 1.0), (1.0, 2.0)], beat='tick', dashes=ROUTE[1:], labels=[(*NAME[1], 0, None, 56)], rings=[(4, 'yellow', -1, None), (PK[1], 'yellow', 0.15, 0.95)], say=[(-1, None, 'Side pocket or\n*long corner?*', 'hook', dict(at=(570, 650), size=62))]),
        dict(t='a', T=[(0, 2.0), (0.5, 'strike-0.1'), (0.6, 'strike'), (0.85, 'strike')], beat='tick', dashes=ROUTE, labels=[(*n, -1, None, 56) for n in NAME], rings=[(4, 'yellow', -1, None)], say=[(-1, None, 'Side pocket or\n*long corner?*', 'hook', dict(at=(570, 650), size=62))]),
        dict(t='a', T=[(0, 'strike+0.05'), (0.7, 'hit4'), (2.5, 'rail4-0.06'), (2.85, 'rail4+0.03'), (4.9, 'rail4+2.2')], loose=True, cam=[(0, 540, 960, 1.0), (0.5, 540, 960, 1.0), (1.4, 290, 850, 1.9), (2.6, 300, 880, 2.05), (4.9, 300, 890, 2.1)], beat='tick', dashes=JAW, trails=[(0, 'white')], rings=[((1.0796, 1.1122), 'red', '@rail4', '@rail4~+0.9')],
             say=[(1.2, None, "From here it's\n*half a pocket.*", 'mid', dict(at=(680, 640), size=84))]),
        dict(t='miss', T=[(0, 'rail4+0.55'), (1.3, 'rest')], beat='low', say=[(0, None, 'Out. *His turn.*', 'mid', dict(at=(470, 470), size=72))]),
        dict(t='miss', T=[(0, 'rest'), (0.4, 'strike-0.05')], beat='low', say=[(0, None, '<<', 'big', dict(at=(500, 1400), size=150))]),
        dict(t='b', T=[(0, 'strike-0.4'), (0.4, 'strike'), (0.7, 'strike'), (2.2, 'pot4'), (3.2, 'rest')], beat='low', rack='@pot4~+0.2', trails=[(0, 'white'), (4, 'b4')], labels=[(*NAME[1], 0, '@pot4', 56)], say=[(0, '@pot4~+0.2', 'Same speed.\n*Five feet.*', 'mid', dict(at=(540, 1400), size=76)), ('@pot4~+0.2', None, '*In.*', 'mid', dict(at=(320, 1420), size=210))]),
        dict(t='c', T=[(0, 'strike-0.5'), (0.5, 'strike'), (1.4, 'pot2'), (4.0, 'rest-0.05')], loose=True, cam=[(0, 540, 960, 1.0), (4.0, 530, 945, 1.05)], beat='full', rack='@pot2~+0.2', trails=[(0, 'white'), (2, 'b2')], rings=[(2, 'yellow', -1, 1.1)], say=[(0, 1.95, 'Straight on,\n*the side is fine.*', 'mid', dict(at=(480, 490), size=66)), (2.0, None, 'Who always takes\n*the close one?*', 'hook', dict(at=(480, 490), size=62))])],
    line=(14.2, 1400), cover=dict(shot=2, at=0.07, text='Side or\ncorner?', xy=(560, 480), size=96),
    caption='The side pocket is a foot away.\nThe corner is five feet.\nWhich one do you shoot?\nRunout: play it on iPhone. Link in bio.\n#pool #billiards #8ball #poolquiz #poolleague', comment='Side or corner: which did you call?')
