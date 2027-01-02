"""Two balls left before the 8. The easy 1 first, then the 4: the cue ball ends at the far end from the 8 and the 8 misses. The 4 first (a longer cut), then the 1: it ends beside the 8."""
X = {12: [1.42, 0.55], 13: [1.22, 1.0], 15: [0.5, 0.92]}; E8 = {8: [0.2115, 0.5148]}
B = {0: [0.864, 0.9557], 1: [0.2362, 0.1712], 4: [1.5914, 0.1135], **E8, **X}
S = dict(rules={'solids': 0}, pre=0.5, pull_s=0.4); C = dict(S, rules={'solids': 0, 'call': 2})
CH = [('1', (0.2362, 0.1712), [], (0, -95)), ('4', (1.5914, 0.1135), [], (-100, 0))]
R = dict(takes={'a1': dict(S, balls=B, aim=-127.568, power=0.3, pre=1.5, pull_s=0.5, aims=[[0, -51.2], [0.55, -51.2], [1.35, -127.568]], dt=16, frameMs=16, post=0.4),
                'a2': dict(S, balls={0: [0.2609, 0.16], 4: B[4], **E8, **X}, aim=-1.604, power=0.3, post=0.5),
                'a3': dict(C, balls={0: [1.8271, 0.2343], **E8, **X}, aim=171.71, power=0.4, pre=0.9, post=1.4),
                'b1': dict(S, balls=B, aim=-51.2, power=0.38, post=0.5),
                'b2': dict(S, balls={0: [1.7061, 0.9032], 1: B[1], **E8, **X}, aim=-153.81, power=0.52, post=0.5),
                'b3': dict(C, balls={0: [0.3053, 0.1344], **E8, **X}, aim=103.305, power=0.33, post=3.0)},
    film=[
        dict(t='a1', T=[(0, 0.0), (2.0, 'strike'), (3.4, 'pot1'), (4.0, 'rest')], rack='@pot1~+0.2', beat='tick', trails=[(0, 'white')], rings=[(1, 'yellow', -1, 2.5), (4, 'yellow', -1, 2.0)], chips=CH,
             say=[(0, 2.6, 'The 1 or the 4 first?\n*Then the 8.*', 'hook', dict(at=(390, 430), size=60))]),
        dict(t='a2', T=[(0, 'strike-0.1'), (0.25, 'strike'), (1.4, 'pot4'), (1.9, 'rest')], rack='@pot4~+0.2', beat='low', trails=[(0, 'white')], say=[(0, None, 'The 1,\n*then the 4.*', 'mid', dict(at=(350, 430), size=84))]),
        dict(t='a3', T=[(0, 'strike-0.9'), (0.9, 'strike'), (1.85, 'hit8'), (2.4, 'hit8+0.35'), (3.8, 'rest-0.05')], loose=True, cam=[(0, 540, 960, 1.0), (1.3, 540, 960, 1.0), (1.8, 330, 1290, 1.7), (3.8, 330, 1290, 1.75)], beat='low', trails=[(0, 'white')], rings=[(8, 'yellow', -1, None)], say=[(0, 1.47, 'The 8 is *a mile.*', 'mid', dict(at=(330, 400), size=66)), ('@hit8~+0.3', None, 'Missed.\n*His shot.*', 'mid', dict(at=(500, 560), size=100))]),
        dict(t='a1', T=[(0, 'rest'), (0.45, 'strike-0.05')], beat='hold', say=[(0, None, '<<', 'big', dict(at=(390, 440), size=150))]),
        dict(t='b1', T=[(0, 'strike-0.1'), (0.25, 'strike'), (1.1, 'pot4'), (2.0, 'rest')], rack='@pot4~+0.2', beat='low', trails=[(0, 'white')], chips=CH[:1], say=[(0, None, 'Now the 4 first.\n*Harder cut.*', 'mid', dict(at=(390, 440), size=74))]),
        dict(t='b2', T=[(0, 'strike-0.1'), (0.25, 'strike'), (1.0, 'pot1'), (1.7, 'rest')], rack='@pot1~+0.2', beat='low', trails=[(0, 'white')], say=[(0, None, '*Then the 1.*', 'mid', dict(at=(430, 420), size=84))]),
        dict(t='b3', T=[(0, 0.05), (1.3, 'strike-0.1'), (1.55, 'strike'), (2.5, 'pot8'), (5.9, 'rest-0.05')], loose=True, cam=[(0, 520, 1370, 1.9), (1.3, 515, 1380, 2.0), (2.5, 360, 1330, 1.7), (3.0, 540, 960, 1.0), (5.9, 540, 960, 1.0)], beat='full', rings=[(8, 'yellow', -1, 1.4)], trails=[(8, 'yellow')],
             say=[(0, 1.47, 'Right *next to the 8.*', 'mid', dict(at=(540, 620), size=84)), (3.0, 4.0, '8 ball. *Game.*', 'mid', dict(at=(430, 440), size=100)), (4.0, None, 'Who never plans\n*the last ball?*', 'hook', dict(at=(430, 440), size=78))])],
    line=(17.8, 1370), cover=dict(shot=0, at=0.3, text='Which\nfirst?', xy=(390, 440), size=110),
    caption='Two balls and the 8.\nBoth orders make both balls.\nOnly one ends next to the 8.\nRunout: play it on iPhone. Link in bio.\n#pool #billiards #8ball #poolquiz #poolleague', comment='Which order did you see first?')
