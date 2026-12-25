"""Maker reel 1, the tour. The takes: m1_takes.py. python -m reels.story.maker.m1 [shots [name ...]], then the kit's render."""
from .reel import main

LINES = ["I'm building a pool game for your phone.", 'One rule.', 'It has to play like a real table.', 'So every ball runs on real physics.', 'Draw.', 'Follow.', 'Side spin off the rail.', 'Swerve.', 'Massé.',
         'Jump shots too.', 'The ball really leaves the table.', 'Spin throws the object ball', 'and it carries into the bank.', 'Hit it soft and it drops.', 'Too hard and it rattles.', 'Eight ball', 'and nine ball.', 'Real rules.',
         'You call your pocket.', 'The AI goes from a beginner', 'to one that runs the table on you.', "There's a career,", 'a daily table', 'and online matches.', "It's called Runout.", 'Try it on iPhone today.', 'Link in bio.']
HL = ['phone.', 'real', 'physics.', 'Draw.', 'Follow.', 'Side', 'Swerve.', 'Massé.', 'Jump', 'leaves', 'throws', 'bank.', 'drops.', 'rattles.', 'Eight', 'nine', 'rules.', 'pocket.', 'beginner', 'runs', 'career,', 'daily', 'online', 'Runout.', 'iPhone']
# the AI's shots: the Rookie's ball comes off the jaw, and one Legend game
ROOKIE, LEGEND, FOUL = 'rn4', 'lp3', 2.28
RUN = [(0, 1.62), (0.6, 3.52), (0.6, 9.55), (1.12, 11.33), (1.12, 19.5), (2.05, 23.35), (2.4, 23.7)]   # its three pots, the rests between them cut out
POTS = [(str(i + 1), (640 + 110 * i, 1190), 'yellow', t, 130, 1) for i, t in enumerate((0.58, 1.1, 2.03))]
DRAW = [(0, 0.45), (0.4, 0.98), (1, 5.6)]   # the way up at a quarter of the speed, then the way back
BALLS = [(str(b), f'b{b}') for b in range(1, 16)]
S = {
    'brk': ('l0', 'brk', [(0, 0.5), (2.2, 2.7)], [(0, 470, 640, 1.9), (0.5, 470, 660, 1.9), (2.1, 440, 760, 1.6)], {}),
    'four': ('l1', 'brk', [(0, 1.95), (1.1, 3.05), (1.3, 3.25)], {'ball': '4', 'z': [(0, 2.0), (1, 2.7)], 'box': (240, 500, 600, 940)}, {}),
    'roll': ('l2', 'roll', [(0, 5.7), (1.9, 7.6)], [(0, 640, 560, 2.3), (1.8, 660, 470, 2.7)], {}),
    'paths': ('l3', '../rule-8-on-break/takes/B', [(0, 2.36), (2.45, 4.81)], [(0, 440, 800, 1.32), (2.45, 440, 800, 1.42)], dict(trails=[('0', 'white')] + BALLS, tail=26)),
    'draw': ('l4', 'drawslow', DRAW, [(0, 330, 680, 1.9), (0.4, 330, 680, 1.9), (1, 360, 780, 1.9)], dict(trails=[('0', 'white')], marks=[((1.7768, 0.9425), 'white', 0.4)])),
    'follow': ('l5', 'follow', [(0, 0.95), (1, 2.3)], [(0, 330, 640, 2.1)] * 2, dict(trails=[('0', 'white')], marks=[((1.5903, 0.7401), 'white', 0.34)])),
    'side': ('l6', 'side', [(0, 0.85), (1, 2.3)], [(0, 290, 1010, 2.0), (1, 330, 1000, 1.9)], dict(trails=[('0', 'yellow')], ghosts=[('side0', '0', 'white', 2)], labels=[('NO SPIN', (0.72, 0.55), 'white', 0, 52), ('SIDE SPIN', (1.1, 0.72), 'yellow', 0.3, 52)])),
    'swerve': ('l7', 'swerve', [(0, 0.84), (1, 1.75)], [(0, 460, 1100, 1.7), (1, 455, 1090, 1.7)], dict(trails=[('0', 'white')], dashes=[((0.5, 0.45), (1.65, 0.62), 'yellow')], labels=[('CUE UP 44°', (270, 760), 'white', 0, 64, 1)])),
    'masse': ('l8', 'masse', [(0, 0.88), (1, 2.05)], [(0, 500, 860, 2.3), (0.3, 500, 850, 2.3), (0.9, 530, 700, 2.3)], dict(trails=[('0', 'white')], dashes=[((0.9689, 0.7857), (2.0007, 0.1555), 'yellow')], labels=[('CUE UP 65°', (340, 640), 'white', 0, 64, 1)])),
    'jump': ('l9', 'jump', [(0, 0.5), (0.4, 0.83), (1, 1.5)], [(0, 480, 780, 2.1), (1, 420, 700, 2.1)], {}),
    'slow': ('l10', 'slow', [(0, 0.5), (2.12, 2.85)], [(0, 560, 880, 3.4), (0.3, 545, 850, 3.4), (2.12, 430, 700, 3.4)], {}),
    'plain': ('l11', 'throw0', [(0, 0.7), (1.55, 2.6)], [(0, 400, 790, 1.7), (1.4, 520, 830, 1.7)], dict(trails=[('1', 'white')], labels=[('NO SPIN', (540, 1180), 'white', 0, 90, 1)])),
    'throw': ('l12', 'throw', [(0, 0.8), (1.4, 3.2), (1.8, 3.5)], [(0, 400, 790, 1.7), (1.4, 520, 830, 1.7)], dict(trails=[('1', 'yellow')], ghosts=[('throw0', '1', 'white', 2)], labels=[('LEFT SPIN', (540, 1180), 'yellow', 0, 90, 1)])),
    'soft': ('l13', 'soft', [(0, 0.5), (1.8, 2.8)], [(0, 230, 350, 3.0)] * 2, dict(trails=[('8', 'blue')], labels=[('SOFT', (640, 1120), 'blue', 0, 90, 1)])),
    'hard': ('l14', 'hard', [(0, 0.35), (2, 2.35)], [(0, 230, 350, 3.0)] * 2, dict(trails=[('8', 'red')], labels=[('HARD', (640, 1120), 'red', 0, 90, 1)])),
    'eight': ('l15-0.12', '../quiz-eight-game/takes/A', [(0, 10.95), (0.72, 11.75)], [(0, 640, 1010, 2.3), (0.7, 660, 980, 2.5)], {}),
    'nine': ('l16', 'nine', [(0, 0.52), (0.9, 1.42)], [(0, 460, 640, 1.9), (0.2, 460, 640, 1.9), (0.9, 470, 760, 1.45)], {}),
    'rules': ('l17-0.15', 'foul', [(0, 1.2), (0.55, 1.95), (0.55, FOUL), (1.2, FOUL + 0.65)], [(0, 640, 560, 2.2), (0.54, 640, 560, 2.2), (0.55, 440, 500, 1.7), (1.2, 440, 440, 2.0)], {}),
    'call': ('l18', 'call', [(0, 0.35), (0.25, 0.62), (1.08, 2.72), (1.3, 2.95)], [(0, 440, 640, 1.55), (0.25, 430, 630, 1.55), (1.0, 262, 480, 2.4)], dict(taps=[((2.2352, 1.1176), 0.25)])),
    'rookie': ('l19', 'ai/rn4', [(0, 1.95), (1.6, 4.2)], [(0, 610, 560, 2.0), (1.55, 640, 500, 2.1)], dict(labels=[('ROOKIE', (380, 500), 'white', 0, 90, 1), ('MISS', (380, 640), 'red', 0.8, 110, 1)])),
    'legend': ('l20', 'ai/' + LEGEND, RUN, [(0, 590, 640, 1.8)] * 2, dict(labels=[('LEGEND', (330, 1190), 'yellow', 0, 90, 1)] + POTS)),
    'last': ('l24', '../story-one-shot-year/takes/F', [(0, 15.82), (1.2, 17.02)], [(0, 640, 400, 2.4)] * 2, {}),
    'end': ('l25', 'brk', [(0, 1.0), (3.7, 4.7)], [(0, 480, 800, 1.5), (3.7, 480, 800, 1.7)], dict(trails=BALLS, dim=0.22, after='name'))}
