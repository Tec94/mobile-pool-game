"""A $400 cue scratches on its first break with nothing down; the buddy takes ball in hand on that same table and runs out to the 8 with a house cue. One real break, then eight strokes, each from where the last one stopped (hunt/story-new-cue-run.mjs)."""
A = {0: [0.4, 0.7], 1: [1.687582, 0.558831], 2: [1.737305, 0.587426], 3: [1.787153, 0.616281], 4: [1.836982, 0.644973], 5: [1.88674, 0.443976], 6: [1.886553, 0.616228], 7: [1.836959, 0.530109], 8: [1.787142, 0.558793], 9: [1.73745, 0.530082], 10: [1.787195, 0.501253], 11: [1.836941, 0.472616], 12: [1.886647, 0.673629], 13: [1.886552, 0.501362], 14: [1.836899, 0.587566], 15: [1.886708, 0.558843]}
RUN = [
    dict(balls={0: [0.2889, 0.1432], 1: [0.262, 0.452], 2: [1.59, 0.807], 3: [1.659, 0.863], 4: [1.752, 0.792], 5: [1.244, 0.473], 6: [1.219, 0.843], 7: [1.838, 0.532], 8: [1.788, 0.564], 9: [0.196, 1.01], 10: [0.335, 1.06], 11: [0.461, 1.077], 12: [0.181, 1.084], 13: [1.31, 1.087], 14: [1.857, 0.597], 15: [1.244, 1.08]}, aim=23.5171, power=0.55, tip=[0, 0.25]),
    dict(balls={0: [1.7619, 0.7418], 1: [0.262, 0.452], 2: [1.59, 0.807], 3: [1.659, 0.863], 5: [1.244, 0.473], 6: [1.219, 0.843], 7: [1.838, 0.532], 8: [1.788, 0.564], 9: [0.196, 1.01], 10: [0.335, 1.06], 11: [0.461, 1.077], 12: [0.181, 1.084], 13: [1.31, 1.087], 14: [1.857, 0.597], 15: [1.244, 1.08]}, aim=-157.108, power=0.55, tip=[0, -0.25]),
    dict(balls={0: [0.9015, 0.7888], 1: [0.262, 0.452], 2: [1.59, 0.807], 3: [1.659, 0.863], 6: [1.219, 0.843], 7: [1.838, 0.532], 8: [1.788, 0.564], 9: [0.196, 1.01], 10: [0.335, 1.06], 11: [0.461, 1.077], 12: [0.181, 1.084], 13: [1.31, 1.087], 14: [1.857, 0.597], 15: [1.244, 1.08]}, aim=-154.7286, power=0.55, tip=[0, 0.25]),
    dict(balls={0: [1.5602, 0.8361], 2: [1.7129, 0.7986], 3: [1.659, 0.863], 6: [1.219, 0.843], 7: [1.838, 0.532], 8: [1.788, 0.564], 9: [0.196, 1.01], 10: [0.335, 1.06], 11: [0.461, 1.077], 12: [0.181, 1.084], 13: [1.31, 1.087], 14: [1.857, 0.597], 15: [1.244, 1.08]}, aim=3.177, power=0.55, tip=[0, 0.25]),
    dict(balls={0: [1.8532, 0.615], 2: [1.9124, 0.8898], 6: [1.219, 0.843], 7: [2.1084, 0.3458], 8: [1.584, 0.2063], 9: [0.196, 1.01], 10: [0.335, 1.06], 11: [0.461, 1.077], 12: [0.181, 1.084], 13: [1.31, 1.087], 14: [2.1464, 0.4858], 15: [1.244, 1.08]}, aim=86.9, power=0.55, tip=[0, 0.25]),
    dict(balls={0: [0.766, 0.6781], 6: [1.219, 0.843], 7: [2.1084, 0.3458], 8: [1.584, 0.2063], 9: [0.196, 1.01], 10: [0.335, 1.06], 11: [0.461, 1.077], 12: [0.181, 1.084], 13: [1.31, 1.087], 14: [2.1464, 0.4858], 15: [1.244, 1.08]}, aim=20.8588, power=0.55, tip=[0, 0.25]),
    dict(balls={0: [1.948, 0.8056], 7: [2.1084, 0.3458], 8: [1.584, 0.2063], 9: [0.196, 1.01], 10: [0.335, 1.06], 11: [0.461, 1.077], 12: [0.181, 1.084], 13: [1.31, 1.087], 14: [2.1464, 0.4858], 15: [1.244, 1.08]}, aim=-70.8727, power=0.28, tip=[0, -0.25]),
    dict(balls={0: [2.1164, 0.307], 8: [1.584, 0.2063], 9: [0.196, 1.01], 10: [0.335, 1.06], 11: [0.461, 1.077], 12: [0.181, 1.084], 13: [1.31, 1.087], 14: [2.1464, 0.4858], 15: [1.244, 1.08]}, aim=-168.6587, power=0.55, tip=[0, -0.25])]      # Sam's 4, 5, 1, 3, 2, 6, 7 and the 8: each from where the last one stopped
