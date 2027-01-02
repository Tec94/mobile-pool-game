"""A set-up trick shot for $20: six balls in mirror pairs up the middle, one straight stroke, each ball in its own pocket: the sides, the top corners, then the bottom corners. The cue ball stays up. hunt/show-six-one-stroke.mjs; all six still drop with the aim 0.05 degrees off either way at 79% power."""
B = {0: [0.39484, 0.5588], 1: [0.99865, 0.60819], 2: [0.99865, 0.50941], 3: [1.05366, 0.62861], 4: [1.05366, 0.48899], 5: [1.01231, 0.69283], 6: [1.01231, 0.42477]}
S = dict(mode='pass', settings={'names': ['You', 'Sam']}, balls=B, aim=0, power=0.80285, tip=[0, 0.1312], rules={'solids': 0})
TR = [(i, f'b{i}') for i in range(1, 7)]; C = dict(at=(700, 420), size=190, name='DOWN')
R = dict(money=True, takes={'open': dict(S, rules={'solids': -1}, pre=0.3, pull_s=0.6, dt=8, frameMs=8, post=0.1, max=1.3), 'slow': dict(S, pre=0.1, pull_s=0.5, dt=8, frameMs=8, post=0.1, max=17), 'real': dict(S, pre=0.3, pull_s=0.5, post=1.6)},
    film=[
        dict(t='open', T=[(0, 'strike-0.45'), (0.7, 'strike'), (1.2, 'hit1')], loose=True, cam=[(0, 540, 960, 1.0), (0.7, 540, 960, 1.0), (1.2, 492, 960, 1.45)], beat='full', say=[(0, None, '$20 says all six.\n*One stroke.*', 'hook', dict(at=(444, 560), size=80))]),
        dict(t='slow', T=[(0, 'hit1'), (1.2, 'hit1+1.3'), (2.1, 'pot5'), (2.9, 'pot3'), (3.2, 'pot3+0.6')], loose=True, cam=[(0, 492, 960, 1.45), (0.4, 444, 960, 1.9), (1.1, 431, 940, 1.45), (2.0, 431, 924, 1.2), (3.2, 431, 924, 1.2)], beat='full', trails=TR, count=dict(C, keys=[('@pot5', '2'), ('@pot3', '4')]),
             say=[(-0.5, 1.0, '$20 says all six.\n*One stroke.*', 'hook', dict(at=(444, 560), size=80))]),
        dict(t='slow', T=[(0, 'pot3+0.6'), (1.3, 'pot1-3.2'), (3.1, 'pot1-0.1'), (3.4, 'pot1+0.1'), (4.1, 'pot1+0.5')], loose=True, cam=[(0, 431, 924, 1.2), (0.6, 431, 1000, 1.22), (2.4, 444, 1180, 1.32), (4.1, 444, 1180, 1.32)], beat='full', trails=TR, count=dict(C, keys=[(-0.5, '4'), ('@pot1', '6')]),
             say=[(0.6, 2.9, 'Two left...', 'mid', dict(at=(540, 1250), size=96)), ('@pot1~+0.05', None, '*Pay up.*', 'mid', dict(at=(540, 1250), size=120))]),
        dict(t='real', T=[(0, 'pot1+0.1'), (2.6, 'rest-0.1')], loose=True, cam=[(0, 431, 924, 1.2), (2.6, 431, 930, 1.16)], beat='full', trails=TR, say=[(0, None, "Who'd take\n*that bet?*", 'hook', dict(at=(540, 560), size=84))])],
    line=(9.2, 1240), cover=dict(shot=1, at=1.0, text='6 balls.\n*1 stroke.*', xy=(540, 560)),
    caption='Six balls set up, one stroke, $20 on it.\nSides first, then the top corners, then the long wait for the last two.\nWho do you know that would take the bet?\nRunout: play it on iPhone. Link in bio.\n#pool #billiards #trickshot #8ball #poolleague', comment='Would you have taken the bet?')
