"""Open table (one of each went on the break, the 2 and the 14). Dale hits the 3 into the 12 and the 12 drops: he says solids, the ball that dropped makes him stripes. He shoots the 3 anyway: wrong ball first, a foul, and the 3 stays down for you.
hunt/rule-stripe-dropped.mjs: the combo drops the 12 at every aim within 1 degree and 8% of power; each stroke starts where the one before left the balls. Every ruling is the app's own."""
from ..film import FULL
B = {0: [1.7668, 0.543], 1: [1.1123, 0.4826], 3: [2.0848, 0.2949], 4: [0.7112, 0.8506], 5: [0.8821, 0.2675], 6: [0.9032, 0.8405], 7: [1.2827, 1.066], 8: [1.5981, 0.0801], 9: [0.7756, 1.0527], 10: [0.9521, 0.1562], 11: [1.2853, 0.1105], 12: [2.1843, 0.0877], 13: [0.7587, 0.4043], 15: [1.9723, 0.6243]}
H = {**{k: v for k, v in B.items() if k != 12}, 0: [1.3779, 0.3886], 3: [2.1644, 0.026]}
S = dict(mode='pass', settings={'names': ['You', 'Dale']}); TR = (2.2656, -0.03)
say = lambda a, b, x, at, sz=84, st='mid': (a, b, x, st, dict(at=at, size=sz)); Z = (632, 520, 2.3)
R = dict(takes={'combo': dict(S, balls=B, aim=-33.8353, power=0.45, rules={'solids': -1, 'turn': 1}, pre=0.5, pull_s=0.4, dt=16, frameMs=16, post=3, max=16), 'his': dict(S, balls=H, aim=-23.447, power=0.3, rules={'solids': 0, 'turn': 1}, pre=0.5, pull_s=0.4, post=3)},
    film=[
        dict(t='combo', T=[(0, 'strike-0.3'), (0.6, 'strike'), (1.1, 'hit3'), (1.5, 'hit12'), (1.9, 'pot12'), (2.6, 'pot12+1.0')], loose=True, cam=[(0, *Z), (2.6, 645, 505, 2.4)], beat='tick', jolt='@pot12', trails=[(3, 'b3'), (12, 'b12')], say=[say(0, None, 'Dale hits a solid.\nA stripe drops. *Solids?*', (560, 1430), 68, 'hook')]),
        dict(t='combo', T=[(0, 'pot12+1.0'), (1.75, 'rest-0.1')], loose=True, cam=FULL, beat='low', rings=[(3, 'yellow', 0, None)], say=[say(0, None, 'Dale: *"Solids.*\n*I hit the 3."*', (440, 1400), 84)]),
        dict(t='his', T=[(0, 'strike-0.4'), (0.9, 'strike'), (1.7, 'pot3'), (2.3, 'rest-0.05')], loose=True, cam=FULL, beat='low', trails=[(3, 'b3')], rings=[(3, 'yellow', 0, '@pot3')], say=[say(0, None, 'So he shoots\n*the 3.*', (440, 1400), 100)]),
        dict(t='his', T=[(0, 'rest+0.1'), (3.0, 'rest+2.6')], loose=True, hud='keep', cam=FULL, beat='low', say=[say(0, 1.45, 'Foul.\n*Ball in hand.*', (440, 1400), 100), say(1.55, None, 'His 3\n*counts for you.*', (440, 1400), 92)]),
        dict(t='his', T=[(0, 'rest-0.12'), (2.95, 'rest-0.03')], hud=False, cam=[(0, 431, 924, 1.15), (2.95, 431, 924, 1.2)], beat='full', rack=0, say=[say(0, 1.25, 'Solids?\n*No. Stripes.* (APA)', (540, 1480), 74, 'hook'), say(1.25, None, 'Who says\n*"I hit mine first"?*', (540, 1480), 70, 'hook')])],
    line=(10.7, 1545), cover=dict(shot=0, at=1.3, text='Solids or\nstripes?', xy=(500, 1462), size=110),
    caption='Open table. He hit a solid into a stripe and the stripe dropped.\nAPA: the ball that is legally pocketed decides. He is stripes.\nBCA and world rules: only a ball you called decides. No call on the 12? Still open.\nRunout: play it on iPhone. Link in bio.\n#pool #billiards #8ball #barpool #poolleague', comment='Who argues every open table where you play?')
