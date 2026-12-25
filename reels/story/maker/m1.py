"""Maker reel 1, the tour: writes reels/specs/maker-m1/reel.json, burns the ball paths and puts the table sounds on the frames that show them.
Each shot names the take's moment that must land on a spoken time. python -m reels.story.maker.m1 [clips [name ...]]"""
import json, os, shutil, sys
from reels.kit.draw import font
from reels.kit.story import Story
from PIL import Image, ImageDraw
from reels.kit.tokens import FPS, GROUND
from reels.story.batch4.table_sfx import LAG, sounds
from .trail import burn

HERE = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.join(HERE, '..', '..', '..'); W = os.path.join(REPO, 'reels', 'work'); M = os.path.join(W, 'maker-m1'); SPEC = os.path.join(REPO, 'reels', 'specs', 'maker-m1', 'reel.json')
T = lambda n: os.path.join(M, 'takes', n)
CLIPS = {   # clip: (take, [(ball, colour)], [(another take's whole path, ball, colour)], dashed lines and labels in table metres)
    'roll': ('roll', [('8', 'blue')]), 'draw': ('draw', [('0', 'yellow')]), 'follow': ('follow', [('0', 'yellow')]),
    'side': ('side', [('0', 'yellow')], [('side0', '0', 'white', 2)], (), [('NO SPIN', (0.62, 0.5), 'white'), ('RIGHT SPIN', (1.12, 0.62), 'yellow')]),
    'swerve': ('swerve', [('0', 'yellow')], (), [((0.5, 0.45), (1.65, 0.62), 'white')]), 'masse': ('masse', [('0', 'yellow')], (), [((0.9689, 0.7857), (2.0007, 0.1555), 'white')]), 'jump': ('jump', [('0', 'yellow')]),
    'throw': ('throw', [('1', 'yellow')], [('throw0', '1', 'white', 2)], (), [('NO SPIN', (1.62, 0.33), 'white'), ('LEFT SPIN', (1.08, 0.4), 'yellow')]),
    'soft': ('soft', [('8', 'blue')]), 'hard': ('hard', [('8', 'red')])}
LINES = ["I'm building a pool game for your phone.", 'One rule.', 'It has to play like a real table.', 'So every ball runs on real physics.', 'Draw.', 'Follow.', 'Side spin off the rail.', 'Swerve.', 'Massé.',
         'Jump shots too.', 'The ball really leaves the table.', 'Spin throws the object ball', 'and it carries into the bank.', 'Hit it soft and it drops.', 'Too hard and it rattles.', 'Eight ball', 'and nine ball.', 'Real rules.',
         'You call your pocket.', 'The AI goes from a beginner', 'to one that runs the table on you.', "There's a career,", 'a daily table', 'and online matches.', "It's called Runout.", 'Try it on iPhone today.', 'Link in bio.']
HL = ['phone.', 'real', 'physics.', 'Draw.', 'Follow.', 'Side', 'Swerve.', 'Massé.', 'Jump', 'leaves', 'throws', 'bank.', 'drops.', 'rattles.', 'Eight', 'nine', 'rules.', 'pocket.', 'beginner', 'runs', 'career,', 'daily', 'online', 'Runout.', 'iPhone']
# (id, start, source, the take's moment s, the spoken time it lands on, rate, zoom, the take px at the middle of the frame)
B4 = '../quiz-eight-game/takes/'
# the AI's shots: the Rookie's ball comes off the jaw, and one Legend game of four pots (moment, px at the middle)
ROOKIE, RM, LEGEND, LM = 'rn4', 2.633, 'lm1', ((2.967, (360, 860)), (9.367, (720, 640)), (17.033, (720, 640)), (22.067, (720, 860)))
G = [('brk', 'l0', 'takes/brk', 0.73, 0.27, 1, 1.35, (480, 800)), ('brk2', 'l1', 'takes/brk', 2.45, 'l1', 1, 1.5, (500, 760)), ('roll', 'l3', 'clips/roll', 7.33, 'l3.w6+0.1', 1, 1.8, (640, 640)),
     ('draw', 'l4', 'clips/draw', 0.83, 'l4+0.06', 2, 1.25, (450, 900)), ('follow', 'l5', 'clips/follow', 1.15, 'l5+0.1', 1.1, 1.8, (340, 640)), ('side', 'l6', 'clips/side', 0.83, 'l6+0.03', 1.9, 1.6, (420, 1060)),
     ('swerve', 'l7', 'clips/swerve', 0.83, 'l7+0.05', 1.7, 1.25, (440, 920)), ('masse', 'l8', 'clips/masse', 0.83, 'l8+0.05', 1.4, 1.6, (560, 790)), ('jump', 'l9', 'clips/jump', 0.83, 'l9+0.25', 1, 1.8, (430, 760)), ('jump2', 'l10', 'clips/jump', 0.83, 'l10+0.35', 0.5, 2.5, (500, 860)),
     ('throw', 'l11', 'clips/throw', 0.83, 'l11+0.35', 1, 1.5, (440, 860)),
     ('soft', 'l13', 'clips/soft', 2.233, 'l13.w5+0.15', 1.3, 1.9, (284, 640)), ('hard', 'l14', 'clips/hard', 1.1, 'l14.w4+0.1', 1, 1.9, (284, 640)),
     ('eight', 'l15', B4 + 'A', 11.5, 'l15.w1+0.2', 1, 1.9, (610, 1040)), ('nine', 'l16', 'takes/nine', 0.63, 'l16+0.12', 1, 1.6, (450, 640)), ('rules', 'l17', 'ai/legend1', 16.33, 'l17', 1, 1.4, (440, 640)), ('call', 'l18', 'takes/call', 2.6, 'l18.end-0.05', 1.7, 1.8, (330, 640)),
     ('rookie', 'l19', 'ai/' + ROOKIE, RM, 'l19.w4-0.1', 1.1, 1.5, (720, 640))] + [
     (f'leg{i + 1}', f'l20+{i * 0.52:.2f}', 'ai/' + LEGEND, t, f'l20+{i * 0.52 + 0.36:.2f}', 1, 1.5, c) for i, (t, c) in enumerate(LM)] + [   # the AI's four pots, one game
     ('last', 'l24', '../story-one-shot-year/takes/F', 16.667, 'l24.end-0.22', 1, 2.4, (640, 400))]
