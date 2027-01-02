"""League 9-ball on points: he needs one, says start the car and rattles the 8; the 8 is one point, the 9 is two: three, and he still needs one. One chain of three strokes (hunt/story-needs-one.mjs)."""
T0 = dict(balls={0: [1.6424, 0.5389], 8: [1.0446, 0.3803], 9: [0.7001, 0.771]}, aim=-165.8947, power=0.45)
T1 = dict(balls={0: [0.148, 0.4875], 8: [0.0372, 0.0591], 9: [0.7001, 0.771]}, aim=-101.2859, power=0.4)
T2 = dict(balls={0: [0.3853, 0.5403], 9: [0.7001, 0.771]}, aim=40.4, power=0.44)
S = dict(mode='pass', game=9, settings={'names': ['You', 'Travis']}, tip=[0, 0], pull_s=0.3)
R = dict(takes={'his': dict(S, **T0, rules={'turn': 1}, pre=0.2, dt=8, frameMs=8, post=0.1, max=13),
                'hisr': dict(S, **T0, rules={'turn': 1}, pre=0.1, post=0.3),
                'roll': dict(S, **T1, pre=0.4, post=0.2),
                'nine': dict(S, **T2, pre=2.4, pull_s=0.5, dt=8, frameMs=8, aims=[[0, 33], [1.2, 41.2], [1.8, 40.4]], post=40, max=17),
                'card': dict(S, **T2, pre=0.1, post=1.6)},
    film=[
        dict(t='his', T=[(0, 'strike-0.1'), (0.25, 'strike'), (0.6, 'hit8'), (3.2, 'rail8-0.35'), (4.2, 'rail8+1.1'), (4.6, 'rail8+2.2')], loose=True, cam=[(0, 540, 960, 1.0), (0.45, 540, 960, 1.0), (1.4, 600, 1500, 2.1), (4.6, 600, 1500, 2.2)], beat='tick', rings=[(8, 'yellow', 0, 1.3)], trails=[(8, 'yellow')],
             say=[(0, 1.7, 'League 9-ball.\nThe 9 counts *two.*', 'hook', dict(at=(400, 1400), size=72)), (1.7, 3.6, 'Travis, *one point* away:\n"Start the car."', 'hook', dict(at=(420, 1400), size=66)), ('@rail8~+0.3', None, '*Rattled.*', 'mid', dict(at=(565, 800), size=84))]),
        dict(t='hisr', T=[(0, 'strike+2.21'), (0.8, 'rest')], loose=True, cam=(600, 1500, 2.2), beat='tick', trails=[(8, 'yellow')], say=[(0, None, '*Rattled.*', 'mid', dict(at=(565, 800), size=84))]),
        dict(t='roll', T=[(0, 'strike-0.4'), (0.9, 'strike'), (1.5, 'pot8'), (2.0, 'pot8+0.3'), (3.0, 'rest')], loose=True, cam=[(0, 600, 1500, 2.2), (1.3, 600, 1500, 2.2), (2.7, 560, 1400, 1.7)], beat='low', trails=[(8, 'yellow')], count=dict(at=(270, 420), name='POINTS YOU NEED', size=210, keys=[(0, '3'), ('@pot8~', '2')]), say=[(0, 1.1, 'You need *three.*', 'mid', dict(at=(490, 700), size=80)), (1.1, None, 'The 8: *one point.*', 'mid', dict(at=(530, 700), size=72))]),
        dict(t='nine', T=[(0, 0.1), (1.9, 2.2)], loose=True, cam=[(0, 400, 1200, 1.55), (1.9, 390, 1160, 1.6)], beat='hold', rings=[(9, 'yellow', 0, None)], count=dict(at=(800, 740), name='POINTS YOU NEED', size=180, keys=[(0, '2')]), say=[(0.1, None, 'The 9 counts\n*two.*', 'mid', dict(at=(770, 965), size=80))]),
        dict(t='nine', T=[(0, 'strike-0.3'), (0.3, 'strike'), (0.7, 'hit9'), (2.0, 'pot9-1.3'), (3.6, 'pot9'), (4.6, 'pot9+0.9')], loose=True, cam=[(0, 390, 1160, 1.6), (0.7, 360, 1100, 1.6), (2.0, 230, 520, 2.2), (3.6, 225, 430, 2.9), (4.6, 225, 430, 3.0)], beat='full', rings=[((2.265, 1.148), 'yellow', 0, 3.6)], trails=[(9, 'b9')], count=dict(at=(800, 740), name='POINTS YOU NEED', size=180, keys=[(0, '2'), ('@pot9~', '0')]), say=[(0, 2.2, 'This one is\n*the match.*', 'mid', dict(at=(770, 965), size=80)), ('@pot9~', None, '*That\'s three.*\nMatch.', 'mid', dict(at=(740, 980), size=92))]),
        dict(t='card', T=[(0, 'pot9+0.6'), (2.0, 'pot9+2.4')], loose=True, cam=[(0, 431, 1020, 1.25), (2.0, 431, 1030, 1.29)], beat='full', say=[(0, None, 'Travis *still* needs one.', 'hook', dict(at=(540, 520), size=70)), (0.7, None, '*Turn off*\nthe car.', 'hook', dict(at=(540, 730), size=100))])],
    line=(14.9, 1330), cover=dict(shot=0, at=4.2, text='Travis needs\n*one point*', xy=(400, 850), size=100),
    caption='League 9-ball. Every ball is a point, the 9 is two.\nTravis needs one and says start the car. Then he rattles the 8.\nYou need three. Two balls left. Count them.\nRunout: play it on iPhone. Link in bio.\n#pool #billiards #9ball #poolleague', comment='Biggest comeback you ever saw on league night?')
