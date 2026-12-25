"""Maker reel 3's table shots -> reels/specs/maker-m3/takes/*.spec.json: one kick, one aim, three spins (hooked.mjs found the layout).
python -m reels.story.maker.m3_takes"""
import json, os
from .m1_takes import BASE, SPECS
OUT = os.path.join(SPECS, 'maker-m3', 'takes')
B = {0: [0.9537, 0.2467], 1: [2.1742, 0.0563], 14: [1.2534, 0.2182]}     # no direct stroke reached the 1: none of 2,970 tried (aim, power, side spin, cue up to 70 degrees)
A = 70.3807; KICK = dict(BASE, balls=B, aim=A, speed=1.7184, pull=0.4431, pre=0.6, pull_s=0.4, post=0.3, max=9)
TAKES = {'none': KICK, 'left': dict(KICK, tip=[-0.33, 0]), 'right': dict(KICK, tip=[0.33, 0]),
         'aim': dict(KICK, guide=True, pre=3.4, aims=[[0, -7], [0.4, -10.5], [1.0, -7.2], [1.5, -8.9], [2.4, A], [3.4, A]], max=5)}   # at the 1, into the 14; then to the rail
if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for k, t in TAKES.items():
        with open(os.path.join(OUT, k + '.spec.json'), 'w', encoding='utf8', newline='\n') as f: json.dump(t, f, indent=1); f.write('\n')
    print(len(TAKES), 'takes')
