"""Sidera — original score for Ad Astra. Run from the project with Python and FFmpeg.

Only individual notes from the CC0 VCSL and VSCO 2 CE libraries are fetched.
The browser streams the rendered master, never the instruments or the score.
"""

from concurrent.futures import ThreadPoolExecutor
from functools import lru_cache
from pathlib import Path
import math
import subprocess
import time
from urllib.parse import quote
from urllib.request import urlopen

import numpy as np
from scipy import ndimage, signal
import soundfile as sf

ROOT = Path(__file__).resolve().parents[1]
WORK = ROOT / 'film' / 'render' / 'astra'
OUTPUT = ROOT / 'public' / 'assets' / 'astra' / 'sidera.mp3'
VCSL = 'VCSL/7f9e4b50cf48d03092cbcb8091c77bc67cd81409/'
VSCO = 'VSCO-2-CE/440300901dfe9275fd84e0b7763af1f8443ae62e/'
PATCHES = {
    'piano': (VCSL + 'Chordophones/Zithers/Grand Piano, Kawai/Sustains/GPiano_sus_{}_v1_rr1_Player.wav',
              'C1 D#1 F#1 A1 C2 D2 E2 F#2 G#2 A#2 C3 D3 G#3'),
    'piano_m': (VCSL + 'Chordophones/Zithers/Grand Piano, Kawai/Sustains/GPiano_sus_{}_v2_rr1_Player.wav',
                'G#2 A#2 C3 D3 E3 F#3 G#3 A#3 C4 D4 E4 F#4'),
    'piano_f': (VCSL + 'Chordophones/Zithers/Grand Piano, Kawai/Sustains/GPiano_sus_{}_v3_rr1_Player.wav',
                'D3 G#3 A#3 C4 D4 E4 F#4'),
    'cello': (VSCO + 'Strings/Cello Section/susvib/susvib_{}_v1_1.wav', 'C1 E1 G1 B1 F2 A2 C3'),
    'viola': (VSCO + 'Strings/Viola Section/susvib/ViolaEns_susvib_{}_v1_1.wav', 'D2 E2 G2 B2'),
    'violin': (VSCO + 'Strings/Violin Section/susVib/VlnEns_susVib_{}_v1.wav', 'G2 A2 B2 D3 F#3 A3 C4 E4 G4'),
}


def prepare():
    def fetch(src):
        path = WORK / Path(src).name
        if path.exists():
            try:
                if sf.info(path).duration > 0:
                    return
            except sf.LibsndfileError:
                pass
        for trial in range(4):
            try:
                with urlopen('https://raw.githubusercontent.com/sgossner/' + quote(src), timeout=45) as response:
                    data = response.read()
                if data[:4] != b'RIFF' or len(data) < 10000:
                    raise ValueError(src)
                temporary = path.with_suffix('.part')
                temporary.write_bytes(data)
                temporary.replace(path)
                return
            except OSError:
                if trial == 3:
                    raise
                time.sleep(2 ** trial)

    WORK.mkdir(parents=True, exist_ok=True)
    with ThreadPoolExecutor(5) as pool:
        list(pool.map(fetch, (pattern.format(n) for pattern, notes in PATCHES.values() for n in notes.split())))


# 48 measures of 6/8. A phrase breathes at each cadence while keeping the whole
# loop at 115.2 seconds (exactly 4,800 MP3 frames at 48 kHz).
SR = 48000
N = 1152 * SR // 10
rng = np.random.default_rng(6126)


def sec(t):
    return round(t * SR)


def clock(bar, eighth=0):
    b = bar + eighth / 6
    return 2.4 * b + .074 * np.sin(np.pi * b / 4) + .038 * np.sin(np.pi * b / 2)


def midi(n):
    # The two sample banks use C3 for middle C. The written score uses MIDI.
    return 12 * (2 + int(n[-1])) + 'C D EF G A B'.index(n[0]) + ('#' in n)


