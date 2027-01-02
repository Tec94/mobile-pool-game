"""Every constant of MOTION-SYSTEM.md sections 0, 1, 3 and 4: canvas, zones, colours, springs, easings, durations, lags,
levels. No other spring, easing or duration may appear in a reel."""
import os

KIT = os.path.dirname(os.path.abspath(__file__))
ASSETS = os.path.join(KIT, 'assets')

# ---------------------------------------------------------------- 0. canvas and coordinates
W, H, FPS = 1080, 1920, 30
WIDE = (1.0, W / 2, H / 2)                 # camera (s, cx, cy): world (cx, cy) shows at (540, 960)
BOX = (60, 600, 940, 1470)                 # cue ball, object ball, pocket and the rail that matters sit here under the slab
BOX_C = ((BOX[0] + BOX[2]) / 2, (BOX[1] + BOX[3]) / 2)
ZONES = [(0, 0, W, 269), (0, 1500, W, H), (940, 1000, W, 1750)]   # IG top, IG caption, action column
SLAB = (48, 290, 1032, 540)                # slab slot
TYPE_FLOOR = 42
TEXT_Y = (270, 1500)
# standard 360x640 take at camera scale 1: world px
FELT = (108, 252, 780, 1596)
HOOK_AT = [(FELT[0] + FELT[2]) // 2, 540]   # the hook's centre: the middle of the felt (3.1: chalk on the felt)
BALL_R = 17.2
BALL_RM = 0.028575                         # ball radius, table metres
HOLES = [(-0.03, -0.03), (2.2652, -0.03), (-0.03, 1.1476), (2.2652, 1.1476), (1.1176, -0.065), (1.1176, 1.1826)]
MASK_Y, MASK_X = 167, 862                  # world masks: Ground above world y 167 and right of world x 862 when s > 1
MASK_YB = 1690                             # and below world y 1690 (the aim slider and the spin ball under the table)
MASK_RAMP = 30
CAREER_BAR_END = 72.0                      # world px above pocket 1 (match table scale) where a career take's "Made" bar shadow ends
CLEAN_RAMP = 20                            # "clean" reels: full before the score chips and the power bar, 24 world px off the table
HIRES_W = 1620

# ---------------------------------------------------------------- colours
def hexrgb(h): return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))
GROUND, CHALK, BLUE, INK, CUE, RED = map(hexrgb, ['#101F1C', '#EEF2EA', '#5B93F0', '#16191A', '#F6F4EC', '#E0483C'])
POCKET_BLACK = (9, 12, 11)
BALL_COLOUR = {1: '#F2C230', 2: '#4B98EE', 3: '#E0483C', 4: '#8448C8', 5: '#EC7428', 6: '#3FBF7F', 7: '#A8323F'}
for _n in range(9, 16): BALL_COLOUR[_n] = BALL_COLOUR[_n - 8]
# series: key -> (ball number, name, face fill, disc style). 3 red = trap only, 8 = Runout only.
SERIES = {
    'call': (1, 'CALL IT', '#F2C230', 'solid'), 'spin': (2, 'WHAT SPIN?', '#4B98EE', 'solid'),
    'which': (4, 'WHICH BALL FIRST?', '#8448C8', 'solid'), 'said': (6, 'YOU SAID', '#3FBF7F', 'solid'),
    'foul': (5, 'FOUL OR NOT?', '#EC7428', 'solid'), 'rails': (7, 'HOW MANY RAILS?', '#A8323F', 'solid'),
    'pro': (13, 'PRO OR ROOKIE?', '#EC7428', 'stripe'), 'day': (9, 'DAY', '#F2C230', 'stripe'),
    'how': (15, 'HOW TO', '#A8323F', 'stripe'), 'ifyou': (10, 'IF YOU', '#4B98EE', 'stripe'),
    'why': (14, 'WHY DO PEOPLE', '#3FBF7F', 'stripe'), 'nobody': (13, 'NOBODY TELLS YOU', '#EC7428', 'stripe'),
    'ranked': (12, 'RANKED', '#8448C8', 'stripe'), 'runout': (8, 'RUNOUT', '#F6F4EC', 'solid'),
}
FONTS = {'display': 'BricolageGrotesque_800ExtraBold.ttf', 'body': 'InstrumentSans_600SemiBold.ttf', 'hand': 'ShantellSans_700Bold.ttf'}

