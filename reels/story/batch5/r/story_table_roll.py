"""Gary's 10 drifts off the right rail and he blames the table; your 4 goes down that rail, then the 8 up it from farther back than his 10, all three at the same power. One chain of three strokes (hunt/story-table-roll.mjs)."""
UP = {13: [1.55, 0.93], 15: [1.0, 0.95]}
T0 = dict(balls={0: [1.2117, 0.2749], 4: [0.7895, 0.0741], 8: [1.335, 0.0544], 10: [1.5605, 0.0869], **UP}, aim=-33.9219, tip=[0, -0.2])
T1 = dict(balls={0: [1.844, 0.576], 4: [0.7895, 0.0741], 8: [1.335, 0.0544], 10: [2.0818, 0.1779], **UP}, aim=-153.6284, tip=[0, 0])
T2 = dict(balls={0: [0.5864, 0.333], 8: [1.335, 0.0544], 10: [2.0818, 0.1779], **UP}, aim=-21.7198, tip=[0, 0])
S = dict(mode='pass', settings={'names': ['You', 'Gary']}, power=0.398); PW = dict(name='POWER', size=130, lit=False, keys=[(0, '40%')])
R = dict(takes={'his': dict(S, **T0, rules={'turn': 1, 'solids': 0}, pre=0.3, pull_s=0.5, dt=8, frameMs=8, post=0.1, max=15),
                'four': dict(S, **T1, rules={'solids': 0}, pre=0.3, pull_s=0.5, dt=16, frameMs=16, post=0.3),
                'eight': dict(S, **T2, rules={'solids': 0, 'call': 1}, pre=1.6, pull_s=0.5, dt=8, frameMs=8, aims=[[0, -27], [0.9, -21.2], [1.3, -21.7198]], post=40, max=20)},
    film=[
        dict(t='his', T=[(0, 'strike-0.7'), (0.7, 'strike'), (0.95, 'hit10'), (2.0, 'rail10-0.7'), (3.1, 'rail10+0.3'), (4.3, 'rail10+3')], loose=True, cam=[(0, 540, 960, 1.0), (0.85, 540, 960, 1.0), (1.9, 640, 440, 2.3), (4.3, 635, 430, 2.45)], beat='tick', rings=[(10, 'yellow', 0, 1.2), ('P1', 'yellow', 0, 2.2)], trails=[(10, 'b10')],
             say=[(0, 1.9, 'Gary blames\n*the table.*', 'hook', dict(at=(350, 440), size=80)), ('@rail10~+0.15', None, '"See? It\n*rolls off."*', 'mid', dict(at=(310, 830), size=100))]),
        dict(t='four', T=[(0, 'strike-0.5'), (0.6, 'strike'), (1.0, 'hit4'), (2.5, 'pot4'), (3.5, 'rest')], loose=True, cam=[(0, 540, 880, 1.45), (0.8, 540, 900, 1.45), (1.9, 600, 1380, 2.0), (3.5, 600, 1400, 2.05)], beat='low', rings=[(4, 'yellow', 0, 1.0), ('P0', 'yellow', 0, 2.5)], trails=[(4, 'b4')], rack='@pot4~+0.2', count=dict(at=(200, 820), **PW),
             say=[(0, 2.0, 'Your turn. *Same*\n*rail, same speed.*', 'mid', dict(at=(375, 1340), size=72)), ('@pot4~+0.1', None, '*Rolls fine.*', 'mid', dict(at=(340, 1020), size=104))]),
        dict(t='eight', T=[(0, 0.2), (1.7, 'strike-0.1'), (1.8, 'strike'), (2.2, 'hit8'), (3.3, 'pot8-1.4'), (5.0, 'pot8'), (6.1, 'pot8+0.9')], loose=True, cam=[(0, 570, 790, 1.45), (1.9, 575, 780, 1.45), (3.3, 640, 440, 2.3), (6.1, 640, 420, 2.5)], beat='full', rings=[(8, 'yellow', 0, 2.0)], ghosts=[('his', 10, 'b10')], trails=[(8, 'yellow')], count=dict(at=(200, 680), **PW),
             say=[(0, 2.2, 'Gary\'s shot,\n*farther back.*', 'mid', dict(at=(330, 1100), size=84)), ('@pot8~+0.1', None, '8 ball.\n*Game.*', 'mid', dict(at=(330, 1230), size=120))]),
        dict(t='eight', T=[(0, 'rest+0.5'), (2.7, 'rest+0.9')], loose=True, cam=[(0, 540, 960, 1.0), (2.7, 540, 930, 1.08)], beat='full', say=[(0.1, None, 'It wasn\'t\n*the table.*', 'hook', dict(at=(540, 930), size=96))])],
    line=(14.6, 1200), cover=dict(shot=0, at=3.2, text='"Table\n*rolls off"*', xy=(330, 1250), size=110),
    caption='He missed down the rail and blamed the table.\nSame rail, same speed, two more balls. One from farther back.\nEvery bar has a Gary.\nRunout: play it on iPhone. Link in bio.\n#pool #billiards #8ball #barpool #poolleague', comment='Best excuse you ever heard for a miss?')
