"""Maker reel 2, not flat: the jump, the ball off the table, the masse, the level cue's bend. python -m reels.story.maker.m2 [shots [name ...]]"""
from .m1 import BALLS
from .reel import main

LINES = ['Most pool games are flat.', "Mine isn't.", 'Raise the cue,', 'and the ball jumps.', 'Hit it too hard and it leaves the table.', 'Raise it more,', 'and it curves.', "That's a massé.",
         'Even a level cue', 'bends the ball a little', 'with side spin.', "It's Runout.", 'Play it on iPhone.', 'Which shot should I try next?']
M1 = '../maker-m1/takes/'
S = {
    'open': ('l0', 'slow', [(0, 0.42), (2.9, 2.45)], [(0, 480, 960, 3.2), (0.5, 480, 960, 3.2), (2.8, 565, 815, 3.2)], {}),
    'raise': ('l2', 'jump', [(0, 0.45), (1.25, 0.83), (2.3, 1.75)], [(0, 540, 915, 2.4), (1.3, 540, 915, 2.4), (2.3, 560, 900, 2.4)], dict(labels=[('CUE UP 40°', (290, 420), 'yellow', 0.3, 84, 1)])),
    'off': ('l4', 'offslow', [(0, 0.5), (0.2, 0.73), (1.15, 2.5), (2.2, 3.0), (2.6, 3.4)], [(0, 440, 760, 2.0), (0.3, 440, 760, 2.0), (1.15, 400, 330, 2.6)], dict(labels=[('OFF THE TABLE', (540, 360), 'red', 1.75, 110, 1)])),
    'masse': ('l5', M1 + 'masse', [(0, 0.5), (0.7, 0.83), (2.7, 2.35), (3.7, 2.9)], [(0, 500, 850, 1.9)] * 2, dict(trails=[('0', 'yellow')], dashes=[((0.9689, 0.7857), (2.0007, 0.1555), 'white')], labels=[('STRAIGHT LINE', (270, 520), 'white', 0.3, 60, 1), ('CUE UP 65°', (290, 340), 'yellow', 0, 84, 1)])),
    'long': ('l8', 'long', [(0, 0.55), (0.55, 0.83), (2.65, 2.45), (3.5, 3.1)], {'ball': '0', 'z': 2.4, 'box': (330, 560, 640, 1330)}, dict(trails=[('0', 'yellow')], dashes=[((0.2373, 0.7715), (2.0379, 0.2483), 'white')], labels=[('LEVEL CUE', (290, 340), 'yellow', 0, 84, 1), ('STRAIGHT LINE', (270, 440), 'white', 0.3, 60, 1)])),
    'end': ('l11', M1 + 'brk', [(0, 1.0), (2.1, 3.1)], [(0, 480, 800, 1.5), (2.1, 480, 800, 1.6)], dict(trails=BALLS, dim=0.22, after='name')),
    'ask': ('l13', M1 + 'brk', [(0, 3.1), (3.6, 6.7)], [(0, 480, 800, 1.6), (3.5, 480, 800, 1.7)], {})}
R = dict(stem='maker-m2', vo='m2', lines=LINES, hl=['flat.', "isn't.", 'jumps.', 'leaves', 'curves.', 'massé.', 'bends', 'side', 'Runout.', 'iPhone.', 'next?'], shots=S, brand=[], quiet=('open', 'end', 'ask'), tail=1.5, open=dict(full=True, cy=420, maxw=820, hold=0.05), cover={'at': 1.2, 'text': 'Most pool games / are flat', 'y': 420}, question='Which shot should I try next?',
         ig_caption='Most pool games are flat. Mine isn\'t.\nRaise the cue and the ball jumps. Too hard, and it leaves the table.\nMore elevation is a massé. Side spin bends even a level shot.\nPlay it on iPhone. Link in bio.\n#pool #billiards #8ball #masse #indiedev\nWhich shot should I try next?')

if __name__ == '__main__': main(R)