CAP_Y = 1400


def focus(z, c):
    """the still move's fixed point (share of the frame) that brings px c to the middle at zoom z, kept inside the frame"""
    return [round(min(1, max(0, ((z * p - n / 2) / (z - 1)) / n)), 4) for p, n in zip(c, (1080, 1920))] if c else [0, 0.3]


UI = [('career', 'l21', 'ui/career.png', 1, None, CAP_Y), ('daily', 'l22', 'ui/daily-card.png', 1, None, CAP_Y), ('online', 'l23', 'ui/online.png', 1, None, CAP_Y), ('name', 'l25', 'ui/name.png', 1, None, CAP_Y), ('end', 'l26.end+0.25', 'ui/end.png', 1, None, 1850)]
CROP = {'career': ('map', (0, 0, 1080, 1010)), 'daily-card': ('daily', (30, 690, 1050, 1870)), 'online': ('home-open', (655, 1135, 1045, 1490))}   # card: (screenshot, the part of it to show)


def card(name):
    """part of an app screenshot as a rounded card on the kit's ground, above the captions"""
    src, box = CROP[name]; im = Image.open(os.path.join(M, 'ui', src + '.png')).convert('RGB').crop(box); k = min(940 / im.width, 1010 / im.height)
    im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS); mask = Image.new('L', im.size, 0); ImageDraw.Draw(mask).rounded_rectangle((0, 0, im.width - 1, im.height - 1), 40, fill=255)
    out = Image.new('RGB', (1080, 1920), GROUND); x, y = (1080 - im.width) // 2, 270 + (1010 - im.height) // 2
    ImageDraw.Draw(out).rounded_rectangle((x - 5, y - 5, x + im.width + 4, y + im.height + 4), 45, fill=tuple(c + 45 for c in GROUND)); out.paste(im, (x, y), mask); out.save(os.path.join(M, 'ui', name + '.png'))


def spec():
    s = dict(kit=1, stem='maker-m1', template='story', maker=True, notes='Written by reels/story/maker/m1.py. Brief: reels/story/maker/BRIEF.md. The takes: m1_takes.py.', lines=LINES, vo='vo/m1-take-2-ending-3.mp3', words='vo/words.json', hl=HL, tail=1.55,
             music={'file': 'C:/Users/caoda/Downloads/runout-music_quiz-tick_4.mp3', 'in': 4.804}, brand=[['l2+0.1', 'l3-0.1', 930], ['l24.w2', 'l25+0.15']], sfx=[],
             ig_caption='I\'m building a pool game that plays like a real table.\nDraw, follow, side spin, swerve, massé, jump shots.\nEight-ball and nine-ball, a career, a daily table, online matches.\nTry it on iPhone today. Link in bio.\n#pool #billiards #8ball #9ball #indiedev\nWhat should I add next?', scenes=[])
    s['scenes'] = [dict(id=i, at=at, src=src, zoom=z, focus=fo or [0.5, 0.5], move='push', cap_y=y, hud=False) for i, at, src, z, fo, y in UI] + [dict(id=g[0], at=g[1], src=g[2] + '.mp4', move='still', zoom=g[6], focus=focus(g[6], g[7]), cap_y=CAP_Y, hud=False, game=g[0], **({} if g[2].startswith('ai/') else {'clean': True}), **({'rate': g[5]} if g[5] != 1 else {})) for g in G]
    st = Story(s, M, M); at = {d['id']: d['f0'] / FPS for d in st.scenes}
    for d in s['scenes']:
        g = next((g for g in G if g[0] == d['id']), None)
        if g: d['in'] = round(max(0, g[3] + LAG - (st.t(g[4]) - at[g[0]]) * g[5]), 3)
    s['scenes'].sort(key=lambda d: at[d['id']]); return s


if __name__ == '__main__':
    if 'clips' in sys.argv:                                       # all, or only those named after it
        for n, (t, balls, *more) in CLIPS.items():
            if sys.argv[2:] and n not in sys.argv[2:]: continue
            from reels.kit.take import Take
            extra, *rest = more or [()]
            print(n, burn(T(t), os.path.join(M, 'clips', n + '.mp4'), balls, [(Take(T(o)), *x) for o, *x in extra], *rest))
    for n in CROP: card(n)
    im = Image.open(os.path.join(M, 'ui', 'name.png')).convert('RGB'); d = ImageDraw.Draw(im); d.text((540, 1180), 'LINK IN BIO.', font=font('display', 92), fill=(238, 242, 234), anchor='mm'); d.text((540, 1290), 'runout.win', font=font('body', 60), fill=(242, 194, 48), anchor='mm'); im.save(os.path.join(M, 'ui', 'end.png'))   # the last words stay up to the end
    s = spec(); st = Story(s, M, M); s['sfx'] = sounds(st) + [[round(st.t('l26.end') + 0.35, 3), 'logo', -2]]
    with open(SPEC, 'w', encoding='utf8', newline='\n') as f: json.dump(s, f, indent=1, ensure_ascii=False); f.write('\n')
    print(len(s['scenes']), 'shots', len(s['sfx']), 'sounds')
