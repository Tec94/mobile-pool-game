"""Al's 3 hangs in the top left corner behind your 10. He drives the 10 into it, the 3 drops and he claims the table. The cue ball touched your 10 first: wrong ball first, a foul in APA, BCA and world rules; the 3 stays down, and your 10 is left in the jaws for your ball in hand.
hunt/rule-his-ball-first.mjs: the 3 drops at every aim within 0.4 degrees and 6% of power, and no straight shot on it is open."""
REST = {1: [0.061, 0.3926], 6: [0.3437, 0.4419], 8: [1.31, 0.9421], 12: [1.7039, 0.6325], 15: [0.3094, 0.1195]}
S = dict(mode='pass', settings={'names': ['You', 'Al']}, tip=[0, 0], pull_s=0.4)
AL = dict(S, balls={0: [1.3773, 0.5764], 3: [2.1706, 1.0638], 10: [2.0038, 0.9543], **REST}, aim=30.8062, power=0.25, rules={'turn': 1, 'solids': 1}, pre=0.5)
say = lambda a, b, x, at, size=92: (a, b, x, 'hook', dict(at=at, size=size)); NEAR = (250, 570, 2.4); TOUCH = (225, 490, 3.0)
R = dict(takes={'al': dict(AL, dt=16, frameMs=16, post=2.5, max=14), 'slow': dict(AL, dt=8, frameMs=8, post=0.1, max=9),
                'ten': dict(S, balls={0: [1.5719, 0.8991], 10: [2.1675, 1.0796], **REST}, aim=14.081, power=0.25, rules={'turn': 0, 'solids': 1, 'hand': 'any'}, pre=0.5, dt=16, frameMs=16, post=0.1, max=12)},
    film=[
        dict(t='al', T=[(0, 'strike-0.5'), (0.7, 'strike'), (1.3, 'hit10'), (2.2, 'pot3'), (3.25, 'pot3+2.6')], loose=True, cam=[(0, 540, 960, 1.0), (1.0, 540, 955, 1.02), (1.01, *NEAR), (3.25, 250, 570, 2.5)], beat='tick', trails=[(3, 'b3'), (10, 'b10')], rings=[(3, 'yellow', 0, '@pot3')],
             say=[say(0, 2.2, 'He used *your ball*\nto make his. *Legal?*', (444, 1180), 72), say('@pot3~+0.06', None, '*The 3 drops.*', (444, 1180), 100)]),
        dict(t='al', T=[(0, 'pot3+2.6'), (1.7, 'rest-0.04')], loose=True, cam=[(0, 540, 960, 1.0), (1.7, 540, 950, 1.03)], beat='low', say=[say(0, None, 'Al: *"It went in.\nMy shot."*', (444, 1130), 96)]),
        dict(t='al', T=[(0, 'rest-0.1'), (0.45, 'strike+0.3')], cam=NEAR, beat='low', say=[(0, None, '<<', 'big', dict(at=(540, 1180), size=150))]),
        dict(t='slow', T=[(0, 'hit10-1.4'), (0.9, 'hit10'), (1.5, 'hit10+0.12'), (2.3, 'hit10+1.2')], cam=[(0, *TOUCH), (2.3, 225, 490, 3.1)], hud=False, beat='low', trails=[(0, 'white')], rings=[(10, 'yellow', '@hit10', None)], say=[say('@hit10', None, 'First touch:\n*your 10.*', (400, 1330), 110)]),
        dict(t='al', T=[(0, 'rest+0.1'), (1.7, 'rest+1.9')], loose=True, cam=[(0, 540, 960, 1.0), (1.7, 540, 955, 1.02)], beat='low', say=[say(0, None, 'League rules: *foul.*\n*Ball in hand.*', (444, 1130), 72)]),
        dict(t='ten', T=[(0, 'strike-0.5'), (0.5, 'strike'), (1.1, 'hit10'), (1.6, 'pot10'), (2.1, 'pot10+0.8')], loose=True, rack='@pot10~+0.1', cam=[(0, 540, 960, 1.0), (0.8, 540, 955, 1.02), (0.81, *NEAR), (2.1, 250, 570, 2.5)], beat='full', trails=[(10, 'b10')], rings=[(10, 'yellow', 0, '@pot10')], say=[say(0, None, 'And he left\n*your 10 hanging.*', (444, 1180), 84)]),
        dict(t='ten', T=[(0, 'pot10+0.8'), (3.4, 'rest-0.05')], loose=True, rack=0, cam=[(0, 540, 960, 1.0), (3.4, 540, 950, 1.03)], beat='full', say=[say(0, 1.45, 'Legal? *No.*\nHit *yours first.*', (444, 1110), 84), say(1.45, None, "Who shoots *whatever's\nin the way?*", (444, 1110), 66)])],
    line=(13.0, 1290), cover=dict(shot=0, at=0.4, text='He used\n*your ball*', xy=(444, 1130), size=130),
    caption='His ball was hanging. Yours was in front of it.\nHe shot yours into his and said it went in.\nAPA, BCA and world rules: combos are legal, but the first ball you hit has to be one of yours.\nRunout: play it on iPhone. Link in bio.\n#pool #billiards #8ball #barpool #poolleague', comment="Can you use the other player's ball where you play?")
