"""The close side pocket is half a pocket from a steep angle and spits the 4 out; the long corner takes it. Straight on, the side is fine."""
B = {0: [1.7788, 0.8584], 4: [1.4505, 1.003], 2: [1.16, 0.33], 6: [0.6, 0.35], 8: [0.8, 0.52], 11: [2.05, 1.0], 14: [0.95, 0.16]}
S = dict(rules={'solids': 0})
C = {k: v for k, v in B.items() if k != 4} | {0: [1.1691, 0.6153]}
R = dict(takes={'a': dict(S, balls=B, aim=154.75, power=0.42, pre=0.5, pull_s=0.5, dt=8, frameMs=8, post=0.1, max=6.6), 'miss': dict(S, balls=B, aim=154.75, power=0.42, pre=0.3, pull_s=0.3, post=1.5), 'b': dict(S, balls=B, aim=152.56, power=0.42, pre=0.5, pull_s=0.4, post=0.5),
                'c': dict(S, balls=C, aim=-90.5, power=0.3, tip=[0, -0.3], pre=0.5, pull_s=0.4, post=0.6)},
    film=[
        dict(t='a', T=[(0, 0.0), (1.15, 'strike'), (1.9, 'hit4'), (3.3, 'rail4-0.06'), (3.65, 'rail4+0.03'), (6.0, 'rail4+2.2')], loose=True, cam=[(0, 540, 960, 1.0), (1.15, 535, 955, 1.03), (1.9, 530, 950, 1.05), (3.2, 295, 880, 2.0), (6.0, 300, 890, 2.05)], beat='tick', trails=[(0, 'white'), (4, 'b4')], rings=[(4, 'yellow', -1, 1.8), ((1.1176, 1.184), 'yellow', -1, 1.8), ((-0.034, 1.15), 'yellow', -1, 1.8), ((1.0796, 1.1122), 'red', '@rail4', '@rail4~+0.9')], chips=[('A', 5, [], (0, 118)), ('B', 2, [], (122, -4))],
             say=[(0, 2.9, 'Side pocket or\n*long corner?*', 'hook', dict(at=(560, 470), size=62)), ('@rail4~+0.15', None, "From here it's\n*half a pocket.*", 'mid', dict(at=(640, 900), size=84))]),
        dict(t='miss', T=[(0, 'rail4+0.55'), (1.3, 'rest')], beat='low', say=[(0, None, 'Out. *His turn.*', 'mid', dict(at=(470, 470), size=72))]),
        dict(t='miss', T=[(0, 'rest'), (0.4, 'strike-0.05')], beat='low', say=[(0, None, '<<', 'big', dict(at=(500, 1400), size=150))]),
        dict(t='b', T=[(0, 'strike-0.5'), (0.5, 'strike'), (2.2, 'pot4'), (3.2, 'rest')], beat='low', trails=[(0, 'white'), (4, 'b4')], chips=[('A', 5, [], (-34, 118)), ('B', 2, [('@pot4', None)], (122, -4))], say=[(0, '@pot4~+0.2', 'Same speed.\n*Five feet.*', 'mid', dict(at=(540, 1400), size=76)), ('@pot4~+0.2', None, '*In.*', 'mid', dict(at=(320, 1420), size=210))]),
        dict(t='c', T=[(0, 'strike-0.5'), (0.5, 'strike'), (1.4, 'pot2'), (4.2, 'rest-0.05')], loose=True, cam=[(0, 540, 960, 1.0), (4.2, 530, 945, 1.05)], beat='full', trails=[(0, 'white'), (2, 'b2')], rings=[(2, 'yellow', -1, 1.1)], say=[(0, 1.95, 'Straight on,\n*the side is fine.*', 'mid', dict(at=(480, 490), size=66)), (2.0, None, 'Who always takes\n*the close one?*', 'hook', dict(at=(480, 490), size=62))])],
    line=(13.2, 1400), cover=dict(shot=0, at=0.3, text='Side or\ncorner?', xy=(560, 480), size=96),
    caption='The side pocket is a foot away.\nThe corner is five feet.\nWhich one do you shoot?\nRunout: play it on iPhone. Link in bio.\n#pool #billiards #8ball #poolquiz #poolleague', comment='Side or corner: which did you call?')
