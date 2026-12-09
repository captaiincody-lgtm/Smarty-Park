"""Render all spoken audio for Smarty Park with the Kokoro neural TTS model.

Narrator (questions + choices): Kokoro 'af_heart'
Professor Pickles (explanations + silly lines): Kokoro 'am_puck', pitched up for a cartoony voice

Model files (Apache-2.0) come from https://github.com/thewh1teagle/kokoro-onnx/releases (model-files-v1.0):
  kokoro-v1.0.onnx, voices-v1.0.bin   -> pass their folder with --models
Usage: python tools/voice/render_voice.py --models /opt/models
Writes assets/audio/voice/<subject><n>.mp3 (24 questions per file), common.mp3 and data/voice.json.
Clips are cached by text hash in .voice-cache/ so re-runs only render what changed.
"""
import argparse, hashlib, json, os, subprocess, sys
import numpy as np, soundfile as sf
from kokoro_onnx import Kokoro

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SR = 24000
NARRATOR = dict(voice='af_heart', speed=0.95)
PICKLES = dict(voice='am_puck', speed=1.0, pitch=1.16)  # ~2.6 semitones up
GAP = np.zeros(int(SR * 0.25), dtype=np.float32)

ap = argparse.ArgumentParser(); ap.add_argument('--models', default='/opt/models'); args = ap.parse_args()
kok = Kokoro(os.path.join(args.models, 'kokoro-v1.0.onnx'), os.path.join(args.models, 'voices-v1.0.bin'))
cache = os.path.join(ROOT, '.voice-cache'); os.makedirs(cache, exist_ok=True)

def pitch(a, factor):
    """Raise pitch with ffmpeg (asetrate + atempo keeps it a touch faster, which suits a cartoon)."""
    i, o = os.path.join(cache, '_in.wav'), os.path.join(cache, '_out.wav')
    sf.write(i, a, SR)
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', i, '-af',
                    f'asetrate={int(SR*factor)},aresample={SR},atempo={1/factor*1.04:.4f}', o], check=True)
    b, _ = sf.read(o, dtype='float32'); return b

def clip(text, who):
    cfg = PICKLES if who == 'p' else NARRATOR
    key = hashlib.sha1(f"{who}|{cfg}|{text}".encode()).hexdigest()[:16]
    path = os.path.join(cache, key + '.npy')
    if os.path.exists(path): return np.load(path)
    a, sr = kok.create(text, voice=cfg['voice'], speed=cfg['speed'], lang='en-us')
    a = a.astype(np.float32)
    if who == 'p': a = pitch(a, cfg['pitch'])
    peak = np.max(np.abs(a)) or 1; a = a / peak * 0.89          # even loudness
    a = np.concatenate([np.zeros(int(SR*0.04), np.float32), a])    # tiny lead-in
    np.save(path, a); return a

def sprite(name, items):
    """items: list of (key, text, who). Returns {key:[start,dur]} and writes an mp3 sprite."""
    parts, cur, idx = [], 0.0, {}
    for n, (k, text, who) in enumerate(items):
        a = clip(text, who); idx[k] = [round(cur, 3), round(len(a)/SR, 3)]
        parts += [a, GAP]; cur += (len(a) + len(GAP)) / SR
        print(f'  {name}: {n+1}/{len(items)}', end='\r', flush=True)
    wav = os.path.join(cache, f'{name}.wav'); sf.write(wav, np.concatenate(parts), SR)
    out = os.path.join(ROOT, 'assets', 'audio', 'voice', f'{name}.mp3')
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', wav, '-ac', '1', '-ar', str(SR),
                    '-c:a', 'libmp3lame', '-b:a', '40k', out], check=True)
    print(f'  {name}: {len(items)} clips, {cur:.0f}s -> {os.path.getsize(out)//1024} KB'); return idx

data = json.load(open(os.path.join(ROOT, 'data', 'questions.json')))
CHUNK = 24   # questions per audio file, so a quiz only downloads the clips it needs
for f in os.listdir(os.path.join(ROOT, 'assets', 'audio', 'voice')):
    if f.endswith('.mp3'): os.remove(os.path.join(ROOT, 'assets', 'audio', 'voice', f))
voice = {'clips': {}}
def add(name, items):
    for k, v in sprite(name, items).items(): voice['clips'][k] = [name] + v
for s in data['subjects']:
    qs = s['questions']
    for c in range(0, len(qs), CHUNK):
        items = []
        for q in qs[c:c + CHUNK]:
            items.append((q['id'] + ':q', q['tts'], 'n')); items.append((q['id'] + ':w', q['ttsW'], 'p'))
        add(f"{s['id']}{c // CHUNK}", items)
common = [(f'wrong{i}', t, 'p') for i, t in enumerate(data['lines']['wrong'])]
common += [('hello', "Hi there! I'm Professor Pickles. Let's learn something awesome today!", 'p'),
           ('sample', 'Which word rhymes with cat? ... Is it hat, dog, or cup?', 'n'),
           ('welcome', 'Welcome to Smarty Park! Walk to the schoolhouse to learn and win prizes!', 'n')]
add('common', common)
json.dump(voice, open(os.path.join(ROOT, 'data', 'voice.json'), 'w'))
print('done')
