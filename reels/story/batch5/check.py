"""The automatic checks on a final file: size, frames, length, loudness, black or frozen picture, sound present. Prints each fault; python -m reels.story.batch5.check <stem>"""
import json, os, re, subprocess, sys
import cv2, numpy as np
WORK = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', 'work'))


def check(R):
    stem = R['stem']; p = os.path.join(WORK, stem, stem + '.mp4'); bad = []; j = json.loads(subprocess.run(['ffprobe', '-v', 'error', '-show_streams', '-show_format', '-of', 'json', p], capture_output=True, text=True).stdout); v = next(s for s in j['streams'] if s['codec_type'] == 'video'); dur = float(j['format']['duration'])
    if (v['width'], v['height'], v['r_frame_rate']) != (1080, 1920, '30/1') or v['pix_fmt'] != 'yuv420p': bad.append(f'picture is {v["width"]}x{v["height"]} {v["r_frame_rate"]} {v["pix_fmt"]}')
    if os.path.getsize(p) > 95e6: bad.append('over 95 MB')
    if not 7 <= dur <= 60: bad.append(f'{dur:.1f} s long')
    cap = cv2.VideoCapture(p); prev = None; still = run = 0; worst = (0, 0); black = []; i = 0
    while True:
        ok, im = cap.read()
        if not ok: break
        g = cv2.cvtColor(cv2.resize(im, (270, 480), interpolation=cv2.INTER_AREA), cv2.COLOR_BGR2GRAY).astype(np.int16)
        if g.max() < 40: black.append(i)
        if prev is not None:
            run = run + 1 if (np.abs(g - prev) > 10).sum() < 3 else 0
            if run > worst[0]: worst = (run, i)
        prev = g; i += 1
    if black: bad.append(f'{len(black)} black frames from {black[0] / 30:.2f} s')
    if worst[0] > 40: bad.append(f'nothing moves for {worst[0] / 30:.1f} s up to {worst[1] / 30:.1f} s')
    e = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', p, '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr; I = float(re.findall(r'I:\s+(-?[\d.]+) LUFS', e)[-1]); tp = float(re.findall(r'Peak:\s+(-?[\d.]+) dBFS', e)[-1])
    if abs(I + 14) > 1 or tp > -0.9: bad.append(f'{I} LUFS, {tp} dBTP')
    json.dump(dict(stem=stem, dur=round(dur, 2), lufs=I, tp=tp, mb=round(os.path.getsize(p) / 1e6, 1), still_s=round(worst[0] / 30, 2), still_to=round(worst[1] / 30, 2), faults=bad), open(os.path.join(WORK, stem, 'check.json'), 'w')); print('check', stem, 'OK' if not bad else 'FAULTS: ' + '; '.join(bad), f'{dur:.1f} s, longest still {worst[0] / 30:.1f} s'); return bad


if __name__ == '__main__': raise SystemExit(bool(check({'stem': sys.argv[1]})))
