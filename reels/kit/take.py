"""A take: one capture (<p>.mp4 + <p>.json sidecar + <p>.paths.json engine paths), in world px (MOTION-SYSTEM.md 0, 3.3).
Event frames are lag-corrected (picture frame); path samples map to take frames through the sidecar's app clock."""
import json, math, os, re, subprocess
import numpy as np
from .tokens import FPS, HOLES, LAG, W, H, BALL_R, BALL_RM


def parse_mapping(note):
    a, k, b, _ = map(float, re.findall(r'=\s*([\d.]+)\s*-\s*([\d.]+)\*y,\s*py\s*=\s*([\d.]+)\s*-\s*([\d.]+)\*x', note)[0])
    return a, k, b


SND_EV = {'cue': 'strike', 'clack': 'bb', 'cluster': 'bb', 'pocket': 'pocket'}   # an app sound -> the engine event it lags like


class Take:
    def __init__(self, path, name=None):
        self.path, self.name = path, name or os.path.basename(path)
        self.mp4, self.js = path + '.mp4', path + '.json'
        if not os.path.exists(self.js): raise FileNotFoundError(f'no take sidecar at {self.js}: capture the take first (reels/tools/capture.mjs)')
        self.side = json.load(open(self.js))
        a, k, b = parse_mapping(self.side['mapping']['note'])
        self.sc = self.side['mapping'].get('view', {}).get('sc', 1)
        self.a, self.k, self.b = a / self.sc, k / self.sc, b / self.sc        # world px = a - k*y, py = b - k*x
        self.times = self.side['times']; self.n = len(self.times)
        self.dt_ms = float(np.median(np.diff(self.times))) if self.n > 1 else 1000 / FPS
        self.lag = dict(LAG, **self.side.get('lag', {}))
        self.events = []
        for e in self.side['ev']:
            if e['t'] in ('rules',): continue
            kind = SND_EV.get(e.get('k')) if e['t'] == 'snd' else e['t']
            self.events.append(dict(e, f=e['frame'] + self.lag.get(kind, 0)))
        if self.side.get('engineCheck') and not self.side['engineCheck'].get('ok', True):
            raise ValueError(f'{self.name}: engine check failed ({self.side["engineCheck"]})')
        pp = path + '.paths.json'
        self.paths = None
        if os.path.exists(pp):
            d = json.load(open(pp)); self.paths = {str(b): np.array([r[:3] for r in rows], float) for b, rows in d['paths'].items() if rows}
            self.pots_t = {int(q['ball']): q['t'] for q in d.get('pots', [])}
        st = [e for e in self.side['ev'] if e['t'] == 'strike']
        self.strike0 = st[0]['frame'] if st else None                  # stamp frame (path t = 0)
        self.fpt = 1000.0 / self.dt_ms                                  # take frames per engine second

    # --- geometry
    def m2w(self, x, y): return (self.a - self.k * y, self.b - self.k * x)
    def hole(self, k): return self.m2w(*HOLES[k])
    @property
    def px_m(self): return self.k
    @property
    def ball_r(self): return self.k * BALL_RM

    # --- events
    def ev(self, kind, ball=None, nth=0):
        hits = [e for e in self.events if e['t'] == kind and (ball is None or int(ball) in (e.get('a'), e.get('b')))]
        if len(hits) <= nth: raise ValueError(f'{self.name}: no {kind} event #{nth}' + (f' for ball {ball}' if ball is not None else ''))
        return hits[nth]

    def path_f(self, t):
        """take frame (fractional, lag-corrected) of engine time t s after the strike: the picture shows the path from the
        cue ball's first move (strike stamp + strike lag), one app-clock step (dt) per frame"""
        return self.strike0 + self.lag['strike'] + t * self.fpt

    @property
    def rest(self):
        """take frame all balls are at rest (last path sample), lag-corrected"""
        if self.paths is None: raise ValueError(f'{self.name}: no paths.json (node reels/tools/sweep.mjs paths <spec> --take <p>.json --json <p>.paths.json)')
        return self.path_f(max(p[-1, 0] for p in self.paths.values()))

    def ball_at(self, ball, tf):
        """world px of a ball at take frame tf (engine path; the layout before the strike; last sample after)"""
        b = str(ball)
        if self.paths is None or b not in self.paths or self.strike0 is None:
            q = self.side['spec']['balls'].get(b); return self.m2w(*q) if q else None
        p = self.paths[b]; t = (tf - self.strike0 - self.lag['strike']) / self.fpt
        if t <= p[0, 0]: q = self.side['spec']['balls'][b] if t <= 0 else p[0, 1:3]
        else: q = (np.interp(t, p[:, 0], p[:, 1]), np.interp(t, p[:, 0], p[:, 2]))
        return self.m2w(*q)

    def potted_by(self, ball, tf):
        e = [x for x in self.events if x['t'] == 'pocket' and x.get('a') == int(ball)]
        return bool(e) and tf > e[0]['f']

    def balls_at(self, tf):
        ids = self.paths.keys() if self.paths else self.side['spec']['balls'].keys()
        return {b: self.ball_at(b, tf) for b in ids if not self.potted_by(b, tf)}

    def ui_frames(self):
        return [e['f'] for e in self.events if e['t'] == 'ui' and e['frame'] > 0]


