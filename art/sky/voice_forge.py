#!/usr/bin/env python3
"""WOLKENTUIN: battle cries in Japanese without a paid generator: a free voice model on this computer, then shaped here into somebody who shouts.
    <venv>/bin/python art/sky/voice_forge.py <folder> [who ...] [--try]
        makes <folder>/<who>_hot.mp3 (56 kbit/s, mono, 44.1 kHz, like assets/say/); --try: many takes per person, listed by how well a speech recogniser understands them
Voice: Kokoro-82M (Apache 2.0), only the stock voices that come with it, or two of them mixed. Nobody's voice is copied and nobody real is imitated.
The model is not in this project. Once, outside it (default /home/user/tools/voice, or VOICE_HOME):
    python3 -m venv venv; venv/bin/pip install numpy scipy onnxruntime fugashi jaconv mojimoji unidic-lite addict regex pyopenjtalk-plus pyworld-prebuilt faster-whisper
    kokoro/model.onnx, kokoro/tokenizer.json, kokoro/voices/<name>.bin   from huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX
    misaki_dl/   the unpacked wheel of misaki 0.9.4 (Apache 2.0): Japanese to sounds
    whisper-turbo/   from huggingface.co/deepdml/faster-whisper-large-v3-turbo-ct2 (MIT), only to check
"""
import json, os, sys
from difflib import SequenceMatcher
from pathlib import Path
import numpy as np
sys.path.insert(0, str(Path(__file__).parent))
from sound_forge import SR, band, curve, db, finish, load, room, save, tell

HOME = Path(os.environ.get('VOICE_HOME', '/home/user/tools/voice')); KHZ = 24000

# voice: stock voices and how much of each · pace · pitch: Hz in the middle of the shout · swing: how far the melody moves (1 = as spoken) · lift: pitch at the end of the line against the begin
# body: length of the throat (above 1: a bigger person) · push: dB per octave more above 500 Hz, what a voice does when it shouts · rough: how much of a growl · tail: seconds of room
CAST = {
    'lan':    dict(say='白い炎で、切り裂け！', en='Cut them open with white fire!', voice={'jf_alpha': 1}, pace=1.12, pitch=365, swing=1.35, lift=1.05, body=.98, push=5.5, rough=0, tail=.5),
    'asami':  dict(say='真っ白に、燃えちゃえ！', en='Burn, all white!', voice={'jf_tebukuro': 1}, pace=1.1, pitch=415, swing=1.35, lift=1.12, body=.95, push=5.5, rough=0, tail=.45),
    'xin':    dict(say='まとめて、焼き切る！', en='I burn through you all!', voice={'jm_kumo': 1}, pace=1.1, pitch=300, swing=1.3, lift=1.08, body=1, push=6, rough=.1, tail=.45),
    'bo':     dict(say='灰になるまで、焼き尽くす！', en='I burn it all to ash!', voice={'jm_kumo': .7, 'zm_yunjian': .3}, pace=1.2, pitch=265, swing=1.3, lift=1.05, body=1.1, push=6.5, rough=.3, tail=.5),
    'masker': dict(say='光の傷に、沈め。', en='Sink into the wound of light.', voice={'jm_kumo': .7, 'zm_yunjian': .3}, pace=1.1, pitch=162, swing=1.2, lift=.92, body=1.12, push=5, rough=.25, tail=.5),
}
# Not 'moero!' for a man: said a little slowly the recogniser heard a rude word in it, and so might a person.
_kept = {}


def sounds(text):
    if 'g2p' not in _kept:
        sys.path.insert(0, str(HOME / 'misaki_dl')); from misaki.cutlet import Cutlet; _kept['g2p'] = Cutlet()
    return _kept['g2p'](text)[0]


def speak(text, voice, pace):
    """the model says it, calmly, at 24 kHz"""
    if 'net' not in _kept:
        import onnxruntime as ort
        o = ort.SessionOptions(); o.intra_op_num_threads = 3; _kept['net'] = ort.InferenceSession(str(HOME / 'kokoro/model.onnx'), o, providers=['CPUExecutionProvider']); _kept['ids'] = json.loads((HOME / 'kokoro/tokenizer.json').read_text())['model']['vocab']
    ids = [_kept['ids'][c] for c in sounds(text) if c in _kept['ids']]; all_of = sum(voice.values())
    style = sum(np.fromfile(HOME / f'kokoro/voices/{v}.bin', '<f4').reshape(-1, 256)[len(ids)] * (k / all_of) for v, k in voice.items())
    return _kept['net'].run(None, {'input_ids': np.array([[0, *ids, 0]], np.int64), 'style': style[None].astype(np.float32), 'speed': np.array([pace], np.float32)})[0].ravel().astype(float)


