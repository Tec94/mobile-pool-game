"""Puts the app's own strike, click and pocket sounds of each game clip into a story's `sfx`, on the frame the clip shows them.
python3 -m reels.story.batch4.table_sfx <stem ...>  (run again after a scene, a take or the voice changes)"""
import json, os, sys
from reels.kit.story import Story
from reels.kit.tokens import FPS

SPECS = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'specs')
KIND = {'cue': ('cue', -9), 'clack': ('clack', -10), 'cluster': ('clack', -8), 'pocket': ('pocket', -5)}
LAG = 2 / FPS                                                      # the picture shows an event about two frames after its stamp


def sounds(st):
    out = []
    for d in st.scenes:
        p = os.path.join(st.work, (d.get('src') or '').replace('clips/', 'takes/'))[:-4] + '.json'   # a clip with burned-in paths sounds like its take
        if not os.path.exists(p): continue
        for e in json.load(open(p))['ev']:
            if e['t'] != 'snd' or e['k'] not in KIND: continue
            t = d['f0'] / FPS + (e['frame'] / FPS + LAG - d.get('in', 0)) / d.get('rate', 1)
            if d['f0'] / FPS <= t < d['f1'] / FPS - 0.05: k, g = KIND[e['k']]; out.append([round(t, 3), f'{k}-{e["take"] or 1}', g])   # take 0: a sound the app had no number for
    return sorted(out)


if __name__ == '__main__':
    for stem in sys.argv[1:]:
        p = os.path.join(SPECS, stem, 'reel.json'); spec = json.load(open(p, encoding='utf8')); spec['sfx'] = []
        spec['sfx'] = sounds(Story(spec, os.path.dirname(p)))
        with open(p, 'w', encoding='utf8', newline='\n') as f: json.dump(spec, f, indent=1, ensure_ascii=False); f.write('\n')
        print(stem, len(spec['sfx']), 'sounds', [x[:2] for x in spec['sfx'] if 'pocket' in x[1]])
