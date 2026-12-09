"""Compose and render Smarty Park's music and sound effects.

Instruments come from the GeneralUser GS SoundFont (https://github.com/mrbumpy409/GeneralUser-GS, free to use),
played with TinySoundFont (https://github.com/schellingb/TinySoundFont, via the `tinysoundfont` pip package).

Usage: python tools/music/compose.py --sf2 /path/GeneralUser-GS.sf2
Writes assets/audio/music/park.mp3, quiz.mp3, assets/audio/sfx.mp3, data/audio.json and MIDI copies in tools/music/midi/.
"""
import argparse, json, os, subprocess
import numpy as np, soundfile as sf, mido, tinysoundfont

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SR = 44100
ap = argparse.ArgumentParser(); ap.add_argument('--sf2', default='/opt/models/GeneralUser-GS.sf2'); args = ap.parse_args()

# General MIDI programs (0-based)
GLOCK, MUSICBOX, VIBES, MARIMBA, XYLO, CELESTA = 9, 10, 11, 12, 13, 8
NYLON, PIZZ, HARP, TUBA, TROMBONE, BRASS, CLARINET, WHISTLE, OCARINA = 24, 45, 46, 58, 57, 61, 71, 78, 79
KICK, SNARE, CLAP, HAT, CRASH, TAMB, COWBELL, WOODHI, WOODLO, TRI, SHAKER, LOWTOM = 36, 38, 39, 42, 49, 54, 56, 76, 77, 81, 82, 45

class Song:
    def __init__(s, bpm): s.bpm, s.ev, s.prog = bpm, [], {}
    def sec(s, beat): return beat * 60.0 / s.bpm
    def inst(s, ch, prog): s.prog[ch] = prog
    def n(s, beat, dur, ch, key, vel=90):
        if key is None: return
        s.ev.append((s.sec(beat), 'on', ch, key, vel)); s.ev.append((s.sec(beat + dur), 'off', ch, key, 0))
    def bend(s, beat, ch, val): s.ev.append((s.sec(beat), 'bend', ch, val, 0))
    def drum(s, beat, key, vel=80): s.n(beat, 0.25, 9, key, vel)

def render(song, seconds, gain=-6):
    syn = tinysoundfont.Synth(gain=gain, samplerate=SR); sfid = syn.sfload(args.sf2)
    for ch, p in song.prog.items(): syn.program_select(ch, sfid, 0, p)
    syn.program_select(9, sfid, 128, 0, True)
    for ch in range(16): syn.pitchbend_range(ch, 12)
    ev = sorted(song.ev, key=lambda e: (e[0], 0 if e[1] == 'off' else 1)); out = []; t = 0.0
    for (et, kind, ch, a, b) in ev + [(seconds, 'end', 0, 0, 0)]:
        n = int(round((min(et, seconds) - t) * SR))
        if n > 0: out.append(np.frombuffer(syn.generate(n), dtype=np.float32).reshape(-1, 2).copy()); t += n / SR
        if et >= seconds: break
        if kind == 'on': syn.noteon(ch, a, b)
        elif kind == 'off': syn.noteoff(ch, a)
        elif kind == 'bend': syn.pitchbend(ch, a)
    return np.concatenate(out) if out else np.zeros((1, 2), np.float32)

def reverb(x, wet=0.16, decay=1.1, seed=3):
    """Small, friendly room reverb: convolution with decaying stereo noise."""
    rng = np.random.default_rng(seed); n = int(SR * decay); t = np.arange(n) / SR
    ir = rng.standard_normal((n, 2)).astype(np.float32) * np.exp(-t * 6.0)[:, None]; ir[:int(SR*0.012)] = 0
    ir /= np.sqrt((ir ** 2).sum(0)); L = len(x) + n - 1; F = 1 << (L - 1).bit_length(); y = np.zeros((L, 2), np.float32)
    for c in range(2): y[:, c] = np.fft.irfft(np.fft.rfft(x[:, c], F) * np.fft.rfft(ir[:, c], F), F)[:L]
    return x * (1 - wet) + y[:len(x)] * wet * 2.2