class Reader:
    """sequential RGB frames of a take at size (w, h) (default: world size 1080x1920 times the take's scale)"""
    def __init__(self, take, size=None):
        self.take = take; self.size = size or (round(W * take.sc), round(H * take.sc)); self.k, self.last, self.p = -1, None, None
    def _open(self, k0):
        if self.p: self.p.kill()
        w, h = self.size
        self.p = subprocess.Popen(['ffmpeg', '-v', 'error', '-ss', f'{max(0, k0 / FPS - 0.001):.4f}', '-i', self.take.mp4,
                                   '-vf', f'scale={w}:{h}:flags=area', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], stdout=subprocess.PIPE, bufsize=10 ** 8)
        self.k = k0 - 1
    def get(self, k):
        k = int(max(0, min(self.take.n - 1, k)))
        if self.p is None or k < self.k or k > self.k + 60: self._open(k)
        w, h = self.size; n = w * h * 3
        while self.k < k:
            b = self.p.stdout.read(n)
            if len(b) < n: break
            self.last = np.frombuffer(b, np.uint8).reshape(h, w, 3); self.k += 1
        return self.last
    def close(self):
        if self.p: self.p.kill(); self.p = None


def white_at(img, guess, r=70):
    """centre (world px) of the white ball disc nearest `guess` in a world-size RGB frame, None if not found"""
    import cv2
    x0, y0 = int(max(0, guess[0] - r)), int(max(0, guess[1] - r)); x1, y1 = int(min(img.shape[1], guess[0] + r)), int(min(img.shape[0], guess[1] + r))
    if x1 <= x0 or y1 <= y0: return None
    a = img[y0:y1, x0:x1].astype(np.int16)
    m = raw = ((a.min(2) > 185) & (a.max(2) - a.min(2) < 45)).astype(np.uint8)
    rr = max(3, int(BALL_R * 0.55)); m = cv2.morphologyEx(m, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (rr, rr)))
    n, lab, st, cen = cv2.connectedComponentsWithStats(m)
    if n < 2: return None
    best = max(range(1, n), key=lambda i: st[i, cv2.CC_STAT_AREA] - 0.02 * math.dist(cen[i], (guess[0] - x0, guess[1] - y0)) ** 2)
    if st[best, cv2.CC_STAT_AREA] < 0.4 * math.pi * BALL_R ** 2: return None
    hull = np.zeros_like(m); cv2.fillConvexPoly(hull, cv2.convexHull(np.argwhere(raw & (np.hypot(*(np.mgrid[:m.shape[0], :m.shape[1]][::-1] - cen[best][:, None, None])) <= BALL_R + 1))[:, ::-1].astype(np.int32)), 1)
    if hull.sum() < 1.03 * st[best, cv2.CC_STAT_AREA]: return (x0 + cen[best][0], y0 + cen[best][1])
    mo = cv2.moments(hull, True); return (x0 + mo['m10'] / mo['m00'], y0 + mo['m01'] / mo['m00'])   # a spot on the cue ball is a hole or notch in the mask: its hull (raw mask, one ball radius) is the disc


def track_white(take, frames):
    """{take frame: picture centre of the cue ball} on world-size frames, guided by the engine path"""
    rd = Reader(take, (W, H)); out = {}
    try:
        for k in frames:
            img = rd.get(k); g = take.ball_at('0', k)
            if img is not None and g is not None: out[k] = white_at(img, g)
    finally: rd.close()
    return out


def motion_frames(take, ball='0', min_px=4.0):
    """take frames where the engine path moves the ball more than min_px between frames (lag-corrected)"""
    if take.paths is None or take.strike0 is None: return []
    return [k for k in range(1, take.n) if (lambda a, b: a and b and math.dist(a, b) > min_px)(take.ball_at(ball, k - 1), take.ball_at(ball, k))]


def fit_path(take, pic):
    """(f0, rms px): the frame where the picture's cue ball leaves the layout, fitted to its engine path at one app step per frame"""
    best = None
    for f0 in np.arange(take.strike0 - 1, take.strike0 + 6, 0.05):
        e = [math.dist(q, take.m2w(*_path_q(take, '0', (k - f0) / take.fpt))) ** 2 for k, q in pic.items() if q and k > f0]
        if len(e) >= 3 and (best is None or np.mean(e) < best[1]): best = (float(f0), float(np.mean(e)))
    if best is None: raise ValueError(f'{take.name}: picture cue ball not matched to its path')
    return best[0], best[1] ** 0.5


