"""Reel time: time expressions, shots -> (take, take frame) per reel frame and back, sync, tail ramp, hit-stop, cuts,
the beat grid (MOTION-SYSTEM.md 0, 3.2, 3.3, P10, P11)."""
import math, re
from .motion import bf
from .tokens import FPS, HIT_STOP_MAX, END_TAIL, REST_PX, RAMP_RATE

TEXPR = re.compile(r'^(?:(?P<pre>(?![fb]\d)[A-Za-z]\w*)\.)?(?P<body>f\d+(?:\.\d+)?|b\d+(?:\.\d+)?|\d+(?:\.\d+)?|[a-z]+(?::\d+)?(?:#\d+)?)'
                   r'(?P<off>[+-]\d+(?:\.\d+)?f?)?$')
EVENTS = ('strike', 'bb', 'rail', 'pocket', 'off', 'land', 'rest', 'end', 'ui')


class Shot:
    def __init__(self, d, take, tl):
        self.d, self.id, self.take, self.tl = d, d['id'], take, tl
        self.rate = d.get('rate', 1.0)
        if d.get('hit_stop') and d.get('freeze'): raise ValueError(f'{self.id}: hit_stop or freeze, not both')
        hs = [d['hit_stop']] if d.get('hit_stop') else d.get('freeze', [])   # freeze: a list of holds of any length, under text that keeps moving (QA 16)
        self.holds = sorted((self.ev_f(h['at']), h.get('frames', 2)) for h in hs)
        rp = d.get('ramp'); self.r, self.rr = (self.ev_f(rp['from']), rp.get('rate', RAMP_RATE)) if rp else (None, 1)
        if d.get('hit_stop') and self.holds[0][1] > HIT_STOP_MAX: raise ValueError(f'{self.id}: hit-stop {self.holds[0][1]} f (max {HIT_STOP_MAX})')
        if self.holds and self.r is not None and self.r <= self.holds[-1][0]: raise ValueError(f'{self.id}: ramp must start after the hit-stop')
        ev, at = d['sync']
        self.off = 0.0; self.off = tl.frame(at) - self.g(self.ev_f(ev))

    def ev_f(self, expr):
        """take frame (lag-corrected, fractional) of a take event expression like 'pocket:2+8f' or 'bb:0#1'"""
        m = re.fullmatch(r'([a-z]+)(?::(\d+))?(?:#(\d+))?([+-]\d+(?:\.\d+)?f?)?', expr.replace(' ', ''))
        if not m or m.group(1) not in EVENTS: raise ValueError(f'{self.id}: take event {expr!r}')
        kind, ball, nth, off = m.groups(); tk = self.take
        if kind == 'rest': f = tk.rest
        elif kind == 'end': f = tk.n - 1
        else: f = tk.ev(kind, ball, int(nth or 0))['f']
        return f + _off(off)

    def g(self, tf):
        """take frame -> reel frame offset from self.off: rate, hit-stop hold, tail ramp"""
        y = tf / self.rate
        y += sum(n for h, n in self.holds if tf > h)
        if self.r is not None and tf > self.r: y = self.g(self.r) + (tf - self.r) / (self.rate * self.rr)
        return y

    def reel(self, tf): return self.off + self.g(tf)

    def ev_pocket(self, expr):
        """pocket index of a take pocket event expression like 'pocket:8'"""
        m = re.fullmatch(r'pocket(?::(\d+))?(?:#(\d+))?', expr); return self.take.ev('pocket', m.group(1), int(m.group(2) or 0))['pocket']

    def tf(self, f):
        """reel frame -> take frame (inverse of reel; the held frames return the contact frame)"""
        y = f - self.off
        if self.r is not None and y > self.g(self.r): return self.r + (y - self.g(self.r)) * self.rate * self.rr
        for h, n in self.holds:                             # y loses each hold it is past, so the next one compares on the take's own clock
            y0 = h / self.rate
            if y0 < y <= y0 + n: return h
            if y > y0 + n: y -= n
        return y * self.rate

    def held(self):
        """reel frames that repeat the contact frame (hit-stop)"""
        return [round(self.reel(h) + j) for h, n in self.holds for j in range(1, n + 1)]


def _off(off):
    if not off: return 0.0
    return float(off[:-1]) if off.endswith('f') else float(off) * FPS


