"""Hands a passed reel over: python -m reels.story.batch5.ship <stem> <slot, UTC or 'spare'> <review json>. Copies video, cover, words and the review to the shared drive and writes it into the one manifest."""
import importlib, json, os, shutil, sys, hashlib
from .film import WORK
from .check import check
OUT = '/mnt/project-files/reels/batch-5'


def ship(stem, slot, review):
    R = importlib.import_module(f'reels.story.batch5.r.{stem.replace("-", "_")}').R; R['stem'] = stem; assert not check(R), 'the checks found faults'; cap = R['caption'] + '\nSound effects: KVV_Audio, CC BY 4.0'
    d = os.path.join(OUT, 'ready', stem); os.makedirs(d, exist_ok=True); v = os.path.join(WORK, stem, stem + '.mp4'); files = {'video': v, 'cover': v[:-4] + '.jpg'}
    for f in files.values(): shutil.copyfile(f, os.path.join(d, os.path.basename(f)))
    shutil.copytree(os.path.join(WORK, stem, 'takes'), os.path.join(OUT, 'takes', stem), dirs_exist_ok=True, copy_function=shutil.copyfile)     # with these another machine can export the closing line
    open(os.path.join(d, 'caption.txt'), 'w').write(cap + '\n'); open(os.path.join(d, 'first-comment.txt'), 'w').write(R['comment'] + '\n')
    m = os.path.join(OUT, 'manifest.json'); M = json.load(open(m)) if os.path.exists(m) else {'note': 'Batch 5. state: ready = passed review, not booked; booked = in TryPost. Times are UTC. line = where the closing line may be exported on top: (from s, y px)', 'reels': {}}
    old = M['reels'].get(stem, {})
    M['reels'][stem] = dict({k: old[k] for k in ('reserved',) if k in old}, state=old.get('state', 'ready'), slot_utc=slot, video=f'ready/{stem}/{stem}.mp4', cover=f'ready/{stem}/{stem}.jpg', caption=cap, first_comment=R['comment'], line=R.get('line'), md5=hashlib.md5(open(v, 'rb').read()).hexdigest(), check=json.load(open(os.path.join(WORK, stem, 'check.json'))), review=review, voice=False, ai_music=False)
    M['reels'] = dict(sorted(M['reels'].items(), key=lambda kv: kv[1]['slot_utc'])); json.dump(M, open(m, 'w'), indent=1, ensure_ascii=False); print('ready', stem, slot, len(M['reels']), 'in the manifest')


def sums():
    """The shared drive adds a provenance record to each file, so the sum is taken from the copy there. Run it about 10 s after the last ship."""
    m = os.path.join(OUT, 'manifest.json'); M = json.load(open(m))
    for x in M['reels'].values(): x['md5'] = hashlib.md5(open(os.path.join(OUT, x['video']), 'rb').read()).hexdigest()
    json.dump(M, open(m, 'w'), indent=1, ensure_ascii=False); print('sums', len(M['reels']))


if __name__ == '__main__': sums() if sys.argv[1:] == ['sums'] else ship(sys.argv[1], sys.argv[2], json.loads(sys.argv[3]))
