"""Bank the 8: cross side comes straight back into the cue ball, cross corner gets by it and wins."""
from ..film import COL
B = {0: [0.7134, 0.5282], 8: [0.861, 0.1372], 9: [1.35, 0.1], 13: [0.5, 1.0], 11: [1.5, 0.9]}
SIDE = [((0.861, 0.1372), (0.9, 0.03), 'yellow'), ((0.9, 0.03), (1.1176, 1.1), 'yellow')]; ROUTE = SIDE + [((0.861, 0.1372), (0.98, 0.03), 'sky'), ((0.98, 0.03), (2.2, 1.09), 'sky')]
A, C = -67.754, -73.65; AIMS = [[0, A], [0.3, A], [0.9, C], [1.35, C], [1.8, A]]
R = dict(takes={'a': dict(balls=B, aim=A, power=0.45, rules={'solids': 0, 'call': -1}, callLate=5, pre=1.9, pull_s=0.45, aims=AIMS, dt=8, frameMs=8, post=0.1, max=7.2), 'miss': dict(balls=B, aim=A, power=0.45, rules={'solids': 0, 'call': 5}, pre=0.3, pull_s=0.3, post=1.6),
                'b': dict(balls=B, aim=C, power=0.65, tip=[0.25, -0.15], rules={'solids': 0, 'call': 3}, pre=0.5, pull_s=0.4, post=0.5)},
    film=[
        dict(t='a', T=[(0, 0.0), (2.25, 'strike-0.1'), (2.35, 'strike'), (2.5, 'strike')], beat='tick', dashes=ROUTE, labels=[('Side', (0.985, 0.93), 'yellow', 0, None, 56), ('Corner', (2.155, 0.78), 'sky', 0, None, 56)], rings=[(8, 'yellow', -1, None)], say=[(0, None, 'Bank the 8:\n*side or corner?*', 'hook', dict(at=(638, 425), size=56))]),
        dict(t='a', T=[(0, 'strike+0.05'), (0.5, 'hit8'), (0.8, 'hit8+0.3'), (1.75, 'hit8#2-0.04'), (1.85, 'hit8#2+0.03'), (2.4, 'hit8#2+0.033'), (4.2, 'hit8#2+1.9')], loose=True, cam=[(0, 540, 960, 1.0), (0.5, 431, 1000, 1.25), (1.5, 585, 1060, 2.5), (2.4, 585, 1060, 2.7), (4.2, 575, 1050, 2.35)], beat='tick', trails=[(0, 'white'), (8, 'yellow')],
             dashes=[((0.9103, 0.1564), (1.1176, 1.1), 'yellow', '@hit8#2')], rings=[((0.9103, 0.1564), 'red', '@hit8#2', '@hit8#2~+1.4')], say=[(0, '@hit8#2', 'Cross *side...*', 'mid', dict(at=(430, 470), size=84)), ('@hit8#2', None, 'Straight back into\n*the cue ball.*', 'mid', dict(at=(450, 560), size=84))]),
        dict(t='miss', T=[(0, 'hit8#2+0.5'), (1.6, 'rest-0.03')], beat='low', rings=[(8, 'yellow', 0, None)], say=[(0, None, "Double kiss.\n*Benji's shot.*", 'mid', dict(at=(450, 1410), size=76))]),
        dict(t='miss', T=[(0, 'rest-0.03'), (0.45, 'strike-0.05')], beat='low', say=[(0, None, '<<', 'big', dict(at=(450, 1410), size=150))]),
        dict(t='b', T=[(0, 'strike-0.4'), (0.4, 'strike'), (0.7, 'strike'), (2.7, 'pot8'), (5.7, 'rest-0.05')], loose=True, cam=[(0, 540, 960, 1.0), (2.7, 540, 960, 1.0), (5.7, 530, 945, 1.05)], beat='full', jolt='@pot8', trails=[(0, 'white'), (8, 'sky')], rings=[(8, 'yellow', -1, 0.9)],
             say=[(0, '@pot8~+0.15', 'Cross corner: *the 8\nleaves at an angle.*', 'mid', dict(at=(600, 410), size=54, lit=COL['sky'])), ('@pot8~+0.2', '@pot8~+1.3', '8 ball.\n*Game.*', 'mid', dict(at=(595, 430), size=112)), ('@pot8~+1.35', None, 'Who banks\n*everything?*', 'hook', dict(at=(610, 420), size=66))])],
    line=(12.5, 1455), cover=dict(shot=0, at=0.3, text='Which\nbank?', xy=(590, 480), size=96),
    caption='The 8, two banks.\nCross side is shorter. Cross corner is longer.\nWhich one do you call?\nRunout: play it on iPhone. Link in bio.\n#pool #billiards #8ball #poolquiz #poolleague', comment='Cross side or cross corner?')