ORDER = [4, 5, 1, 3, 2, 6, 7, 8]
P = dict(mode='pass', settings={'names': ['You', 'Sam']}, tip=[0, 0]); K = dict(P, pull=0.95, pull_s=0.5, rules={'phase': 'break', 'solids': -1, 'hand': False, 'turn': 0}); H = dict({k: v for k, v in P.items() if k != 'tip'}, pull_s=0.3, post=0.3, max=12)
N = dict(at=(640, 1215), size=170, name='SAM: BALLS MADE')
TABLE = [(0, 431, 924, 1.2), (1.0, 431, 924, 1.2)]


def go(n, b, d, **kw):
    """one stroke of the run-out, from the strike to the drop in d seconds; n balls are down before it"""
    return dict(dict(t=f'r{b}', T=[(0, 'strike-0.06'), (d, f'pot{b}+0.08')], cam=TABLE, loose=True, hud=False, beat='full', rings=[(b, 'yellow', 0, 0.3)], count=dict(N, keys=[(0, str(n)), (f'@pot{b}', str(n + 1))])), **kw)


R = dict(money=True, takes={'new': dict(K, balls=A, aim=-5.3569, speed=9.4, pre=0.5, post=2.0), 'r4': dict(H, **{**RUN[0], 'pre': 1.2, 'aims': [[0, 24.4], [0.4, RUN[0]['aim']]]}, rules={'solids': -1, 'turn': 1, 'hand': 'kitchen'}),
    **{f'r{b}': dict(H, **q, pre=0.3, rules={'solids': 1, 'turn': 1}) for b, q in list(zip(ORDER, RUN))[1:7]}, 'r8': dict(H, **{**RUN[7], 'pre': 0.3, 'post': 3.2}, rules={'solids': 1, 'turn': 1, 'call': 0})},
    film=[
        dict(t='new', T=[(0, 'strike-0.3'), (0.3, 'strike'), (1.7, 'strike+1.6'), (2.2, 'pot0-1.3'), (3.5, 'pot0'), (4.0, 'pot0+0.5')], loose=True, cam=[(0, 540, 960, 1.0), (1.4, 540, 960, 1.0), (2.3, 330, 850, 2.0), (4.0, 290, 860, 2.3)], beat='full', rings=[(0, 'yellow', 1.5, '@pot0~-0.1')], say=[(0, 1.5, 'New cue. $400.\n*First break.*', 'hook', dict(at=(444, 1110), size=76)), ('@pot0', None, '*Scratch.*', 'mid', dict(at=(660, 1250), size=120))]),
        dict(t='new', T=[(0, 'pot0+0.9'), (1.6, 'rest-0.4')], beat='low', say=[(0, 0.6, 'Nothing down.', 'mid', dict(at=(444, 1130), size=92)), (0.62, None, '*"It\'s the tip."*', 'mid', dict(at=(444, 1130), size=92))]),   # cut before the next player aims
        dict(t='r4', T=[(0, 'strike-1.45'), (1.6, 'strike'), (2.5, 'pot4'), (2.8, 'pot4+0.3')], beat='full', rings=[(4, 'yellow', 0, 1.6)], say=[(0, 1.65, 'Sam.\n*Ball in hand.*\n*House cue.*', 'mid', dict(at=(312, 1130), size=68))], count=dict(N, at=(575, 1215), keys=[('@pot4', '1')])),
        go(1, 5, 0.8), go(2, 1, 0.7), go(3, 3, 0.6), go(4, 2, 0.65), go(5, 6, 0.7), go(6, 7, 1.0, T=[(0, 'strike-0.06'), (0.9, 'pot7'), (1.6, 'rest-0.02')]),
        dict(t='r8', T=[(0, 'strike-0.3'), (0.3, 'strike'), (2.1, 'pot8'), (2.3, 'pot8+0.25')], loose=True, hud=False, cam=[(0, 560, 760, 1.35), (0.6, 560, 800, 1.35), (1.9, 600, 1280, 1.6), (2.3, 600, 1290, 1.6)], beat='low', rings=[('P0', 'yellow', 0, '@pot8')], trails=[(8, 'b8')], say=[(0, 1.4, 'Just *the 8.*', 'mid', dict(at=(400, 1180), size=110))]),
        dict(t='r8', T=[(0, 'rest+0.8'), (2.1, 'rest+0.9')], loose=True, cam=[(0, 540, 960, 1.0), (2.1, 540, 930, 1.06)], only=(540, -8172, 9000), beat='full', say=[(0, None, 'Still\n*the tip?*', 'mid', dict(at=(540, 1080), size=150))])],
    line=(15.75, 1400), cover=dict(shot=0, at=0.1, text='$400 cue', xy=(444, 1000), size=110),
    caption='$400 on a new cue. First break: scratch, nothing down.\nSam took ball in hand with a house cue and ran out.\nWho do you know that buys the cue before the practice?\nRunout: play it on iPhone. Link in bio.\n#pool #billiards #8ball #barpool #poolleague', comment='Was it the tip?')
