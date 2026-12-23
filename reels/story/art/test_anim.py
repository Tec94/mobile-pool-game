"""a moving scene is drawn frame by frame: the clip has its length, and its picture changes"""
import subprocess
import numpy as np
from reels.story.art.core import doc, rect, INK, CREAM
from reels.story.art.anim import clip


def test_a_clip_has_its_length_and_moves(tmp_path):
    out = clip(lambda t: doc(rect(100 + 800 * t, 900, 200 + 800 * t, 1000, CREAM)), 0.5, str(tmp_path / 'a.mp4'), fps=10)
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', out, '-vf', 'scale=108:192', '-f', 'rawvideo', '-pix_fmt', 'gray', '-'], capture_output=True).stdout
    f = np.frombuffer(raw, np.uint8).reshape(-1, 192, 108)
    assert len(f) == 5 and f[0].max() > 180
    assert f[-1].max(0).argmax() - f[0].max(0).argmax() > 25      # 0.4 s x 80 px/s
