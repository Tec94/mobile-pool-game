"""Maker reel 3's table shots -> reels/specs/maker-m3/takes/*.spec.json: one kick, one aim, three spins (hooked.mjs found the layout).
python -m reels.story.maker.m3_takes"""
import json, os
from .m1_takes import BASE, SPECS
OUT = os.path.join(SPECS, 'maker-m3', 'takes')
B = {0: [1.401, 0.2506], 1: [2.1689, 1.076], 14: [1.4678, 0.356]}       # no direct stroke reaches the 1: 0 of 5,568 tried (aim, power, side spin, cue up to 70 degrees)
KICK = dict(BASE, balls=B, aim=181.3807, power=0.6728, pre=0.6, pull_s=0.4, post=0.3, max=9)
TAKES = {'none': KICK, 'left': dict(KICK, tip=[-0.33, 0]), 'right': dict(KICK, tip=[0.33, 0]),
         'aim': dict(KICK, guide=True, pre=3.0, aims=[[0, 47], [0.7, 47], [1.6, 181.3807], [3.0, 181.3807]], max=5)}   # at the 1 first, into the 14; then down to the rail
if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for k, t in TAKES.items():
        with open(os.path.join(OUT, k + '.spec.json'), 'w', encoding='utf8', newline='\n') as f: json.dump(t, f, indent=1); f.write('\n')
    print(len(TAKES), 'takes')
