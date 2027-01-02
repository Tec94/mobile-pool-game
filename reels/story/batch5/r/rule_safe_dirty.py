"""You clip your 2 soft, it reaches a rail and the cue ball tucks in behind the 8 with all three stripes hidden: a legal safety. Sam kicks, misses everything, and you get ball in hand."""
B = {0: [1.6816, 0.6572], 2: [1.5968, 0.9948], 4: [0.1457, 0.4641], 7: [0.0714, 0.7117], 8: [1.1438, 0.8606], 9: [1.2532, 0.5388], 12: [1.7133, 0.1704], 15: [1.0039, 0.4253]}   # hunt/easy.mjs: no plain shot on the 2, 4 or 7
M = {**B, 0: [1.1203, 0.9392], 2: [1.6782, 0.7803]}
S = dict(mode='pass', balls=B, aim=108.825, power=0.27, rules={'solids': 0}, pre=0.3, pull_s=0.3)
DASH = [((1.1203, 0.9392), tuple(B[i]), 'red') for i in (9, 12, 15)]
HOOK, HA = 'No clear shot for Sam.\n*Dirty pool?*', dict(at=(430, 375), size=60)
R = dict(takes={'safe': dict(S, dt=16, post=0.3, max=12), 'kick': dict(mode='pass', balls=M, aim=57.9693, power=0.5, rules={'solids': 0, 'turn': 1}, pre=0.8, pull_s=0.4, post=1.4), 'win': dict(mode='pass', balls={**M, 0: [1.52, 0.57]}, aim=59.4757, power=0.35, rules={'solids': 0, 'hand': 'any'}, pre=1.0, pull_s=0.5, post=2.2)},
    film=[
        dict(t='kick', T=[(0, 0.05), (0.8, 0.5)], loose=True, cam=[(0, 540, 960, 1.0), (0.8, 540, 955, 1.02)], beat='tick', dashes=DASH, say=[(0, None, HOOK, 'hook', HA)]),
        dict(t='safe', T=[(0, 'rest-0.05'), (0.3, 'rail0'), (0.7, 'strike-0.05')], beat='hold', say=[(-1, None, HOOK, 'hook', HA), (0, None, '<<', 'big', dict(at=(444, 1250), size=150))]),
        dict(t='safe', T=[(0, 'strike-0.1'), (0.3, 'strike'), (1.0, 'hit2'), (1.9, 'rail0'), (3.7, 'rest')], loose=True, cam=[(0, 540, 960, 1.0), (1.15, 540, 960, 1.0), (1.45, 330, 800, 1.7)], beat='low', trails=[(0, 'white')], rings=[(0, 'yellow', 0, None)], say=[(-1, 0.5, HOOK, 'hook', HA), (2.0, None, 'Hidden behind\n*the 8.*', 'mid', dict(at=(440, 1430), size=78))]),
        dict(t='safe', T=[(0, 'hit2-0.3'), (0.5, 'hit2'), (2.3, 'rail2+0.4')], cam=(330, 660, 1.9), beat='low', trails=[(2, 'b2')], rings=[(2, 'yellow', 0, None)], say=[(0, None, 'Your 2 *reached a rail.*\nLeague rules: *legal.*', 'mid', dict(at=(540, 500), size=72))]),
        dict(t='kick', T=[(0, 'strike-0.4'), (0.5, 'strike'), (1.2, 'rail0+0.5')], loose=True, cam=[(0, 540, 960, 1.0), (1.2, 540, 955, 1.02)], beat='low', trails=[(0, 'white')], say=[(0, None, 'Sam has to *kick.*', 'mid', dict(at=(430, 1420), size=72))]),
        dict(t='kick', T=[(0, 'rail0+0.5'), (1.0, 'rail0#2+0.3'), (2.2, 'rest-0.05')], hud=False, cam=(520, 760, 1.38), beat='low', trails=[(0, 'white')], say=[('@rail0#2~-0.1', None, '*Missed.* Foul.', 'mid', dict(at=(430, 1420), size=84))]),
        dict(t='win', T=[(0, 0.05), (1.2, 1.0), (1.5, 'strike'), (2.5, 'pot2+0.1'), (5.0, 'rest-0.05')], loose=True, rack='@pot2~+0.2', cam=[(0, 540, 960, 1.0), (1.6, 540, 960, 1.0), (5.0, 540, 960, 1.05)], beat='full', trails=[(2, 'b2')], say=[(0, 1.5, 'You get *ball\nin hand.*', 'mid', dict(at=(370, 1370), size=80)), (2.8, None, 'Who *boos* this\nin your league?', 'hook', dict(at=(444, 1150), size=76))])],
    line=(14.2, 1400), cover=dict(shot=0, at=0.5, text='Dirty pool?', xy=(430, 375), size=88),
    caption='You clipped your 2, it reached a rail, and the cue ball hid behind the 8. The bar booed.\nAPA, BCA and world rules: a legal shot.\nHe missed the kick. Ball in hand.\nRunout: play it on iPhone. Link in bio.\n#pool #billiards #8ball #barpool #poolleague', comment='Safeties in a bar: smart, or dirty pool?')
