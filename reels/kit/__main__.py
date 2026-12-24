"""python3 -m reels.kit <command> ... (MOTION-SYSTEM.md 7.2). Run from the repo root."""
import argparse, json, os, re, shutil, sys
from . import qa as Q, sound as S, templates as T
from .motion import read_time
from .render import Reel, load_spec, encode, encode_jobs, stills, sheet, REPO
from .take import Take, lag, check_take
from .tokens import FPS, LAG


def reel_of(spec_path, work=None):
    spec, base = load_spec(spec_path); return Reel(spec, base, work)


def out_dir(reel, od):
    od = od or os.path.join(reel.work, 'out'); os.makedirs(od, exist_ok=True); return od


def frames_of(reel, arg):
    """'f0,f48,P1,b6.5,s2.pocket:2' -> reel frames (Pn = the nth pot)"""
    pots = [round(f) for f, _, _ in reel.tl.pots()]
    return [pots[int(x[1:]) - 1] if re.fullmatch(r'P\d+', x) else round(reel.tl.frame(x)) for x in arg.split(',')]


def report(res):
    for n, name, st, note in res: print(f'{st:4} {n:2} {name:26} {note}')
    return 1 if any(st == 'FAIL' for _, _, st, _ in res) else 0


def cmd_new(a):
    d = os.path.join(REPO, 'reels', 'specs', a.stem); p = os.path.join(d, 'reel.json')
    if os.path.exists(p): sys.exit(f'{p} exists')
    os.makedirs(os.path.join(d, 'takes'), exist_ok=True)
    json.dump(dict(kit=1, stem=a.stem, template=a.template, params=T.params_of(a.template)), open(p, 'w'), indent=1)
    print(p)


def cmd_plan(a):
    r = reel_of(a.spec, a.work); tl = r.tl
    print(f'{r.S["stem"]}: END f{r.END}, N {r.N} ({r.N / FPS:.2f} s), bpm {tl.bpm}')
    for k, s in enumerate(tl.shots):
        print(f'  {s.id} take {s.d["take"]}: f{s.start}-f{s.cut} ({s.type} cut), sync {s.d["sync"][0]} at f{tl.frame(s.d["sync"][1]):.1f}, '
              f'strike f{tl.frame("strike", k):.1f}, rate {s.rate}' + (f', hit-stop {s.held()}' if s.held() else ''))
    for f, k, e in tl.pots(): print(f'  pot ball {e["a"]} f{f:.1f}' + (f' (nearest beat b{Q.on_beat(f, tl.bpm)[1]:g}, {Q.on_beat(f, tl.bpm)[0]:.1f} f off)' if tl.bpm else ''))
    for st, tgt, how, kind in r.cam.moves: print(f'  camera {kind} f{st:.1f} ({how}) -> s {tgt[0]:.3f}')
    for f, kind, fc in r.slab.e: print(f'  slab {kind} f{f}' + (f': {fc.tag} / {fc.h}' + (f' / {fc.sub}' if fc.sub else '') + f' (read {read_time(" ".join([fc.tag, fc.h, fc.sub])):.1f} s)' if fc else ''))
    for v in (S.vo_lines(r) if r.S.get('vo') else []): print(f'  VO {v["n"]} at {v["t"]:.2f} s: {v.get("text", "")}' + ('' if v['x'] is not None else ' (no wav yet)'))
    snd = S.game_sounds(tl) + S.brand_sounds(r)
    print('  sfx: ' + ', '.join(f'{k} f{f:.1f}' for f, k, _ in sorted(snd, key=lambda x: x[0])))
    ev = sorted({round(f) for f, _, _ in tl.events()} | {f for f, _, _ in r.slab.e} | {round(m[0]) for m in r.cam.moves} | {m['t0'] for m in r.marks.m} | {0, r.END})
    gaps = [(b - a, a) for a, b in zip(ev, ev[1:]) if b - a > FPS]
    if gaps: print(f'  WARN nothing new for {max(gaps)[0]} f from f{max(gaps)[1]} (3.4: something new every 1.0 s)')
    m = r.S.get('music') or {}
    if m.get('beat_locked') is False: print('  WARN music.beat_locked is false (legacy): qa 6 and the in-point, bar and drift parts of qa 7 warn; qa 7 still fails a wrong tempo or a grid with few onsets')
    sys.exit(report(Q.run(r)))


def cmd_stills(a):
    r = reel_of(a.spec, a.work); od = out_dir(r, a.out)
    for p in stills(r, frames_of(r, a.frames), os.path.join(od, r.S['stem']), a.zones): print(p)


def cmd_sheet(a):
    r = reel_of(a.spec, a.work); od = out_dir(r, a.out); print(sheet(r, os.path.join(od, r.S['stem'] + '-sheet.png')))


def cmd_render(a):
    r = reel_of(a.spec, a.work); od = out_dir(r, a.out); stem = r.S['stem']
    vid = os.path.join(od, stem + '.video.mp4')
    if a.jobs > 1: encode_jobs(a.spec, a.work, r.N, vid, a.jobs)
    else: encode(r, vid)
    try: rep = S.render_audio(r, vid, od)
    finally: os.remove(vid)
    json.dump(r.timeline_json(), open(os.path.join(od, stem + '.timeline.json'), 'w'), indent=1, default=float)
    json.dump(r.manifest(), open(os.path.join(od, stem + '.manifest.json'), 'w'), default=float)
    for k, v in rep.items(): print(f'{v["file"]}: {v["lufs"]} LUFS, true peak {v["true_peak"]} dBTP')