def lag(take):
    """`kit lag`: strike lag = the fitted frame the picture's cue ball leaves the layout minus the strike stamp; pocket lag =
    the engine pot (path time) on that clock minus the pocket stamp. Returns the lag dict; raises if the take disagrees
    with itself by more than 1 f (fit residual over half a ball, or two pots whose lags differ by more than 1)."""
    if take.paths is None or take.strike0 is None: raise ValueError(f'{take.name}: lag needs a strike and paths.json')
    mv = motion_frames(take, '0', 1.0)
    if not mv: raise ValueError(f'{take.name}: no cue-ball motion on the path')
    pic = track_white(take, range(max(0, mv[0] - 6), min(take.n, mv[0] + 18)))
    f0, rms = fit_path(take, pic); strike = f0 - take.strike0
    pots = [round(take.strike0 + strike + take.pots_t[e['a']] * take.fpt - e['frame'], 2) for e in take.side['ev'] if e['t'] == 'pocket' and e['a'] in take.pots_t]
    pk = float(np.median(pots)) if pots else 3.0
    if rms > BALL_R or (pots and max(pots) - min(pots) > 1): raise ValueError(f'{take.name}: lag disagrees with itself (fit rms {rms:.1f} px, pot lags {pots})')
    return dict(strike=round(strike), bb=round(pk), rail=round(pk), pocket=round(pk), fit_rms_px=round(rms, 2), strike_exact=round(strike, 2), pocket_exact=pots)


def _path_q(take, b, t):
    p = take.paths[b]
    if t <= 0: return take.side['spec']['balls'][b]
    return (np.interp(t, p[:, 0], p[:, 1]), np.interp(t, p[:, 0], p[:, 2]))


def judder(take, tol=0.15, min_px=4.0):
    """QA 18: per frame, the picture cue ball's displacement against the engine path's (frames where it moves > min_px).
    Returns [(frame, picture px, path px)] of the frames off by more than tol."""
    mv = motion_frames(take, '0', min_px)
    pic = track_white(take, sorted({k for m in mv for k in (m - 3, m - 2, m - 1, m, m + 1, m + 2)}))
    f0, _ = fit_path(take, pic); bad, mv = [], [k for k in pic if k > f0 + 1 and k - 1 in pic]
    pos = lambda k: take.m2w(*_path_q(take, '0', (k - f0) / take.fpt))
    hit = {round(e['f']) + d for e in take.events if e['t'] in ('bb', 'rail') and 0 in (e.get('a'), e.get('b')) for d in (0, 1)}
    sunk = min((e['f'] for e in take.events if e['t'] == 'pocket' and e.get('a') == 0), default=math.inf)   # from there the white is the app's drop animation, not a path
    mv = [k for k in sorted(mv) if k < sunk and math.dist(pos(k - 1), pos(k)) > min_px and k not in hit]   # a contact turns the ball inside the frame: the step's length hangs on the sub-frame timing
    for k in mv:
        a, b = pic.get(k - 1), pic.get(k)
        if not (a and b): continue
        dp = math.dist(a, b); de = math.dist(pos(k - 1), pos(k))
        if abs(dp - de) > max(tol * de, 1.5): bad.append((k, round(dp, 2), round(de, 2)))   # 1.5 px: the disc tracker's precision on a slow roll
    return bad, len(mv)


def duplicates(take, min_px=1.0):
    """frames inside motion (any ball's path moves > min_px) identical to the frame before"""
    if take.paths is None: return []
    mv = sorted({k for b in take.paths for k in motion_frames(take, b, min_px)})
    rd = Reader(take, (W // 4, H // 4)); out = []
    try:
        prev = None
        for k in range(mv[0] - 1 if mv else 0, (mv[-1] + 1) if mv else 0):
            img = rd.get(k).astype(np.int16)
            if prev is not None and k in mv and (np.abs(img - prev) > 12).sum() < 20: out.append(k)
            prev = img
    finally: rd.close()
    return out


def check_take(take):
    """`kit check-take`: duplicated frames in motion, judder, app UI after f0, engine check. Returns (ok, lines)."""
    lines, ok = [], True
    d = duplicates(take); ok &= not d; lines.append(f'duplicate frames in motion: {d or "none"}')
    bad, n = judder(take); ok &= not bad; lines.append(f'judder (QA 18): {len(bad)} of {n} moving frames off by > 15%' + (f': {bad[:8]}' if bad else ''))
    ui = take.ui_frames(); lines.append(f'ui events after f0 at take frames: {ui or "none"} (a shown window must avoid them)')
    ec = take.side.get('engineCheck'); ok &= bool(ec and ec.get('ok')); lines.append(f'engine check: {ec}')
    to = bool(take.side.get('timedOut')); ok &= not to; lines.append(f'capture timed out before rest: {to}')
    return ok, lines
