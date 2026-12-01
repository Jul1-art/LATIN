"""Render the original 100 BPM score for the LATIN trailer with NumPy."""

from argparse import ArgumentParser
from pathlib import Path
import wave

import numpy as np


SAMPLE_RATE = 48_000
BEAT = 0.6
MEASURE = 4 * BEAT
MEASURES = 17
DURATION = MEASURES * MEASURE
TAU = 2 * np.pi
ROOT = Path(__file__).resolve().parent.parent
DEFAULT_OUTPUT = ROOT / "film/render/trailer/score.wav"
QUOTES_OUTPUT = ROOT / "film/render/quotes-trailer/score.wav"


def clock(duration):
    return np.arange(round(duration * SAMPLE_RATE), dtype=np.float32) / SAMPLE_RATE


def pitch(note):
    return 440 * 2 ** ((note - 69) / 12)


def ramp(time, start, duration):
    progress = np.clip((time - start) / duration, 0, 1)
    return progress * progress * (3 - 2 * progress)


def place(bus, voice, seconds, level, pan=0):
    start = round(seconds * SAMPLE_RATE)
    count = min(len(voice), len(bus) - start)
    if count > 0:
        angle = (pan + 1) * np.pi / 4
        bus[start:start + count, 0] += voice[:count] * (level * np.cos(angle))
        bus[start:start + count, 1] += voice[:count] * (level * np.sin(angle))


def string(note, rng):
    time = clock(1.55)
    fundamental = pitch(note)
    signal = np.zeros_like(time)
    strike = rng.uniform(.18, .26)
    for partial in range(1, 17):
        phase = rng.uniform(-.12, .12)
        strength = np.sin(np.pi * partial * strike) / partial ** 1.12
        mode = TAU * fundamental * partial * (1 + .000025 * partial ** 2) * time
        signal += strength * np.sin(mode + phase) * np.exp(-time * (3.6 + partial ** 1.1))
    body = np.sin(TAU * 162 * time) * np.exp(-time * 75)
    signal += .13 * body + .038 * rng.standard_normal(len(time)) * np.exp(-time * 175)
    return signal * ramp(time, 0, .006) * (1 - ramp(time, 1.35, .2))


def bowed(note, length, rng, release=.55):
    time = clock(length + release)
    fundamental = pitch(note)
    phase = TAU * fundamental * time + .23 * np.sin(TAU * 4.3 * time)
    signal = np.zeros_like(time)
    for partial, strength in enumerate((1, .43, .25, .13, .09, .045), start=1):
        offset = rng.uniform(-np.pi, np.pi)
        signal += strength * (np.sin(partial * phase + offset) + .43 * np.sin(
            partial * phase * 1.003 + offset / 3
        ))
    movement = .88 + .12 * np.sin(TAU * .66 * time + rng.uniform(-np.pi, np.pi))
    return signal * movement * ramp(time, 0, .36) * (1 - ramp(time, length, release))


def bass(note, length):
    time = clock(length + .15)
    phase = TAU * pitch(note) * time
    signal = np.sin(phase) + .25 * np.sin(phase * 2) * np.exp(-time * 6)
    return signal * ramp(time, 0, .021) * (1 - ramp(time, length, .15))


def colored_noise(rng, time, lower, upper):
    spectrum = np.fft.rfft(rng.standard_normal(len(time)))
    frequency = np.fft.rfftfreq(len(time), 1 / SAMPLE_RATE)
    bandpass = frequency ** 2 / (frequency ** 2 + lower ** 2)
    bandpass *= upper ** 4 / (frequency ** 4 + upper ** 4)
    return np.fft.irfft(spectrum * bandpass, n=len(time)).astype(np.float32)


def drum(rng, *, high=False):
    time = clock(.48 if high else .75)
    fundamental = 124 if high else 49
    bend = 52 if high else 30
    phase = TAU * (fundamental * time + bend * .034 * (1 - np.exp(-time / .034)))
    tone = np.sin(phase) * np.exp(-time * (14 if high else 8))
    skin = np.sin(phase * 1.46 + .7) * np.exp(-time * 28)
    attack = colored_noise(rng, time, 680, 3500) * np.exp(-time * 95)
    return (.75 * tone + .30 * skin + .24 * attack) * ramp(time, 0, .002)


def brush(rng, length=.22):
    time = clock(length)
    grit = colored_noise(rng, time, 1700, 7500)
    return grit * ramp(time, 0, .004) * np.exp(-time * (7 / length))


def swell(rng, length):
    time = clock(length)
    breath = colored_noise(rng, time, 320, 2450)
    return breath * ramp(time, 0, length * .92) * (1 - ramp(time, length * .94, length * .06))


CHORDS = (
    (38, (50, 57, 65, 69), (62, 65, 67, 69, 72)),
    (34, (46, 53, 62, 65), (62, 65, 67, 70, 72)),
    (41, (53, 60, 67, 69), (60, 65, 67, 69, 72)),
    (36, (48, 55, 62, 64), (60, 64, 67, 69, 74)),
    (38, (50, 57, 66, 69), (62, 66, 69, 74)),
)


