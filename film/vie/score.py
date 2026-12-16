"""Pour la vie. Original score for chamber orchestra, electronics and foley.

Time in seconds, pitches in MIDI units. A four-note call moves from a low piano
and harp to antiphonal strings and horns, finally resolving in D major.
"""

import math
import re
from functools import lru_cache

import numpy as np
import pyloudnorm as pyln
import soundfile as sf
from edit import LENGTH, WORK
from samples import PACK
from scipy import ndimage, signal

SR = 48000
N = SR * LENGTH
rng = np.random.default_rng(140626)
dry = np.zeros((N, 2), np.float32)
send = np.zeros_like(dry)
TAU = 2 * np.pi


def sec(t):
    return round(t * SR)


def clock(length):
    return np.arange(sec(length)) / SR


def hz(n):
    return 440 * 2 ** ((n - 69) / 12)


def filter_band(y, lo, hi):
    return signal.sosfilt(signal.butter(2, [lo, hi], fs=SR, btype="bandpass", output="sos"), y, axis=0)


def add(t, y, level, pan=0, room=0.22):
    i = sec(t)
    if i < 0:
        y = y[-i:]
        i = 0
    count = min(len(y), N - i)
    if count <= 0:
        return
    y = y[:count]
    if y.ndim == 1:
        y = y[:, None]
    s = (y * level * np.sqrt([1 - pan, 1 + pan])).astype(np.float32)
    dry[i : i + count] += s
    send[i : i + count] += s * room


def taper(y, attack, release):
    x = np.arange(len(y)) / SR
    env = np.minimum(1, x / attack) * np.minimum(1, (len(y) / SR - x) / release)
    return y * env[:, None] if y.ndim == 2 else y * env


