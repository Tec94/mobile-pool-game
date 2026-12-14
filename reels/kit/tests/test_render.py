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
