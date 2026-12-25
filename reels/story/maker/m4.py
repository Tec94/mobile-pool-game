"""Maker reel 4, the AI: the Rookie misses, the Master runs out. One Master game (takes/m1), one Rookie shot. python -m reels.story.maker.m4 [shots [name ...]]"""
from .reel import main

LINES = ['I built an AI', 'for my pool game.', 'Then it started beating me.', 'The first level misses like a beginner.', 'The top one plans the next ball', 'before it shoots this one.', 'No rigged shots.', 'It plays the same physics you do.', 'Runout.', 'Play it on iPhone.', 'Which level could you beat?']
RUN = [(0, 8.55), (0.75, 9.3), (0.75, 18.6), (2.25, 20.45), (2.25, 24.95), (3.2, 26.6), (3.2, 30.9), (4.0, 32.0), (4.5, 32.5)]    # four of its pots, the rests between them cut out
S = {
    'run': ('l0', 'm1', RUN, [(0, 600, 720, 1.8), (0.74, 600, 720, 1.8), (0.76, 355, 720, 1.8), (2.24, 355, 720, 1.8), (2.26, 600, 860, 1.8), (3.19, 600, 860, 1.8), (3.21, 355, 720, 1.8)], dict(labels=[('MASTER', (270, 1040), 'yellow', 0, 90, 1)] + [(str(i + 1), (140 + 100 * i, 1165), 'yellow', t, 130, 1) for i, t in enumerate((0.55, 2.05, 3.05, 3.85))] + [('MASTER WINS', (540, 560), 'yellow', 4.0, 120, 1)])),
    'rookie': ('l3', 'rn1', [(0, 1.45), (0.4, 1.7), (1.5, 3.2), (2.6, 4.5)], [(0, 600, 740, 1.55), (1.0, 590, 740, 1.55)], dict(labels=[('ROOKIE', (300, 470), 'white', 0, 90, 1), ('MISS', (300, 610), 'red', 1.75, 110, 1)])),
    'plan': ('l4', 'm1', [(0, 24.37), (1.9, 24.78), (3.7, 28.0)], [(0, 555, 860, 1.75), (3.6, 565, 860, 1.82)], dict(marks=[((1.1762, 0.1024), 'white', 0.5)], dashes=[((1.1762, 0.1024), (1.62, 0.42), 'yellow')], labels=[('IT STOPS HERE', (380, 1130), 'white', 0.5, 64, 1), ('THEN THE 8', (720, 420), 'yellow', 1.0, 64, 1)])),
    'same': ('l6', 'm1', [(0, 29.75), (3.4, 32.3)], [(0, 540, 830, 1.0), (3.3, 540, 830, 1.04)], dict(clean=False)),
    'end': ('l8', '../maker-m1/takes/brk', [(0, 1.0), (2.2, 3.2)], [(0, 480, 800, 1.5), (2.2, 480, 800, 1.6)], dict(trails=[(str(b), f'b{b}') for b in range(1, 16)], dim=0.22, after='name'))}
UI = {'levels': ('l10', 'levels', (425, 640), [(0, 270, 530, 2.0), (0.3, 270, 530, 2.0), (1.1, 810, 530, 2.0)], (972, 545, 1.4))}
R = dict(stem='maker-m4', vo='m4', lines=LINES, hl=['AI', 'beating', 'misses', 'plans', 'before', 'rigged', 'same', 'Runout.', 'iPhone.', 'beat?'], shots=S, ui=UI, brand=[], bg=('../maker-m1/takes/brk', 5), quiet=('end',), tail=0.9, cover={'at': 0.3, 'text': 'My AI / beats me', 'y': 760},
         ig_caption='I built an AI for my pool game. Then it started beating me.\nThe Rookie misses. The Master plans the next ball before it shoots this one.\nNo rigged shots: it plays the same physics you do.\nPlay it on iPhone. Link in bio.\n#pool #billiards #8ball #indiedev #ai\nWhich level could you beat?')

if __name__ == '__main__': main(R)
