"""The reel as an editable timeline for a real editor (FilmCraft): `python3 -m reels.kit export-edit <spec>` writes
<work>/edit/ with
  media/plates/<shot>.mp4    V1: per-shot camera-applied world plates (masks on, no overlays), 15 f handles at inner cuts
  media/end.mp4              V1: the end card, after the last plate
  media/layers/<layer>-NN.mov  V2+: one track per overlay layer (2.0 order), one ProRes 4444 clip per run of frames it shows
  media/audio/*.wav          A1 music bed (from the in-point, leveled and ducked), A2 SFX one clip each, A3 voice and logo
  timeline.otio, timeline.fcpxml, README.txt, check.json
Every level is the final file's (master gain applied, limiter not) less one common trim that keeps the summed stems' peak at
-1.5 dBFS; the editor's loudness normalize, with a true-peak limiter, brings it to -14 LUFS as the kit's master does.
The flattened kit render stays the reference; `rebuild` composites the exported media per timeline.otio with ffmpeg."""
import json, math, os, re, subprocess, tempfile
import numpy as np
from . import sound as S
from .render import LAYERS, to8
from .tokens import W, H, FPS, SR, GROUND, LUFS

PEAK_DBFS = -1.5                             # the summed stems' sample peak: the trim that keeps them out of clipping
HANDLE = 15                                  # frames of plate past each inner cut, to slip or trim it
ALPHA_ENC = ['-c:v', 'prores_ks', '-profile:v', '4444', '-pix_fmt', 'yuva444p10le', '-vendor', 'apl0']
PLATE_ENC = ['-c:v', 'libx264', '-preset', 'medium', '-crf', '10', '-pix_fmt', 'yuv420p', '-movflags', '+faststart']


def rgba(reel, f, layer):
    """one overlay layer at f as straight RGBA (float 0..255): drawn over black and over white, alpha from the difference
    (every kit layer is a linear "over" composite, so this is exact up to float precision)"""
    a0 = reel.frame(f, layer=layer, bg=0.0); a1 = reel.frame(f, layer=layer, bg=255.0)
    al = np.clip(1 - (a1 - a0).mean(2) / 255.0, 0, 1)
    col = np.where(al[..., None] > 1e-4, a0 / np.maximum(al, 1e-4)[..., None], 0)
    return np.dstack([col.clip(0, 255), al * 255])


def over(dst, x):
    a = x[..., 3:] / 255.0; return dst * (1 - a) + x[..., :3] * a


class Enc:
    def __init__(self, path, alpha):
        self.path = path; fmt = 'rgba' if alpha else 'rgb24'
        self.p = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', fmt, '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-']
                                  + (ALPHA_ENC if alpha else PLATE_ENC) + [path], stdin=subprocess.PIPE)
        self.n = 0
    def put(self, a): self.p.stdin.write(to8(a).tobytes()); self.n += 1
    def close(self):
        self.p.stdin.close(); self.p.wait()
        if self.p.returncode: raise RuntimeError(f'ffmpeg failed on {self.path}')


