"""9-ball, last ball: you cut the 9 in and the cue ball comes off the side rail into the side pocket. No loss: the app spots the 9 and gives Lou the cue ball in hand; he rattles it and you make it clean (hunt/rule-nine-and-scratch.mjs, hunt/rule-nine-and-scratch-miss.mjs)."""
NINE = [1.6764, 0.5588]
T0 = dict(balls={0: [1.4499, 0.168], 9: [1.648, 0.7028]}, aim=73.1625, power=0.55, tip=[0, 0.2])
T1 = dict(balls={0: [1.1964, 0.8052], 9: NINE}, aim=-24.4075, power=0.5, tip=[0, -0.15])
T2 = dict(balls={0: [1.8401, 0.8963], 9: [1.9295, 0.5771]}, aim=-77.0812, power=0.45, tip=[0, -0.2])
S = dict(mode='pass', game=9, settings={'names': ['You', 'Lou']}, dt=16, frameMs=16)
R = dict(takes={'you': dict(S, **T0, pre=1.2, pull_s=0.5, aims=[[0, 69], [0.8, 74], [1.1, 73.1625]], post=5, max=16),
                'spot': dict(S, balls={0: [0.5578, 0.5588], 9: NINE}, aim=90, power=0.12, rules={'turn': 1, 'hand': 'any', 'note': 'Foul: scratch.', 'foul': True}, pre=2.3, pull_s=0.2, post=0.3, max=12),
                'lou': dict(S, **T1, rules={'turn': 1, 'hand': 'any'}, pre=1.9, pull_s=0.5, aims=[[0, -27], [1.0, -23.6], [1.5, -24.4075]], post=0.3, max=14),
                'win': dict(S, **T2, pre=0.9, pull_s=0.5, aims=[[0, -79], [0.5, -77.0812]], post=0.3, max=14)},
    film=[
        dict(t='you', T=[(0, 0.05), (1.45, 'strike'), (1.75, 'hit9'), (2.1, 'hit9+0.35')], loose=True, cam=[(0, 540, 960, 1.0), (2.1, 530, 950, 1.04)], beat='tick', rings=[(9, 'yellow', 0, 1.7), (0, 'yellow', 0, 1.4)],
             say=[(0, None, 'Make the 9 and\nscratch. *Who wins?*', 'hook', dict(at=(448, 1290), size=68))]),
        dict(t='you', T=[(0, 'hit9+0.35'), (0.8, 'pot9'), (1.4, 'pot9+0.7'), (3.15, 'pot0'), (4.0, 'pot0+0.4')], loose=True, cam=[(0, 430, 600, 1.5), (0.8, 330, 480, 1.9), (1.4, 340, 560, 1.8), (2.5, 600, 850, 2.0), (4.0, 622, 872, 2.12)], beat='tick', rings=[((1.1176, -0.065), 'yellow', 1.5, 3.15)], trails=[(9, 'b9'), (0, 'white')],
             say=[('@pot9~+0.05', 1.95, '9 in.', 'mid', dict(at=(740, 760), size=130)), ('@pot0~+0.05', None, '*Scratch.*', 'mid', dict(at=(480, 1320), size=140)), (1.95, '@pot0', 'Cue ball\n*still rolling...*', 'mid', dict(at=(680, 420), size=80))]),
        dict(t='you', T=[(0, 'rest+0.47'), (0.45, 'rest+0.55')], loose=True, cam=(445, 560, 2.0), beat='low', say=[(0, None, 'Nobody yet.', 'hook', dict(at=(540, 1340), size=108))]),
        dict(t='spot', T=[(0, 0.05), (1.8, 1.9)], loose=True, cam=[(0, 445, 560, 2.0), (1.8, 445, 560, 2.15)], beat='low', rings=[(9, 'yellow', 0.1, None)], say=[(0, None, 'Nobody yet.\n*The 9 spots.*', 'hook', dict(at=(540, 1400), size=108))]),
        dict(t='lou', T=[(0, 0.5), (1.3, 1.9), (1.6, 'strike-0.1'), (1.7, 'strike')], loose=True, cam=[(0, 540, 960, 1.0), (1.7, 530, 950, 1.05)], beat='tick', rings=[(0, 'yellow', 0, 1.1), ((2.265, -0.03), 'yellow', 0.6, None)], say=[(0, None, 'But Lou gets\n*ball in hand.*', 'hook', dict(at=(430, 1290), size=84))]),
        dict(t='lou', T=[(0, 'strike'), (0.25, 'hit9'), (0.9, 'rail9'), (1.3, 'rail9#2'), (2.3, 'rail9#2+2')], loose=True, cam=[(0, 480, 620, 1.6), (0.9, 640, 400, 2.3), (2.3, 560, 480, 2.0)], beat='hold', rings=[((2.265, -0.03), 'yellow', 0, 0.9)], trails=[(9, 'b9')], sfx=[('@rail9', 'rail', -6), ('@rail9#2', 'rail', -8)], say=[('@rail9~+0.05', None, 'He *misses.*', 'mid', dict(at=(615, 1410), size=116))]),
        dict(t='win', T=[(0, 'strike-0.5'), (0.5, 'strike'), (0.7, 'hit9'), (1.1, 'pot9'), (2.4, 'pot9+0.5')], loose=True, cam=[(0, 540, 560, 1.6), (1.1, 620, 440, 2.0), (2.4, 600, 470, 1.95)], beat='full', rack=('@pot9~+0.2', 165, 219), rings=[((2.265, -0.03), 'yellow', 0, 1.1)], trails=[(9, 'b9')], say=[(0, '@pot9', '*Your* turn.', 'mid', dict(at=(630, 1370), size=104)), ('@pot9~+0.1', None, 'Clean.\n*Now you win.*', 'mid', dict(at=(545, 1430), size=92))]),
        dict(t='win', T=[(0, 'pot9+0.5'), (3.15, 'rest-0.05')], loose=True, cam=[(0, 540, 960, 1.0), (3.15, 530, 945, 1.05)], beat='full', rack=('0', 165, 219), say=[(0, None, '9 in, then scratch:\n8-ball: *you lose.*\n9-ball: *it spots.*', 'hook', dict(at=(440, 1200), size=68))])],
    line=(15.9, 1410), cover=dict(shot=0, at=0.8, text='Who\n*wins?*', xy=(430, 1200), size=150),
    caption='You made the 9 and the cue ball went in after it.\nIn 8-ball that loses the game. In 9-ball the 9 goes back on the spot and he gets ball in hand.\nWorld rules and APA both spot it.\nRunout: play it on iPhone. Link in bio.\n#pool #billiards #9ball #poolrules #poolleague', comment='Did you think that was a loss?')
