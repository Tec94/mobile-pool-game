"""M1's table shots -> reels/specs/maker-m1/takes/*.spec.json. Layouts: the game's own lessons, find.mjs and batch 4 (rule-one-solid's break, slow-eight's roll).
python -m reels.story.maker.m1_takes"""
import json, os
HERE = os.path.dirname(os.path.abspath(__file__)); SPECS = os.path.join(HERE, '..', '..', 'specs'); OUT = os.path.join(SPECS, 'maker-m1', 'takes')
BASE = dict(game=8, shooter='you', tier='Pro', hires=True, url='http://127.0.0.1:8766/', guide=False, rules={'solids': 0}, tip=[0, 0], pre=0.5, pull_s=0.35, post=0.4, max=14)
old = lambda stem, k: json.load(open(os.path.join(SPECS, stem, 'takes', k + '.spec.json'), encoding='utf8'))
BANK = dict(balls={0: [0.6218, 0.1784], 1: [0.76, 0.5]}, aim=69.75, speed=2.2, pull=0.45)            # find.mjs bank: rails 1.084 / 1.204 / 1.364 m
RATTLE = dict(balls=dict(sorted({0: [0.3707, 0.4956], 3: [1.0763, 0.8157], 8: [0.5687, 0.5579]}.items())), aim=15.9846, rules={'solids': 0, 'call': 3}, hideCall=True)
LESSON = {0: [1.0, 0.4], 1: [1.7, 0.85]}
TAKES = {
    'brk': dict(old('rule-one-solid', 'B'), pre=0.3, pull_s=0.45, aims=None),
    'roll': dict(BASE, balls={0: [0.1778, 0.3524], 8: [0.4721, 0.3234]}, aim=-4.3021, power=0.3011780500411987, rules={'solids': 0, 'call': 1}, hideCall=True, max=16),
    'draw': dict(BASE, balls=LESSON, aim=33.46, power=0.6, tip=[0, -0.231]),
    'follow': dict(BASE, balls=LESSON, aim=33.358, power=0.45, tip=[0, 0.198]),
    'side': dict(BASE, balls={0: [1.4, 0.5], 1: [1.85, 0.85]}, aim=37.575, power=0.5, tip=[0.165, 0]),
    'swerve': dict(BASE, balls={0: [0.5, 0.45], 1: [1.65, 0.62], 2: [1.075, 0.535]}, aim=-2.5911, power=0.8, tip=[-0.33, 0], elev=44),
    'masse': dict(BASE, balls={0: [0.9, 0.4], 1: [1.5, 0.56], 2: [1.17, 0.472]}, aim=53.9314, power=0.8, tip=[0.33, 0], elev=70),
    'jump': dict(BASE, balls={0: [1.1, 0.3], 1: [1.5448, 0.6235], 2: [1.2779, 0.4294]}, aim=36.0332, power=0.8, elev=40),
    'bank0': dict(BASE, **BANK), 'bankl': {**BASE, **BANK, 'tip': [-0.33, 0]}, 'bankr': {**BASE, **BANK, 'tip': [0.33, 0]},
    'soft': {**BASE, **RATTLE, 'power': 0.6}, 'hard': {**BASE, **RATTLE, 'power': 0.8},
}
if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for k, t in TAKES.items():
        with open(os.path.join(OUT, k + '.spec.json'), 'w', encoding='utf8', newline='\n') as f: json.dump({a: b for a, b in t.items() if b is not None}, f, indent=1); f.write('\n')
    print(len(TAKES), 'takes')