def master(x, peak=0.9):
    x = np.tanh(x * 1.2) / np.tanh(1.2); return (x / (np.max(np.abs(x)) or 1) * peak).astype(np.float32)

def mp3(x, path, kbps=128):
    tmp = path + '.wav'; sf.write(tmp, x, SR)
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', tmp, '-c:a', 'libmp3lame', '-b:a', f'{kbps}k', path], check=True); os.remove(tmp)

def save_midi(song, path):
    mid = mido.MidiFile(ticks_per_beat=480); tr = mido.MidiTrack(); mid.tracks.append(tr)
    tr.append(mido.MetaMessage('set_tempo', tempo=mido.bpm2tempo(song.bpm)))
    for ch, p in song.prog.items(): tr.append(mido.Message('program_change', channel=ch, program=p))
    last = 0
    for (t, kind, ch, a, b) in sorted(song.ev, key=lambda e: e[0]):
        tick = int(round(t * song.bpm / 60 * 480)); d = tick - last; last = tick
        if kind == 'on': tr.append(mido.Message('note_on', channel=ch, note=a, velocity=b, time=d))
        elif kind == 'off': tr.append(mido.Message('note_off', channel=ch, note=a, velocity=0, time=d))
        elif kind == 'bend': tr.append(mido.Message('pitchwheel', channel=ch, pitch=a - 8192, time=d))
    mid.save(path)

def looped(song, loop_beats, pad=0.5):
    """Render 3 passes, keep [L-pad, 2L+pad]: perfectly periodic, so the game loops it gap-free."""
    L = song.sec(loop_beats); base = list(song.ev)
    for k in (1, 2): song.ev += [(t + k * L, kind, ch, a, b) for (t, kind, ch, a, b) in base]
    x = reverb(render(song, 3 * L + 1.5)); song.ev = base
    seg = x[int((L - pad) * SR): int((2 * L + pad) * SR)]
    return master(seg), {'loopStart': pad, 'loopEnd': round(pad + L, 4)}

_ = None
CHORD = {'C': (48, [60, 64, 67]), 'G': (43, [59, 62, 67]), 'Am': (45, [57, 60, 64]), 'F': (41, [57, 60, 65]),
         'Dm': (50, [57, 62, 65]), 'Em': (52, [59, 64, 67]), 'D7': (50, [57, 60, 66]), 'E7': (52, [56, 62, 64])}

