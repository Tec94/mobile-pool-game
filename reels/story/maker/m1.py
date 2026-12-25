"""Maker reel 1, the tour. The takes: m1_takes.py. python -m reels.story.maker.m1 [shots [name ...]], then the kit's render."""
from .reel import main

LINES = ["I'm building a pool game for your phone.", 'One rule.', 'It has to play like a real table.', 'So every ball runs on real physics.', 'Draw.', 'Follow.', 'Side spin off the rail.', 'Swerve.', 'Massé.',
         'Jump shots too.', 'The ball really leaves the table.', 'Spin throws the object ball', 'and it carries into the bank.', 'Hit it soft and it drops.', 'Too hard and it rattles.', 'Eight ball', 'and nine ball.', 'Real rules.',
         'You call your pocket.', 'The AI goes from a beginner', 'to one that runs the table on you.', "There's a career,", 'a daily table', 'and online matches.', "It's called Runout.", 'Try it on iPhone today.', 'Link in bio.']
HL = ['phone.', 'real', 'physics.', 'Draw.', 'Follow.', 'Side', 'Swerve.', 'Massé.', 'Jump', 'leaves', 'throws', 'bank.', 'drops.', 'rattles.', 'Eight', 'nine', 'rules.', 'pocket.', 'beginner', 'runs', 'career,', 'daily', 'online', 'Runout.', 'iPhone']
# the AI's shots: the Rookie's ball comes off the jaw, and one Legend game
ROOKIE, LEGEND, FOUL = 'rn4', 'lp3', 2.28
RUN = [(0, 1.62), (0.6, 3.52), (0.6, 9.55), (1.12, 11.33), (1.12, 19.5), (2.05, 23.35), (2.4, 23.7)]   # its three pots, the rests between them cut out
POTS = [(str(i + 1), (250 + 150 * i, 570), 'yellow', t, 130, 1) for i, t in enumerate((0.58, 1.1, 2.03))]
BALLS = [(str(b), f'b{b}') for b in range(1, 16)]
S = {
    'brk': ('l0', 'brk', [(0, 0.5), (3.2, 3.7)], [(0, 470, 640, 1.9), (0.25, 470, 640, 1.9), (1.2, 480, 800, 1.32), (3.2, 480, 800, 1.42)], {}),
    'four': ('l2', 'brk', [(0, 1.7), (1.9, 3.6)], {'ball': '4', 'z': [(0, 1.7), (1.5, 2.3)], 'box': (300, 500, 600, 940)}, {}),
    'paths': ('l3', 'brk', [(0, 0.72), (2.45, 3.17)], [(0, 480, 800, 1.32), (2.45, 480, 800, 1.42)], dict(trails=[('0', 'white')] + BALLS)),
    'draw': ('l4', 'draw', [(0, 0.86), (1, 2.76)], [(0, 330, 770, 1.9), (1, 345, 800, 1.9)], dict(trails=[('0', 'yellow')])),
    'follow': ('l5', 'follow', [(0, 1.0), (1, 2.3)], [(0, 330, 650, 2.1), (1, 320, 620, 2.1)], dict(trails=[('0', 'yellow')])),
    'side': ('l6', 'side', [(0, 0.85), (1, 2.3)], [(0, 290, 1010, 2.0), (1, 330, 1000, 1.9)], dict(trails=[('0', 'yellow')], ghosts=[('side0', '0', 'white', 2)], labels=[('NO SPIN', (0.72, 0.55), 'white', 0, 52), ('SIDE SPIN', (1.1, 0.72), 'yellow', 0.3, 52)])),
    'swerve': ('l7', 'swerve', [(0, 0.84), (1, 1.6)], [(0, 460, 1100, 1.7), (1, 455, 1090, 1.7)], dict(trails=[('0', 'yellow')], dashes=[((0.5, 0.45), (1.65, 0.62), 'white')])),
    'masse': ('l8', 'masse', [(0, 0.88), (1, 2.05)], [(0, 500, 860, 2.3), (0.3, 500, 850, 2.3), (0.9, 530, 700, 2.3)], dict(trails=[('0', 'yellow')], dashes=[((0.9689, 0.7857), (2.0007, 0.1555), 'white')])),
    'jump': ('l9', 'jump', [(0, 0.5), (0.4, 0.83), (1, 1.5)], [(0, 480, 780, 2.1), (1, 420, 700, 2.1)], {}),
    'slow': ('l10', 'slow', [(0, 0.44), (2.12, 2.4)], [(0, 560, 880, 3.4), (0.4, 545, 850, 3.4), (2.12, 450, 740, 3.4)], {}),
    'throw': ('l11', 'throw', [(0, 0.55), (3.3, 3.85)], {'ball': '1', 'z': [(0, 2.0), (2, 1.7)], 'box': (330, 640, 560, 900), 'lag': 0.2}, dict(trails=[('1', 'yellow')], ghosts=[('throw0', '1', 'white', 2)], labels=[('NO SPIN', (740, 560), 'white', 0, 84, 1), ('LEFT SPIN', (740, 1200), 'yellow', 0.7, 84, 1)])),
    'soft': ('l13', 'soft', [(0, 0.5), (1.8, 2.8)], [(0, 252, 440, 2.6)] * 2, dict(trails=[('8', 'blue')], labels=[('SOFT', (640, 1000), 'blue', 0, 90, 1)])),
    'hard': ('l14', 'hard', [(0, 0.35), (2, 2.35)], [(0, 252, 440, 2.6)] * 2, dict(trails=[('8', 'red')], labels=[('HARD', (640, 1000), 'red', 0, 90, 1)])),
    'eight': ('l15-0.35', '../quiz-eight-game/takes/A', [(0, 10.85), (0.95, 11.8)], [(0, 640, 1010, 2.3), (0.9, 660, 980, 2.5)], {}),
    'nine': ('l16', 'nine', [(0, 0.52), (0.9, 1.42)], [(0, 460, 640, 1.9), (0.2, 460, 640, 1.9), (0.9, 470, 760, 1.45)], {}),
    'rules': ('l17-0.15', 'foul', [(0, 1.2), (0.55, 1.95), (0.55, FOUL), (1.2, FOUL + 0.65)], [(0, 640, 560, 2.2), (0.5, 640, 560, 2.2), (0.6, 500, 560, 1.5)], {}),
    'call': ('l18', 'call', [(0, 0.3), (0.3, 0.62), (1.25, 2.76)], [(0, 280, 520, 2.0), (1.2, 262, 500, 2.4)], dict(taps=[((2.2352, 1.1176), 0.3)])),
    'rookie': ('l19', 'ai/rn4', [(0, 1.95), (1.6, 4.2)], [(0, 610, 560, 2.0), (1.55, 640, 500, 2.1)], dict(labels=[('ROOKIE', (380, 500), 'white', 0, 90, 1), ('MISS', (380, 640), 'red', 0.8, 110, 1)])),
    'legend': ('l20', 'ai/' + LEGEND, RUN, [(0, 590, 640, 1.8)] * 2, dict(labels=[('LEGEND', (400, 420), 'yellow', 0, 90, 1)] + POTS)),
    'last': ('l24', '../story-one-shot-year/takes/F', [(0, 15.82), (1.2, 17.02)], [(0, 640, 400, 2.4)] * 2, {}),
    'end': ('l25', 'brk', [(0, 1.0), (3.7, 4.7)], [(0, 480, 800, 1.5), (3.7, 480, 800, 1.7)], dict(trails=BALLS, dim=0.22, after='name'))}