def video(reel, ed):
    """[(track name, [(timeline frame, source start, frames, file, media frames)])], plates and end card first"""
    tl, END, N = reel.tl, reel.END, reel.N; os.makedirs(os.path.join(ed, 'media', 'plates'), exist_ok=True)
    os.makedirs(os.path.join(ed, 'media', 'layers'), exist_ok=True); v1 = []; last = len(tl.shots) - 1
    for k, s in enumerate(tl.shots):
        a, b = s.start - (HANDLE if k else 0), min(s.cut, END) + (HANDLE if k < last else 0)
        rel = f'media/plates/{k + 1:02d}-{s.id}.mp4'; e = Enc(os.path.join(ed, rel), False)
        for f in range(a, b): e.put(reel.frame(f, layer='plate') if s.start <= f < s.cut else reel.footage(f, k))
        e.close(); v1.append((s.start, s.start - a, min(s.cut, END) - s.start, rel, b - a))
    if N > END:                                         # "end": null with no close card: no clip after the last plate
        e = Enc(os.path.join(ed, 'media', 'end.mp4'), False)
        for f in range(END, N): e.put(reel.frame(f, layer='end'))
        e.close(); v1.append((END, 0, N - END, 'media/end.mp4', N - END))
    tracks = [('V1 plates', v1)]
    for layer in LAYERS[1:]:
        cuts = {c['t0'] for c in reel.caps} if layer == 'caps' else set()   # each caption its own clip
        clips, e, t0 = [], None, 0
        for f in range(END + 1):
            x = rgba(reel, f, layer) if f < END else None
            shown = x is not None and x[..., 3].max() > 0.5
            if e and (not shown or f in cuts): e.close(); clips.append((t0, 0, e.n, os.path.relpath(e.path, ed), e.n)); e = None
            if shown:
                if e is None: t0 = f; e = Enc(os.path.join(ed, 'media', 'layers', f'{layer}-{len(clips) + 1:02d}.mov'), True)
                e.put(x)
        if clips: tracks.append((f'V{len(tracks) + 1} {layer}', clips))
    reel.close(); return tracks


def mix_of(reel, od):
    """the kit mix before its limiter: (Mix, gain): the final file's gain (from <out>/<stem>.sound.json) less a common trim
    that keeps the summed stems' peak at PEAK_DBFS (the kit limits its peaks; the stems carry no limiter)"""
    sj = os.path.join(od, reel.S['stem'] + '.sound.json')
    if not os.path.exists(sj): raise FileNotFoundError(f'no {sj}: run kit render first (the export takes its master gain)')
    snd = json.load(open(sj)); k = 10 ** (snd['master']['main']['gain_db'] / 20)
    mx = S.Mix(reel, True, snd.get('bed_corr_db', 0.0))
    return mx, k * min(1.0, 10 ** (PEAK_DBFS / 20) / (k * np.abs(mx.total()).max() + 1e-9))