# app screens: (start, screenshot, rows kept, [(s, x, y, zoom)]) in px of a 1080-wide screen
UI = {'career': ('l21', 'map', (0, 1000), [(0, 540, 560, 1.0), (0.5, 540, 560, 1.0), (1.1, 700, 540, 1.35)], (918, 578, 0.6)), 'daily': ('l22', 'daily', (690, 1870), [(0, 540, 1300, 1.0), (0.9, 540, 1330, 1.08)], (540, 1720, 0.6)), 'online': ('l23', 'home', (1130, 1500), [(0, 540, 1310, 1.0), (0.2, 540, 1310, 1.0), (0.8, 800, 1310, 2.0), (1.4, 800, 1310, 2.1)], (850, 1300, 0.85))}
R = dict(stem='maker-m1', vo='m1-take-2-ending-3', lines=LINES, hl=HL, shots=S, ui=UI, brand=[['l2+0.1', 'l3-0.1'], ['l24.w2', 'l25']], quiet=('end', 'slow', 'draw'), logo=36.9, tail=0.25,
         ig_caption='I\'m building a pool game that plays like a real table.\nDraw, follow, side spin, swerve, massé, jump shots.\nEight-ball and nine-ball, a career, a daily table, online matches.\nTry it on iPhone today. Link in bio.\n#pool #billiards #8ball #9ball #indiedev\nWhat should I add next?')

if __name__ == '__main__': main(R)