# ---------------------------------------------------------------- 1.1 springs (k, c), m = 1
S_CAM, S_POP, S_BOUNCE, S_LAND = (120, 20), (260, 20), (320, 16), (320, 20)
# 1.2 easings (cubic-bezier control points)
E_OUT_P, E_INOUT_P = (0.23, 1, 0.32, 1), (0.77, 0, 0.175, 1)
# 1.3 durations (frames)
SLAM_DROP, SLAM_JOLT = 3, 9                # the settle (0.34 s) is the slam curve's own (draw.slam_pose)
FLIP_HALF = 3
HOOK_EXIT, HOOK_RISE = 5, 24
RING_LEN, GULP_AMOUNT = 9, 0.04            # the gulp's 10 visible frames are the S-bounce impulse's own
CAM_SETTLE = 17
HIT_STOP_MAX = 3
LINE_DRAW = (1800, 0.2, 0.5)            # s = clamp(length_px / 1800, 0.2, 0.5)
ANSWER_DRAW, BLOCKED_DRAW = 0.5, 0.2
STRIKE_LEN, STRUCK_DIM, STRUCK_OP = 4, 5, 0.55
CAP_IN, CAP_OUT = 4, 3
TRAIL_TAIL, TRAIL_HOLD = 12, 10
DIVE_LEN, DIVE_LERP, DIVE_SCALE, DIVE_DISC = 10, 3, 34.0, 56
END_REST, END_TAIL = 26, 62
# 1.4 stagger (frames)
STAGGER_WORDS, STAGGER_LETTERS, STAGGER_LINES = 2, 1, 4
# 1.5 blur
SHUTTER, BLUR_MIN_PX, BLUR_MIN_DS, BLUR_CAP = 0.75, 4.0, 0.006, 60.0
# 1.6 rules
CREEP_MAX, CREEP_PLAYED, CREEP_QUIZ = 0.03, 0.02, 0.03
SCALE_MAX_HIRES, SCALE_MAX = 1.45, 1.30

# ---------------------------------------------------------------- 3. edit grammar
STILL_RUN = 15                          # frames with no visible change before END
STILL_PX, STILL_LV = 20, 12
WHIP_MIN_PX, WHIP_MIN_DS = 80, 0.08
BEAT_SAME_PX, BEAT_SAME_DS, BEAT_DIFF_PX, BEAT_DIFF_DS = 0.5, 0.001, 100, 0.10
CUT_AFTER_CONTACT = 6
REST_PX = 0.5
AIM_HOLD = 12
RAMP_AT, RAMP_RATE = 8, 3
RATE_LIMITS = (0.95, 1.05)
# capture lag: picture lags the sidecar stamp (frames); `kit lag` writes measured values into the sidecar
LAG = {'strike': 1, 'bb': 3, 'rail': 3, 'pocket': 3, 'off': 3, 'land': 3}
QUIZ_STRIKE = (8.5, 11.5)                 # s: the stroke that shows a quiz's answer (the posted quizzes at 26% skip or less answer after 8 s)
FIRST_PAYOFF = {'runout': 1.6, 'quiz': 13.0, 'tip': (3.5, 12.0)}   # 3.4: s to the first pot / answer pot / (first strike, fix pot)
SERIES_LEN = {'runout': (10, 18), 'quiz': (20, 26), 'tip': (16, 22)}
END_SHARE = {'runout': 0.25, 'quiz': 0.15, 'tip': 0.13}
BANNED = ['download', 'chinese masters', 'iphone', 'online', 'multiplayer']   # plus any price (qa: PRICE_RE)
FREE_RE = r'\bfree\s+(on|for)\s+(the\s+|your\s+)?iphone'   # the download is free, the game is not: fails in a close card too
PRICE_RE = r'[$€£]\s?\d|\d+([.,]\d+)?\s?(usd|eur|gbp|dollars?|euros?)\b'