def cmd_cover(a):
    from .cover import render
    r = reel_of(a.spec, a.work); print(render(r, out_dir(r, a.out)))


def cmd_qa(a):
    r = reel_of(a.spec, a.work); od = out_dir(r, a.out)
    only = [int(x) for x in a.only.split(',')] if a.only else None
    res = Q.run(r, od, a.final, only); code = report(res)
    if only: print('--only: qa.md and qa.json not written (a partial run is not the gate)')
    else: Q.write(res, od, r.S['stem']); print(os.path.join(od, 'qa.md'))
    sys.exit(code)


def cmd_export_edit(a):
    from . import edit as E
    r = reel_of(a.spec, a.work); od = out_dir(r, a.out); ed = os.path.join(r.work, 'edit'); stem = r.S['stem']
    shutil.rmtree(os.path.join(ed, 'media'), ignore_errors=True); os.makedirs(ed, exist_ok=True)   # no stale clips from an older export
    vt, at, lv = E.export(r, od, ed)
    for n, c in vt + at: print(f'  {n}: {len(c)} clip(s)')
    ck = E.check(r, od, ed, lv)
    print(f'{ed}: the timeline rebuilt by ffmpeg: PSNR {ck["psnr_avg"]:.1f} dB against the kit render (worst f{ck["psnr_min_frame"]} {ck["psnr_min"]:.1f} dB); '
          f'audio SNR {ck["audio_snr_db"]} dB against the kit mix before its limiter; {ck["lufs_rebuilt"]:.1f} LUFS (stems sum {ck["sum_lufs"]:.1f}, trim {ck["trim_db"]:+.1f} dB, '
          f'kit limiter {ck["limiter_db"]:.1f} dB, render {ck["lufs_render"]:.1f})')


def cmd_beats(a):
    b = S.beats(S.music_path(a.music))
    if not b.get('bpm'): sys.exit(f'no beat found: {b.get("note")}')
    print(f'bpm {b["bpm"]} (beat {b["beat_s"]} s), first beat {b["first"]} s, bar phase {b["bar_phase"]} (margin {b["bar_margin"]:.0%}{", bar start not clear" if b["bar_margin"] < 0.15 else ""}), drift {b["drift_ms"]} ms, '
          f'{"stable" if b["stable"] else "NOT STABLE: set music.beat_locked false, pots will not be held to the beat"}')
    print('bar starts: ' + ', '.join(f'{t:.3f}' for t in b['bars'][:16]) + (' ...' if len(b['bars']) > 16 else ''))
    print('in-point candidates (bar start on an onset): ' + ', '.join(f'{t:.3f}' for t in b['in_points']))


def cmd_lag(a):
    tk = Take(a.take); m = lag(tk); side = json.load(open(tk.js))
    side['lag'] = {k: m[k] for k in ('strike', 'bb', 'rail', 'pocket')}; json.dump(side, open(tk.js, 'w'), indent=1)
    print(f'{tk.name}: lag {side["lag"]} (strike {m["strike_exact"]:+.2f}, pocket {m["pocket_exact"]}, fit rms {m["fit_rms_px"]} px; default {LAG})')


def cmd_check_take(a):
    ok, lines = check_take(Take(a.take))
    for l in lines: print(l)
    sys.exit(0 if ok else 1)


def cmd_words(a):
    from .story import whisper
    print(whisper(a.audio, a.out))


STORY_CMDS = {'plan', 'stills', 'sheet', 'render', 'cover', 'qa', 'export-edit'}    # a "template": "story" spec goes to story.cmd


def main(argv=None):
    ap = argparse.ArgumentParser(prog='python3 -m reels.kit'); sp = ap.add_subparsers(dest='cmd', required=True)
    def add(name, fn, *args, spec=True):
        p = sp.add_parser(name); p.set_defaults(fn=fn)
        if spec: p.add_argument('spec'); p.add_argument('--work', help='takes folder root (default reels/work/<stem>)'); p.add_argument('--out', help='output folder (default <work>/out)')
        for x in args: p.add_argument(*x[0], **x[1])
        return p
    p = sp.add_parser('new'); p.add_argument('template', choices=sorted(T.TEMPLATES)); p.add_argument('stem'); p.set_defaults(fn=cmd_new)
    add('plan', cmd_plan); add('stills', cmd_stills, (['frames'], {}), (['--zones'], dict(action='store_true')))
    add('sheet', cmd_sheet); add('render', cmd_render, (['--jobs'], dict(type=int, default=1, help='processes that draw the picture'))); add('cover', cmd_cover); add('export-edit', cmd_export_edit)
    add('qa', cmd_qa, (['--final'], dict(action='store_true')), (['--only'], dict(help='check numbers, e.g. 19,20,21')))
    p = sp.add_parser('beats'); p.add_argument('music'); p.set_defaults(fn=cmd_beats)
    p = sp.add_parser('lag'); p.add_argument('take', help='take path without extension'); p.set_defaults(fn=cmd_lag)
    p = sp.add_parser('check-take'); p.add_argument('take'); p.set_defaults(fn=cmd_check_take)
    p = sp.add_parser('words', help='whisper word timings of a VO -> words.json'); p.add_argument('audio'); p.add_argument('--out'); p.set_defaults(fn=cmd_words)
    a = ap.parse_args(argv)
    from . import story
    try:
        if a.cmd in STORY_CMDS and story.is_story(a.spec): a.fn = story.cmd
        a.fn(a)
    except (FileNotFoundError, ValueError) as e: sys.exit(f'kit {a.cmd}: {e}')


if __name__ == '__main__':
    main()
