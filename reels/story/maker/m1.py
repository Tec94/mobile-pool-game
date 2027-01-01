"""Maker reel 1, the tour. The takes: m1_takes.py. python -m reels.story.maker.m1 [shots [name ...]], then the kit's render."""
from .reel import main

LINES = ["I'm building a pool game for your phone.", 'One rule.', 'It has to play like a real table.', 'So every ball runs on real physics.', 'Draw.', 'Follow.', 'Side spin off the rail.', 'Swerve.', 'Massé.',
         'Jump shots too.', 'The ball really leaves the table.', 'Spin throws the object ball', 'and it carries into the bank.', 'Hit it soft and it drops.', 'Too hard and it rattles.', 'Eight ball', 'and nine ball.', 'Real rules.',
         'You call your pocket.', 'The AI goes from a beginner', 'to one that runs the table on you.', "There's a career,", 'a daily table', 'and online matches.', "It's called Runout.", 'Try it on iPhone today.', 'Link in bio.']
HL = ['phone.', 'real', 'physics.', 'Draw.', 'Follow.', 'Side', 'Swerve.', 'Massé.', 'Jump', 'leaves', 'throws', 'bank.', 'drops.', 'rattles.', 'Eight', 'nine', 'rules.', 'pocket.', 'beginner', 'runs', 'career,', 'daily', 'online', 'Runout.', 'iPhone']
# the AI's shots: the Rookie's ball comes off the jaw, and one Legend game
ROOKIE, LEGEND, FOUL = 'rn4', 'lp3', 2.28
RUN = [(0, 2.76), (0.72, 3.5), (0.72, 10.58), (1.42, 11.3), (1.42, 22.62), (2.2, 23.4)]   # the end of its three pots, the rest cut out
POTS = [(str(i + 1), (160 + 110 * i, 550), 'yellow', t, 130, 1) for i, t in enumerate((0.66, 1.36, 2.04))]
DRAW = [(0, 0.45), (0.4, 0.98), (1, 5.6)]   # the way up at a quarter of the speed, then the way back
BALLS = [(str(b), f'b{b}') for b in range(1, 16)]
S = {
    'brk': ('l0', 'brk', [(0, 0.5), (2.1, 2.3)], [(0, 444, 650, 3.1), (0.35, 444, 650, 3.1), (1.2, 440, 760, 1.6)], {}),
    'four': ('l1-0.05', 'brk', [(0, 2.3), (1.1, 2.98), (1.45, 3.3)], [(0, 440, 760, 1.6), (0.9, 225, 860, 3.0)], {}),
    'roll': ('l1+1.4', 'roll', [(0, 6.2), (1.45, 7.75)], {'ball': '8', 'z': 2.9, 'box': (240, 450, 650, 1400), 'lag': 0.3}, {}),
    'paths': ('l3', '../rule-8-on-break/takes/B', [(0, 2.36), (2.45, 4.81)], [(0, 440, 800, 1.32), (2.45, 440, 800, 1.42)], dict(trails=[('0', 'white')] + BALLS, tail=0.9)),
    'draw': ('l4', 'drawslow', DRAW, {'ball': '0', 'z': 2.9, 'box': (240, 540, 640, 1300), 'lag': 0.1}, dict(trails=[('0', 'white')], marks=[((1.7768, 0.9425), 'white', 0.4)])),
    'follow': ('l5', 'follow', [(0, 0.85), (1, 3.0)], [(0, 285, 583, 2.4)] * 2, dict(trails=[('0', 'white')], marks=[((1.5903, 0.7401), 'white', 0.15)])),
    'side': ('l6', 'side', [(0, 0.85), (0.8, 1.75), (1, 1.85)], [(0, 225, 1075, 3.0)] * 2, dict(trails=[('0', 'yellow')], twin=('side0', '0'), labels=[('SIDE SPIN', (670, 640), 'yellow', 0.35, 72, 1), ('NO SPIN', (750, 1230), 'white', 0.35, 72, 1)])),
    'swerve': ('l7', 'swerve', [(0, 0.84), (1, 1.75)], [(0, 470, 1140, 2.3), (0.15, 470, 1140, 2.3), (0.95, 450, 880, 2.3)], dict(trails=[('0', 'white')], dashes=[((0.5, 0.45), (1.65, 0.62), 'yellow')], labels=[('CUE UP 44°', (250, 700), 'white', 0, 64, 1)])),
    'masse': ('l8', 'masse', [(0, 0.88), (1, 2.05)], [(0, 470, 900, 2.8), (0.3, 480, 870, 2.8), (0.95, 560, 735, 2.45)], dict(trails=[('0', 'white')], dashes=[((0.9689, 0.7857), (2.0007, 0.1555), 'yellow')], labels=[('CUE UP 65°', (300, 640), 'white', 0, 64, 1)])),
    'jump': ('l9', 'jump', [(0, 0.72), (0.2, 0.83), (1, 1.55)], [(0, 545, 850, 2.9), (0.2, 545, 850, 2.9), (0.8, 460, 745, 2.9)], {}),
    'slow': ('l10', 'slow', [(0, 0.5), (2.12, 2.85)], [(0, 560, 880, 3.4), (0.3, 545, 850, 3.4), (2.12, 460, 755, 3.4)], {}),
    'throw': ('l11', 'throw', [(0, 0.6), (0.3, 0.84), (2.8, 3.2), (3.3, 3.7)], [(0, 330, 850, 2.0), (1.0, 330, 850, 2.0), (2.3, 590, 850, 2.0)], dict(trails=[('1', 'yellow')], twin=('throw0', '1'), labels=[('LEFT SPIN', (540, 1190), 'yellow', 0, 72, 1), ('NO SPIN', (250, 600), 'white', 0, 72, 1)])),
    'soft': ('l13', 'soft', [(0, 1.05), (1.8, 2.7)], [(0, 422, 392, 2.6)] * 2, dict(rot=-1, trails=[('8', 'blue')], labels=[('SOFT', (300, 760), 'blue', 0, 90, 1)])),
    'hard': ('l14', 'hard', [(0, 0.95), (1.8, 2.35)], [(0, 422, 392, 2.6)] * 2, dict(rot=-1, trails=[('8', 'red')], labels=[('HARD', (300, 760), 'red', 0, 90, 1)])),
    'eight': ('l15-0.05', '../quiz-eight-game/takes/A', [(0, 11.05), (0.45, 11.52), (0.65, 11.75)], [(0, 610, 1010, 2.4)] * 2, dict(labels=[('8-BALL', (300, 420), 'white', 0, 110, 1)])),
    'nine': ('l16', 'nine', [(0, 0.4), (0.4, 0.72), (0.85, 1.2)], [(0, 440, 520, 3.4), (0.4, 440, 520, 3.4), (0.8, 450, 600, 2.0)], dict(labels=[('9-BALL', (300, 420), 'white', 0, 110, 1)])),
    'rules': ('l17-0.1', 'foul', [(0, 1.45), (0.33, 1.92), (0.33, FOUL), (1.1, FOUL + 0.77)], [(0, 552, 620, 1.9), (1.1, 552, 610, 1.96)], {}),
    'call': ('l18', 'call', [(0, 0.35), (0.25, 0.62), (1.08, 2.72), (1.3, 2.95)], [(0, 362, 640, 1.55), (0.25, 362, 640, 1.55), (0.95, 250, 470, 2.7)], dict(taps=[((2.2352, 1.1176), 0.25)])),
    'rookie': ('l19', 'ai/rn4', [(0, 1.55), (1.6, 4.15)], [(0, 570, 690, 2.0), (1.55, 610, 640, 2.0)], dict(labels=[('ROOKIE', (380, 500), 'white', 0, 90, 1), ('MISS', (380, 640), 'red', 0.94, 110, 1)])),
    'legend': ('l20', 'ai/' + LEGEND, RUN, [(0, 590, 640, 2.1)] * 2, dict(labels=[('LEGEND', (240, 420), 'yellow', 0, 80, 1)] + POTS)),
    'combo': ('l22+0.55', 'daily', [(0, 1.86), (0.44, 2.5)], [(0, 660, 492, 2.9)] * 2, {}),
    'last': ('l24-0.05', 'ai/leg2', [(0, 20.9), (1.2, 22.45)], [(0, 615, 1305, 2.6), (1.5, 620, 1315, 2.7)], dict(rot=2)),
    'end': ('l25', 'brk', [(0, 1.0), (3.7, 4.7)], [(0, 480, 800, 1.5), (3.7, 480, 800, 1.7)], dict(trails=BALLS, dim=0.22, after='name'))}
