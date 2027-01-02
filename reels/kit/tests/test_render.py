"""End to end on the synthetic chain (conftest `synth`): render then qa pass; a hook variant changes no body frame."""
import json, os
import numpy as np
from reels.kit import qa as Q
from reels.kit.render import Reel
from reels.kit.templates import expand


def reel(synth, **params):
    sp, w, o = synth; spec = json.load(open(os.path.join(sp, 'reel.json'))); spec['params'].update(params)
    return Reel(expand(spec), sp, w)


def test_render_then_qa_pass(synth):
    sp, w, o = synth
    assert os.path.exists(os.path.join(o, 'synth.mp4')) and os.path.exists(os.path.join(o, 'cover.png'))
    bad = [(n, k, s, t) for n, k, s, t in Q.run(reel(synth), o) if s != 'PASS']
    assert not bad, bad


def test_hook_variant_keeps_the_body(synth):
    a, b = reel(synth), reel(synth, hook=['Three pots.', 'One turn.'])
    t0 = a.slab.t0(); assert b.slab.t0() == t0 and a.END == b.END
    assert np.abs(a.frame(t0 - 20) - b.frame(t0 - 20)).max() > 50                    # the hook is on screen before the slam
    for f in range(t0 + 17, a.END, 23): assert np.array_equal(a.frame(f), b.frame(f)), f
    a.close(); b.close()


def test_every_template_expands_to_known_keys():
    from reels.kit.render import SPEC_KEYS, SHOT_KEYS
    from reels.kit.templates import TEMPLATES
    for k in TEMPLATES:
        s = expand({'kit': 1, 'stem': 'x', 'template': k, 'params': {}})
        assert set(s) <= SPEC_KEYS and s['shots'] and all(set(d) <= SHOT_KEYS for d in s['shots']), k


def test_tip_defaults_fit():
    """the tip template's own defaults: the hook fits at its floor and the cover hook fits 900 px (P2)"""
    from reels.kit.draw import hook_layout, font
    s = expand({'kit': 1, 'stem': 'x', 'template': 'tip', 'params': {}})
    assert hook_layout(s['hook'])[0] >= 72 and font('hand', 108).getlength(s['cover']['hook']) <= 900


def test_encode_error_leaves_no_file(tmp_path):
    import types, pytest
    from reels.kit.render import encode
    def bad(f): raise ValueError('frame 1')
    r = types.SimpleNamespace(N=3, frame=lambda f: bad(f) if f else np.zeros((1920, 1080, 3), np.float32), close=lambda: None)
    p = tmp_path / 'x.mp4'
    with pytest.raises(ValueError): encode(r, str(p))
    assert not p.exists()


def test_unknown_template_is_named():
    import pytest
    with pytest.raises(ValueError, match="unknown template 'quizz'"): expand({'kit': 1, 'stem': 'x', 'template': 'quizz', 'params': {}})


def test_jolt_moves_the_chalk_with_the_footage(synth):
    """A12: the slam jolt shifts the composed felt layers, so chalk keeps its place on the footage"""
    r = reel(synth); f = r.slab.t0() + 1
    r.footage = lambda f: np.full((1920, 1080, 3), 60, np.float32)
    def chalk(out, f, c, balls): out[900:910, 500:510] = 255
    r.marks.draw = chalk; r.slab.jolt = lambda f: 0.0; a = r.frame(f, screen=False)
    r.slab.jolt = lambda f: 5.0; b = r.frame(f, screen=False); r.close()
    assert a[900:910, 500:510].min() == 255 and b[905:915, 500:510].min() == 255 and b[900:905, 500:510].max() < 255


def test_masks_hold_through_the_dive(synth):
    """Pilot 2 review d3 T1: the world masks dropped on the first dive frame and the app HUD showed sharp. Every px that
    each blur sample's masks cover (s >= 1.08) is Ground on the dive frames, outside the dive disc"""
    from reels.kit.camera import mask_alpha
    from reels.kit.tokens import GROUND, H, W, DIVE_DISC
    r = reel(synth); d0 = r.cam.dive[0]; yy, xx = np.mgrid[0:H, 0:W]; n = 0
    for f in range(int(d0), int(d0) + 6):
        cs = [r.cam(f + o) for o in r.cam.samples(f)]
        if min(mask_alpha(c) for c in cs) < 1: continue
        reg = np.logical_and.reduce([Q.masked(c, yy, xx) for c in cs]); o = Q.to_screen(r.cam(f), r.cam.dive[1])
        rr = DIVE_DISC * r.cam(f)[0] * min(1, max(0, (f - d0 - 1) / 3)) + 4; reg &= (xx - o[0]) ** 2 + (yy - o[1]) ** 2 > rr * rr
        if reg.sum() < 1000: continue
        n += 1; assert np.abs(r.frame(f, screen=False)[reg] - np.array(GROUND)).max() < 1.5, f
    r.close(); assert n


class _Flat:
    """a stand-in reel for cover.render: a flat grey frame, no takes to render"""
    def __init__(self, **c): self.S = {'series': 'how', 'episode': 3, 'cover': dict(at='b1', hook='GATE. RAIL.\nPOCKET.', **c)}; self.tl = self
    def frame(self, f, screen=False): return np.full((1920, 1080, 3), 60.0) if not isinstance(f, str) else 10
    def close(self): pass


def test_cover_hook_on_two_lines(tmp_path):
    """a cover hook with a newline draws one row a line, each row under the 900 px limit"""
    from reels.kit import cover
    cover.render(_Flat(), str(tmp_path))
    m = json.load(open(tmp_path / 'cover.json')); assert 600 < m['hook_w'] <= 900


def test_cover_tag_names_the_band(tmp_path):
    """a cover "tag" (a template-less spec has no params.tag) replaces the series name on the band"""
    from reels.kit import cover
    from PIL import Image
    a, b = tmp_path / 'a', tmp_path / 'b'; a.mkdir(); b.mkdir()
    cover.render(_Flat(), str(a)); cover.render(_Flat(tag='TRICK SHOT'), str(b))
    band = lambda d: np.asarray(Image.open(d / 'cover.png').convert('L'))[50:300, 250:1000].astype(int)
    assert np.abs(band(a) - band(b)).max() > 100


def test_hook_exit_can_lead_the_slab(synth):
    """hook "exit" (a time) starts the hook's exit there, so it is gone before the slab lands; default: at the slab"""
    sp, w, o = synth; r = reel(synth); t0 = r.slab.t0(); assert r.hook_exit == t0; r.close()
    spec = json.load(open(os.path.join(sp, 'reel.json'))); spec = expand(spec); spec['hook']['exit'] = (t0 - 6) / 30
    r = Reel(spec, sp, w); assert r.hook_exit == t0 - 6
    from reels.kit.draw import hook_alpha
    assert hook_alpha(t0 - 7, r.hook_exit)[0] == 1.0 and hook_alpha(t0, r.hook_exit)[0] <= 0.004
    r.close()
