"""Maker reel 2's table shots -> reels/specs/maker-m2/takes/*.spec.json: one layout, one cue angle, three powers (three.mjs checks them).
python -m reels.story.maker.m2_takes"""
import json, math, os
from .m1_takes import BASE, SPECS
OUT = os.path.join(SPECS, 'maker-m2', 'takes'); C = (0.6, 0.35); A = 24.6791; u = (math.cos(math.radians(A)), math.sin(math.radians(A)))
at = lambda d, off=0: [round(C[0] + d * u[0] - off * u[1], 4), round(C[1] + d * u[1] + off * u[0], 4)]
B = {0: list(C), 1: at(0.65), 14: at(0.25, 0.014)}   # the 14, their ball, 14 mm off the line: dead on it, a soft hit knocks the 1 in with it
JUMP = dict(BASE, balls=B, aim=A, elev=40, dt=4, frameMs=4, pre=0.6, pull_s=0.45, post=0.1, max=12)   # 8 times slower
TAKES = {'open': dict(BASE, balls=B, aim=A, power=0.3, guide=True, pre=3.4, aims=[[0, A - 3.2], [0.5, A + 1.2], [1.4, A - 0.8], [2.2, A + 0.5], [3.0, A], [3.4, A]], post=0.1, max=6),   # every line into the 14
         'soft': dict(JUMP, power=0.65), 'hard': dict(JUMP, power=1), 'mid': dict(JUMP, power=0.85)}
if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for k, t in TAKES.items():
        with open(os.path.join(OUT, k + '.spec.json'), 'w', encoding='utf8', newline='\n') as f: json.dump(t, f, indent=1); f.write('\n')
    print(len(TAKES), 'takes', B)