# app screens: (start, screenshot, rows kept, [(s, x, y, zoom)]) in px of a 1080-wide screen
UI = {'career': ('l21', 'map', (0, 1000), [(0, 540, 560, 1.0), (1.1, 540, 560, 1.12)]), 'daily': ('l22', 'daily', (620, 1870), [(0, 540, 1310, 1.0), (0.9, 540, 1290, 1.05)]), 'online': ('l23', 'home', (530, 1500), [(0, 540, 1180, 1.0), (0.25, 540, 1180, 1.0), (0.8, 800, 1300, 2.0), (1.4, 800, 1300, 2.1)])}
R = dict(stem='maker-m1', vo='m1-take-2-ending-3', lines=LINES, hl=HL, shots=S, ui=UI, brand=[['l2+0.1', 'l3-0.1'], ['l24.w2', 'l25']], quiet=('paths', 'end', 'slow'), logo=36.9, tail=0.25,
         ig_caption='I\'m building a pool game that plays like a real table.\nDraw, follow, side spin, swerve, massé, jump shots.\nEight-ball and nine-ball, a career, a daily table, online matches.\nTry it on iPhone today. Link in bio.\n#pool #billiards #8ball #9ball #indiedev\nWhat should I add next?')

if __name__ == '__main__': main(R)