def trim(x, sr, under=-38, before=.03, after=.08):
    e = np.sqrt(np.convolve(x ** 2, np.ones(sr // 100) / (sr // 100), 'same')); on = np.where(e > e.max() * db(under))[0]; return x[max(0, on[0] - int(before * sr)):on[-1] + int(after * sr)]


def shout(x, pitch, swing, lift, body, push, rough, seed=1, **_):
    """takes the voice apart (melody, throat, breath: WORLD) and puts it together again as somebody who calls out"""
    import pyworld as pw
    x = trim(x, KHZ); f0, t = pw.harvest(x, KHZ, f0_floor=60, f0_ceil=600); f0 = pw.stonemask(x, f0, t, KHZ); sp = pw.cheaptrick(x, f0, t, KHZ); ap = pw.d4c(x, f0, t, KHZ)
    on = f0 > 0; mid = np.median(f0[on]); u = np.linspace(0, 1, len(f0)); r = np.random.default_rng(seed)
    new = np.where(on, pitch * (np.maximum(f0, 1) / mid) ** swing * lift ** (2 * u - 1), 0); new = np.where(on, np.clip(new, pitch * .55, pitch * 1.7), 0)
    if rough: new *= 1 + rough * .05 * r.standard_normal(len(new))  # never quite the same pitch: a rough throat
    n = sp.shape[1]; f = np.arange(n) * KHZ / 2 / (n - 1); up = db(push * np.log2(np.clip(f, 500, 3500) / 500) - 5 * np.log2(np.maximum(f, 5000) / 5000)) ** 2;  # the hiss of an s stays where it was
    at = np.minimum(np.arange(n) * body, n - 1)
    sp = np.exp(np.array([np.interp(at, np.arange(n), s) for s in np.log(sp + 1e-16)]))
    v = np.convolve(on, np.ones(5) / 5, 'same')[:, None]; sp = sp * up ** v * np.where(f > 3000, db(-5) ** 2, 1) ** (1 - v); ap = np.array([np.interp(at, np.arange(n), a) for a in ap])
    ap = np.clip(ap * .85 + rough * .12 * (f > 1500), 0, 1); y = pw.synthesize(new, np.ascontiguousarray(sp), np.ascontiguousarray(ap), KHZ)
    from scipy.signal import resample_poly
    y = resample_poly(y, 147, 80)
    if rough: e = np.arange(len(y)) / SR; p = np.cumsum(np.interp(e, t, np.where(on, new, pitch))) / SR; y = y * (1 - rough * .35 * (.5 + .5 * np.sin(np.pi * p)))  # half the pitch underneath: a growl
    e = np.sqrt(np.convolve(y ** 2, np.hanning(2205) / np.hanning(2205).sum(), 'same')); y = y * (np.maximum(e, e.max() * .03) / e.max()) ** -.35  # a shout has hardly any soft parts
    return y


def cry(who, say=None, **other):
    c = {**CAST[who], **other}; y = shout(speak(say or c['say'], c['voice'], c['pace']), **c); y = np.concatenate([y, np.zeros(int(.35 * SR * c['tail'] / .5))])
    y = band(y, 70 if c['pitch'] < 250 else 140, 12000, 2)
    return finish(room(y, .6, c['tail'], .13 if who != 'masker' else .22, 4500), -14.8, 1.5, -2.5, .1)


def understood(x, text):
    """what a speech recogniser hears, how sure it is, and how much of the sounds is right (0 to 1; same sounds in other signs count as right)"""
    if 'ear' not in _kept:
        from faster_whisper import WhisperModel; _kept['ear'] = WhisperModel(str(HOME / 'whisper-turbo'), device='cpu', compute_type='int8', cpu_threads=3)
    from scipy.signal import resample_poly
    y = resample_poly(np.concatenate([np.zeros(13230), x, np.zeros(22050)]), 160, 441).astype(np.float32); s = list(_kept['ear'].transcribe(y, language='ja', beam_size=5, condition_on_previous_text=False)[0]); h = ''.join(a.text for a in s)
    bare = lambda q: ''.join(c for c in sounds(q) if c.isalpha()); return h, float(np.exp(np.mean([a.avg_logprob for a in s]))) if s else 0.0, SequenceMatcher(None, bare(h) if h else '', bare(text)).ratio()


def main():
    names = [a for a in sys.argv[1:] if a != '--try']
    if not names: sys.exit(__doc__)
    out = Path(names[0]); who = names[1:] or list(CAST)
    for w in who:
        if '--try' in sys.argv:
            women = [{'jf_alpha': 1}, {'jf_gongitsune': 1}, {'jf_tebukuro': 1}, {'jf_nezumi': 1}, {'jf_alpha': .5, 'jf_tebukuro': .5}, {'jf_alpha': .5, 'jf_gongitsune': .5}]
            men = [{'jm_kumo': 1}] + [{'jm_kumo': k, o: 1 - k} for o in ('am_onyx', 'am_fenrir', 'zm_yunjian') for k in (.7, .5)]; got = []
            for v in women if w in ('lan', 'asami') else men:
                for p in (CAST[w]['pace'], CAST[w]['pace'] * .9): x = cry(w, voice=v, pace=p); got.append((understood(x, CAST[w]['say']), len(x) / SR, v, round(p, 2)))
            for (h, sure, right), d, v, p in sorted(got, key=lambda g: -g[0][1] * g[0][2]): print(f'{w} {right:.2f} right, {sure:.2f} sure, {d:.2f} s, pace {p}, {v}: {h}', flush=True)
        else:
            f = out / f'{w}_hot.mp3'; save(cry(w), f); x = load(f); tell(w, x, f.stat().st_size); h, sure, right = understood(x, CAST[w]['say']); print(f"    meant {CAST[w]['say']}  heard {h}  right {right:.2f}, sure {sure:.2f}", flush=True)


if __name__ == '__main__': main()
