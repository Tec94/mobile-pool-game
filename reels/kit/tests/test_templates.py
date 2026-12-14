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
            'hook': {'kind': 'question', 'text': ['Three pots.', 'One turn.'], 'open': 'close_pull', 'at': [444, 400]}}}
    json.dump(spec, open(os.path.join(sp, 'reel.json'), 'w'))
    assert not render_qa(sp, w, str(tmp_path / 'out'))


def test_quiz_badges():
    """Pilot 1 review: the CALL IT series ball (the 1) was the answer ball, and the answer face showed an empty ring.
    The series faces carry a neutral "?" and the answer face carries the answer letter."""
    opts = [{'type': 'letter', 'text': L, 'at': {'ball': b}} for L, b in (('A', 2), ('B', 3), ('C', 1))]
    x = expand({'stem': 'q', 'template': 'quiz', 'params': {'options': opts, 'answer': {'take': 'A', 'ball': 1, 'option': 2, 'h': 'C. The 1.'}}})
    faces = {e['face']['h']: e['face'] for e in x['slab']}
    assert faces['Call the pocket.']['badge'] == '?' and faces['Picked A?']['badge'] == '?' and faces['C. The 1.']['badge'] == 'C'
    x = expand({'stem': 'q', 'template': 'quiz', 'params': {'badge': None}})
    assert all('badge' not in e['face'] for e in x['slab'])
