"""Which pocket: the easy corner drops and the white drops with it."""
from ..film import FULL, TABLE
B = {0: [0.4693, 0.5508], 3: [1.1075, 0.1923], 8: [1.7049, 0.8758], 12: [0.7061, 0.9655]}
A, C, X = -30.852, -25.456, -33.61                                        # A top right (the trap), C the right side (the answer), B top left
wag = lambda a, t0, t1: [[t0 + 0.3, a], [(t0 + t1) / 2, a + 0.3], [t1 - 0.2, a]]
AIMS = [[0, X - 1.2], [0.7, A + 1.5], [1.4, C + 2.2], *wag(A, 1.7, 3.3), *wag(X, 3.3, 4.9), *wag(C, 4.9, 6.5), [7.3, A], [8.1, X], [8.9, C]]
CH = lambda *lit: [('A', 1, lit[0], (-95, 78)), ('B', 3, lit[1], (95, 78)), ('C', 4, lit[2], (-72, 112))]
OFF = [(), (), ()]
R = dict(takes={'ask': dict(balls=B, aim=C, power=0.45, pre=9.2, pull_s=0.4, aims=AIMS, post=0.9), 'trap': dict(balls=B, aim=A, power=0.45, pre=0.6, pull_s=0.4, post=0.3), 'slow': dict(balls=B, aim=A, power=0.45, pre=0.3, pull_s=0.3, dt=8, frameMs=8, post=0.1, max=9)},
    film=[
        dict(t='ask', T=[(0, 0.0), (8.9, 8.9)], beat='tick', chips=CH([(1.7, 3.3)], [(3.3, 4.9)], [(4.9, 6.5)]), say=[
            (0, 1.7, 'Which pocket\nfor the *red?*', 'hook', dict(at=(450, 1130))), (1.75, 3.25, '*A* Long corner', 'mid', dict(at=(440, 1150), size=84)), (3.35, 4.85, '*B* Far corner', 'mid', dict(at=(440, 1150), size=84)), (4.95, 6.45, '*C* The side', 'mid', dict(at=(440, 1150), size=84)),
            (6.6, 7.35, '*3*', 'big', dict(at=(440, 1130))), (7.35, 8.1, '*2*', 'big', dict(at=(440, 1130))), (8.1, 8.9, '*1*', 'big', dict(at=(440, 1130)))]),
        dict(t='ask', T=[(0, 'strike-0.45'), (0.45, 'strike'), (3.0, 'strike+2.55')], beat='full', chips=CH((), (), [(0, None)]), trails=[(0, 'white'), (3, 'b3')], say=[('@pot3', None, '*C* goes.\nWhite stays safe.', 'mid', dict(at=(440, 1150), size=84))]),
        dict(t='trap', T=[(0, 0.1), (1.3, 'strike-0.1')], beat='hold', chips=CH([(0, None)], (), ()), say=[(0, 1.3, 'So why not *A?*', 'mid', dict(at=(440, 1150)))]),
        dict(t='slow', T=[(0, 'strike-0.05'), (1.5, 'hit3-0.1'), (5.2, 'pot0+0.9')], cam=[(0, 440, 1180, 1.25), (1.4, 560, 980, 1.9), (3.0, 620, 930, 2.1), (5.2, 620, 930, 2.1)], beat='low', hud=False, trails=[(0, 'white'), (3, 'b3')], say=[(1.3, 3.4, 'Watch the *white.*', 'mid', dict(at=(500, 480), size=88)), ('@pot0', None, 'Gone. *Foul.*', 'mid', dict(at=(500, 480), size=100))]),
        dict(t='ask', T=[(0, 7.0), (2.9, 8.9)], beat='full', chips=CH((), (), ()), say=[(0, None, 'Which did you pick:\n*A, B or C?*', 'hook', dict(at=(440, 1130), size=82))])],
    line=(99, 0), cover=dict(shot=0, at=2.3, text='Which\npocket?', xy=(450, 1130)),
    caption='Which pocket for the red: A, B or C?\nNo side spin, medium pace. One of them costs you the white.\nHow would you play it?\nRunout: play it on iPhone. Link in bio.\n#pool #billiards #8ball #poolquiz #poolleague', comment='Which did you pick first: A, B or C?')
