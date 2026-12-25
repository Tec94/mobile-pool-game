"""Devlog 1, "You said: use spin". Brief: DEVLOG1.md, takes: d1_takes.py. python -m reels.story.maker.d1 [shots [name ...]]"""
from .m1 import BALLS, DRAW
from .reel import main

LINES = ['You keep telling me the same thing.', 'Use spin.', 'Fair.', "Here's shot B again,", 'with backspin this time.', 'The three drops,', 'and the white stays up.', 'You were right.', 'And with no spin,', 'a firmer hit works too.', 'I played it too soft.',
         'Spin is in the game.', 'Top.', 'Back.', 'Left.', 'And right.', "It's live now.", 'What did I get wrong this time?', "That's devlog one.", 'Runout.', 'Play it on iPhone.', 'Link in bio.']
M1, M3 = '../maker-m1/takes/', '../maker-m3/takes/'
word = lambda x, dot, px=700: [(x, (px, 560), 'yellow', 0, 120, 1), (dot, (px, 380), 'white', 0, 80, 3)]
SIDE = [(0, 225, 1075, 3.0)] * 2
S = {   # the comments are viewers' own rows under the Dec 17 reel, as written
    'open': ('l0', 'plain', [(0, 0.45), (0.35, 0.8), (4.2, 3.25)], [(0, 500, 800, 1.5), (3.5, 510, 800, 1.55)], dict(trails=[('0', 'white')], labels=[('use some effect lol', (64, 440), 'white', 0.35, 56, 2), ('depends on the spin', (64, 560), 'white', 1.1, 56, 2), ('USE SPIN', (64, 690), 'white', 1.93, 72, 2), ('SHOT B, NO SPIN', (330, 860), 'yellow', 0, 60, 1), ('THE WHITE DROPS TOO', (440, 1010), 'red', 3.1, 60, 1)])),
    'back': ('l2+0.45', 'back', [(0, 0.2), (1.3, 0.8), (3.2, 3.75), (4.0, 4.0)], [(0, 720, 1400, 1.46), (1.4, 720, 1400, 1.46), (2.6, 600, 850, 1.36)], dict(trails=[('0', 'yellow'), ('3', 'b3')], clean=False, labels=[('SHOT B, BACKSPIN', (300, 1000), 'yellow', 2.4, 48, 1)])),
    'stay': ('l6+0.35', 'back', [(0, 2.4), (1.6, 3.8), (2.4, 4.1)], [(0, 610, 1030, 2.2), (2.0, 620, 1020, 2.4)], dict(trails=[('0', 'yellow')], ghosts=[('plain', '0', 'red', 0)], labels=[('NO SPIN', (780, 640), 'red', 0, 72, 1), ('BACKSPIN', (330, 900), 'yellow', 0, 72, 1)])),
    'firm': ('l8', 'firm', [(0, 0.45), (1.0, 0.82), (2.0, 1.8), (2.7, 2.5)], [(0, 720, 1400, 1.46), (0.9, 720, 1400, 1.46), (1.6, 640, 880, 1.36)], dict(trails=[('0', 'white'), ('3', 'b3')], clean=False, labels=[('NO SPIN', (290, 880), 'white', 1.7, 60, 1), ('65% POWER', (290, 970), 'yellow', 1.7, 60, 1)])),
    'soft': ('l10', 'plain', [(0, 1.7), (1.5, 3.0)], [(0, 610, 1000, 2.2)] * 2, dict(trails=[('0', 'red')], labels=[('NO SPIN', (330, 480), 'white', 0, 72, 1), ('40% POWER', (330, 580), 'red', 0, 72, 1)])),
    'game': ('l11', M3 + 'bankr', [(0, 1.0), (1.6, 2.7)], [(0, 450, 740, 1.5)] * 2, dict(trails=[('1', 'blue')], ghosts=[(M3 + 'bank0', '1', 'white', 0), (M3 + 'bankl', '1', 'yellow', 2)], labels=[('RIGHT SPIN', (260, 480), 'blue', 0, 56, 1), ('NO SPIN', (800, 330), 'white', 0, 64, 1), ('LEFT SPIN', (800, 860), 'yellow', 0, 64, 1)])),
    'top': ('l12', M1 + 'follow', [(0, 1.05), (0.9, 3.0)], [(0, 285, 583, 2.4)] * 2, dict(trails=[('0', 'white')], marks=[((1.5903, 0.7401), 'white', 0)], labels=word('TOP', '0,-0.55'))),
    'draw': ('l13', M1 + 'drawslow', [(0, 0.8), (0.2, 1.2), (1.0, 5.2)], {'ball': '0', 'z': 2.9, 'box': (240, 540, 640, 1300), 'lag': 0.1}, dict(trails=[('0', 'white')], marks=[((1.7768, 0.9425), 'white', 0.1)], labels=word('BACK', '0,0.55', 800))),
    'left': ('l14', 'left', [(0, 0.95), (0.9, 1.8)], SIDE, dict(trails=[('0', 'yellow')], twin=(M1 + 'side0', '0'), labels=word('LEFT', '-0.55,0'))),
    'right': ('l15', M1 + 'side', [(0, 0.95), (0.9, 1.8)], SIDE, dict(trails=[('0', 'yellow')], twin=(M1 + 'side0', '0'), labels=word('RIGHT', '0.55,0'))),
    'live': ('l16', M1 + 'brk', [(0, 0.5), (1.3, 1.8)], [(0, 444, 640, 2.4), (0.3, 444, 640, 2.4), (1.2, 480, 800, 1.4)], dict(trails=BALLS, labels=[('LIVE NOW', (64, 1160), 'yellow', 0, 80, 2)])),
    'ask': ('l17', M1 + 'brk', [(0, 1.68), (3.2, 4.9)], [(0, 480, 800, 1.4)] * 2, dict(trails=BALLS)),
    'end': ('l19', M1 + 'brk', [(0, 4.8), (4.2, 9.0)], [(0, 480, 800, 1.5), (4.2, 480, 800, 1.7)], dict(trails=BALLS, dim=0.22, after='name'))}
R = dict(stem='maker-d1', vo='t3', lines=LINES, hl=['same', 'spin.', 'backspin', 'drops,', 'stays', 'right.', 'firmer', 'soft.', 'Top.', 'Back.', 'Left.', 'Right.', 'live', 'wrong', 'devlog', 'Runout.', 'iPhone.'], shots=S, tag='DEVLOG 1', brand=[['l7', 'l8', 385]], quiet=('stay', 'ask', 'end'), logo=24.35, tail=0.4,
         cover={'at': 2.4, 'text': 'You said: / use spin', 'y': 1080},
         ig_caption='Devlog 1: you said use spin, so I tried shot B again.\nHalf backspin: the 3 drops and the white stays up. No spin and a firmer hit works too. I played it too soft.\nTop, back, left and right spin are live now.\nPlay it on iPhone. Link in bio.\n#pool #billiards #8ball #indiedev #devlog\nWhat did I get wrong this time?')

if __name__ == '__main__': main(R)
