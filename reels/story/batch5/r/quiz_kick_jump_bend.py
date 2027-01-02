"""Hooked behind the 8 with your last ball, the 5, in the jaws: the jump makes the 5 and flies off the table, the curve runs into his 12, the one-rail kick is clean.
Whole grids in hunt/quiz-kick-jump-bend.mjs: 2 of 1,386 jumps and 0 of 3,280 curves make it; the kick works over 1.2 degrees of aim."""
B = {0: [1.5256, 0.2289], 5: [2.1592, 0.0427], 8: [2.0616, 0.0735], 9: [0.82, 0.86], 11: [0.0696, 0.1385], 12: [2.0167, 0.167], 13: [0.5028, 1.0003], 14: [0.5594, 0.8447]}
S = dict(mode='pass', balls=B, rules={'solids': 0}, pre=0.3, pull_s=0.3)
HOOK = 'Hooked behind\nthe 8. Kick it,\njump it or\n*bend it?*'; AT = dict(at=(310, 545), size=66)
def name(x): return (-0.5, None, f'*{x}*', 'small', dict(at=(250, 335), size=76, slab=True))      # every attempt is named before the cue ball moves, and stays named
def back(t, m): return dict(t=t, T=[(0, m), (0.45, 'strike-0.05')], beat='hold', say=[(0, None, '<<', 'big', dict(at=(430, 880), size=150))])
R = dict(takes={'jump': dict(S, aim=-16.17, power=0.95, elev=42, dt=4, frameMs=4, post=0.1, max=9), 'bend4': dict(S, aim=12.33, power=1.0, elev=55, tip=[0.3494, 0], dt=4, frameMs=4, post=0.1, max=9), 'kick': dict(S, aim=73.27, power=0.65, pull_s=0.5, post=2.6)},
    film=[
        dict(t='jump', T=[(0, 'strike-0.3'), (0.9, 'strike-0.28'), (1.2, 'strike')], beat='tick', rings=[(5, 'yellow', -1, None)], say=[(1.0, None, '*1 JUMP*', 'small', dict(at=(250, 335), size=76, slab=True)), (-0.5, None, HOOK, 'hook', AT)]),
        dict(t='jump', T=[(0, 'strike'), (0.8, 'strike+0.6'), (2.0, 'hit5'), (2.5, 'pot5'), (4.4, 'pot5+1.3')], loose=True, hud=False, cam=[(0, 430, 938, 1.25), (1.5, 577, 676, 1.9)], beat='tick', rings=[(5, 'yellow', -1, '@hit5')], say=[name('1 JUMP'), (-0.5, '@pot5~-0.1', HOOK, 'hook', AT), ('@pot5~-0.1', None, 'Jump: cue ball\n*off the table.* Foul.', 'mid', dict(at=(470, 1250), size=84))]),
        back('jump', 'pot5+1.3'),
        dict(t='bend4', T=[(0, 'strike-0.3'), (0.7, 'strike-0.28'), (1.0, 'strike')], beat='low', rings=[(5, 'yellow', -1, None)], say=[name('2 BEND')]),
        dict(t='bend4', T=[(0, 'strike'), (1.5, 'hit12-0.6'), (2.1, 'hit12'), (2.6, 'hit12'), (3.1, 'hit8+0.2'), (4.2, 'hit8+1.5')], loose=True, hud=False, cam=[(0, 430, 938, 1.25), (1.4, 646, 560, 2.5)], beat='low', trails=[(0, 'white')], rings=[(5, 'yellow', -1, '@hit12'), (12, 'red', '@hit12', None)], say=[name('2 BEND'), (0.1, '@hit12', 'Bend: *around the 8*', 'mid', dict(at=(430, 1340), size=84)), ('@hit12', None, 'Hits *his 12 first.* Foul.', 'mid', dict(at=(490, 1350), size=80))]),
        back('bend4', 'hit8+1.5'),
        dict(t='kick', T=[(0, 'strike-0.7'), (0.7, 'strike')], hud=False, cam=(430, 938, 1.25), beat='low', rings=[(5, 'yellow', 0, None)], say=[name('3 KICK')]),      # close: the cue would lie across the power bar
        dict(t='kick', T=[(0, 'strike'), (1.8, 'pot5'), (5.8, 'rest-0.05')], loose=True, rack='@pot5~+0.2', cam=[(0, 540, 960, 1.0), (1.8, 540, 960, 1.0), (5.8, 540, 960, 1.05)], beat='full', trails=[(0, 'white')], rings=[(5, 'yellow', -1, '@pot5')], say=[name('3 KICK'), (0, 1.8, 'Kick: *one rail.*', 'mid', dict(at=(430, 880), size=92)), ('@pot5~+0.1', '@pot5~+2.15', 'Legal hit. Ball down.\n*Still your table.*', 'mid', dict(at=(430, 880), size=68)), ('@pot5~+2.15', None, 'Who always tries\n*the hero shot?*', 'hook', dict(at=(430, 880), size=74))])],
    line=(16.2, 1400), cover=dict(shot=0, at=0.5, text='Kick, jump\nor bend?', xy=(335, 480), size=80),
    caption='Hooked behind the 8.\nKick it, jump it, or bend it?\nTwo of them end in a foul from here.\nRunout: play it on iPhone. Link in bio.\n#pool #billiards #8ball #poolquiz #poolleague', comment='Kick, jump or bend: what is your shot here?')