def audio(reel, ed, od):
    """[(track name, [(timeline sample, samples, file)])] at the mix_of gain"""
    mx, k = mix_of(reel, od); a, b = mx.silence; ad = os.path.join(ed, 'media', 'audio'); os.makedirs(ad, exist_ok=True)
    def put(name, y, at):
        y = np.asarray(y, float) * k; y = np.stack([y, y], 1) if y.ndim == 1 else y.copy()
        lo, hi = max(a - at, 0), max(b - at, 0); y[lo:hi] = 0                     # the close silence, as the mix has it
        S.write_wav(os.path.join(ad, name), y); return (at, len(y), f'media/audio/{name}')
    tracks = [('A1 music', [put('music.wav', mx.bed, 0)])]
    lanes = []                                                                     # SFX overlap: one more track per overlap
    for j, (f, kind, x) in enumerate(sorted(mx.clips, key=lambda c: c[0])):
        fs = math.floor(f + 1e-9); pad = int(round((f - fs) / FPS * SR))         # on a frame boundary; the sub-frame onset is silence in the file
        c = put(f'sfx-{j + 1:02d}-{kind}.wav', np.concatenate([np.zeros((pad, 2)), np.asarray(x)]), fs * SR // FPS)
        lane = next((l for l in lanes if l[-1][0] + l[-1][1] <= c[0]), None)
        if lane is None: lanes.append([c])
        else: lane.append(c)
    tracks += [(f'A2 sfx {n + 1}', l) for n, l in enumerate(lanes)]
    tracks.append(('A3 voice and logo', [put('voice.wav', mx.voice, 0)]))
    snd = json.load(open(os.path.join(od, reel.S['stem'] + '.sound.json')))['master']['main']
    return tracks, dict(trim_db=20 * math.log10(k) - snd['gain_db'], lufs_ref=snd['lufs'])


# ---------------------------------------------------------------- interchange
def rt(v, rate): return {'OTIO_SCHEMA': 'RationalTime.1', 'rate': float(rate), 'value': float(v)}
def trange(s, d, rate): return {'OTIO_SCHEMA': 'TimeRange.1', 'start_time': rt(s, rate), 'duration': rt(d, rate)}


def otio(stem, N, vtracks, atracks):
    def track(name, kind, items, rate):
        ch, t = [], 0
        for at, src, dur, url, avail in items:
            if at > t: ch.append({'OTIO_SCHEMA': 'Gap.1', 'name': '', 'source_range': trange(0, at - t, rate), 'effects': [], 'markers': [], 'metadata': {}, 'enabled': True})
            ch.append({'OTIO_SCHEMA': 'Clip.2', 'name': os.path.basename(url), 'source_range': trange(src, dur, rate), 'effects': [], 'markers': [], 'metadata': {}, 'enabled': True,
                       'media_references': {'DEFAULT_MEDIA': {'OTIO_SCHEMA': 'ExternalReference.1', 'name': os.path.basename(url), 'target_url': url,
                                                              'available_range': trange(0, avail, rate), 'available_image_bounds': None, 'metadata': {}}},
                       'active_media_reference_key': 'DEFAULT_MEDIA'})
            t = at + dur
        return {'OTIO_SCHEMA': 'Track.1', 'name': name, 'kind': kind, 'children': ch, 'source_range': None, 'effects': [], 'markers': [], 'metadata': {}, 'enabled': True}
    tracks = [track(n, 'Video', c, FPS) for n, c in vtracks] + [track(n, 'Audio', [(at, 0, d, u, d) for at, d, u in c], SR) for n, c in atracks]
    return {'OTIO_SCHEMA': 'Timeline.1', 'name': stem, 'global_start_time': rt(0, FPS),
            'metadata': {'kit': {'width': W, 'height': H, 'fps': FPS, 'frames': N, 'audio_rate': SR, 'loudness_target_lufs': LUFS}},
            'tracks': {'OTIO_SCHEMA': 'Stack.1', 'name': 'tracks', 'children': tracks, 'source_range': None, 'effects': [], 'markers': [], 'metadata': {}, 'enabled': True}}


def fcpxml(stem, N, vtracks, atracks):
    """the same edit: every clip connected to one full-length gap in the spine, video on lanes 1.., audio on lanes -1.."""
    from xml.sax.saxutils import quoteattr as q
    ft = lambda f: f'{int(f)}/{FPS}s'; st = lambda n: f'{int(n)}/{SR}s'
    assets, clips, ids = [], [], {}
    def asset(url, dur, vid):
        if url not in ids:
            ids[url] = f'r{len(ids) + 2}'
            kind = f'hasVideo="1" format="r1" duration="{ft(dur)}"' if vid else f'hasAudio="1" audioSources="1" audioChannels="2" audioRate="{SR}" duration="{st(dur)}"'
            assets.append(f'    <asset id="{ids[url]}" name={q(os.path.basename(url))} start="0s" {kind}>\n      <media-rep kind="original-media" src={q(url)}/>\n    </asset>')
        return ids[url]
    for lane, (name, items) in enumerate(vtracks, 1):
        for at, src, dur, url, avail in items:
            clips.append(f'        <asset-clip ref="{asset(url, avail, True)}" lane="{lane}" name={q(name)} offset="{ft(at)}" start="{ft(src)}" duration="{ft(dur)}"/>')
    for lane, (name, items) in enumerate(atracks, 1):
        for at, d, url in items:
            clips.append(f'        <asset-clip ref="{asset(url, d, False)}" lane="-{lane}" name={q(name)} offset="{st(at)}" start="0s" duration="{st(d)}"/>')
    return '\n'.join(['<?xml version="1.0" encoding="UTF-8"?>', '<!DOCTYPE fcpxml>', '<fcpxml version="1.9">', '  <resources>',
                      f'    <format id="r1" name="FFVideoFormat{W}x{H}p{FPS}" frameDuration="1/{FPS}s" width="{W}" height="{H}"/>', *assets, '  </resources>',
                      f'  <library>\n    <event name={q(stem)}>\n      <project name={q(stem)}>',
                      f'        <sequence format="r1" duration="{ft(N)}" tcStart="0s" tcFormat="NDF" audioLayout="stereo" audioRate="48k">',
                      f'          <spine>\n      <gap name="base" offset="0s" start="0s" duration="{ft(N)}">', *clips,
                      '      </gap>\n          </spine>\n        </sequence>\n      </project>\n    </event>\n  </library>', '</fcpxml>', ''])


README = """{stem}: the kit reel as an editable timeline

Open in FilmCraft: File > Import > timeline.otio (or timeline.fcpxml), from this folder (media paths are relative to it).
Sequence: {W}x{H}, {FPS} fps, {N} frames ({dur:.2f} s), 48 kHz stereo.

Tracks
  V1 plates   one clip per shot: the take with the kit camera (zoom, follow, creep, gulp) and the HUD masks applied,
              no overlays. Inner cuts have {handle} frames of handle on each side: slip or roll them.
              The end card follows the last plate.
{layers}
  A1 music    the bed from its in-point, already leveled and ducked as in the kit mix.
  A2 sfx      one clip per sound at its frame (sub-frame onsets are silence at the head of the file), gain baked in
              the file (clip gain 0 dB = the kit balance). Overlapping sounds go on the next A2 track.
  A3 voice and logo   the room tone and VO (if any) and the closing logo sting.

Levels: the kit's balance with one trim of {trim:+.1f} dB on every clip, so the stems sum to a {peak:.1f} dBFS peak with no
limiter. The kit's master limits about {lim:.1f} dB of peaks to reach {lufs:.0f} LUFS at -1.2 dBTP.
Export: H.264, {W}x{H}, {FPS} fps, AAC 48 kHz, loudness normalize to {lufs:.0f} LUFS integrated with a true-peak limit of
-1 dBTP. If the normalize only applies gain, put a limiter on the master bus first, or the peaks clip.

The kit render (<work>/out/{stem}.mp4) stays the reference. check.json: the exported media rebuilt by ffmpeg
per timeline.otio: video PSNR against that render, audio SNR against the kit mix before its limiter, loudness.
"""


def export(reel, od, ed):
    """write the media and timelines; returns (video tracks, audio tracks, levels: trim_db, sum_lufs (the stems summed),
    limiter_db (what the kit's master took off to reach its loudness))"""
    vt = video(reel, ed); at, lv = audio(reel, ed, od); stem = reel.S['stem']
    mx, k = mix_of(reel, od); tmp = os.path.join(ed, 'mix.tmp.wav'); S.write_wav(tmp, mx.total() * k)
    lv['sum_lufs'] = S.measure(tmp)[0]; os.remove(tmp); lv['limiter_db'] = lv['sum_lufs'] - lv['trim_db'] - lv['lufs_ref']
    json.dump(otio(stem, reel.N, vt, at), open(os.path.join(ed, 'timeline.otio'), 'w'), indent=1)
    open(os.path.join(ed, 'timeline.fcpxml'), 'w').write(fcpxml(stem, reel.N, vt, at))
    layers = '\n'.join(f'  {n:11} {len(c)} clip(s), ProRes 4444 with alpha' for n, c in vt[1:])
    open(os.path.join(ed, 'README.txt'), 'w').write(README.format(stem=stem, W=W, H=H, FPS=FPS, N=reel.N, dur=reel.N / FPS, handle=HANDLE, layers=layers, lufs=LUFS,
                                                                       trim=lv['trim_db'], peak=PEAK_DBFS, lim=lv['limiter_db']))
    return vt, at, lv


# ---------------------------------------------------------------- self-check
def rebuild(ed, out):
    """flatten timeline.otio with ffmpeg: overlay the video tracks bottom up over Ground and sum the audio clips at their
    file gain (no normalize: the levels are the kit's final-file gains)"""
    tj = json.load(open(os.path.join(ed, 'timeline.otio'))); N = tj['metadata']['kit']['frames']
    ins, vf, af, al, v = [], [f'color=c=0x{"".join(f"{c:02x}" for c in GROUND)}:s={W}x{H}:r={FPS}:d={N / FPS},format=gbrp[v0]'], [], [], 'v0'
    for tr in tj['tracks']['children']:
        t = 0.0
        for c in tr['children']:
            d = c['source_range']['duration']['value']
            if c['OTIO_SCHEMA'].startswith('Clip'):
                src = c['source_range']['start_time']['value']; i = len(ins) // 2
                ins += ['-i', os.path.join(ed, c['media_references']['DEFAULT_MEDIA']['target_url'])]
                if tr['kind'] == 'Video':
                    vf.append(f'[{i}:v]trim=start_frame={int(src)}:end_frame={int(src + d)},setpts=PTS-STARTPTS+{int(t)}/({FPS}*TB)[c{i}];'
                              f'[{v}][c{i}]overlay=eof_action=pass:format=gbrp[v{i}]'); v = f'v{i}'
                else: af.append(f'[{i}:a]adelay=delays={int(t)}S:all=1[a{i}]'); al.append(f'[a{i}]')
            t += d
    graph = ';'.join(vf + af + [''.join(al) + f'amix=inputs={len(al)}:normalize=0:duration=longest,atrim=end={N / FPS}[aout]', f'[{v}]format=yuv420p[vout]'])
    subprocess.run(['ffmpeg', '-v', 'error', '-y', *ins, '-filter_complex', graph, '-map', '[vout]', '-map', '[aout]', '-frames:v', str(N),
                    '-c:v', 'libx264', '-crf', '15', '-preset', 'medium', '-pix_fmt', 'yuv420p', '-c:a', 'pcm_s16le', '-ar', str(SR), '-ac', '2', out], check=True)
    return out


def compare(ref, got, mix):
    """video PSNR (dB, average and the worst frame) against the kit render; the rebuilt audio against `mix` (the kit mix
    before its limiter, at the stems' gain): SNR dB and both loudnesses; the kit render's loudness"""
    r = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', got, '-i', ref, '-lavfi', '[0:v][1:v]psnr=stats_file=-', '-f', 'null', '-'], capture_output=True, text=True)
    per = [float(m) for m in re.findall(r'psnr_avg:([\d.]+)', r.stdout.replace('inf', '99'))]
    avg = float(re.findall(r'average:([\d.]+)', r.stderr.replace('inf', '99'))[-1])
    y = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', got, '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True, check=True).stdout, np.float32).reshape(-1, 2)
    n = min(len(y), len(mix)); e = np.asarray(mix[:n], float); snr = 10 * math.log10(np.sum(e ** 2) / (np.sum((y[:n] - e) ** 2) + 1e-12))
    return dict(psnr_avg=avg, psnr_min=min(per), psnr_min_frame=int(np.argmin(per)), audio_snr_db=round(snr, 1),
                lufs_rebuilt=S.measure(got)[0], lufs_render=S.measure(ref)[0])


def check(reel, od, ed, lv):
    """rebuild the exported timeline and compare it (compare) with the kit render and mix; writes <ed>/check.json"""
    mx, k = mix_of(reel, od)
    with tempfile.TemporaryDirectory() as td:
        ck = compare(os.path.join(od, reel.S['stem'] + '.mp4'), rebuild(ed, os.path.join(td, 'rebuilt.mov')), mx.total() * k)
    ck.update(lv); json.dump(ck, open(os.path.join(ed, 'check.json'), 'w'), indent=1); return ck
