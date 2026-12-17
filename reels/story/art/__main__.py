"""python -m reels.story.art <story> [--only s01,s03] [--svg]: draw a story's scenes to reels/work/story-<story>/stills/<id>.png.
A PNG we did not draw (an old AI still) is moved to stills/_ai/ first, so it stays out of use but is kept."""
import argparse, importlib.util, os, shutil
from .core import render

HERE = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.dirname(os.path.dirname(os.path.dirname(HERE)))


def scenes(story):
    p = os.path.join(HERE, 'scenes', story + '.py')
    if not os.path.exists(p): raise SystemExit(f'no scenes file {p}')
    spec = importlib.util.spec_from_file_location(f'scenes_{story.replace("-", "_")}', p); m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m)
    return m.SCENES


def main(argv=None):
    ap = argparse.ArgumentParser(prog='python -m reels.story.art'); ap.add_argument('story'); ap.add_argument('--only'); ap.add_argument('--svg', action='store_true')
    a = ap.parse_args(argv); S = scenes(a.story)
    ids = a.only.split(',') if a.only else list(S)
    bad = [i for i in ids if i not in S]
    if bad: raise SystemExit(f'not drawn yet: {bad} (have {sorted(S)})')
    od = os.path.join(REPO, 'reels', 'work', 'story-' + a.story, 'stills'); ai = os.path.join(od, '_ai'); os.makedirs(od, exist_ok=True)
    for i in ids:
        out = os.path.join(od, i + '.png')
        if os.path.exists(out) and not os.path.exists(os.path.join(ai, i + '.png')):
            os.makedirs(ai, exist_ok=True); shutil.move(out, os.path.join(ai, i + '.png'))
        svg = S[i]()
        if a.svg: open(os.path.join(od, i + '.svg'), 'w').write(svg)
        print(render(svg, out))


if __name__ == '__main__': main()
