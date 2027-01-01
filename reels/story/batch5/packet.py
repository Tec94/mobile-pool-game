"""A blind-review packet: each video as picture sheets (a frame every 0.5 s, the first 3 s every 0.25 s) and a sound log, under letters that say nothing.
python -m reels.story.batch5.packet <out dir> <video> <video> ... -> out/<letter>-*.jpg, <letter>-sound.txt; out/../key-<dir>.json says which is which (not for the reviewer)"""
import json, os, random, subprocess, sys
import numpy as np
from reels.kit import sound as snd


def dur(v): return float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', v], capture_output=True, text=True).stdout)


def packet(out, vids):
    os.makedirs(out, exist_ok=True); order = vids[:]; random.Random(out).shuffle(order); key = {}
    for l, v in zip('ABCDEFGH', order):
        key[l] = v; d = dur(v); tx = "drawtext=text='%{pts\\:flt}':x=6:y=6:fontsize=22:fontcolor=yellow:box=1:boxcolor=black"
        jobs = [(f'{l}-start', 0, 3, 0.25, 6, 2), *((f'{l}-{i + 1}', a, min(12, d - a), 0.5, 8, 3) for i, a in enumerate(np.arange(0, d - 0.3, 12)))]
        for n, a, k, st, c, r in jobs: subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', v, '-vf', f"{tx},trim={a}:{a + k},fps=1/{st}:round=up,scale=250:-2,tile={c}x{r}", '-frames:v', '1', '-q:v', '3', os.path.join(out, n + '.jpg')], check=True)
        x = snd.load(v); w = snd.SR // 4; rms = [20 * np.log10(np.sqrt(np.mean(x[i:i + w] ** 2)) + 1e-6) for i in range(0, len(x), w)]; on = [round(float(t), 2) for t in snd.onsets(x)]
        open(os.path.join(out, l + '-sound.txt'), 'w').write(f'{d:.1f} s\nloudness dB every 0.25 s: ' + ' '.join(f'{r:.0f}' for r in rms) + f'\nhits heard at: {on}\n')
    json.dump(key, open(os.path.join(os.path.dirname(out.rstrip('/')), 'key-' + os.path.basename(out.rstrip('/')) + '.json'), 'w'), indent=1); print(out, list(key))


if __name__ == '__main__': packet(os.path.abspath(sys.argv[1]), sys.argv[2:])