def band(y, lo, hi):
    sos = signal.butter(2, [lo, hi], fs=SR, btype='bandpass', output='sos')
    return signal.sosfilt(sos, y, axis=0).astype('f')


@lru_cache(maxsize=48)
def recording(patch, note):
    path = WORK / Path(PATCHES[patch][0].format(note)).name
    data, rate = sf.read(path, frames=44100 * 6, always_2d=True, dtype='float32')
    piano = patch.startswith('piano')
    div = math.gcd(SR, rate)
    y = signal.resample_poly(data, SR // div, rate // div, axis=0)
    low = max(36, 440 * 2 ** ((midi(note) - 69) / 12) * .46) if piano else 48
    y = band(y, low, 3300 if piano else 5200)
    # Keep the stereo room but narrow the very wide player-perspective piano.
    y = y * (.33 if piano else .76) + y.mean(axis=1, keepdims=True) * (.67 if piano else .24)
    power = ndimage.uniform_filter1d((y*y).mean(axis=1), sec(.008), mode='constant')
    onset = np.argmax(power > .035 * power.max())
    y = y[max(0, onset - sec(.009 if piano else .05)):]
    power = ndimage.uniform_filter1d((y*y).mean(axis=1), sec(.1 if piano else .34), mode='constant')
    return y / np.sqrt(power.max())


@lru_cache(maxsize=100)
def key_sample(patch, key):
    source = min(PATCHES[patch][1].split(), key=lambda n: abs(key - midi(n)))
    y = recording(patch, source)
    # Retain a little of the grand's natural stretch. The low register of the
    # instrument at soft velocity is on average eight cents below concert pitch.
    cents = np.clip((72 - key) * .32, 0, 8) if patch.startswith('piano') else 0
    step = 2 ** ((key - midi(source) + cents / 100) / 12)
    positions = np.arange(0, len(y)-1, step)
    i = positions.astype(int)
    return y[i] + (y[i+1]-y[i]) * (positions - i).astype('f')[:, None]


class Hall:
    def __init__(self):
        self.direct = np.zeros((N, 2), np.float32)
        self.send = np.zeros_like(self.direct)

    def place(self, when, wave, level, pan, wet):
        pos = sec(when) % N
        y = wave * np.float32(level * np.sqrt([1-pan, 1+pan]))
        n = min(len(y), N - pos)
        # Natural release and room tone continue over the downbeat of bar one.
        for bus, gain in ((self.direct, 1), (self.send, wet)):
            bus[pos:pos+n] += y[:n] * gain
            if n < len(y):
                bus[:len(y)-n] += y[n:] * gain

    def piano(self, when, key, gain, hold=1.75):
        patch = 'piano_m' if gain >= .47 and key >= 46 else 'piano'
        if gain >= .91 and key >= 58:
            patch = 'piano_f'
        wave = key_sample(patch, key)[:sec(hold+.48)]
        t = np.arange(len(wave), dtype='f') / SR
        env = np.minimum(1, t/.013) * np.minimum(1, (len(t)/SR-t)/.48)**2
        pan = np.clip((key-62)/89, -.24, .23)
        gain *= rng.uniform(.945, 1.045) * 2 ** ((62-key)/56)
        self.place(when + rng.uniform(-.014, .014), wave * env[:, None], gain, pan, .125)

    def bow(self, when, patch, key, length, gain, pan, swell=.62):
        if not gain:
            return
        # Overlap the change of bow and let each section reach its dynamic at
        # a different point. The first desk leads the harmony by a few ms.
        lead = min(.235, length*.19)
        release = min(.56, length*.35)
        wave = key_sample(patch, key)[:sec(lead+length+release)]
        t = np.arange(len(wave), dtype='f') / SR
        total = len(t)/SR
        attack = min(swell + lead, total*.63)
        env = np.sin(np.minimum(1, t/attack) * np.pi/2) ** 1.65
        env *= np.sin(np.minimum(1, (total-t)/(release+lead)) * np.pi/2) ** 2
        env *= .78 + .24 * np.sin(np.pi * (t/total)**1.4)
        self.place(when-lead+rng.uniform(-.034, .034), wave * env[:, None], gain * 1.31, pan, .17)

    def mix(self):
        # Decorrelated, frequency-dependent late reflections, one early echo
        # from each side wall. Fold the entire tail before measuring loudness.
        for ch in (0, 1):
            t = np.arange(sec(5.6))/SR
            ir = np.zeros(len(t))
            for lo, hi, rt60, power in [(125, 1000, 4.35, .57), (950, 6200, 2.73, .38)]:
                h = band(rng.normal(size=len(t)), lo, hi)
                h *= np.exp(-6.91*t/rt60) * np.clip((t-.034)/.092, 0, 1)
                ir += h * (power/np.linalg.norm(h))
            for ms, gain in [(29, .22), (47, .17), (81, .13), (132, .09)]:
                ir[sec((ms + ch*7)/1000)] += gain
            source = self.send[:, ch] + .32*self.send[:, 1-ch]
            wet = signal.oaconvolve(source, ir.astype('f'))
            self.direct[:, ch] += wet[:N]
            self.direct[:len(wet)-N, ch] += wet[N:]
        return self.direct


# The bass, two middle notes and top of each rolling left-hand shape. The next
# three notes are played by cellos, violas and second violins respectively.
VOICINGS = {
    'D':  (38, 45, 52, 57, 38, 54, 57),
    'D/F': (42, 50, 57, 62, 42, 57, 62),
    'D/A': (33, 45, 50, 54, 45, 54, 62),
    'Bm': (35, 42, 50, 57, 47, 54, 62),
    'Bm9': (35, 42, 49, 54, 47, 50, 57),
    'G':  (31, 43, 50, 59, 43, 59, 62),
    'G/B': (35, 43, 50, 55, 47, 55, 62),
    'Em': (40, 47, 55, 62, 40, 55, 59),
    'Em/B': (35, 47, 52, 55, 47, 52, 62),
    'A':  (33, 45, 52, 61, 45, 52, 61),
    'As': (33, 45, 52, 59, 45, 52, 59),
    'A/C': (37, 45, 52, 57, 37, 52, 57),
    'C': (36, 43, 52, 55, 48, 55, 64),
}

# Chord, dynamic (p–ff), piano melody and first-violin line. Each melody
# contains pairs of (eighth within the bar, MIDI pitch). Fractional beats are
# deliberate anticipations, not a quantisation step.
SCORE = [
    # 1–8. A six-note call (F# A E / D A B) over a low, open fifth.
    ('D',   .36, [(0,66),(2,69),(3,76)], []),
    ('Bm',  .50, [(0,74),(2,69),(3,71)], [(1,54)]),
    ('G',   .68, [(0,69),(1.5,66),(3,62),(5,64)], [(0,59),(3,62)]),
    ('As',  .76, [(0,64),(3,61)], [(0,64),(3,69)]),
    ('D/F', .86, [(0,64),(2,69),(3,73),(4,74)], [(0,69),(3,66)]),
    ('G',   .91, [(0,76),(2,74),(3,71)], [(0,67),(3,71)]),
    ('Em',  .74, [(0,66),(1,67),(3,71),(5,66)], [(0,67),(3,64)]),
    ('As',  .46, [(0,64),(4.5,57),(5,61)], [(0,62),(3,61)]),
    # 9–16. The answer moves into the lower octave. Violins climb above it.
    ('Bm9', .53, [(0,62),(2,66),(3,73),(5,69)], [(0,62)]),
    ('D/A', .62, [(0,66),(3,64),(5,62)], [(0,64),(3,66)]),
    ('G',   .66, [(0,59),(2,62),(3,69)], [(0,67)]),
    ('Em',  .70, [(0,67),(2,64),(4,62),(5,59)], [(0,71),(4,69)]),
    ('D/F', .77, [(0,57),(2,62),(3,66),(4,69)], [(0,66),(2,69),(4,74)]),
    ('G',   .88, [(0,71),(3,74),(5,76)], [(0,71),(3,74)]),
    ('Bm',  .88, [(0,78),(2,76),(3,74),(4,71)], [(0,69),(3,66)]),
    ('A',   .55, [(0,73),(3,69)], [(0,64)]),
    # 17–24. An arch for the first desk while the piano keeps a pulse.
    ('Em',  .62, [(0,64),(3,66),(5,67)], [(0,59),(3,64)]),
    ('G',   .74, [(0,69),(2,71),(3,74)], [(0,67),(3,69)]),
    ('D',   .88, [(0,76),(3,74),(4,69)], [(0,66),(2,69),(3,76)]),
    ('A/C', .91, [(0,73),(3,69),(5,64)], [(0,73),(2,69),(3,71)]),
    ('Bm',  .94, [(0,62),(2,66),(3,69),(5,71)], [(0,74),(3,78)]),
    ('G',  1.05, [(0,74),(1,76),(3,79)], [(0,76),(2,74),(3,71)]),
    ('D/F', .90, [(0,78),(2,76),(4,74)], [(0,69),(3,66)]),
    ('As',  .55, [(0,69),(3,64)], [(0,64),(3,62)]),
    # 25–32. Weightlessness. A change of colour on the borrowed C major.
    ('Bm9', .31, [(0,61),(2,62),(3,66)], []),
    ('G',   .27, [(0,59),(3,62)], []),
    ('D',   .29, [(0,64),(2,66),(3,69)], []),
    ('A',   .33, [(0,61),(3,64),(5,69)], [(0,64)]),
    ('C',   .47, [(0,67),(2,72),(3,76)], [(0,67)]),
    ('G/B', .59, [(0,74),(3,71),(5,69)], [(0,71)]),
    ('Em',  .75, [(0,67),(1,66),(2,64),(3,59),(5,62)], [(0,67),(3,71)]),
    ('As',  .83, [(0,64),(3,69),(4,71),(5,73)], [(0,69),(3,73)]),
    # 33–40. Full strings take the call. A rising bass under the long notes.
    ('G',   .99, [(0,74),(3,78),(4,79)], [(0,66),(2,69),(3,76)]),
    ('As', 1.01, [(0,76),(2,74),(3,71)], [(0,74),(2,69),(3,71)]),
    ('Bm', 1.07, [(0,78),(2,76),(3,74),(5,71)], [(0,74),(3,78)]),
    ('D/F', .98, [(0,69),(2,73),(3,74)], [(0,76),(3,74)]),
    ('G',  1.08, [(0,71),(1,74),(3,79),(5,78)], [(0,71),(2,74),(3,79)]),
    ('Em', 1.03, [(0,76),(2,71),(3,74)], [(0,78),(3,76)]),
    ('Bm',  .97, [(0,78),(2,76),(3,74),(5,69)], [(0,74),(3,71)]),
    ('A',   .75, [(0,73),(3,69),(5,64)], [(0,73),(3,69)]),
    # 41–48. Back to the piano, thinning out to the common A and E.
    ('D',   .67, [(0,66),(2,69),(3,76)], [(0,66)]),
    ('G',   .62, [(0,74),(2,69),(3,71)], [(0,67),(3,71)]),
    ('Bm',  .58, [(0,69),(1,66),(3,62),(5,64)], [(0,69)]),
    ('D/A', .53, [(0,66),(3,64)], [(0,66)]),
    ('Em',  .48, [(0,59),(2,62),(3,67)], [(0,64)]),
    ('G',   .37, [(0,66),(2,62),(3,59)], [(0,62)]),
    ('As',  .32, [(0,57),(1,59),(3,64)], []),
    ('As',  .18, [(1,69)], []),
]


def perform(hall):
    assert len(SCORE) == 48 and sec(clock(len(SCORE))) == N
    for bar, (name, dynamic, lead, counter) in enumerate(SCORE):
        *left, cello, viola, violin = VOICINGS[name]
        now = clock(bar)
        duration = clock(bar+1) - now
        # The end of each bar lifts with the pedal. Emphasise the two dotted
        # beats, let the extra notes in the closing triplets recede.
        for j, (beat, key) in enumerate(lead):
            at = clock(bar, beat) + .084
            end = clock(bar, lead[j+1][0]) if j+1 < len(lead) else now+duration
            gain = (.485 + dynamic*.49) * (1 if beat in (0, 3) else .78)
            hall.piano(at, key, gain, min(end-at+.59, now+duration-at+.25))

        if bar == 47:
            continue
        if bar in [0, 1, 7, 23, 24, 25, 26, 43, 44, 45, 46]:
            shape = [(0, 0), (1, 1), (3, 2)]
        elif bar < 16 or bar in [27, 28, 29, 40, 41, 42]:
            shape = [(0, 0), (1, 1), (2, 2), (3, 3), (5, 2)]
        else:
            shape = list(enumerate([0, 1, 2, 3, 2, 1] if bar%2 == 0 else [0, 1, 2, 3, 1, 2]))
        for beat, finger in shape:
            if (beat, left[finger]) in lead:
                continue
            when = clock(bar, beat) + .045
            gain = [.48, .29, .25, .31][finger] * (.43+dynamic*.69)
            hall.piano(when, left[finger], gain, now+duration-when+.035)

        if bar == 0:
            hall.bow(now+1.36, 'cello', cello, duration-1.36, .18, .29, .94)
            continue
        if bar in (24, 25):
            continue
        hall.bow(now, 'cello', cello, duration, .42*dynamic, .28, .74)
        hall.bow(now, 'viola', viola, duration, .25*dynamic, .075, .99)
        if bar > 1 and dynamic > .4:
            hall.bow(now, 'violin', violin, duration, .16*dynamic, -.16, .85)
        for j, (beat, key) in enumerate(counter):
            at = clock(bar, beat)
            end = clock(bar, counter[j+1][0]) if j+1 < len(counter) else now+duration
            hall.bow(at, 'violin', key, end-at, .34*dynamic, -.39, .61)
        if 32 <= bar < 39:
            # Answering cello line in the octave above the bass.
            hall.bow(clock(bar, 3), 'cello', cello+12, duration/2, .21, .43, .43)


def master(y):
    import pyloudnorm as pyln

    # Smooth, linked mix automation. Every envelope wraps across the seam.
    power = ndimage.uniform_filter1d((y*y).mean(axis=1), sec(.61), mode='wrap')
    y *= np.minimum(1.26, (.53/(.015+np.sqrt(np.maximum(0, power))))**.255)[:, None]
    meter = pyln.Meter(SR)
    y *= 10 ** ((-17 - meter.integrated_loudness(y))/20)
    peak = ndimage.maximum_filter1d(abs(y).max(axis=1), sec(.082), mode='wrap')
    trim = np.minimum(1, .762/(peak+1e-8))
    y *= ndimage.uniform_filter1d(trim, sec(.052), mode='wrap')[:, None]
    print('Master', round(meter.integrated_loudness(y), 2), 'LUFS, peak', round(20*np.log10(abs(y).max()), 2), 'dBFS')
    sf.write(WORK / 'sidera.wav', y, SR, subtype='PCM_24')
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    temp = WORK / 'sidera.mp3'
    subprocess.run([
        'ffmpeg', '-v', 'error', '-y', '-i', str(WORK / 'sidera.wav'),
        '-c:a', 'libmp3lame', '-q:a', '3', '-metadata', 'title=Sidera', '-metadata', 'album=Ad Astra',
        '-metadata', 'comment=Original score for Ad Astra. CC0 1.0. VCSL and VSCO 2 CE instruments (CC0).', str(temp)
    ], check=True)
    temp.replace(OUTPUT)


if __name__ == '__main__':
    prepare()
    room = Hall()
    perform(room)
    master(room.mix())
