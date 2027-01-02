"""One 9-ball break for $50: the 9 hits the point of the side pocket, jumps it, runs the whole right rail and drops in the corner. Nothing else drops, no scratch: Sam wins in one stroke."""
B = {0: [0.3503, 0.8661], 1: [1.590652, 0.558708], 2: [1.640399, 0.530157], 3: [1.640519, 0.587432], 4: [1.69029, 0.501385], 5: [1.690098, 0.616165], 6: [1.739952, 0.530046], 7: [1.739908, 0.587469], 8: [1.789614, 0.558748], 9: [1.69025, 0.558877]}
S = dict(game=9, mode='pass', settings={'names': ['You', 'Sam']}, balls=B, aim=-14.2086, speed=9.5858, tip=[0, 0], pull=0.95, rules={'phase': 'break', 'turn': 1, 'breaker': 1, 'hand': False})
H = 'Sam breaks. $50 a rack.\n*You never shoot.*'
R = dict(money=True, takes={'slow': dict(S, pre=0.1, pull_s=0.5, dt=8, frameMs=8, post=0.1, max=17)},
    film=[
        dict(t='slow', T=[(0, 'strike-0.1'), (0.5, 'strike')], beat='tick', rings=[(9, 'yellow', 0, None)], say=[(0, None, H, 'hook', dict(at=(600, 1300), size=66))]),
        dict(t='slow', T=[(0, 'strike+0.03'), (0.7, 'strike+2.6'), (1.5, 'rail9-1.2'), (2.4, 'rail9-0.1'), (3.8, 'rail9#2+0.3')], loose=True, hud=False, cam=[(0, 445, 969, 1.3), (0.7, 600, 800, 1.85), (1.9, 610, 880, 1.9), (3.8, 610, 930, 2.1)], beat='tick', jolt=0.1, rings=[(9, 'yellow', -0.5, 1.9)], trails=[(9, 'b9')],
             say=[(-0.5, 1.6, H, 'hook', dict(at=(600, 1300), size=66)), ('@rail9~+0.1', None, 'Off the\n*jaw...*', 'mid', dict(at=(215, 740), size=96))]),
        dict(t='slow', T=[(0, 'rail9#2+0.3'), (1.5, 'pot9-2.6'), (3.2, 'pot9'), (5.9, 'pot9+1.1'), (7.9, 'pot9+1.6')], loose=True, cam=[(0, 610, 930, 2.1), (0.7, 600, 1330, 2.05), (2.3, 600, 1330, 2.05), (3.2, 620, 1390, 2.35), (5.9, 620, 1430, 2.6), (7.3, 445, 1000, 1.32), (7.9, 445, 985, 1.31)], hud=False, beat='low', rings=[(9, 'yellow', -0.5, 1.0)], trails=[(9, 'b9')],
             say=[(0.3, 2.9, 'Still *rolling...*', 'mid', dict(at=(500, 620), size=92)), ('@pot9', '@pot9~+1.1', '*9 on\nthe break.*', 'mid', dict(at=(400, 760), size=104)), ('@pot9~+1.1', 5.9, 'One stroke.\n*Pay Sam.*', 'mid', dict(at=(400, 760), size=104))])],
    line=(10.2, 1250), cover=dict(shot=1, at='@rail9~-0.1', text='$50 on\n*the 9*', xy=(325, 1500)),
    caption='$50 a rack, 9-ball, and Sam has the break.\nThe 9 hits the point of the side pocket and comes out. Then it runs the whole rail and drops in the corner.\nWho do you know that does this every time money is on the table?\nRunout: play it on iPhone. Link in bio.\n#pool #billiards #9ball #poolleague #barpool', comment='Have you ever lost a rack without getting out of your chair?')
