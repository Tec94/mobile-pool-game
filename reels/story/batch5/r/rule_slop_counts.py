"""The 5 was called top right and drops bottom left, the length of the table away: call-shot rules end the turn, APA lets you shoot again."""
B = {0: [1.451, 0.5664], 2: [0.3212, 0.0574], 5: [1.7587, 0.4655], 6: [1.6333, 0.0848], 8: [1.4761, 0.1973], 9: [1.4191, 0.8605], 11: [1.9924, 0.5232], 14: [1.3419, 0.2516], 15: [1.3144, 0.9761]}
N = {0: [0.8764, 0.3143], **{k: B[k] for k in (2, 6, 8, 9, 11, 14, 15)}}
S = dict(mode='pass', balls=B, aim=-13.863, power=0.95)
R = dict(takes={'slow': dict(S, rules={'solids': 0, 'callAll': True, 'call': 1}, pre=0.3, pull_s=0.3, dt=16, post=0.1, max=7), 'two': dict(mode='pass', balls=N, aim=-153.459, power=0.4, rules={'solids': 0}, pre=0.8, pull_s=0.4, post=0.3)},
    film=[
        dict(t='slow', T=[(0, 'strike'), (0.25, 'strike'), (1.9, 'pot5-0.9'), (2.8, 'pot5-0.7'), (3.8, 'pot5'), (4.8, 'pot5+0.2')], loose=True, cam=[(0, 540, 960, 1.0), (1.9, 540, 965, 1.02), (3.2, 330, 1305, 1.7)], beat='tick', trails=[(5, 'b5')], rings=[(5, 'yellow', 0, '@pot5'), ((2.2352, 0.0), 'yellow', 0, 1.5)], say=[(0, 2.2, 'Wrong\ncorner.\n*Count it?*', 'hook', dict(at=(628, 1165), size=80)), ('@pot5~+0.1', None, '*Drops.*', 'mid', dict(at=(640, 1120), size=120))]),
        dict(t='two', T=[(0, 0.05), (2.8, 0.75)], loose=True, cam=[(0, 540, 960, 1.0), (2.8, 540, 960, 1.04)], beat='low', say=[(0, None, 'Call-shot: *turn over.*\nAPA: *counts.* You shoot.', 'hook', dict(at=(444, 1180), size=54))]),
        dict(t='two', T=[(0, 'strike-0.07'), (0.3, 'strike'), (1.7, 'pot2+0.2'), (4.4, 'rest-0.05')], loose=True, cam=[(0, 540, 960, 1.0), (1.7, 540, 960, 1.0), (4.4, 540, 960, 1.04)], beat='full', trails=[(2, 'b2')], say=[('@pot2~+0.1', None, 'Does slop count\n*in your bar?*', 'hook', dict(at=(370, 555), size=66))])],
    line=(10.0, 1380), cover=dict(shot=0, at=1.0, text='Count\nit?', xy=(610, 1130)),
    caption='You called one corner. It went in the other, the whole table away.\nAPA: slop counts, except on the 8. Call-shot rules: it stays down and your turn is over.\nWhich does your bar play?\nRunout: play it on iPhone. Link in bio.\n#pool #billiards #8ball #barpool #poolleague', comment='Slop: does it count where you play?')
