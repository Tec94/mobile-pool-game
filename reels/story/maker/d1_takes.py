"""Devlog 1's table shots -> reels/specs/maker-d1/takes/*.spec.json. B = option B of the Dec 17 reel (callit-repost), its fitted aim and power.
python -m reels.story.maker.d1_takes"""
import json, os
from .m1_takes import BASE, SPECS, TAKES as M1
OUT = os.path.join(SPECS, 'maker-d1', 'takes'); B = {0: [0.6375005929134979, 0.5148070264202255], 3: [0.9251031669486302, 0.3810457412999826]}
TAKES = {
    'plain': dict(BASE, balls=B, aim=-27.1672, power=0.4, post=0.8),                          # as posted: the 3 drops, the white drops in the side
    'back': dict(BASE, balls=B, aim=-27.1672, power=0.4, tip=[0, -0.165], post=1.2),          # the same aim and power, half draw: clean
    'firm': dict(BASE, balls=B, aim=-27.5672, power=0.65, post=0.6),                          # no spin, firmer, aimed 0.4 degrees thinner: clean
    'left': dict(BASE, balls={0: [0.9589, 0.7744], 1: [1.116, 0.055]}, aim=102.1202, power=0.5, tip=[-0.33, 0]),   # m1's side shot with left
    'brkslow': dict(M1['brk'], dt=8, frameMs=8, pre=0.2, post=0.1, max=9)}   # m1's break 4 times slower: the cut comes before a ball reaches the words
if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for k, t in TAKES.items():
        with open(os.path.join(OUT, k + '.spec.json'), 'w', encoding='utf8', newline='\n') as f: json.dump({a: b for a, b in t.items() if b is not None}, f, indent=1); f.write('\n')
    print(len(TAKES), 'takes')
