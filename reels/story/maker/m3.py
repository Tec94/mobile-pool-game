"""Maker reel 3, "Hooked": one kick, one aim, three spins. Takes: m3_takes.py; the layout: hooked.mjs. python -m reels.story.maker.m3 [shots [name ...]]"""
from functools import partial
from .m1 import BALLS
from .m3_takes import B
from .reel import main, name

LINES = ["I'm hooked.", 'The only way to that ball is off the rail.', 'No spin.', 'It misses everything.', 'Foul.', 'Same aim, left spin.', 'Worse!', 'It hits the ball I was hiding from.',
         'Same aim, right spin.', 'It opens off the rail,', 'and it drops!', 'One aim.', 'Three spins.', 'One goes in.', "It's Runout.", 'Play it on iPhone.', 'On a kick, do you change your aim or your spin?']
M1 = '../maker-m1/takes/'; TABLE = (430, 761, 1.3); VIEW = [(0, *TABLE)] * 2
spin = lambda n, x, dot, col: [(f'SPIN {n} of 3', (200, 330), 'yellow', 0, 60, 2), (dot, (215, 490), 'white', 0, 66, 3), (x, (505, 490), col, 0, 66, 1)]
THIS = ('THIS ONE', (B[1][0] - 0.02, B[1][1] + 0.36), 'yellow', -1, 76, 0)
S = {
    'open': ('l0', 'aim', [(0, 0.05), (1.3, 0.9)], [(0, 540, 960, 0.97), (0.2, 540, 960, 0.97), (1.15, *TABLE)], dict(clean=False, marks=[(B[1], 'white', 0), (B[14], 'red', 0.7)], labels=[THIS, ('BLOCKED', (B[14][0] + 0.02, B[14][1] + 0.38), 'red', 0.7, 80, 0)])),
    'only': ('l1', 'aim', [(0, 0.9), (0.7, 1.5), (1.6, 2.4), (2.5, 3.3)], VIEW, dict(marks=[(B[1], 'white', 0), (B[14], 'red', 0)], labels=[(*THIS, 0.7), ('BLOCKED', (B[14][0] + 0.02, B[14][1] + 0.38), 'red', -1, 80, 0, 0.7)])),
    'none': ('l2', 'none', [(0, 0.8), (0.15, 1.0), (1.9, 3.4), (3.0, 4.6)], VIEW, dict(trails=[('0', 'white')], labels=[*spin(1, 'NO SPIN', '0,0', 'white'), ('FOUL', (300, 650), 'red', 2.0, 100, 1)])),
    'left': ('l5', 'left', [(0, 0.7), (0.7, 1.0), (3.1, 3.9), (4.8, 5.0)], VIEW, dict(trails=[('0', 'yellow')], ghosts=[('none', '0', 'white', 2)], labels=[*spin(2, 'LEFT SPIN', '-0.6,0', 'yellow'), ('HITS THE 14', (350, 650), 'red', 3.15, 70, 1)])),
    'right': ('l8', 'right', [(0, 0.7), (0.9, 1.0), (2.0, 1.9), (3.5, 4.42), (4.4, 4.9)], VIEW, dict(trails=[('0', 'sky')], ghosts=[('none', '0', 'white', 2), ('left', '0', 'yellow', 0)], labels=[*spin(3, 'RIGHT SPIN', '0.6,0', 'sky'), ('IT DROPS', (325, 650), 'sky', 3.6, 96, 1)])),
    'three': ('l11', 'right', [(0, 4.9), (3.0, 5.4)], VIEW, dict(trails=[('0', 'sky')], ghosts=[('none', '0', 'white', 2), ('left', '0', 'yellow', 0)],
              labels=[('SAME AIM', (330, 420), 'white', 0, 84, 1), ('NO SPIN', (330, 530), 'white', 0.9, 54, 1), ('LEFT SPIN', (330, 600), 'yellow', 1.1, 54, 1), ('RIGHT SPIN', (330, 670), 'sky', 1.3, 54, 1)])),
    'end': ('l14', M1 + 'brk', [(0, 1.0), (2.2, 3.1)], [(0, 480, 800, 1.5), (2.2, 480, 800, 1.6)], dict(trails=BALLS, dim=0.22, after=name)),
    'ask': ('l16', M1 + 'brk', [(0, 3.1), (4.2, 7.3)], [(0, 480, 800, 1.6), (4.1, 480, 800, 1.7)], dict(trails=BALLS, dim=0.22, after=partial(name, ask='On a kick, do you change your aim or your spin?')))}
R = dict(stem='maker-m3', vo='hooked', lines=LINES, hl=['hooked.', 'only', 'rail.', 'No', 'misses', 'Foul.', 'left', 'Worse!', 'hiding', 'right', 'opens', 'drops!', 'Three', 'in.', 'Runout.', 'iPhone.', 'aim', 'spin?'], shots=S, brand=[], quiet=('open', 'only', 'three', 'end', 'ask'), logo=23.75, tail=1.5,
         cover={'at': 1.6, 'text': "I'm / hooked", 'y': 620},
         ig_caption="I'm hooked. The only way to the 1 is off the rail.\nSame aim, three spins. No spin misses, left spin hits the wrong ball, right spin drops it.\nPlay it on iPhone. Link in bio.\n#pool #billiards #8ball #kickshot\nOn a kick, do you change your aim or your spin?")

if __name__ == '__main__': main(R)
