"""python -m reels.story.art.anim <story> <out dir> [--only s05]: the scenes of a story that move (its ANIM: id -> seconds), each
drawn frame by frame to <out dir>/<id>.mp4. A moving scene takes t (seconds; None = its still). The story spec uses the clip as
the scene's src, so the kit needs nothing new."""
import argparse, os, subprocess
from .core import OUT
from .__main__ import scenes


def clip(draw, seconds, out, fps=30):
    import resvg_py
    p = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'image2pipe', '-c:v', 'png', '-framerate', str(fps), '-i', '-', '-c:v', 'libx264', '-crf', '12', '-pix_fmt', 'yuv420p', out], stdin=subprocess.PIPE)
    for f in range(round(seconds * fps)):
        p.stdin.write(bytes(resvg_py.svg_to_bytes(svg_string=draw(f / fps), width=OUT[0], height=OUT[1], skip_system_fonts=True)))
    p.stdin.close()
    if p.wait(): raise RuntimeError(f'ffmpeg failed on {out}')
    return out


def main(argv=None):
    ap = argparse.ArgumentParser(prog='python -m reels.story.art.anim'); ap.add_argument('story'); ap.add_argument('out'); ap.add_argument('--only'); ap.add_argument('--fps', type=int, default=15)   # on twos
    a = ap.parse_args(argv); S = scenes(a.story); A = next(iter(S.values())).__globals__['ANIM']; os.makedirs(a.out, exist_ok=True)
    for i in a.only.split(',') if a.only else A: print(clip(S[i], A[i], os.path.join(a.out, i + '.mp4'), a.fps))


if __name__ == '__main__': main()
