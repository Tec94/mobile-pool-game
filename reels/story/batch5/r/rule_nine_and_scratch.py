"""9-ball, last ball: you cut the 9 in and the cue ball comes off the side rail into the side pocket. No loss: the app spots the 9 and gives Lou the cue ball in hand; he makes it from there (hunt/rule-nine-and-scratch.mjs)."""
NINE = [1.6764, 0.5588]
T0 = dict(balls={0: [1.4499, 0.168], 9: [1.648, 0.7028]}, aim=73.1625, power=0.55, tip=[0, 0.2])
T1 = dict(balls={0: [1.4289, 0.8063], 9: NINE}, aim=-45, power=0.45, tip=[0, -0.15])
S = dict(mode='pass', game=9, settings={'names': ['You', 'Lou']}, dt=16, frameMs=16)
R = dict(takes={'you': dict(S, **T0, pre=1.2, pull_s=0.5, aims=[[0, 69], [0.8, 74], [1.1, 73.1625]], post=5, max=16),
                'spot': dict(S, balls={0: [0.5578, 0.5588], 9: NINE}, aim=90, power=0.12, rules={'turn': 1, 'hand': 'any', 'note': 'Foul: scratch.', 'foul': True}, pre=2.3, pull_s=0.2, post=0.3, max=12),
                'lou': dict(S, **T1, rules={'turn': 1, 'hand': 'any'}, pre=1.9, pull_s=0.5, aims=[[0, -50], [1.0, -44], [1.5, -45]], post=5, max=14)},
    film=[
        dict(t='you', T=[(0, 0.05), (1.45, 'strike'), (1.75, 'hit9'), (2.1, 'hit9+0.35')], loose=True, cam=[(0, 540, 960, 1.0), (2.1, 530, 950, 1.04)], beat='tick', rings=[(9, 'yellow', 0, 1.7), (0, 'yellow', 0, 1.4)],
             say=[(0, None, 'Make the 9 and\nscratch. *Who wins?*', 'hook', dict(at=(448, 1290), size=68))]),
        dict(t='you', T=[(0, 'hit9+0.35'), (0.8, 'pot9'), (1.4, 'pot9+0.7'), (3.15, 'pot0'), (4.3, 'pot0+0.5')], loose=True, cam=[(0, 430, 600, 1.5), (0.8, 330, 480, 1.9), (1.4, 340, 560, 1.8), (2.5, 600, 850, 2.0), (4.3, 622, 872, 2.12)], beat='hold', rings=[((1.1176, -0.065), 'yellow', 1.5, 3.15)], trails=[(9, 'b9'), (0, 'white')],
             say=[('@pot9~+0.05', 1.95, '9 in.', 'mid', dict(at=(740, 620), size=130)), ('@pot0~+0.05', None, '*Scratch.*', 'mid', dict(at=(480, 1320), size=140)), (1.95, '@pot0', 'Cue ball\n*still rolling...*', 'mid', dict(at=(680, 420), size=80))]),
        dict(t='you', T=[(0, 'rest+0.47'), (0.45, 'rest+0.55')], loose=True, cam=(445, 560, 2.0), beat='low', say=[(0, None, 'Nobody yet.', 'hook', dict(at=(540, 1340), size=108))]),
        dict(t='spot', T=[(0, 0.05), (2.1, 2.15)], loose=True, cam=[(0, 445, 560, 2.0), (2.1, 445, 560, 2.15)], beat='low', rings=[(9, 'yellow', 0.1, None)], say=[(0, None, 'Nobody yet.\n*The 9 spots.*', 'hook', dict(at=(540, 1400), size=108))]),
        dict(t='lou', T=[(0, 0.05), (1.8, 1.8), (2.2, 'strike-0.1'), (2.3, 'strike')], loose=True, cam=[(0, 540, 960, 1.0), (2.3, 530, 950, 1.05)], beat='tick', rings=[(0, 'yellow', 0, 1.3), ((2.265, -0.03), 'yellow', 1.0, None)], say=[(0, None, 'But Lou gets\n*ball in hand.*', 'hook', dict(at=(430, 1230), size=84))]),
        dict(t='lou', T=[(0, 'strike'), (0.3, 'hit9'), (1.5, 'pot9'), (2.6, 'pot9+0.42'), (5.0, 'pot9+0.5')], loose=True, cam=[(0, 480, 560, 1.7), (1.5, 620, 440, 2.1), (2.6, 620, 440, 2.2), (3.1, 540, 960, 1.0), (5.0, 540, 950, 1.03)], beat='full', rack=('@pot9~+0.2', 165, 219), rings=[((2.265, -0.03), 'yellow', 0, 1.5)], trails=[(9, 'b9')], say=[(0, '@pot9', 'He has to\n*make it.*', 'mid', dict(at=(330, 760), size=100)), ('@pot9~+0.1', 2.6, '*Now*\nLou wins.', 'mid', dict(at=(330, 760), size=116)), (2.65, None, '8-ball: *you lose.*\n9-ball: *it spots.*', 'hook', dict(at=(448, 1290), size=68))]),
        dict(t='lou', T=[(0, 'rest+0.37'), (1.4, 'rest+0.44')], loose=True, cam=[(0, 540, 960, 1.0), (1.4, 540, 945, 1.04)], beat='full', say=[(-9, None, '8-ball: *you lose.*\n9-ball: *it spots.*', 'hook', dict(at=(540, 930), size=92))])],
    line=(15.1, 1300), cover=dict(shot=0, at=0.8, text='Who\n*wins?*', xy=(430, 1200), size=150),
    caption='You made the 9 and the cue ball went in after it.\nIn 8-ball that loses the game. In 9-ball the 9 goes back on the spot and he gets ball in hand.\nWorld rules and APA both spot it.\nRunout: play it on iPhone. Link in bio.\n#pool #billiards #9ball #poolrules #poolleague', comment='Did you think that was a loss?')
