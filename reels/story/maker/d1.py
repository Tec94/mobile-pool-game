"""Devlog 1, "You said: use spin". Brief: DEVLOG1.md, takes: d1_takes.py. python -m reels.story.maker.d1 [shots [name ...]]"""
from .m1 import BALLS, DRAW
from .reel import main

LINES = ['You keep telling me the same thing.', 'Use spin.', 'Fair.', "Here's shot B again,", 'with backspin this time.', 'The three drops,', 'and the white stays up.', 'You were right.', 'And with no spin,', 'a firmer hit works too.', 'I played it too soft.',
         'Spin is in the game.', 'Top.', 'Back.', 'Left.', 'And right.', "It's live now.", 'What did I get wrong this time?', "That's devlog one.", 'Runout.', 'Play it on iPhone.', 'Link in bio.']
M1 = '../maker-m1/takes/'
word = lambda x, dot, px=700: [(x, (px, 560), 'yellow', 0, 120, 1), (dot, (px, 380), 'white', 0, 80, 3)]
AIM = [(0, 552, 1039, 1.08), (1.4, 552, 1034, 1.095)]                    # the table with the app's power bar and spin dial, under its name row
HALF, FULL = 0.3, 0.6                                                    # where the app's dial draws the dot at tip 0.165 and 0.33
dial = lambda x, dot, power: [(dot, (275, 500), 'white', 0, 105, 3), (x, (285, 680), 'yellow', 0, 76, 1), (power, (285, 780), 'white', 0, 70, 1)]
SIDE = [(0, 225, 1075, 3.0)] * 2
S = {   # the comments are viewers' own rows under the Dec 17 reel, as written
    'open': ('l0', 'plain', [(0, 0.45), (0.35, 0.8), (4.2, 3.25)], [(0, 500, 1005, 1.5), (3.5, 505, 1000, 1.52)], dict(trails=[('0', 'white')], labels=[('use some effect lol', (64, 440), 'white', 0.35, 56, 2), ('depends on the spin', (64, 560), 'white', 1.1, 56, 2), ('USE SPIN', (64, 690), 'white', 1.93, 72, 2), ('LAST TIME: SHOT B', (300, 812), 'yellow', -1, 52, 1), ('NO SPIN', (171, 878), 'yellow', -1, 52, 1), ('WHITE DROPS', (370, 965), 'red', 2.95, 76, 1)])),
    'aim': ('l2+0.62', 'back', [(0, 0.45), (0.45, 0.8), (1.35, 0.82)], AIM, dict(clean=False, labels=dial('BACKSPIN', f'0,{HALF}', '40% POWER'))),
    'back': ('l4', 'back', [(0, 0.8), (1.65, 3.78), (2.45, 4.05)], [(0, 445, 925, 1.36)] * 2, dict(trails=[('0', 'yellow'), ('3', 'b3')], labels=[('BACKSPIN', (290, 740), 'yellow', 0, 60, 1), ('40% POWER', (290, 830), 'white', 0, 60, 1)])),
    'stay': ('l6+0.35', 'back', [(0, 2.4), (1.6, 3.8), (2.4, 4.1)], [(0, 610, 1030, 2.2), (2.0, 620, 1020, 2.4)], dict(trails=[('0', 'yellow')], ghosts=[('plain', '0', 'red', 0)], labels=[('NO SPIN', (780, 640), 'red', 0, 72, 1), ('BACKSPIN', (330, 900), 'yellow', 0, 72, 1)])),
    'aim2': ('l8', 'firm', [(0, 0.45), (0.45, 0.8), (1.1, 0.82)], AIM, dict(clean=False, labels=dial('NO SPIN', '0,0', '65% POWER'))),
    'firm': ('l9', 'firm', [(0, 0.82), (1.0, 1.95), (1.6, 2.5)], [(0, 445, 925, 1.36)] * 2, dict(trails=[('0', 'white'), ('3', 'b3')], labels=[('NO SPIN', (290, 740), 'yellow', 0, 60, 1), ('65% POWER', (290, 830), 'white', 0, 60, 1)])),
    'soft': ('l10', 'plain', [(0, 1.75), (1.15, 2.9), (1.4, 3.1)], [(0, 610, 1000, 2.2)] * 2, dict(trails=[('0', 'red')], labels=[('NO SPIN', (330, 480), 'white', 0, 72, 1), ('40% POWER', (330, 580), 'red', 0, 72, 1)])),
    'game': ('l11', 'back', [(0, 0.25), (1.6, 0.75)], [(0, 330, 625, 2.2), (1.5, 330, 635, 2.35)], dict(dim=0.4, labels=[('SPIN', (540, 1080), 'yellow', 0, 150, 1)] + [(d, (540, 740), 'white', s, 220, 3) for s, d in ((0, '0,0'), (0.35, f'0,-{FULL}'), (0.65, f'0,{FULL}'), (0.95, f'-{FULL},0'), (1.25, f'{FULL},0'))])),
    'top': ('l12', M1 + 'follow', [(0, 0.95), (0.9, 2.9)], [(0, 285, 583, 2.4)] * 2, dict(trails=[('0', 'white')], marks=[((1.5903, 0.7401), 'white', 0)], labels=word('TOP', f'0,-{FULL}'))),
    'draw': ('l13', M1 + 'drawslow', [(0, 0.8), (0.2, 1.2), (1.0, 5.2)], {'ball': '0', 'z': 2.9, 'box': (240, 540, 640, 1300), 'lag': 0.1}, dict(trails=[('0', 'white')], marks=[((1.7768, 0.9425), 'white', 0.1)], labels=word('BACK', f'0,{FULL}', 800))),
    'left': ('l14', 'left', [(0, 1.05), (0.9, 1.75)], SIDE, dict(trails=[('0', 'yellow')], twin=(M1 + 'side0', '0'), labels=word('LEFT', f'-{FULL},0'))),
    'right': ('l15', M1 + 'side', [(0, 0.95), (0.9, 1.8)], SIDE, dict(trails=[('0', 'yellow')], twin=(M1 + 'side0', '0'), labels=word('RIGHT', f'{FULL},0'))),
    'live': ('l16+0.08', M1 + 'brk', [(0, 0.5), (1.3, 1.8)], [(0, 444, 640, 2.4), (0.3, 444, 640, 2.4), (1.2, 480, 885, 1.4)], dict(trails=BALLS, labels=[('LIVE NOW', (64, 1160), 'yellow', 0, 80, 2)])),
    'ask': ('l17', M1 + 'brk', [(0, 1.68), (3.2, 4.9)], [(0, 480, 885, 1.4)] * 2, dict(dim=0.5)),
    'end': ('l19', M1 + 'brk', [(0, 4.8), (4.2, 9.0)], [(0, 480, 800, 1.5), (4.2, 480, 800, 1.7)], dict(trails=BALLS, dim=0.22, after='name'))}
R = dict(stem='maker-d1', vo='t5', lines=LINES, hl=['same', 'spin.', 'backspin', 'drops,', 'stays', 'right.', 'firmer', 'soft.', 'Top.', 'Back.', 'Left.', 'Right.', 'live', 'wrong', 'devlog', 'Runout.', 'iPhone.'], shots=S, tag='DEVLOG 1', brand=[['l7', 'l8', 385]], quiet=('stay', 'ask', 'end'), ask='What did I get wrong this time?', logo=25.31, tail=0.4,
         cover={'at': 2.4, 'text': 'You said: / use spin', 'y': 1080},
         ig_caption='Devlog 1: you said use spin, so I tried shot B again.\nHalf backspin: the 3 drops and the white stays up. No spin and a firmer hit works too. I played it too soft.\nTop, back, left and right spin are live now.\nPlay it on iPhone. Link in bio.\n#pool #billiards #8ball #indiedev #devlog\nWhat did I get wrong this time?')

if __name__ == '__main__': main(R)
