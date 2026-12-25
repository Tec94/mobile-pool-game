"""Devlog 1, "You said: use spin". Brief: DEVLOG1.md, takes: d1_takes.py. python -m reels.story.maker.d1 [shots [name ...]]"""
from .m1 import BALLS, DRAW
from .reel import main

LINES = ['You keep telling me the same thing.', 'Use spin.', 'Fair.', "Here's shot B again,", 'with backspin this time.', 'The three drops,', 'and the white stays up.', 'You were right.', 'And with no spin,', 'a firmer hit works too.', 'I played it too soft.',
         'Spin is in the game.', 'Top.', 'Back.', 'Left.', 'And right.', "It's live now.", 'What did I get wrong this time?', "That's devlog one.", 'Runout.', 'Play it on iPhone.', 'Link in bio.']
M1 = '../maker-m1/takes/'
word = lambda x, dot, px=760, y=380: [(x, (px, y + 180), 'yellow', 0, 120, 1), (dot, (px, y), 'white', 0, 80, 3)]
AIM = [(0, 540, 960, 0.955), (1.4, 540, 960, 0.98)]                      # the whole app screen
HALF, FULL = 0.3, 0.6                                                    # where the app's dial draws the dot at tip 0.165 and 0.33
dial = lambda x, dot, power: [(dot, (275, 500), 'white', 0, 105, 3), (x, (285, 680), 'yellow', 0, 76, 1), (power, (285, 780), 'white', 0, 70, 1)]
K = '../maker-m3/takes/'                                                 # the kick: one aim, the spin splits the paths at the rail
S = {   # the comments are viewers' own rows under the Dec 17 reel, as written
    'open': ('l0', 'plain', [(0, 0.45), (0.35, 0.8), (4.2, 3.25)], [(0, 560, 1044, 1.85), (3.5, 563, 1040, 1.88)], dict(trails=[('0', 'white')], labels=[('MY DEC 17 REEL: NO SPIN', (345, 408), 'yellow', -1, 46, 1), ('use some\neffect lol', (64, 600), 'white', 0.35, 70, 2, 1.1), ('depends on\nthe spin', (64, 600), 'white', 1.1, 70, 2, 1.93), ('USE SPIN', (64, 600), 'white', 1.93, 88, 2, 3.0), ('WHITE DROPS', (335, 600), 'red', 3.0, 84, 1)])),
    'aim': ('l2+0.62', 'back', [(0, 0.45), (0.45, 0.8), (1.35, 0.82)], AIM, dict(clean=False, labels=dial('BACKSPIN', f'0,{HALF}', '40% POWER'))),
    'back': ('l4', 'back', [(0, 0.8), (1.65, 3.78), (2.45, 4.05)], [(0, 445, 925, 1.36)] * 2, dict(trails=[('0', 'yellow'), ('3', 'b3')], labels=[('BACKSPIN', (290, 740), 'yellow', 0, 60, 1), ('40% POWER', (290, 830), 'white', 0, 60, 1)])),
    'stay': ('l6+0.35', 'back', [(0, 2.4), (1.6, 3.8), (2.4, 4.1)], [(0, 610, 1030, 2.2), (2.0, 620, 1020, 2.4)], dict(trails=[('0', 'yellow')], ghosts=[('plain', '0', 'red', 0)], labels=[('NO SPIN', (825, 596), 'red', 0, 64, 1), ('BACKSPIN', (330, 900), 'yellow', 0, 72, 1)])),
    'aim2': ('l8', 'firm', [(0, 0.45), (0.45, 0.8), (1.1, 0.82)], AIM, dict(clean=False, labels=dial('NO SPIN', '0,0', '65% POWER'))),
    'firm': ('l9', 'firm', [(0, 0.82), (1.0, 1.95), (1.6, 2.5)], [(0, 445, 925, 1.36)] * 2, dict(trails=[('0', 'white'), ('3', 'b3')], labels=[('NO SPIN', (290, 740), 'yellow', 0, 60, 1), ('65% POWER', (290, 830), 'white', 0, 60, 1)])),
    'soft': ('l10', 'plain', [(0, 1.75), (1.15, 2.9), (1.4, 3.1)], [(0, 610, 1000, 2.2)] * 2, dict(trails=[('0', 'red')], tail=0.62, labels=[('NO SPIN', (330, 480), 'white', 0, 72, 1), ('40% POWER', (330, 580), 'red', 0, 72, 1)])),
    'game': ('l11', 'back', [(0, 0.25), (1.6, 0.75)], [(0, 330, 625, 2.2), (1.5, 330, 635, 2.35)], dict(dim=0.4, labels=[('SPIN', (540, 1080), 'yellow', 0, 150, 1)] + [(d, (540, 740), 'white', s, 220, 3) for s, d in ((0, '0,0'), (0.35, f'0,-{FULL}'), (0.65, f'0,{FULL}'), (0.95, f'-{FULL},0'), (1.25, f'{FULL},0'))])),
    'top': ('l12', M1 + 'follow', [(0, 0.95), (0.9, 2.9)], [(0, 245, 642, 2.4)] * 2, dict(trails=[('0', 'white')], marks=[((1.5903, 0.7401), 'white', 0)], labels=word('TOP', f'0,-{FULL}', 830))),
    'draw': ('l13', M1 + 'drawslow', [(0, 0.8), (0.2, 1.2), (1.0, 4.5)], [(0, 245, 690, 2.4)] * 2, dict(trails=[('0', 'white')], marks=[((1.7768, 0.9425), 'white', 0.1)], labels=word('BACK', f'0,{FULL}', 800))),
    'left': ('l14', K + 'kickl', [(0, 0.98), (0.95, 2.0)], [(0, 345, 880, 2.2)] * 2, dict(trails=[('0', 'yellow')], twin=(K + 'kick0', '0'), labels=word('LEFT', f'-{FULL},0', y=950))),
    'right': ('l15', K + 'kickr', [(0, 0.98), (1.0, 2.0)], [(0, 345, 880, 2.2)] * 2, dict(trails=[('0', 'yellow')], twin=(K + 'kick0', '0'), labels=word('RIGHT', f'{FULL},0', y=950))),
    'live': ('l16+0.08', M1 + 'brk', [(0, 0.76), (1.3, 1.8)], [(0, 444, 640, 2.4), (0.3, 444, 640, 2.4), (1.2, 480, 885, 1.4)], dict(trails=BALLS, labels=[('LIVE NOW', (64, 1160), 'yellow', 0, 80, 2)])),
    'ask': ('l17', M1 + 'brk', [(0, 1.68), (3.2, 4.9)], [(0, 480, 885, 1.4)] * 2, dict(dim=0.5)),
    'end': ('l19', M1 + 'brk', [(0, 4.8), (4.2, 9.0)], [(0, 480, 800, 1.5), (4.2, 480, 800, 1.7)], dict(trails=BALLS, dim=0.22, after='name'))}
R = dict(stem='maker-d1', vo='t5', lines=LINES, hl=['same', 'spin.', 'backspin', 'drops,', 'stays', 'right.', 'firmer', 'soft.', 'Top.', 'Back.', 'Left.', 'Right.', 'live', 'wrong', 'devlog', 'Runout.', 'iPhone.'], shots=S, tag='DEVLOG 1', brand=[['l7', 'l8', 385]], quiet=('stay', 'ask', 'end'), ask='What did I get wrong this time?', logo=25.31, tail=0.4,
         cover={'at': 2.4, 'text': 'You said: / use spin', 'y': 1080},
         ig_caption='Devlog 1: you said use spin, so I tried shot B again.\nHalf backspin: the 3 drops and the white stays up. No spin and a firmer hit works too. I played it too soft.\nTop, back, left and right spin are live now.\nPlay it on iPhone. Link in bio.\n#pool #billiards #8ball #devlog\nWhat did I get wrong this time?')

if __name__ == '__main__': main(R)
