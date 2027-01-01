"""M1's table shots -> reels/specs/maker-m1/takes/*.spec.json. Layouts: the game's own lessons, find.mjs and batch 4 (rule-one-solid's break, slow-eight's roll).
python -m reels.story.maker.m1_takes"""
import json, os
HERE = os.path.dirname(os.path.abspath(__file__)); SPECS = os.path.join(HERE, '..', '..', 'specs'); OUT = os.path.join(SPECS, 'maker-m1', 'takes')
BASE = dict(game=8, shooter='you', tier='Pro', hires=True, url='http://127.0.0.1:8766/', guide=False, rules={'solids': 0}, tip=[0, 0], pre=0.5, pull_s=0.35, post=0.4, max=14)
old = lambda stem, k: json.load(open(os.path.join(SPECS, stem, 'takes', k + '.spec.json'), encoding='utf8'))
THROW = dict(balls={0: [1.436, 0.3688], 1: [1.433, 0.5736]}, aim=88.8451, speed=2.4, pull=0.45)          # find2.mjs throw: goes only with left side
RATTLE = dict(balls={0: [2.102, 0.2274], 8: [2.1657, 0.6164]}, aim=80.2506, rules={'solids': 0, 'call': 3}, hideCall=True)   # find2.mjs rattle: 0.3 drops, 0.8 bounces out of the same jaws
LESSON = {0: [1.0, 0.4], 1: [1.7, 0.85]}
_d = 0.0573; NINE = {0: [0.5588, 0.5588], **{b: [round(1.6764 + r * _d * 0.8661, 4), round(0.5588 + c * _d / 2, 4)] for b, r, c in ((1, 0, 0), (2, 1, -1), (3, 1, 1), (4, 2, -2), (9, 2, 0), (5, 2, 2), (6, 3, -1), (7, 3, 1), (8, 4, 0))}}
TAKES = {
    'brk': dict(old('rule-one-solid', 'B'), pre=0.3, pull_s=0.45, aims=None),
    'roll': dict(BASE, balls={0: [0.1778, 0.3524], 8: [0.4721, 0.3234]}, aim=-4.3021, power=0.3011780500411987, rules={'solids': 0, 'call': 1}, hideCall=True, max=16),
    'draw': dict(BASE, balls={0: [1.4828, 0.8191], 1: [1.8295, 0.9647]}, aim=22.7764, power=1, tip=[0, -0.33]),
    'drawslow': dict(BASE, balls={0: [1.4828, 0.8191], 1: [1.8295, 0.9647]}, aim=22.7764, power=1, tip=[0, -0.33], dt=8, frameMs=8, pre=0.4, max=9),   # 4 times slower, for the white going up
    'follow': dict(BASE, balls={0: [1.2556, 0.538], 1: [1.6392, 0.7696]}, aim=31.0999, power=0.374, tip=[0, 0.33]),
    'side': dict(BASE, balls={0: [0.9589, 0.7744], 1: [1.116, 0.055]}, aim=102.1202, power=0.5, tip=[0.33, 0]),
    'side0': dict(BASE, balls={0: [0.9589, 0.7744], 1: [1.116, 0.055]}, aim=102.1202, power=0.5),   # the same stroke with no side, for its path
    'swerve': dict(BASE, balls={0: [0.5, 0.45], 1: [1.65, 0.62], 2: [1.075, 0.535]}, aim=-2.5911, power=0.8, tip=[-0.33, 0], elev=44),
    'masse': dict(BASE, balls={0: [0.9689, 0.7857], 1: [2.0007, 0.1555], 2: [1.2165, 0.6345]}, aim=-59.2752, power=0.9886, tip=[-0.33, 0], elev=65),
    'jump': dict(BASE, balls={0: [1.1, 0.3], 1: [1.5448, 0.6235], 2: [1.2779, 0.4294]}, aim=36.0332, power=0.8, elev=40),
    'slow': dict(BASE, hires=3, dt=4, frameMs=4, pre=0.2, pull_s=0.3, post=0.1, max=6, balls={0: [1.1, 0.3], 1: [1.5448, 0.6235], 2: [1.2779, 0.4294]}, aim=36.0332, power=0.8, elev=40),   # the jump, 8 times slower
    'throw': {**BASE, **THROW, 'tip': [-0.33, 0]}, 'throw0': {**BASE, **THROW},
    'soft': {**BASE, **RATTLE, 'power': 0.3}, 'hard': {**BASE, **RATTLE, 'power': 0.8},
    'nine': dict(BASE, game=9, balls=NINE, aim=-0.6, speed=9.7, pull=1.0, rules={'phase': 'break'}, pre=0.3, max=12),
    'call': dict(BASE, balls={0: [1.25, 0.42], 8: [1.8, 0.8], 11: [0.5, 0.25], 14: [0.75, 0.9]}, ghost=[8, 3], power=0.35, callLate=3, pre=0.6, pull_s=0.6),
    'foul': dict(BASE, balls={0: [1.9099, 0.3253], 1: [2.1221, 0.1131], 9: [1.8236, 0.599], 12: [1.424, 0.466], 3: [1.491, 0.715], 14: [1.591, 0.233], 6: [1.158, 0.2], 8: [1.075, 0.6]}, aim=-45, power=0.35, tip=[0, 0.33], post=2.2, max=3.8),   # the 1 drops and the white goes in after it
    'daily': dict(BASE, balls={0: [0.427, 0.715], 1: [2.019, 0.264], 2: [2.114, 0.137]}, aim=-14.6196, power=0.5),   # the daily table of 2026-12-25 (src/scenarios/data.ts combos-2) and its own answer
    # the AI ladder: the app's own AI plays, so a new take gives a new game (Math.random)
    'rookie': dict(BASE, shooter='ai', mode='quick', tier='Rookie', balls={0: [1.285, 0.75], 5: [1.535, 0.25], 2: [0.6, 0.42], 8: [0.3, 0.85], 11: [1.035, 0.2]}, rules={'solids': 1}, post=1.0),
    'legend': dict(BASE, shooter='ai', mode='quick', tier='Legend', balls={0: [1.6, 0.55], 1: [1.98, 0.22], 3: [1.72, 0.32], 8: [1.42, 0.2], 11: [0.4, 0.9]}, rules={'solids': 1}, post=5, max=75),
}
if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for k, t in TAKES.items():
        with open(os.path.join(OUT, k + '.spec.json'), 'w', encoding='utf8', newline='\n') as f: json.dump({a: b for a, b in t.items() if b is not None}, f, indent=1); f.write('\n')
    print(len(TAKES), 'takes')