@lru_cache(None)
def recording(p):
    y, sr = sf.read(p, always_2d=True, dtype="float32")
    if sr != SR:
        g = math.gcd(sr, SR)
        y = signal.resample_poly(y, SR // g, sr // g, axis=0)
    y = filter_band(y, 28, 16400)
    # Remove leading room tone before aligning attacks to the picture.
    onset = np.argmax(np.max(np.abs(y), axis=1) > 0.055 * np.max(np.abs(y)))
    y = y[max(0, onset - 220) :]
    # Normalise on the highest 80ms window, retaining transient dynamics.
    power = ndimage.uniform_filter1d(np.mean(y * y, axis=1), size=3840, mode="constant")
    return np.float32(y / (np.sqrt(power.max()) + 1e-9))


@lru_cache(None)
def chart(patch):
    bank = []
    for path in sorted((PACK / patch).glob("*.wav")):
        m = re.search(r"_([A-G])(#?)([0-7])", path.stem)
        if not m:
            continue
        octave = int(m[3]) + (1 if patch in ("harp", "piano") else 2)
        key = 12 * octave + "C D EF G A B".index(m[1]) + bool(m[2])
        rr = 2 if path.stem.lower().endswith("rr2") else 1
        bank.append((key, rr, path))
    if not bank:
        raise RuntimeError("Run samples.py before scoring")
    return bank


@lru_cache(160)
def pitch(patch, key, rr):
    src, _, path = min(chart(patch), key=lambda v: abs(key - v[0]) + abs(rr - v[1]) * 0.1)
    y = recording(path)
    # The harp is tuned just below A440.
    ratio = 2 ** ((key - src + (0.081 if patch == "harp" else 0)) / 12)
    idx = np.arange(0, len(y) - 1, ratio)
    i = idx.astype(int)
    return np.float32(y[i] + (y[i + 1] - y[i]) * (idx - i)[:, None])


def note(t, patch, key, duration, gain, pan=None, rr=1):
    sustained = patch in ("viola", "violin", "horn", "cello")
    if pan is None:
        pan = {
            "violin": -0.38,
            "short": -0.31,
            "viola": 0.15,
            "horn": -0.12,
            "cello": 0.31,
            "pulse": 0.24,
            "harp": 0.28,
            "piano": -0.15,
        }.get(patch, 0)
    release = min(0.45, duration * 0.31) if sustained else min(0.38, duration * 0.55)
    lead = {"viola": 0.105, "cello": 0.055, "violin": 0.07, "horn": 0.044, "pulse": 0.019, "short": 0.021}.get(
        patch, 0.004
    )
    y = pitch(patch, key, rr)[: sec(duration + release)]
    level = gain * rng.uniform(0.96, 1.04)
    if sustained:
        contour = 0.69 + 0.36 * np.sin(np.linspace(0, np.pi, len(y)))
        y = y * contour[:, None]
    y = taper(y, min(0.15, duration * 0.22) if sustained else 0.0015, release)
    add(t - lead + rng.uniform(-0.008, 0.008), y, level, pan, 0.44 if sustained else 0.32)


def hit(t, name, gain, speed=1.0, pan=0, room=0.32, reverse=False, limit=3.7):
    data = recording(next(PACK.glob("*/" + name + ".wav")))
    idx = np.arange(0, min(len(data) - 1, sec(limit) * speed), speed)
    i = idx.astype(int)
    y = taper(data[i] + (data[i + 1] - data[i]) * (idx - i)[:, None], 0.001, min(0.32, len(i) / SR * 0.23))
    if reverse:
        y = y[::-1]
        t -= len(y) / SR
    add(t, y, gain, pan, room)


def bed(t, n, dur, gain):
    # A pure low octave with a slowly opening, slightly detuned upper partial.
    x = clock(dur + 0.5)
    f = hz(n)
    p = TAU * x * f
    bass = 0.78 * np.sin(p) + 0.31 * np.sin(2 * p + 0.22 * np.sin(4 * x)) + 0.11 * np.sin(3 * p)
    add(t, taper(bass, 0.16, 0.61), gain, room=0.04)
    for detune, pan in ((-0.003, -0.57), (0.003, 0.57)):
        y = 0.68 * np.sin(2 * p * (1 + detune)) + 0.2 * np.sin(3 * p * (1 + detune)) + 0.12 * np.sin(p * 4.995)
        add(t, taper(y, 0.55, 0.6), gain * 0.36, pan, 0.36)


def impact(t, level=1):
    x = clock(2.1)
    y = np.sin(TAU * (45 * x + 3.9 * (1 - np.exp(-33 * x)) + 4 * (1 - np.exp(-2 * x)))) * np.exp(-3.9 * x)
    add(t, taper(y, 0.006, 0.18), level * 0.77, room=0.08)
    hit(t, "bdrum_ff_1", level * 0.29, 0.81)
    hit(t + 0.025, "EthnicLargeMallet_hit_f_1", 0.16 * level, 0.72, 0.24)


def air(t, duration, level, lo, hi, peak=0.72, pan=0):
    x = clock(duration) / duration
    env = np.where(x < peak, x / peak, (1 - x) / (1 - peak))
    for side in (-1, 1):
        y = filter_band(rng.normal(size=len(x)), lo, hi)
        y /= np.std(y)
        y *= np.sin(np.pi * env / 2) ** 2
        add(t, y, level * 0.61, side * 0.48 + pan, 0.46)


def swell(t, length, lev):
    air(t - length, length + 0.28, lev * 0.106, 75, 1300, length / (length + 0.28))
    hit(t, "susp_hit_softmall_p", lev * 0.045, 0.86, -0.22, reverse=True, limit=length)


def motif(t, melody, level=0.17, patch="piano", step=0.5, length=1.45):
    for i, n in enumerate(melody):
        if n is not None:
            note(t + step * i, patch, n, length, level * (1 if i % 4 == 0 else 0.76))


# Bass below middle C and close inner voices. Use a second inversion of the
# tonic for the closing pivot to the major third.
CHORD = {
    "d": (38, 50, 57, 65, 69, 74),
    "bb": (34, 46, 53, 62, 69, 74),
    "f": (29, 41, 53, 60, 69, 72),
    "c": (36, 48, 55, 64, 67, 72),
    "g": (31, 43, 50, 58, 65, 70),
    "a": (33, 45, 52, 61, 64, 69),
    "sus": (33, 45, 52, 62, 67, 69),
    "D": (38, 50, 57, 66, 69, 74),
    "G": (31, 43, 55, 59, 66, 74),
    "A": (33, 45, 57, 61, 64, 76),
    "b": (35, 47, 54, 62, 66, 71),
    "em": (40, 52, 55, 59, 67, 76),
}


def harmony(t, key, duration, strength, drive=0, brass=0):
    b, c, v, m, u, h = CHORD[key]
    bed(t, b, duration, 0.23 * strength)
    note(t, "cello", c, duration, 0.17 * strength)
    note(t + 0.04, "viola", v, duration, 0.083 * strength)
    note(t + 0.1, "violin", m, duration - 0.07, 0.059 * strength)
    if brass:
        note(t, "horn", v, duration, 0.12 * brass)
        note(t + 0.05, "horn", m, duration - 0.05, 0.102 * brass, 0.32)
    if drive:
        for i in range(round(duration * 4)):
            at = t + i * 0.25
            accent = [1, 0.42, 0.54, 0.78, 0.39, 0.54, 0.83, 0.54][i % 8]
            note(at, "pulse", [c, c, v, c, c, v, v, c][i % 8], 0.29, drive * 0.145 * accent, rr=1 + i % 2)
            if drive > 0.61:
                tone = [m, u, h, u, m, u, h, u][i % 8]
                note(at + 0.009, "short", tone, 0.27, drive * 0.064 * accent, rr=1 + i % 2)
        for i in range(int(duration)):
            if i % 2 == 0:
                hit(t + i, "bdrum_muted_mp_2", drive * 0.124, 0.86)
            hit(t + i + 0.74, "EthnicLargeMallet_hit_mf_1", drive * 0.082, 0.84 + 0.09 * (i % 2), 0.12)


def strings(t, notes, strength):
    for n, dur in notes:
        if n:
            note(t, "violin", n, dur, 0.103 * strength, -0.16)
            note(t + 0.025, "horn", n - 12, dur, 0.131 * strength, 0.28)
        t += dur


def first_movement():
    # Marble / heartbeat. The three repeated notes will return on the Moon.
    air(0, 5.9, 0.042, 42, 260, 0.33)
    for t in (0.08, 1.06, 2.35, 3.52):
        impact(t, 0.59 if t < 1 else 0.39)
        hit(t + 0.187, "EthnicLargeMallet_hit_pp_1", 0.098, 0.74)
    swell(1.05, 0.63, 0.85)
    motif(1.1, [62, 69, None, 65, 64, None, 62], 0.192, step=0.48, length=2.5)
    bed(1.02, 38, 4.6, 0.21)
    air(4.36, 0.36, 0.058, 1800, 7000, 0.33, -0.3)
    swell(6, 1.32, 1.25)
    impact(6, 0.86)
    harmony(6, "d", 3, 0.84, 0.34)
    harmony(9, "bb", 2, 0.8, 0.51)
    motif(6, [74, 76, 77, None, 81, None, 79, 77, 76, 74], 0.145, "harp")
    hit(6.61, "susp_hit_softmall_p", 0.042, 1.22)
    swell(11, 0.48, 0.85)
    # The roll in Alea, from the individual wooden contacts to the final stop.
    harmony(11, "g", 2, 0.7, 0.36)
    harmony(13, "sus", 2, 0.79, 0.5)
    harmony(15, "a", 2, 0.89, 0.69)
    for i, t in enumerate(
        [0.05, 0.32, 0.62, 1.03, 1.34, 1.92, 2.27, 2.57, 3.03, 3.45, 3.83, 4.09, 4.33, 4.51, 4.65, 4.77, 4.88]
    ):
        level = 0.096 if i < 11 else 0.085 * (17 - i) / 6
        pan = -0.35 + 0.51 * np.sin(t * 0.65)
        hit(11 + t, "slitdrum3_p_" + str(i % 2 + 1), level, 1.7 + rng.random() * 0.56, pan, 0.13)
        hit(11 + t + 0.012, "snare2_click_1", 0.47 * level, 1.2, pan, 0.16)
    swell(16.97, 0.92, 1.17)
    for i, n in enumerate([50, 53, 57]):
        impact(17 + i * 0.5, 0.84 + i * 0.09)
        note(17 + i * 0.5, "pulse", n, 0.5, 0.22, rr=1 + i % 2)
        note(17 + i * 0.5, "short", n + 12, 0.54, 0.13)
    harmony(18, "d", 2, 1.08, 0.81, 0.75)
    harmony(20, "bb", 2, 1, 0.74, 0.78)
    harmony(22, "c", 1, 0.76, 0.31)
    strings(18, [(74, 1.5), (72, 0.5), (69, 1.5), (65, 0.5), (67, 0.97)], 0.95)
    # A dry break, a low horn and two quiet responses in the Roman scene.
    impact(23, 0.86)
    hit(23, "susp_hit_softmall_p", 0.043, 0.62)
    harmony(23, "d", 3, 0.6)
    harmony(26, "g", 2, 0.63)
    motif(23.5, [62, None, 65, None, None, 64, 62, None, 58], 0.132, length=2.7)
    swell(29, 1.67, 1.18)
    for i, key in enumerate(["bb", "c", "d", "g", "bb", "a"]):
        t = 29 + 2 * i
        harmony(t, key, 2, 0.76 + 0.065 * i, 0.59 + 0.115 * i, 0.32 + 0.135 * i)
        if i in (0, 3):
            impact(t, 0.96)
        if i in (3, 4, 5):
            hit(t + 0.5, "snare2_f_1", 0.044, 0.79, 0.17)
            hit(t + 1.5, "snare2_f_1", 0.067, 0.89, 0.05)
    strings(
        29,
        [
            (65, 1.5),
            (67, 0.5),
            (64, 2),
            (69, 1.5),
            (72, 0.5),
            (70, 1),
            (69, 0.5),
            (67, 0.5),
            (65, 1.5),
            (62, 0.5),
            (64, 2),
        ],
        0.85,
    )
    air(34.35, 6.65, 0.079, 43, 220, 0.5)
    swell(35, 1.1, 1.1)
    hit(35, "susp_hit_softmall_f", 0.048, 0.68)
    hit(40.96, "bdrum_roll_short_1", 0.139, 0.86, reverse=True, limit=1.78)
    # The maze repeats a two-bar figure with its last two pitches exchanged.
    for i in range(2):
        t = 41 + 4 * i
        harmony(t, "d", 2, 0.52, 0.28)
        harmony(t + 2, "bb" if i == 0 else "a", 2, 0.64, 0.39)
        arpeggio = [62, 69, 74, 76, 77, 76, 74, 69, 65, 69, 74, 77, 74, 69, 65, 62]
        if i:
            arpeggio[8:] = [64, 69, 73, 76, 73, 69, 64, 61]
        motif(t, arpeggio, 0.13, "harp", 0.25, 0.84)
        for j in range(4):
            hit(t + j + 0.49, "sfx_click", 0.055, 1.23, (-1) ** j * 0.33)
    swell(49, 1.39, 0.83)
    impact(49, 0.73)
    # Eclipse: only the ticking, air, quiet bowed strings and a muffled bell remain.
    for i in range(7):
        hit(49 + i, "snare2_click_1", 0.096, 1.0 - 0.16 * (i % 2), (0.28 if i % 2 else -0.28), 0.49)
        hit(49 + i, "slitdrum3_p_1", 0.047, 1.04 - 0.17 * (i % 2), 0.05, 0.52)
    air(48.7, 7.5, 0.041, 63, 532, 0.46)
    note(49, "cello", 38, 6, 0.077)
    note(50.05, "viola", 57, 4.5, 0.042)
    motif(49.1, [74, None, 69, None, 65, None, 64], 0.119, "piano", 0.92, 2.2)
    hit(55.9, "susp_hit_softmall_p", 0.025, 0.58, reverse=True, limit=1.35)
    harmony(56, "d", 3, 0.43)
    harmony(59, "sus", 1.88, 0.41)
    motif(56.36, [81, None, 77, None, 76, 74], 0.086, "harp", 0.75, 2.2)
    note(56.39, "bell", 81, 3.1, 0.021, 0.37)
    air(56.1, 4.97, 0.025, 240, 1890, 0.45)


def second_movement():
    # Reopening: a major third replaces the minor third in the first phrase.
    swell(62.24, 0.53, 0.41)
    motif(62.26, [62, 69, 78, None, 76, 74, 69, None, 71, 74, 76, 78], 0.161, step=0.471, length=2.21)
    note(63.21, "bell", 90, 3, 0.021, 0.33)
    for i, key in enumerate(("D", "G", "A")):
        harmony(62.2 + 1.93 * i, key, 1.93, 0.46 + 0.15 * i)
    for i, n in enumerate([54, 57, 62, 66, 69, 74, 76, 78, 81, 86]):
        note(64.025 + i * 0.118, "harp", n, 2, 0.068 + i * 0.004, i * 0.12 - 0.54)
    swell(68, 0.8, 0.75)
    impact(68, 0.78)
    # Swimmer, splashes and the five initials.
    for i, key in enumerate(("b", "G", "D", "A", "b", "G")):
        t = 68 + 2 * i
        harmony(t, key, 2, 0.86, 0.74 if i < 3 else 0.34)
        if i < 3:
            for j in range(3):
                air(t + 0.68 * j, 0.73, 0.044, 360, 4580, 0.2, 0.28 * (j - 1))
                air(t + 0.68 * j, 0.68, 0.053, 86, 440, 0.33)
    strings(68, [(74, 1), (76, 0.5), (78, 0.5), (79, 1.5), (76, 0.5), (74, 2)], 0.69)
    for i, n in enumerate([57, 61, 64, 69, 76]):
        note(74.24 + 0.25 * i, "harp", n, 1.45, 0.196)
        hit(74.24 + 0.25 * i, "slitdrum3_p_1", 0.065, 1 + i * 0.14)
    swell(77.47, 0.91, 0.72)
    impact(77.49, 0.54)
    motif(77.5, [74, None, 71, 74, 78, 76, 74], 0.15, length=1.89)
    harmony(80, "A", 1, 0.61)
    # City pulse. The ostinato moves to muted drums and plucked strings.
    for i, key in enumerate(["b", "G", "D", "A", "b", "G", "D", "A"]):
        t = 81 + 2 * i
        dur = 2 if i < 7 else 1
        harmony(t, key, dur, 0.64)
        _, c, v, m, u, _h = CHORD[key]
        for j in range(dur * 2):
            note(t + j * 0.5, "pulse", [c, v, c, v][j], 0.38, [0.19, 0.084, 0.103, 0.13][j], rr=j % 2 + 1)
            hit(
                t + j * 0.5,
                "bdrum_muted_mp_2" if j % 2 == 0 else "snare2_rimshot_mf_1",
                0.128 if j % 2 == 0 else 0.049,
                0.85,
            )
            air(t + j * 0.5 + 0.22, 0.134, 0.023, 4100, 11400, 0.13, 0.25)
        motif(t, [u, m, v, m][: dur * 2], 0.124, "harp", 0.5, 0.73)
    # Moving headlights, graphite on paper and the short question.
    air(80.45, 2.86, 0.104, 57, 217, 0.59, -0.16)
    air(81.22, 2.66, 0.068, 150, 530, 0.42, 0.4)
    for j in range(11):
        air(86.22 + j * 0.158, 0.12, 0.027, 1530, 7400, 0.31, 0.28)
    for t in (88, 97.36, 117.8, 123.08):
        air(t, 0.46, 0.052, 1350, 6500, 0.24, -0.04)
    swell(96, 0.56, 0.89)
    impact(96, 0.68)
    note(96.24, "piano", 62, 1.8, 0.174)
    note(96.72, "piano", 69, 1.8, 0.136)
    bed(96, 33, 2.25, 0.192)
    swell(99, 1.7, 1.27)
    for j in range(3):
        air(98.9 + j * 2.22, 2.87, 0.047, 110, 2660, 0.41)
    # Rising fifth, full ensemble, then the meteor and a single piano reply.
    for t, key, duration, drive in [
        (99, "G", 2, 0.63),
        (101, "b", 2, 0.78),
        (103, "em", 2, 0.92),
        (105, "A", 1, 1.08),
        (106, "D", 2, 1),
        (108, "A", 2, 1.13),
        (110, "b", 2, 1.13),
        (112, "G", 2, 1.16),
        (114, "A", 2, 1.21),
    ]:
        harmony(t, key, duration, 0.96 + 0.12 * drive, drive, drive)
        if t in (99, 106, 110, 114):
            impact(t, 1.02)
            hit(t, "susp_hit_softmall_f", 0.062, 0.898, -0.32)
        for j in range(duration):
            hit(t + j, "EthnicLargeMallet_hit_ff_1", 0.119 * drive, 0.86, 0.18)
            hit(t + j + 0.5, "snare2_f_1", 0.065 * drive, 0.83, -0.2)
            if t > 105:
                hit(t + j + 0.75, "EthnicLargeMallet_hit_ff_2", 0.083 * drive, 0.96, -0.11)
    strings(99, [(71, 1), (74, 1), (78, 1.5), (76, 0.5), (79, 1), (78, 0.5), (76, 0.5), (73, 1)], 0.94)
    strings(
        106,
        [
            (74, 1.5),
            (76, 0.5),
            (81, 1.5),
            (79, 0.5),
            (78, 1),
            (76, 0.5),
            (74, 0.5),
            (71, 1),
            (74, 1),
            (76, 1.5),
            (73, 0.5),
        ],
        1.22,
    )
    swell(106, 1.86, 1.19)
    for i, n in enumerate([62, 66, 69, 74, 78, 81, 86, 90]):
        note(106 + 0.14 * i, "harp", n, 2, 0.14, 0.35)
    swell(116, 2, 1.19)
    hit(116, "bdrum_roll_short_1", 0.128, 0.98, reverse=True, limit=1.6)
    impact(116, 1.21)
    harmony(116, "D", 2, 1.04, 0.16, 0.81)
    harmony(118, "G", 1.5, 0.89, 0.21, 0.69)
    harmony(119.5, "A", 1.5, 0.88, 0.15, 0.61)
    strings(116, [(74, 2), (71, 1.5), (73, 1.5)], 1.01)
    for i, n in enumerate([62, 67, 69, 73, 76]):
        note(118.5 + i * 0.5, "harp", n, 0.91, 0.092 + i * 0.008)
        hit(118.5 + i * 0.5, "EthnicLargeMallet_hit_pp_1", 0.071, 0.95 + 0.09 * i, 0.18 * (-1) ** i)
    swell(121, 1.15, 0.93)
    impact(121, 0.82)
    hit(121, "susp_hit_softmall_p", 0.058, 0.95)
    harmony(121, "D", 3.57, 0.84, 0, 0.61)
    note(121.02, "violin", 74, 3.42, 0.075)
    motif(121.13, [62, 69, 78, 76, 74], 0.196, step=0.492, length=3.18)
    note(123.12, "bell", 86, 2.98, 0.026, -0.35)


def mixdown():
    # Stereo early reflections and diffuse hall tail. No external impulse response.
    x = clock(3.25)
    for ch in [0, 1]:
        impulse = filter_band(rng.normal(size=len(x)), 140, 6200) * np.exp(-x * 2.92) * np.minimum(1, x / 0.052)
        impulse[: sec(0.029)] = 0
        impulse *= 0.79 / np.linalg.norm(impulse)
        for ms, level in [(34, 0.34), (61, 0.23), (106, 0.21), (169, 0.125)]:
            impulse[sec((ms + ch * 9) / 1000)] += level
        dry[:, ch] += signal.oaconvolve(send[:, ch] + 0.21 * send[:, 1 - ch], impulse)[:N]
    y = filter_band(dry, 31, 17700)
    # Progressive release of dynamics in the coda. Linked stereo bus compression.
    p = ndimage.uniform_filter1d((y * y).mean(axis=1), sec(0.31))
    rms = np.sqrt(np.maximum(0, p))
    y *= np.minimum(1.25, (0.25 / (0.009 + rms)) ** 0.47)[:, None]
    # Short lookahead peak limiting before conversion to AAC.
    meter = pyln.Meter(SR)
    y *= 10 ** ((-14.8 - meter.integrated_loudness(y)) / 20)
    peak = ndimage.maximum_filter1d(abs(y).max(axis=1), sec(0.074))
    gain = np.minimum(1, 0.801 / (peak + 1e-8))
    y *= ndimage.uniform_filter1d(gain, sec(0.052))[:, None]
    y = taper(y, 0.037, 2.62)
    print("Master LUFS", meter.integrated_loudness(y), "dBFS", 20 * np.log10(abs(y).max()))
    sf.write(WORK / "score.wav", y, SR, subtype="PCM_24")


if __name__ == "__main__":
    first_movement()
    second_movement()
    mixdown()