def render():
    rng = np.random.default_rng(382)
    direct = np.zeros((round(SAMPLE_RATE * DURATION), 2), dtype=np.float32)
    room = np.zeros_like(direct)
    low_drums = [drum(rng) for _ in range(6)]
    high_drums = [drum(rng, high=True) for _ in range(6)]
    brushes = [brush(rng) for _ in range(12)]

    places = (-.43, .32, -.12, .46, -.28)
    chord_sequence = (0, 0, 0, 1, 1, 0, 3, 2, 2, 1, 3, 2, 3, 1, 3, 4, 4)
    place(direct, low_drums[0], 0, .43)
    place(room, string(74, rng), 0, .20, -.2)
    for mark in (7.2, 15.6, 31.2, 36):
        place(room, swell(rng, .62), mark - .62, .18, .12)
    for measure, chord in enumerate(chord_sequence):
        start = measure * MEASURE
        root, harmony, motif = CHORDS[chord]
        finale = measure >= 15
        origin = 3 <= measure < 7
        montage = 13 <= measure < 15
        hook = measure < 3

        if measure == 0 or chord != chord_sequence[measure - 1]:
            sustain = 1
            while measure + sustain < MEASURES and chord_sequence[measure + sustain] == chord:
                sustain += 1
            length = min(sustain * MEASURE - .30, DURATION - start - .95)
            if finale:
                length = min(length, 2.7)
            for part, note in enumerate(harmony):
                weight = (.036, .027, .019, .013)[part]
                if origin or finale:
                    weight *= 1.18
                place(room, bowed(note, length, rng), start + part * .027, weight, places[part])

        if finale:
            if measure == 15:
                place(direct, low_drums[0], start, .24)
                place(direct, bass(38, 1.35), start, .16)
                for index, note in enumerate((62, 69, 74, 78)):
                    place(room, string(note, rng), start + index * .10, .15, places[index] * .65)
            if measure == 16:
                place(room, string(74, rng), start + BEAT, .073, .10)
            continue

        strength = .72 if origin else 1.15 if montage else .91
        if hook:
            notes = ((1, 0), (1.75, 1), (2.5, 3), (3.5, 2))
        elif origin:
            notes = ((0, 0), (2.75, 3))
        elif measure % 2:
            notes = ((0, 0), (1.25, 3), (2.75, 1), (3.5, 4))
        else:
            notes = ((0, 0), (.75, 1), (2, 2), (3.25, 3))
        for index, (beat, degree) in enumerate(notes):
            voice = string(motif[degree], rng)
            place(room, voice, start + beat * BEAT, (.133 if index == 0 else .087) * strength, places[index])

        if measure > 0:
            place(direct, low_drums[measure % 6], start, .25 * strength)
        if origin:
            place(direct, low_drums[(measure + 2) % 6], start + 2.75 * BEAT, .13 * strength)
            place(direct, bass(root, 1.55), start, .125 * strength)
        else:
            bass_beats = ((0, .92), (2.5, .74))
            for beat, length in bass_beats:
                place(direct, bass(root, length * BEAT), start + beat * BEAT, .143 * strength)
            for index, beat in enumerate((1, 3, 3.75) if montage else (1.5, 3)):
                place(room, high_drums[(measure + index) % 6], start + beat * BEAT, .078 * strength, places[index])
            place(direct, low_drums[(measure + 2) % 6], start + 2 * BEAT, .16 * strength)
        if measure >= 1:
            brush_beats = (.5, 1.5, 2.75, 3.5) if montage else (1.5, 3.5)
            for index, beat in enumerate(brush_beats):
                level = (.032 if index % 2 == 0 else .023) * strength
                place(room, brushes[(measure + index) % len(brushes)], start + beat * BEAT, level, places[index])
    place(direct, low_drums[2], 15.6, .25)
    place(room, string(77, rng), 15.6, .14, -.2)

    direct += room
    for index, delay in enumerate((.035, .064, .098, .131, .184, .237, .291, .363, .427, .507, .619, .733)):
        gain = .12 * np.exp(-delay * 3.4)
        shift = round(delay * SAMPLE_RATE)
        direct[shift:] += gain * (room[:-shift, ::-1] if index % 2 else room[:-shift])
    tail = clock(DURATION)
    direct *= (1 - ramp(tail, DURATION - 1.55, 1.55))[:, None]
    direct = np.tanh(direct * 1.45) * .88
    return direct


def render_quotes():
    duration = 12
    time = clock(duration)
    bed = np.zeros((len(time), 2), dtype=np.float32)
    rng = np.random.default_rng(781)
    voicings = (
        (0.07, 4.05, (45, 50, 57, 64)),
        (3.73, 4.10, (43, 50, 55, 62)),
        (7.48, 3.25, (38, 50, 57, 66)),
    )
    for start, sustain, notes in voicings:
        for index, (note, level, pan) in enumerate(zip(
            notes, (.060, .049, .034, .017), (0, -.35, .30, .12)
        )):
            place(bed, bowed(note, sustain, rng, release=.97), start + .048 * index, level, pan)

    delay = round(.29 * SAMPLE_RATE)
    bed[delay:] += .13 * bed[:-delay, ::-1]
    bed *= (1 - ramp(time, 10.05, duration - 10.05))[:, None]
    return bed


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path, nargs="?")
    parser.add_argument("--quotes", action="store_true", help="Generate the 12-second ambient bed under the Latin voices")
    args = parser.parse_args()
    destination = args.output or (QUOTES_OUTPUT if args.quotes else DEFAULT_OUTPUT)
    destination.parent.mkdir(parents=True, exist_ok=True)
    samples = render_quotes() if args.quotes else render()
    with wave.open(str(destination), "wb") as output:
        output.setparams((2, 2, SAMPLE_RATE, len(samples), "NONE", "not compressed"))
        output.writeframes(np.rint(samples * 32767).astype("<i2").tobytes())


if __name__ == "__main__":
    main()
