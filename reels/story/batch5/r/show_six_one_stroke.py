"""A set-up trick shot for $20: six balls in mirror pairs up the middle, one straight stroke, each ball in its own pocket: the sides, the top corners, then the bottom corners. The cue ball stays up.
The 1-3 and the 2-4 are frozen. The 1 is thrown back off the 3, then off the 5, so it rolls to the bottom corner (the 2 is its mirror: 4, then 6).
hunt/show-six-frozen.mjs: 15 of 25 tries still drop all six with the aim up to 0.1 degrees and the power up to 1% off."""
B = {0: [0.39484, 0.5588], 1: [0.99865, 0.612041], 2: [0.99865, 0.505559], 3: [1.052505, 0.631195], 4: [1.052505, 0.486405], 5: [1.012035, 0.69014], 6: [1.012035, 0.42746]}
S = dict(mode='pass', settings={'names': ['You', 'Sam']}, balls=B, aim=0, power=0.910227, tip=[0, 0.060943], rules={'solids': 0})
H = 'All six in one stroke?\n*Sam bet $20 you can\'t.*'; HK = 'hook', dict(at=(490, 400), size=68); TAG = 'small', dict(at=(490, 262), size=54, slab=True); BET = lambda a, b: [(a, b, H, *HK), (a, b, 'Set shot', *TAG)]
TR = [(i, f'b{i}') for i in range(1, 7)]; C = dict(at=(700, 420), size=190, name='DOWN'); POCKETS = lambda a, b: [(f'P{k}', 'yellow', a, b) for k in range(6)]
# the takes are named fz-*: the version posted first (8f87274) keeps open, slow and real
R = dict(money=True, takes={'fz-open': dict(S, rules={'solids': -1}, pre=0.3, pull_s=1.6, dt=16, post=0.1, max=1.3), 'fz-crack': dict(S, pre=0.1, pull_s=0.2, dt=4, frameMs=4, post=0.1, max=4), 'fz-slow': dict(S, pre=0.1, pull_s=0.5, dt=8, frameMs=8, post=0.1, max=13), 'fz-real': dict(S, pre=0.3, pull_s=0.5, post=0.6)},
    film=[
        dict(t='fz-open', T=[(0, 'strike-1.6'), (0.45, 'strike-1.15')], beat='full', rings=POCKETS(0, None), say=BET(0, None)),
        dict(t='fz-open', T=[(0, 'strike-1.15'), (1.15, 'strike'), (1.45, 'hit1')], loose=True, hud=False, cam=[(0, 540, 960, 1.0), (0.6, 444, 1130, 2.15), (1.45, 444, 1130, 2.35)], beat='full', rings=POCKETS(-0.5, 0.5), say=[*BET(-0.5, None), (0.6, None, 'Frozen pairs.', 'small', dict(at=(540, 770), size=60, slab=True))]),
        dict(t='fz-crack', T=[(0, 'hit1'), (0.5, 'hit1+0.25'), (1.9, 'hit1+1.75')], loose=True, hud=False, cam=[(0, 444, 1130, 2.35), (0.7, 444, 1020, 2.3), (1.9, 444, 1000, 2.1)], beat='full', trails=TR, rings=[(3, 'yellow', -0.5, 1.1), (5, 'yellow', 0.35, 1.1)],
             say=[*BET(-0.5, 0.25), (0.25, None, 'The 3 and the 5\n*kick the 1 back.*', 'mid', dict(at=(540, 1330), size=84))]),
        dict(t='fz-slow', T=[(0, 'hit1+0.87'), (0.9, 'pot5'), (1.8, 'pot3'), (2.1, 'pot3+0.3')], loose=True, hud=False, cam=[(0, 444, 1000, 2.1), (0.7, 431, 924, 1.25), (2.1, 431, 924, 1.2)], beat='full', trails=TR, count=dict(C, keys=[('@pot5', '2'), ('@pot3', '4')])),
        dict(t='fz-slow', T=[(0, 'pot3+0.3'), (1.5, 'pot1-0.1'), (1.9, 'pot1+0.15'), (2.8, 'pot1+0.5')], loose=True, hud=False, cam=[(0, 431, 924, 1.2), (0.6, 444, 1130, 1.3), (2.8, 444, 1140, 1.32)], beat='full', trails=TR, rings=[(1, 'yellow', 0.2, 1.4), (2, 'yellow', 0.2, 1.4)], count=dict(C, at=(900, 420), keys=[(-0.5, '4'), ('@pot1', '5'), ('@pot1~+0.2', '6')]),
             say=[(0.1, 1.4, 'Two left...', 'mid', dict(at=(540, 1170), size=84)), ('@pot1~+0.25', None, '*Pay up,\nSam.*', 'mid', dict(at=(540, 1190), size=112))]),
        dict(t='fz-real', T=[(0, 'rest-0.7'), (2.0, 'rest-0.05')], loose=True, hud=False, cam=[(0, 431, 924, 1.2), (2.0, 431, 924, 1.23)], beat='full', trails=TR, say=[(-0.5, None, '"Double or nothing?"\n*Every room has a Sam.*', 'hook', dict(at=(540, 560), size=72))])],
    line=(8.7, 1400), cover=dict(shot=3, at=0.25, text='6 balls.\n*1 stroke.*', xy=(540, 1430)),
    caption='Six balls set up, one stroke. Sam put $20 on no.\nSides first, then the top corners, then the long wait for the last two.\nWho do you know that would take Sam\'s side?\nRunout: play it on iPhone. Link in bio.\n#pool #billiards #trickshot #8ball #poolleague', comment='Would you have taken the bet?')
