"""Films one take of the app's own AI (several strokes: longer than film.py waits), rebuilds its paths and marks it filmed. python -m reels.story.batch5.hunt.film_ai <stem> <take>"""
import hashlib, importlib, json, os, subprocess, sys
from ..film import BASE, REPO, WORK, slot
stem, name = sys.argv[1:3]; R = importlib.import_module('reels.story.batch5.r.' + stem.replace('-', '_')).R; s = dict(BASE, **R['takes'][name]); s['rules'] = {'note': '', **s.get('rules', {})}
b = os.path.join(WORK, stem, 'takes', name); os.makedirs(os.path.dirname(b), exist_ok=True); json.dump(s, open(b + '.spec.json', 'w'))
with slot('cap', 5): subprocess.run(['node', 'reels/tools/capture.mjs', b + '.spec.json', b], cwd=REPO, check=True, timeout=2400)
subprocess.run(['node', 'reels/story/batch5/hunt/aipaths.mjs', b], cwd=REPO, check=True); open(b + '.key', 'w').write(hashlib.md5(json.dumps(s, sort_keys=True).encode()).hexdigest()); print('filmed', name)