# ---------------------------------------------------------------- 4. sound
SR = 48000
BUS = {'cue': 0.75, 'clack': 0.85, 'cluster': 0.85, 'pocket': 1.0}
GAIN = {'slam': 0.8, 'flip': 0.45, 'whoosh_whip': 0.55, 'whoosh_dive': 0.8, 'scratch': 0.35, 'tick': 0.5, 'thud': 0.9}
WHOOSH_WHIP, WHOOSH_DIVE = 0.30, 0.36
CLOSE_THUD, CLOSE_SILENCE, LOGO_AT, LOGO_PEAK = 0.25, 0.55, 0.55, 0.7
THIN_CLICK, THIN_OTHER = 0.025, 0.06
POCKET_DUCK, POCKET_DUCK_LEN = 0.4, 0.35
POCKET_DUCK_PRE, POCKET_CLEAR = 0.05, 0.1   # s: the no-VO bed is down this long before a pot, and 4.5 dB under it until this long after
LOGO_CREST_DB = 12                 # no-VO mix: the logo sting's peaks limited to this over its RMS (one pass: 18.5 -> 15.8 dB), and it peaks at the loudest pot
DEESS_DB, DEESS_SHARE = -4, 0.5      # VO mix: where the voice's 7-16 kHz band holds over half a 5 ms frame's energy (an /s/), that band is held to 4 dB under the voice's RMS (callit-1: 'C!' +3.6 dB at 0.96, 'easy' +2.7 dB at 0.69; nothing else reaches -4)
VO_CREST_DB = 12                   # VO mix: the voice's peaks limited to this over its RMS before the mix (one pass; 14 left callit-1 d7, 3 lines, at 4.0 dB of master limiting)
TAIL_RISE = 1.0                    # s: after a VO reel's last line (> 1.5 s before END) the bed rises to the no-VO level over this
BED_CREST_DB = 12                  # no-VO bed: peaks limited to this over its RMS before it is leveled under the pots
MUSIC_UNDER_POCKET_DB = 4.5
AIM_HOVER = 1.0                 # deg: a quiz option dwell may drift this far on its option (a live hover, not a frozen frame)
POCKET_FLOOR_DB = -9.0          # no-VO mix: the quietest a pot may peak (a slow drop's app sample is ~-23 dB and took the bed down with it)
SCRATCH_UNDER_POCKET_DB = 6       # a chalk scratch peaks >= 6 dB under the loudest pocket drop
FLIP_UNDER_POCKET_DB = 12          # a flip tick peaks >= 12 dB under the pocket drop of its pot, or of the loudest pot
ONE_SHOT_UNDER_POCKET_DB = 2       # every other one-shot (slam, thud, tick, whoosh, cue, click, rail) peaks >= 2 dB under the loudest pot (no VO) or the voice's peak (VO)
GR_WARN, GR_MAX = 3.0, 4.0         # dB: the master limiter's largest gain reduction (more squashes the payoff sounds)
LUFS, LUFS_TOL, TP_MAX, TP_TARGET = -14.0, 1.0, -1.0, -1.2
VO_OVER_MUSIC, VO_OVER_SFX = 8.0, 12.0
ROOM_DB, BED_DB, DUCK_DB = -44, -23, -26
MUSIC_DIR = os.environ.get('RUNOUT_MUSIC', '/mnt/project-files/reels/music/')
LOGO = os.path.join(ASSETS, 'audio', 'runout-dot-win.wav')
# close thud and countdown tick: the app's samples (flag for Jack's first listen; one line here switches either back)
CLOSE_THUD_SAMPLE, TICK_SAMPLE = 'pocket-5', 'tick-firm'
