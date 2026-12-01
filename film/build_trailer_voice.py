"""Generate the French trailer narration and its WebVTT captions."""

import asyncio
import json
import subprocess
import textwrap
from pathlib import Path

import edge_tts


ROOT = Path(__file__).resolve().parent.parent
WORK = ROOT / 'film/render/quotes-trailer'
CAPTIONS = ROOT / 'public/film/trailer-fr.vtt'
VOICES = {
    'A': 'fr-FR-HenriNeural',
    'B': 'fr-FR-DeniseNeural',
}
LINES = [
    (0.22, 3.85, 'B', 'Carpe diem.', 'Cueille le jour.'),
    (4.18, 7.85, 'A', 'Alea jacta est.', 'Le sort en est jeté.'),
    (8.12, 11.94, 'B', 'Ad astra per ardua.', 'Vers les étoiles à travers les difficultés.'),
]


def ffmpeg(*arguments):
    subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', *map(str, arguments)], check=True)


def timestamp(seconds):
    milliseconds = round(seconds * 1000)
    minutes, milliseconds = divmod(milliseconds, 60_000)
    return f'00:{minutes:02}:{milliseconds // 1000:02}.{milliseconds % 1000:03}'


async def record_line(index, start, stop, speaker, latin, translation):
    raw = WORK / f'voice-{index:02}.mp3'
    clip = WORK / f'voice-{index:02}.wav'
    dialogue = edge_tts.Communicate(
        f'{latin} {translation}',
        VOICES[speaker],
        rate='+12%' if index == len(LINES) else '-2%',
        boundary='WordBoundary',
    )
    first_word = None
    last_word = 0
    with raw.open('wb') as stream:
        async for chunk in dialogue.stream():
            if chunk['type'] == 'audio':
                stream.write(chunk['data'])
            elif chunk['type'] == 'WordBoundary':
                if first_word is None:
                    first_word = chunk['offset']
                last_word = chunk['offset'] + chunk['duration']

    if first_word is None:
        raise ValueError(f'No speech timestamps for line {index}')

    trim_start = max(0, first_word / 10_000_000 - 0.075)
    trim_stop = last_word / 10_000_000 + 0.14
    length = trim_stop - trim_start
    speed = max(1, length / (stop - start))
    ffmpeg(
        '-ss', f'{trim_start:.6f}', '-i', raw, '-t', f'{length / speed:.6f}',
        '-af', f'highpass=f=75,atempo={speed:.6f},loudnorm=I=-18:TP=-3:LRA=5,afade=t=in:d=0.020',
        '-ar', '48000', '-ac', '1', '-c:a', 'pcm_s16le', clip,
    )
    return clip, min(stop, start + length / speed)


async def main():
    WORK.mkdir(parents=True, exist_ok=True)
    metadata = json.loads((ROOT / 'public/film/chapters.json').read_text(encoding='utf-8'))
    tracks = await asyncio.gather(*(record_line(index, *line) for index, line in enumerate(LINES, 1)))
    inputs = []
    captions = ['WEBVTT', '']
    filters = []
    for index, ((start, _, _, latin, translation), (clip, end)) in enumerate(zip(LINES, tracks)):
        inputs.extend(['-i', clip])
        filters.append(f'[{index}:a]adelay={round(start * 1000)}[voice{index}]')
        captions.extend([f'{timestamp(start)} --> {timestamp(end)}', latin, textwrap.fill(translation, width=45), ''])

    labels = ''.join(f'[voice{index}]' for index in range(len(tracks)))
    filters.append(f'{labels}amix=inputs={len(tracks)}:normalize=0,apad=whole_dur={metadata["duration"]}[speech]')
    ffmpeg(
        *inputs, '-filter_complex', ';'.join(filters), '-map', '[speech]',
        '-c:a', 'pcm_s16le', WORK / 'voice.wav',
    )
    CAPTIONS.write_text('\n'.join(captions) + '\n', encoding='utf-8')


if __name__ == '__main__':
    asyncio.run(main())
