"""Open table, all fifteen up: Russ makes the 2 and the cue ball comes off the right rail into the left side pocket. The app (its own ruling on the real stroke): foul, the 2 stays down, the table is still open, your ball in hand; then you make the 5 and it gives you solids, his 2 already in your row. hunt/rule-scratch-still-open.mjs: the same with 0.1 degrees or 3% of power either way."""
from ..film import TABLE

px = lambda x, y: ((1595.6 - y) / 601, (780 - x) / 601)      # a point of the app's screen as a table point
B = {0: [0.7953, 0.9092], 1: [0.4843, 0.0572], 2: [0.6045, 0.4764], 3: [0.5178, 0.7945], 4: [1.0411, 0.3285], 5: [1.3191, 0.1355], 6: [0.2781, 0.4463], 7: [0.0916, 0.8483], 8: [0.2294, 0.8234], 9: [2.2061, 0.505], 10: [1.7021, 1.0885], 11: [2.2061, 0.5624], 12: [1.1739, 1.0124], 13: [2.2061, 0.6197], 14: [1.7594, 1.0885], 15: [1.3624, 0.3231]}
S = dict(mode='pass', settings={'names': ['You', 'Russ']})
R = dict(takes={'his': dict(S, balls=B, aim=-110.2012, power=0.55, tip=[0, 0.12], rules={'turn': 1, 'solids': -1}, pre=0.6, pull_s=0.4, dt=16, frameMs=16, post=5, max=18),
                'you': dict(S, balls={**{k: v for k, v in B.items() if k != 2}, 0: [0.918, 0.2057]}, aim=-10.1781, power=0.35, rules={'turn': 0, 'solids': -1, 'hand': 'any', 'note': 'Foul: scratch.', 'foul': True}, pre=1.6, pull_s=0.5, aims=[[0, -16], [0.8, -9], [1.2, -10.1781]], post=4, max=14)},
    film=[
        dict(t='his', T=[(0, 'strike-0.3'), (0.5, 'strike'), (1.45, 'pot2'), (2.6, 'pot0-1.8'), (3.5, 'pot0-0.2'), (3.7, 'pot0'), (4.65, 'pot0+0.4')], hud=False, loose=True, cam=[(0, *TABLE), (1.5, *TABLE), (2.7, 262, 930, 2.1), (4.65, 256, 930, 2.2)], beat='tick', rings=[(2, 'yellow', 0, 1.3), ('P5', 'yellow', 1.5, '@pot0')], trails=[(2, 'b2'), (0, 'white')],
             say=[(0, 2.5, 'Made a solid.\nScratched.\n*Is he solids?*', 'hook', dict(at=(577, 425), size=84)), ('@pot0~+0.05', None, '*Cue ball too.*', 'mid', dict(at=(610, 1270), size=100))]),
        dict(t='his', T=[(0, 9.5), (3.1, 11.0)], loose=True, cam=[(0, 540, 960, 1.0), (3.1, 540, 950, 1.03)], beat='low', rings=[('P0', 'yellow', 0, 1.25)], dashes=[(px(254, 128), px(443, 128), 'yellow', 1.15, 10), (px(683, 128), px(872, 128), 'yellow', 1.15, 10)],
             say=[(0, 1.15, 'The 2\n*stays down.*', 'mid', dict(at=(462, 412), size=96)), (1.15, None, 'Solids? *No.*\nA foul gets no group.', 'mid', dict(at=(462, 412), size=66)), (1.15, None, 'APA and world rules', 'small', dict(at=(462, 512), size=46))]),
        dict(t='you', T=[(0, 0.05), (1.7, 1.5), (1.95, 'strike'), (2.15, 'strike+0.18')], loose=True, cam=[(0, 540, 960, 1.0), (2.15, 540, 950, 1.03)], beat='full', rings=[(b, 'yellow', 0.5 + 0.06 * i, 2.1) for i, b in enumerate((7, 3, 6, 1, 4, 12, 15, 5, 10, 14, 13, 11, 9))],
             say=[(0, None, 'Your turn.\n*Ball in hand.*', 'mid', dict(at=(462, 412), size=104))]),
        dict(t='you', T=[(0, 'strike+0.19'), (0.15, 'hit5'), (1.05, 'pot5'), (2.05, 'pot5+0.9')], hud=False, loose=True, cam=[(0, 575, 735, 1.65), (2.05, 600, 695, 1.85)], beat='full', rings=[(5, 'yellow', 0, '@pot5'), ('P1', 'yellow', 0, '@pot5')], trails=[(5, 'b5')],
             say=[('@pot5~+0.05', None, 'The 5 *drops.*', 'mid', dict(at=(420, 1300), size=104))]),
        dict(t='you', T=[(0, 6.15), (5.0, 9.2)], loose=True, cam=[(0, 540, 960, 1.0), (5.0, 540, 945, 1.05)], beat='full', dashes=[(px(254, 128), px(590, 128), 'yellow', 0.1, 10)], marks=[(px(305.5, 105), 'yellow', 1.4)],
             say=[(0, 1.4, 'No foul.\nYou *take solids.*', 'mid', dict(at=(445, 412), size=84)), (1.4, 2.8, 'His 2 counts\n*for you.*', 'mid', dict(at=(445, 412), size=92)), (2.8, None, 'Which friend claims\n*solids on a scratch?*', 'hook', dict(at=(445, 412), size=62))])],
    line=(14.9, 1400), cover=dict(shot=0, at=1.0, text='Made one.\n*Scratched.*', xy=(577, 440), size=110),
    caption='Open table. He made a solid and scratched.\nThe ball stays down, but a foul gives no group: the table is still open.\nAPA and world rules. You take the group you like, and his ball counts for it.\nRunout: play it on iPhone. Link in bio.\n#pool #billiards #8ball #barpool #poolleague', comment='Does your bar pull that ball back out?')
