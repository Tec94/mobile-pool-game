"""The match reel's voice: take v1 with a breath over the first and the third run-out, and its word times, set on the take's own pauses."""
import json, re, subprocess
from .match import LINES, R, work

V = work(R) + '/vo/'; ADD = [(10.02, 0.8), (22.74, 0.9)]                    # s of the take, s of silence put in there


def main():
    t = [[x['text'].strip(), x['offsets']['from'] / 1000, x['offsets']['to'] / 1000] for x in json.load(open(V + 'v1.json', encoding='utf8'))['transcription'] if x['text'].strip()]
    i = next(k for k, w in enumerate(t) if w[0] == 'run'); t[i:i + 2] = [['Runout.', t[i][1], t[i + 1][2]]]
    words = ' '.join(LINES).split(); assert len(words) == len(t), (len(words), len(t))
    say = subprocess.run(['ffmpeg', '-i', V + 'v1.mp3', '-af', 'silencedetect=n=-35dB:d=0.18', '-f', 'null', '-'], capture_output=True, text=True).stderr
    gaps = list(zip(*[map(float, re.findall(k + r': ([\d.]+)', say)) for k in ('silence_start', 'silence_end')])); W = [[w, a, b] for w, (_, a, b) in zip(words, t)]
    for a, b in gaps:                                                      # whisper lets words run over a pause: the word that ends a sentence stops at it, the next one starts after it
        k = min((k for k in range(len(W) - 1) if W[k][0][-1] in '.,'), key=lambda k: abs(W[k + 1][1] - (a + b) / 2))
        if abs(W[k + 1][1] - (a + b) / 2) < 0.6: W[k][2] = a; W[k + 1][1] = b
    for k in range(len(W) - 2, -1, -1): W[k][2] = min(W[k][2], W[k + 1][1]); W[k][1] = max(0.02, min(W[k][1], W[k][2] - 0.12))
    for a, b in zip(W, W[1:]): b[1] = max(b[1], a[2]); b[2] = max(b[2], b[1] + 0.12)
    for w in W: w[1:] = [round(x + sum(d for at, d in ADD if x > at), 3) for x in w[1:]]
    assert all(a[1] < a[2] + 1e-6 and a[2] <= b[1] + 0.05 for a, b in zip(W, W[1:])), [(a, b) for a, b in zip(W, W[1:]) if not (a[1] < a[2] and a[2] <= b[1] + 0.05)]
    json.dump(W, open(V + 'match.json', 'w')); cuts = [0] + [a for a, _ in ADD] + [None]
    f = ''.join(f'[0]atrim={a}{f":{b}" if b else ""},asetpts=PTS-STARTPTS,aresample=44100,aformat=channel_layouts=mono[a{k}];' for k, (a, b) in enumerate(zip(cuts, cuts[1:]))) + ''.join(f'anullsrc=r=44100:cl=mono,atrim=0:{d}[s{k}];' for k, (_, d) in enumerate(ADD)) + '[a0][s0][a1][s1][a2]concat=n=5:v=0:a=1'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', V + 'v1.mp3', '-filter_complex', f, '-b:a', '192k', V + 'match.mp3'], check=True); print(*(f'{w}@{a:.2f}-{b:.2f}' for w, a, b in W))


if __name__ == '__main__': main()
