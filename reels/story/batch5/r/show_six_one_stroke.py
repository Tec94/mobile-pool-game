"""A set-up trick shot for $20: six balls in mirror pairs up the middle, one straight stroke, each ball in its own pocket: the sides, the top corners, then the bottom corners. The cue ball stays up. hunt/show-six-one-stroke.mjs; all six still drop with the aim 0.05 degrees off either way at 79% power."""
B = {0: [0.39484, 0.5588], 1: [0.99865, 0.60819], 2: [0.99865, 0.50941], 3: [1.05366, 0.62861], 4: [1.05366, 0.48899], 5: [1.01231, 0.69283], 6: [1.01231, 0.42477]}
S = dict(mode='pass', settings={'names': ['You', 'Sam']}, balls=B, aim=0, power=0.80285, tip=[0, 0.1312], rules={'solids': 0})
H = 'All six in one stroke?\n*Sam bet $20 you can\'t.*'
HK = 'hook', dict(at=(470, 485), size=68); TAG = 'small', dict(at=(470, 345), size=54, slab=True)
TR = [(i, f'b{i}') for i in range(1, 7)]; C = dict(at=(700, 420), size=190, name='DOWN')
R = dict(money=True, takes={'open': dict(S, rules={'solids': -1}, pre=0.3, pull_s=0.6, dt=8, frameMs=8, post=0.1, max=1.3), 'slow': dict(S, pre=0.1, pull_s=0.5, dt=8, frameMs=8, post=0.1, max=17), 'real': dict(S, pre=0.3, pull_s=0.5, post=1.6)},
    film=[
        dict(t='open', T=[(0, 'strike-0.3'), (0.4, 'strike')], beat='full', say=[(0, None, H, *HK), (0, None, 'Set shot', *TAG)]),
        dict(t='open', T=[(0, 'strike+0.03'), (0.4, 'hit1')], loose=True, hud=False, cam=[(0, 431, 924, 1.25), (0.4, 460, 960, 1.45)], beat='full', say=[(-0.5, None, H, *HK), (-0.5, None, 'Set shot', *TAG)]),
        dict(t='slow', T=[(0, 'hit1'), (1.2, 'hit1+1.3'), (2.1, 'pot5'), (2.9, 'pot3'), (3.2, 'pot3+0.6')], loose=True, hud=False, cam=[(0, 460, 960, 1.45), (0.4, 444, 960, 1.9), (1.1, 431, 940, 1.45), (2.0, 431, 924, 1.2), (3.2, 431, 924, 1.2)], beat='full', trails=TR, count=dict(C, keys=[('@pot5', '2'), ('@pot3', '4')]),
             say=[(-0.5, 1.45, H, *HK), (-0.5, 1.45, 'Set shot', *TAG)]),
        dict(t='slow', T=[(0, 'pot3+0.6'), (0.8, 'pot1-3.2'), (2.0, 'pot1-0.1'), (2.4, 'pot1+0.15'), (3.3, 'pot1+0.5')], loose=True, hud=False, cam=[(0, 431, 924, 1.2), (0.6, 444, 1130, 1.3), (3.3, 444, 1140, 1.32)], beat='full', trails=TR, rings=[(1, 'yellow', 0.3, 1.9), (2, 'yellow', 0.3, 1.9)], count=dict(C, at=(900, 420), keys=[(-0.5, '4'), ('@pot1', '5'), ('@pot1~+0.2', '6')]),
             say=[(0.2, 1.9, 'Two left...', 'mid', dict(at=(540, 1170), size=84)), ('@pot1~+0.3', None, '*Pay up,\nSam.*', 'mid', dict(at=(540, 1190), size=112))]),
        dict(t='real', T=[(0, 'pot1+0.1'), (2.6, 'rest-0.1')], loose=True, hud=False, cam=[(0, 431, 924, 1.2), (2.6, 431, 924, 1.22)], beat='full', trails=TR, say=[(-0.5, None, '"Double or nothing?"\n*Every room has a Sam.*', 'hook', dict(at=(540, 560), size=72))])],
    line=(7.9, 1240), cover=dict(shot=2, at=1.0, text='6 balls.\n*1 stroke.*', xy=(540, 560)),
    caption='Six balls set up, one stroke. Sam put $20 on no.\nSides first, then the top corners, then the long wait for the last two.\nWho do you know that would take Sam\'s side?\nRunout: play it on iPhone. Link in bio.\n#pool #billiards #trickshot #8ball #poolleague', comment='Would you have taken the bet?')
