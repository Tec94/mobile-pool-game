"""The edit export (reels.kit.edit) on the synthetic chain: the layers rebuild the flat frame; the exported timeline
rebuilt by ffmpeg matches the kit render."""
import json, os
import xml.etree.ElementTree as ET
import numpy as np
from reels.kit import edit as E
from reels.kit.render import LAYERS
from reels.kit.tokens import FPS, SR
from test_render import reel


def test_layers_rebuild_the_frame(synth):
    r = reel(synth); seen = set(); worst = 0.0
    for f in sorted({*range(0, r.END, 11), r.slab.t0(), r.slab.t0() + 1, r.END - 1, r.END}):
        got = r.frame(f, layer='end') if f >= r.END else r.frame(f, layer='plate')
        for n in LAYERS[1:]:
            x = E.rgba(r, f, n)
            if f < r.END and x[..., 3].max() > 0.5: seen.add(n); got = E.over(got, x)
        worst = max(worst, float(np.abs(got - r.frame(f)).max()))
    assert worst <= 2.0, worst
    assert {'chalk', 'dive', 'hook', 'slab', 'fade'} <= seen, seen                  # the synth reel has no captions


def test_timeline_rebuilds_the_render(synth, tmp_path):
    sp, w, o = synth; r = reel(synth); ed = str(tmp_path / 'edit')
    vt, at, lv = E.export(r, o, ed)
    tj = json.load(open(os.path.join(ed, 'timeline.otio'))); tracks = tj['tracks']['children']
    assert [t['name'] for t in tracks][:2] == ['V1 plates', 'V2 chalk'] and tracks[-1]['name'] == 'A3 voice and logo'
    for t in tracks:                                    # every track ends inside the reel; every clip's media is there
        rate = FPS if t['kind'] == 'Video' else SR
        assert sum(c['source_range']['duration']['value'] for c in t['children']) <= r.N / FPS * rate + 1e-6, t['name']
        for c in t['children']:
            if c['OTIO_SCHEMA'] == 'Clip.2': assert os.path.exists(os.path.join(ed, c['media_references']['DEFAULT_MEDIA']['target_url']))
    fx = ET.parse(os.path.join(ed, 'timeline.fcpxml')).getroot()
    assert len(fx.findall('.//asset-clip')) == sum(len(c) for _, c in vt + at)
    ck = E.check(r, o, ed, lv); print(ck)
    assert ck['psnr_avg'] >= 45 and ck['psnr_min'] >= 38, ck              # x264 crf 10 plates, ProRes layers, crf 15 rebuild
    assert ck['audio_snr_db'] >= 30 and abs(ck['lufs_rebuilt'] - ck['sum_lufs']) <= 0.3, ck
    assert -0.3 <= ck['limiter_db'] <= 10 and abs(ck['lufs_render'] - ck['lufs_ref']) <= 0.3, ck   # the README's limiter figure is sane