# app screens: (start, screenshot, rows kept, [(s, x, y, zoom)]) in px of a 1080-wide screen
UI = {'career': ('l21', 'map', (320, 960), [(0, 345, 632, 1.6), (0.35, 345, 632, 1.6), (0.7, 755, 632, 1.66)], (918, 578, 0.8)), 'daily': ('l22', 'daily', (965, 1870), [(0, 540, 1320, 1.0), (0.65, 540, 1315, 1.03)], (540, 1720, 0.4)), 'online': ('l23+0.12', 'home', (1130, 1500), [(0, 834.5, 1330, 2.2), (1.1, 843, 1330, 2.28)], (850, 1300, 0.5))}
R = dict(stem='maker-m1', vo='m1-take-2-ending-3', lines=LINES, hl=HL, shots=S, ui=UI, brand=[['l2.w6+0.2', 'l3+0.9', 1080], ['l24.w2', 'l25', 1080]], quiet=('end', 'slow', 'draw'), logo=36.9, tail=0.25, bg=('brk', 5), open=dict(full=True, cy=1180, maxw=820, hold=0.1), cover={'at': 0.27, 'text': "I'm building / a pool game", 'y': 1080},
         ig_caption='I\'m building a pool game that plays like a real table.\nDraw, follow, side spin, swerve, massé, jump shots.\nEight-ball and nine-ball, a career, a daily table, online matches.\nTry it on iPhone today. Link in bio.\n#pool #billiards #8ball #9ball #indiedev\nWhat should I add next?')

if __name__ == '__main__': main(R)