class Timeline:
    def __init__(self, spec, takes):
        self.spec, self.takes = spec, takes
        m = spec.get('music') or {}
        self.bpm = m.get('bpm'); self.shots, self.cuts = [], []
        self.ids = {d['id']: k for k, d in enumerate(spec['shots'])}     # a sync time may name an earlier shot
        for d in spec['shots']:
            if d['take'] not in takes: raise ValueError(f'shot {d["id"]}: unknown take {d["take"]}')
            self.shots.append(Shot(d, takes[d['take']], self))
        start = 0
        for k, s in enumerate(self.shots):
            c = s.d['cut']; f = math.ceil(self.frame(c['at'], k) - 1e-6)
            if c['type'] == 'whip': f = self._pull_for_ui(k, start, f)
            s.start, s.cut, s.type = start, f, c['type']; start = f
            if f <= s.start: raise ValueError(f'shot {s.id}: cut f{f} before its start f{s.start}')
        self.END = self.shots[-1].cut
        if self.shots[-1].type != 'end': raise ValueError('the last shot ends with an "end" cut')
        self.N = self.END + END_TAIL

    # ------------------------------------------------------------ time expressions
    def frame(self, x, shot=None):
        """reel frame (float) of a time expression: 1.2 (s), "f123", "b6.5", "s1.pocket:5+3f", "A.rest", "strike-12f"
        (inside a shot), "b25-1f"."""
        if isinstance(x, (int, float)): return float(x) * FPS
        m = TEXPR.match(str(x).replace(' ', ''))
        if not m: raise ValueError(f'time expression {x!r}')
        pre, body, off = m.group('pre'), m.group('body'), _off(m.group('off'))
        if body[0] == 'f' and body[1:2].isdigit(): return float(body[1:]) + off
        if body[0] == 'b' and body[1:2].isdigit():
            if not self.bpm: raise ValueError(f'{x!r}: beat time needs music.bpm')
            return float(bf(float(body[1:]), self.bpm)) + off
        if body[0].isdigit(): return float(body) * FPS + off
        k = self._shot(pre, shot, x)
        if isinstance(k, int) and k >= len(self.shots): raise ValueError(f'{x!r}: shot {pre or k} is not built yet (a sync time may name an earlier shot only)')
        s = self.shots[k] if isinstance(k, int) else k
        return s.reel(s.ev_f(body)) + off

    def _shot(self, pre, shot, x):
        if pre is None:
            if shot is None: raise ValueError(f'{x!r}: an event outside a shot needs its shot or take prefix')
            return shot
        if pre in self.ids: return self.ids[pre]
        for k, s in enumerate(getattr(self, 'shots', [])):
            if s.take.name == pre or s.d['take'] == pre: return k
        raise ValueError(f'{x!r}: unknown shot or take {pre!r}')

    # ------------------------------------------------------------ frames
    def shot_at(self, f):
        for k, s in enumerate(self.shots):
            if f < s.cut: return k
        return len(self.shots) - 1

    def take_at(self, f):
        k = self.shot_at(f); return k, self.shots[k].tf(f)

    def events(self, kinds=('strike', 'bb', 'rail', 'pocket', 'snd')):
        """[(reel frame, shot k, event)] of every take event shown inside its shot's window"""
        out = []
        for k, s in enumerate(self.shots):
            for e in s.take.events:
                if e['t'] not in kinds: continue
                f = s.reel(e['f'])
                if s.start <= f < s.cut: out.append((f, k, e))
        return sorted(out, key=lambda r: r[0])

    def pots(self):
        return [(f, k, e) for f, k, e in self.events(('pocket',)) if e.get('a', 0) != 0]

    def _pull_for_ui(self, k, start, cut):
        """a whip cut moves up to 2 f earlier so an app banner never shows, if every ball is within 0.5 px of rest"""
        s = self.shots[k]; ui = [math.ceil(s.reel(f) - 1e-6) for f in s.take.ui_frames()]
        ui = [f for f in ui if start < f < cut]
        if not ui: return cut
        want = min(ui)
        if cut - want > 2: raise ValueError(f'shot {s.id}: app banner at f{want}, {cut - want} f before the cut (max pull 2)')
        tk = s.take
        if tk.paths is not None:
            a, b = tk.balls_at(s.tf(want - 1)), tk.balls_at(tk.rest)
            far = [x for x in a if x in b and math.dist(a[x], b[x]) > REST_PX]
            if far: raise ValueError(f'shot {s.id}: pulling the cut to f{want} cuts balls {far} still moving')
        return want

    # ------------------------------------------------------------ points (world px)
    def pts(self, p, k=0):
        """a spec point as a list of world px points: [x, y] | {"m": [x, y]} | {"ball": id} (layout) | {"ball": id, "take": t}
        (its rest position in take t) | {"pocket": k} | {"ev": "bb:0"} (event position) | {"path": id, "every": n} (every
        nth engine path sample); optional "off": [dx, dy]"""
        s = self.shots[k]; tk = s.take
        if isinstance(p, (list, tuple)): return [(float(p[0]), float(p[1]))]
        if 'take' in p and 'ball' in p:
            t2 = self.takes[p['take']]; q = t2.side['final'][str(p['ball'])]
            if q is None: raise ValueError(f'ball {p["ball"]} is not on the table at the end of take {p["take"]}')
            out = [t2.m2w(*q)]
        elif 'm' in p: out = [tk.m2w(*p['m'])]
        elif 'pocket' in p: out = [tk.hole(p['pocket'])]
        elif 'ball' in p: out = [tk.m2w(*tk.side['spec']['balls'][str(p['ball'])])]
        elif 'ev' in p:
            m = re.fullmatch(r'([a-z]+)(?::(\d+))?(?:#(\d+))?', p['ev']); e = tk.ev(m.group(1), m.group(2), int(m.group(3) or 0))
            out = [tk.m2w(e['x'], e['y'])]
        elif 'path' in p:
            if tk.paths is None: raise ValueError(f'{tk.name}: {p} needs paths.json')
            out = [tk.m2w(r[1], r[2]) for r in tk.paths[str(p['path'])][::p.get('every', 5)]]
        else: raise ValueError(f'point {p}')
        dx, dy = p.get('off', [0, 0]) if isinstance(p, dict) else (0, 0)
        return [(x + dx, y + dy) for x, y in out]

    def pt(self, p, k=0): return self.pts(p, k)[0]