# ---------------------------------------------------------------- park theme: "Sunny Playground Polka"
def park():
    s = Song(132)
    for ch, p in {0: XYLO, 1: TUBA, 2: NYLON, 3: GLOCK, 4: WHISTLE, 5: PIZZ, 6: MARIMBA, 7: OCARINA}.items(): s.inst(ch, p)
    A = [76,_,79,76,72,_,74,76, 79,_,79,_,74,_,71,74, 76,_,81,79,76,_,72,76, 77,_,77,76,74,_,72,_,
         76,79,84,_,83,81,79,_, 79,_,74,76,79,_,83,_, 81,_,77,81,79,_,76,74, 72,_,76,79,84,_,_,_]
    B = [81,_,84,81,77,_,81,_, 79,_,76,79,84,_,79,_, 77,_,74,77,81,_,77,_, 79,_,83,_,86,_,83,_,
         81,79,77,_,81,79,77,_, 76,_,79,_,84,_,79,_, 74,76,77,79,81,83,_,_, 84,_,79,_,72,_,_,_]
    CA = ['C', 'G', 'Am', 'F', 'C', 'G', 'F', 'C']; CB = ['F', 'C', 'Dm', 'G', 'F', 'C', 'G', 'C']
    sections = [(A, CA, 0, False), (B, CB, 4, True), (A, CA, 6, True), (B, CB, 7, False)]
    bar = 0
    for si, (mel, chords, lead, extra) in enumerate(sections):
        for b in range(8):
            t0 = (bar + b) * 4; root, tri = CHORD[chords[b]]
            for e in range(8):  # melody in eighths, bouncy staccato
                k = mel[b * 8 + e]
                if k: s.n(t0 + e * .5, .42, lead, k if lead != 7 else k - 12, 96 if e % 2 == 0 else 84)
                if k and lead == 6 and e % 2 == 0: s.n(t0 + e * .5, .3, 3, k + 12, 60)        # glock doubles marimba
            s.n(t0, .45, 1, root - 12, 100); s.n(t0 + 2, .45, 1, root - 5, 92)                # oompah tuba
            if b == 7: s.n(t0 + 3, .4, 1, root - 10, 80); s.n(t0 + 3.5, .4, 1, root - 8, 84)   # walk-up
            for off in (1, 3):                                                               # uke strums on 2 and 4
                for i, k in enumerate(tri): s.n(t0 + off + i * .03, .35, 2, k, 72)
            if extra:
                for e in range(1, 8, 2): s.n(t0 + e * .5, .2, 5, tri[e % 3] + 12, 50)         # pizzicato sparkle
            for e in range(8):                                                               # drums
                if e in (0, 4): s.drum(t0 + e * .5, KICK, 95)
                if e in (2, 6): s.drum(t0 + e * .5, CLAP, 82); s.drum(t0 + e * .5, SNARE, 45)
                s.drum(t0 + e * .5, TAMB if extra else HAT, 46 if e % 2 else 62)
            if b == 3: s.drum(t0 + 3.5, WOODHI, 90); s.drum(t0 + 3.75, WOODLO, 90)            # tick-tock
            if b == 7:
                for i, k in enumerate([84, 88, 91, 96]): s.n(t0 + 2 + i * .25, .5, 3, k, 70)    # glock sparkle
                s.drum(t0 + 3.5, COWBELL, 70)
            if b == 0: s.drum(t0, CRASH if si == 0 else TRI, 55)
        bar += 8
    # silly slide-whistle swoop into the B sections (pitch bend glide)
    for sb in (7, 23):
        t = sb * 4 + 3; s.bend(t, 4, 8192 - 4000); s.n(t, .95, 4, 84, 70)
        for i in range(1, 9): s.bend(t + i * .1, 4, 8192 - 4000 + i * 1000)
        s.bend(t + 1.0, 4, 8192)
    return s, bar * 4

# ---------------------------------------------------------------- quiz theme: "Thinking Cap"
def quiz():
    s = Song(84)
    for ch, p in {0: MUSICBOX, 1: PIZZ, 2: VIBES, 3: CELESTA, 4: CLARINET}.items(): s.inst(ch, p)
    prog = ['C', 'Am', 'F', 'G', 'C', 'Am', 'Dm', 'G', 'F', 'G', 'Em', 'Am', 'F', 'G', 'C', 'C']
    mel = [[72,_,76,_], [76,_,72,_], [77,_,76,74], [74,_,_,_], [72,_,76,79], [81,_,79,_], [77,_,74,77], [79,_,_,_],
           [81,_,77,_], [79,_,74,_], [76,_,79,_], [81,_,76,_], [77,_,81,_], [79,_,77,74], [72,_,_,_], [_,_,_,_]]
    for b, ch in enumerate(prog):
        t0 = b * 4; root, tri = CHORD[ch]
        pat = [tri[0], tri[1], tri[2], tri[1], tri[0] + 12, tri[2], tri[1], tri[2]]
        for e, k in enumerate(pat): s.n(t0 + e * .5, .9, 0, k + 12, 58 if e % 2 else 66)   # music box arpeggio
        s.n(t0, 1.0, 1, root, 70); s.n(t0 + 2, 1.0, 1, root + 7, 60)                       # soft pizz bass
        for k in tri: s.n(t0, 3.8, 2, k, 34)                                               # vibes pad
        for i, k in enumerate(mel[b]): s.n(t0 + i, .9, 3 if b < 8 else 4, k, 62 if b < 8 else 52)
        s.drum(t0 + 1, SHAKER, 26); s.drum(t0 + 3, SHAKER, 26)
    return s, len(prog) * 4

