"""The spare quiz's table shots -> reels/specs/maker-q1/takes/*.spec.json: two balls, three pockets (batch4/call.mjs, turned round).
python -m reels.story.maker.q1_takes"""
import json, os
from .m1_takes import BASE, SPECS
OUT = os.path.join(SPECS, 'maker-q1', 'takes'); B = {0: [1.7879, 0.6978], 3: [1.3261, 0.8685]}
A, T, C = 153.9702, 158.583, 163.3333                                     # the aims for A bottom right, B bottom left (the trap), C the left side
wag = lambda a, t0, t1: [[t0 + 0.25, a], [(t0 + t1) / 2, a + 0.35], [t1 - 0.2, a]]
AIMS = [[0, T], [0.8, C], [1.5, A], *wag(A, 2.0, 3.6), *wag(T, 3.6, 5.6), *wag(C, 5.6, 7.2), [8.0, T], [8.8, A], [9.6, C]]
TAKES = {'ask': dict(BASE, balls=B, aim=C, power=0.35, guide=True, pre=9.8, pull_s=0.4, aims=AIMS, post=0.2, max=8),
         'trap': dict(BASE, balls=B, aim=T, power=0.45, guide=True, pre=1.0, pull_s=0.4, post=0.1, max=6),
         'slow': dict(BASE, balls=B, aim=T, power=0.45, pre=0.4, pull_s=0.3, dt=16, frameMs=16, post=0.1, max=8)}   # half speed, for the close replay
if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for k, t in TAKES.items():
        with open(os.path.join(OUT, k + '.spec.json'), 'w', encoding='utf8', newline='\n') as f: json.dump(t, f, indent=1); f.write('\n')
    print(len(TAKES), 'takes')
