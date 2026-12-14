"""One render + QA per template on synthetic takes (S3): quiz (with VO, at its defaults), tip, and a close_pull hook on
the synthetic runout. Each must pass every check; a WARN is allowed and printed."""
import json, os, shutil
from reels.kit import qa as Q
from reels.kit.__main__ import main
from reels.kit.render import Reel
from reels.kit.templates import expand
from conftest import make_quiz, make_tip


def render_qa(sp, w, o):
    main(['render', sp, '--work', w, '--out', o]); main(['cover', sp, '--work', w, '--out', o])
    res = Q.run(Reel(expand(json.load(open(os.path.join(sp, 'reel.json')))), sp, w), o)
    print([x for x in res if x[2] != 'PASS'])
    return [x for x in res if x[2] == 'FAIL']


def test_quiz_with_vo_passes(tmp_path):
    d = str(tmp_path); sp = make_quiz(d)
    assert not render_qa(sp, os.path.join(d, 'work'), os.path.join(d, 'out'))


def test_tip_passes(tmp_path):
    d = str(tmp_path); sp = make_tip(d)
    assert not render_qa(sp, os.path.join(d, 'work'), os.path.join(d, 'out'))


def test_close_pull_hook_passes(synth, tmp_path):
    sp0, w, o = synth; base = json.load(open(os.path.join(sp0, 'reel.json')))
    sp = str(tmp_path / 'spec'); os.makedirs(sp)
    spec = {'kit': 1, 'stem': 'hook', 'template': 'hook', 'params': {'base': 'runout', 'base_params': base['params'],
            'hook': {'kind': 'question', 'text': ['Three pots.', 'One turn.'], 'open': 'close_pull', 'at': [300, 400]}}}
    json.dump(spec, open(os.path.join(sp, 'reel.json'), 'w'))
    assert not render_qa(sp, w, str(tmp_path / 'out'))