# ---------------------------------------------------------------- sound effects
def sfx():
    fx = {}
    def one(name, build, secs):
        s = Song(120); build(s); x = master(reverb(render(s, secs), wet=.12), peak=.85); fx[name] = x
    def correct(s):
        s.inst(0, GLOCK); s.inst(1, XYLO)
        for i, k in enumerate([72, 76, 79, 84]): s.n(i * .18, .5, 0, k + 12, 100); s.n(i * .18, .3, 1, k, 90)
        s.n(.8, 1.2, 0, 96, 90)
    def wrong(s):  # sad-trombone "wah wah wah wahhh"
        s.inst(0, TROMBONE)
        for i, k in enumerate([55, 54, 53]): s.n(i * .7, .6, 0, k, 100)
        s.n(2.1, 1.6, 0, 52, 100)
        for i in range(16): s.bend(2.25 + i * .09, 0, 8192 + int(260 * np.sin(i * 1.4)))
    def win(s):
        s.inst(0, BRASS); s.inst(1, XYLO); s.inst(2, GLOCK)
        for i, k in enumerate([60, 64, 67]): s.n(i * .16, .14, 0, k, 100); s.n(i * .16, .14, 1, k + 12, 100)
        for k in (60, 64, 67, 72): s.n(.55, 1.3, 0, k, 110)
        for i, k in enumerate([84, 88, 91, 96, 100]): s.n(.55 + i * .08, .6, 2, k, 80)
        for i in range(8): s.drum(i * .06, SNARE, 50 + i * 6)
        s.drum(.55, CRASH, 100); s.drum(.55, KICK, 110)
    def unlock(s):
        s.inst(0, HARP); s.inst(1, GLOCK)
        for i, k in enumerate([60, 64, 67, 72, 76, 79, 84, 88]): s.n(i * .07, .8, 0, k, 90)
        s.n(.6, 1.2, 1, 96, 90); s.drum(.6, TRI, 80)
    def click(s): s.drum(0, WOODHI, 100)
    def land(s): s.drum(0, LOWTOM, 70); s.drum(0, KICK, 60)
    def step(s): s.drum(0, SHAKER, 40)
    def whoosh(s):
        s.inst(0, WHISTLE); s.bend(0, 0, 4000); s.n(0, .7, 0, 79, 70)
        for i in range(1, 8): s.bend(i * .08, 0, 4000 + i * 1100)
    for name, f, secs in [('correct', correct, 2.2), ('wrong', wrong, 4.2), ('win', win, 3.0), ('unlock', unlock, 2.4),
                          ('click', click, .4), ('land', land, .6), ('step', step, .3), ('whoosh', whoosh, 1.2)]:
        one(name, f, secs)
    gap = np.zeros((int(SR * .2), 2), np.float32); parts, idx, cur = [], {}, 0.0
    for k, x in fx.items(): idx[k] = [round(cur, 3), round(len(x) / SR, 3)]; parts += [x, gap]; cur += (len(x) + len(gap)) / SR
    return np.concatenate(parts), idx

os.makedirs(os.path.join(ROOT, 'tools', 'music', 'midi'), exist_ok=True)
meta = {}
for name, fn, kb in (('park', park, 128), ('quiz', quiz, 112)):
    song, beats = fn(); save_midi(song, os.path.join(ROOT, 'tools', 'music', 'midi', f'{name}.mid'))
    x, m = looped(song, beats); mp3(x, os.path.join(ROOT, 'assets', 'audio', 'music', f'{name}.mp3'), kb); meta[name] = m
    print(name, f'{len(x)/SR:.1f}s', m)
x, idx = sfx(); mp3(x, os.path.join(ROOT, 'assets', 'audio', 'sfx.mp3'), 128); meta['sfx'] = idx
json.dump(meta, open(os.path.join(ROOT, 'data', 'audio.json'), 'w'), indent=1); print('sfx', list(idx))
