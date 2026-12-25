"""M1's table shots -> reels/specs/maker-m1/takes/*.spec.json. Layouts: the game's own lessons, find.mjs and batch 4 (rule-one-solid's break, slow-eight's roll).
python -m reels.story.maker.m1_takes"""
import json, os
HERE = os.path.dirname(os.path.abspath(__file__)); SPECS = os.path.join(HERE, '..', '..', 'specs'); OUT = os.path.join(SPECS, 'maker-m1', 'takes')
BASE = dict(game=8, shooter='you', tier='Pro', hires=True, url='http://127.0.0.1:8766/', guide=False, rules={'solids': 0}, tip=[0, 0], pre=0.5, pull_s=0.35, post=0.4, max=14)
old = lambda stem, k: json.load(open(os.path.join(SPECS, stem, 'takes', k + '.spec.json'), encoding='utf8'))
BANK = dict(balls={0: [0.6218, 0.1784], 1: [0.76, 0.5]}, aim=69.75, speed=2.2, pull=0.45)            # find.mjs bank: rails 1.084 / 1.204 / 1.364 m
RATTLE = dict(balls={0: [2.102, 0.2274], 8: [2.1657, 0.6164]}, aim=80.2506, rules={'solids': 0, 'call': 3}, hideCall=True)   # find2.mjs rattle: 0.3 drops, 0.8 bounces out of the same jaws
LESSON = {0: [1.0, 0.4], 1: [1.7, 0.85]}
_d = 0.0573; NINE = {0: [0.5588, 0.5588], **{b: [round(1.6764 + r * _d * 0.8661, 4), round(0.5588 + c * _d / 2, 4)] for b, r, c in ((1, 0, 0), (2, 1, -1), (3, 1, 1), (4, 2, -2), (9, 2, 0), (5, 2, 2), (6, 3, -1), (7, 3, 1), (8, 4, 0))}}
TAKES = {
    'brk': dict(old('rule-one-solid', 'B'), pre=0.3, pull_s=0.45, aims=None),
    'roll': dict(BASE, balls={0: [0.1778, 0.3524], 8: [0.4721, 0.3234]}, aim=-4.3021, power=0.3011780500411987, rules={'solids': 0, 'call': 1}, hideCall=True, max=16),
    'draw': dict(BASE, balls={0: [1.5402, 0.536], 1: [1.8083, 0.7622]}, aim=40.1527, power=0.6998, tip=[0, -0.33]),
    'follow': dict(BASE, balls={0: [1.2556, 0.538], 1: [1.6392, 0.7696]}, aim=31.0999, power=0.374, tip=[0, 0.33]),
    'side': dict(BASE, balls={0: [1.3786, 0.4687], 1: [1.1056, 1.0431]}, aim=115.1161, power=0.35, tip=[0.33, 0]),
    'side0': dict(BASE, balls={0: [1.3786, 0.4687], 1: [1.1056, 1.0431]}, aim=115.1161, power=0.35),   # the same stroke with no side, for its path
    'swerve': dict(BASE, balls={0: [0.5, 0.45], 1: [1.65, 0.62], 2: [1.075, 0.535]}, aim=-2.5911, power=0.8, tip=[-0.33, 0], elev=44),
    'masse': dict(BASE, balls={0: [0.8037, 0.6413], 1: [2.1346, 1.0052], 2: [1.4614, 0.8211]}, aim=66.6191, power=0.8873, tip=[0.33, 0], elev=51),
    'jump': dict(BASE, balls={0: [1.1, 0.3], 1: [1.5448, 0.6235], 2: [1.2779, 0.4294]}, aim=36.0332, power=0.8, elev=40),
    'bank0': dict(BASE, **BANK), 'bankl': {**BASE, **BANK, 'tip': [-0.33, 0]}, 'bankr': {**BASE, **BANK, 'tip': [0.33, 0]},
    'soft': {**BASE, **RATTLE, 'power': 0.3}, 'hard': {**BASE, **RATTLE, 'power': 0.8},
    'nine': dict(BASE, game=9, balls=NINE, aim=-0.6, speed=9.7, pull=1.0, rules={'phase': 'break'}, pre=0.3, max=12),
    'call': dict(BASE, balls={0: [1.25, 0.42], 8: [1.8, 0.8], 11: [0.5, 0.25], 14: [0.75, 0.9]}, ghost=[8, 3], power=0.35, callLate=3, pre=0.6, pull_s=0.6),
    # the AI ladder: the app's own AI plays, so a new take gives a new game (Math.random)
    'rookie': dict(BASE, shooter='ai', mode='quick', tier='Rookie', balls={0: [0.8, 0.35], 2: [1.55, 0.72], 5: [0.7, 0.85], 8: [1.9, 0.3], 11: [1.2, 0.95]}, rules={'solids': 1}, post=1.0),
    'legend': dict(BASE, shooter='ai', mode='quick', tier='Legend', balls={0: [1.55, 0.5], 1: [1.95, 0.85], 3: [1.9, 0.3], 4: [0.95, 0.8], 8: [0.4, 0.35], 11: [1.45, 1.0]}, rules={'solids': 1}, post=5, max=75),
}
if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for k, t in TAKES.items():
        with open(os.path.join(OUT, k + '.spec.json'), 'w', encoding='utf8', newline='\n') as f: json.dump({a: b for a, b in t.items() if b is not None}, f, indent=1); f.write('\n')
    print(len(TAKES), 'takes')
