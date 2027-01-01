"""Two balls left before the 8. The easy 1 first, then the 4: the cue ball ends at the far end from the 8 and the 8 misses. The 4 first (a longer cut), then the 1: it ends beside the 8."""
X = {12: [1.42, 0.55], 13: [1.22, 1.0], 15: [0.5, 0.92]}; E8 = {8: [0.2115, 0.5148]}
B = {0: [0.864, 0.9557], 1: [0.2362, 0.1712], 4: [1.5914, 0.1135], **E8, **X}
S = dict(rules={'solids': 0}, pre=0.5, pull_s=0.4); C = dict(S, rules={'solids': 0, 'call': 2})
CH = [('1', (0.2362, 0.1712), [], (0, -95)), ('4', (1.5914, 0.1135), [], (-100, 0))]
R = dict(takes={'a1': dict(S, balls=B, aim=-127.568, power=0.3, pre=0.4, pull_s=0.5, dt=16, frameMs=16, post=0.4),
                'a2': dict(S, balls={0: [0.2609, 0.16], 4: B[4], **E8, **X}, aim=-1.604, power=0.3, post=0.5),
                'a3': dict(C, balls={0: [1.8271, 0.2343], **E8, **X}, aim=171.71, power=0.4, pre=0.9, post=1.4),
                'b1': dict(S, balls=B, aim=-51.2, power=0.38, post=0.5),
                'b2': dict(S, balls={0: [1.7061, 0.9032], 1: B[1], **E8, **X}, aim=-153.81, power=0.52, post=0.5),
                'b3': dict(C, balls={0: [0.3053, 0.1344], **E8, **X}, aim=103.305, power=0.33, post=3.0)},
    film=[
        dict(t='a1', T=[(0, 0.0), (0.9, 'strike'), (2.5, 'pot1'), (3.1, 'rest')], loose=True, cam=[(0, 540, 960, 1.0), (1.0, 540, 965, 1.02), (2.3, 540, 975, 1.04), (3.1, 560, 1100, 1.2)], beat='tick', trails=[(0, 'white')], rings=[(1, 'yellow', -1, 2.3), (4, 'yellow', -1, 2.0), (8, 'yellow', -1, 1.0)], chips=CH,
             say=[(0, 2.3, 'The 1 or the 4\n*first?*', 'hook', dict(at=(390, 420), size=80)), (0, 1.7, 'Then the 8', 'small', dict(at=(390, 560), size=50))]),
        dict(t='a2', T=[(0, 'strike-0.1'), (0.25, 'strike'), (1.4, 'pot4'), (1.9, 'rest')], beat='low', trails=[(0, 'white')], say=[(0, None, 'The 1, *then the 4.*', 'mid', dict(at=(320, 440), size=64))]),
        dict(t='a3', T=[(0, 'strike-0.8'), (0.7, 'strike'), (1.6, 'hit8'), (3.6, 'rest-0.05')], beat='low', trails=[(0, 'white')], rings=[(8, 'yellow', 0, None)], say=[(0, 1.75, 'The 8 is\n*a mile away.*', 'mid', dict(at=(335, 440), size=78)), ('@hit8~+0.3', None, 'Missed.\n*His table.*', 'mid', dict(at=(390, 440), size=88))]),
        dict(t='a1', T=[(0, 'rest'), (0.45, 'strike-0.05')], beat='hold', say=[(0, None, '<<', 'big', dict(at=(390, 440), size=150))]),
        dict(t='b1', T=[(0, 'strike-0.1'), (0.25, 'strike'), (1.1, 'pot4'), (2.0, 'rest')], beat='low', trails=[(0, 'white')], chips=CH[:1], say=[(0, None, 'Now the 4 first.\n*Harder cut.*', 'mid', dict(at=(390, 440), size=76))]),
        dict(t='b2', T=[(0, 'strike-0.1'), (0.25, 'strike'), (1.0, 'pot1'), (2.0, 'rest')], beat='low', trails=[(0, 'white')], rings=[(8, 'yellow', 0.9, None)], say=[(0, None, 'Then the 1.\n*Next to the 8.*', 'mid', dict(at=(390, 440), size=76))]),
        dict(t='b3', T=[(0, 'strike-0.1'), (0.25, 'strike'), (1.1, 'pot8'), (4.2, 'rest-0.05')], loose=True, cam=[(0, 540, 960, 1.0), (4.2, 540, 960, 1.05)], beat='full', trails=[(8, 'yellow')], say=[('@pot8~+0.1', 2.2, '8 ball. *Game.*', 'mid', dict(at=(430, 440), size=110)), (2.2, None, 'Who never plans\n*the last ball?*', 'hook', dict(at=(430, 440), size=78))])],
    line=(15.0, 1370), cover=dict(shot=0, at=0.3, text='Which\nfirst?', xy=(390, 440), size=110),
    caption='Two balls and the 8.\nBoth orders make both balls.\nOnly one ends next to the 8.\nRunout: play it on iPhone. Link in bio.\n#pool #billiards #8ball #poolquiz #poolleague', comment='Which order did you see first?')
