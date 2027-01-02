"""You are solids: your 3 is hit first, it drives the 8 into your 5. Legal in APA, BCA and world rules; the 8 stops three balls' width from the corner and you shoot again.
hunt/rule-8-in-combo.mjs: works over 0.6 degrees of aim; hunt/easy.mjs: no plain shot on the 1, 3 or 5."""
import math
B = {0: [0.9455, 0.5515], 1: [0.084, 0.5231], 3: [0.4597, 0.3278], 5: [0.1219, 0.0745], 8: [0.2621, 0.1825], 9: [2.1134, 0.5785], 11: [0.5521, 0.7949], 13: [0.7771, 0.1622], 14: [1.0911, 0.9608]}
N = {0: [0.1371, 0.3727], 3: [0.0339, 0.1609], 8: [0.1441, 0.0561], **{k: B[k] for k in (1, 9, 11, 13, 14)}}
Z, W = (592, 1240, 2.0), dict(at=(540, 350), size=88)
def arrow(a, b, c, t):
    """a dashed line from ball to ball with a head, short of the second ball"""
    (x, y), (u, v) = a, b; d = math.hypot(u - x, v - y); p, q = (u - x) / d, (v - y) / d; e = (u - 0.035 * p, v - 0.035 * q)
    return [((x, y), e, c, t), *[(e, (e[0] - 0.03 * (p * 0.8 - s * q * 0.6), e[1] - 0.03 * (q * 0.8 + s * p * 0.6)), c, t) for s in (-1, 1)]]
R = dict(takes={'slow': dict(mode='pass', balls=B, aim=-156.458, power=0.4, rules={'solids': 0}, pre=0.6, pull_s=0.4, dt=8, frameMs=8, post=0.1, max=12), 'next': dict(mode='pass', balls=N, aim=118.5, power=0.45, rules={'solids': 0}, pre=0.6, pull_s=0.5, post=1.5)},
    film=[
        dict(t='slow', T=[(0, 'strike-0.4'), (0.7, 'strike'), (2.0, 'hit3'), (3.1, 'hit8'), (4.2, 'hit5'), (5.3, 'pot5'), (6.7, 'pot5+2.6')], loose=True, cam=[(0, 540, 960, 1.0), (1.4, 540, 960, 1.0), (2.0, *Z), (6.7, *Z)], beat='tick', trails=[(0, 'white'), (3, 'b3'), (8, 'white')], rings=[(3, 'yellow', 0, '@hit3'), (8, 'yellow', '@hit3', '@hit5'), (5, 'yellow', '@hit5', '@pot5'), ('P0', 'yellow', 0, '@pot5')], say=[(0, 1.93, 'Can you use\n*the 8* like this?', 'hook', dict(at=(590, 450), size=64)), ('@hit3', '@hit8', '*Your 3* first.', 'mid', W), ('@hit8', '@hit5', 'Then *the 8.*', 'mid', W), ('@hit5', '@pot5~+0.1', 'Into *your 5.*', 'mid', W), ('@pot5~+0.1', None, 'The 8 *stays up.*', 'mid', W)]),
        dict(t='slow', T=[(0, 'pot5+2.6'), (0.5, 'hit3')], cam=Z, beat='hold', say=[(0, None, '<<', 'big', dict(at=(540, 360), size=150))]),
        dict(t='slow', T=[(0, 'hit3'), (2.9, 'hit3')], cam=[(0, *Z), (2.9, 600, 1250, 2.1)], beat='low', rings=[(3, 'yellow', 0, None)], dashes=[*arrow(B[3], B[8], 'red', 0.3), *arrow(B[8], B[5], 'white', 0.7), *arrow(B[5], (0.02, 0.01), 'b5', 1.1)], say=[(0.2, None, 'Your ball first.\nLeague rules: *legal.*', 'mid', dict(at=(540, 350), size=76))]),
        dict(t='next', T=[(0, 'strike-0.1'), (0.3, 'strike'), (1.0, 'pot1+0.1'), (2.4, 'pot1+1.6')], loose=True, rack='@pot1~+0.1', cam=[(0, 540, 960, 1.0), (2.4, 540, 932, 1.03)], beat='full', trails=[(1, 'b1')], say=[(0.3, None, 'Who says you\n*can\'t touch the 8?*', 'hook', dict(at=(430, 620), size=70))])],
    line=(10.5, 845), cover=dict(shot=0, at=0.5, text='Can you use\nthe 8?', xy=(590, 470), size=72),
    caption='Your 3 hit the 8 and the 8 made your 5.\nYou hit your own ball first and the 8 stayed up. Legal in APA, BCA and world rules.\nHit the 8 first with your balls still up and it is a foul.\nRunout: play it on iPhone. Link in bio.\n#pool #billiards #8ball #barpool #poolleague', comment='Does your bar let you use the 8?')
