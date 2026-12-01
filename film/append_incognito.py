"""Insert the Incognito sequence before the closing shot of both LATIN exports."""

import argparse
import json
import os
from pathlib import Path
import shutil
import subprocess


ROOT = Path(__file__).resolve().parent.parent
SHOTS = [
    ('incognito-road.mp4', 5),
    ('incognito-notebook.mp4', 5),
    ('incognito-swimming.mp4', 6),
    ('incognito-chat.mp4', 6),
]


def ffmpeg(*args):
    subprocess.run(['ffmpeg', '-hide_banner', '-v', 'error', '-y', *map(str, args)], check=True)


def make_sequence(work, width, height, duration):
    portrait = height > width
    scale = width / (720 if portrait else 1280)
    if os.name == 'nt':
        fonts = Path(os.environ['WINDIR']) / 'Fonts'
        shutil.copyfile(fonts / 'arial.ttf', work / 'sans.ttf')
        shutil.copyfile(fonts / 'times.ttf', work / 'serif.ttf')
    else:
        for name, family in [('sans', 'Liberation Sans'), ('serif', 'Liberation Serif')]:
            font = subprocess.check_output(['fc-match', '-f', '%{file}', family], text=True)
            shutil.copyfile(font, work / f'{name}.ttf')

    filters = []

    def label(text, start, end, y, size, color='0xf8f5f0', font='sans', x='(w-text_w)/2'):
        name = f'caption-{len(filters)}.txt'
        (work / name).write_text(text, encoding='utf-8')
        alpha = f"clip((t-{start})/0.45,0,1)*clip(({end}-t)/0.35,0,1)"
        filters.append(
            f"drawtext=fontfile='{(work / (font + '.ttf')).as_posix()}':"
            f"textfile='{(work / name).as_posix()}':expansion=none:"
            f"fontsize={round(size * scale)}:fontcolor={color}:x='{x}':"
            f"y='h*{y}-text_h/2+{round(18 * scale)}*(1-clip((t-{start})/.5,0,1))':"
            f"alpha='{alpha}':enable='between(t,{start},{end})'"
        )

    gold = '0xd2bd78'

    label('Audi', .45, 5.05, .50, 89, gold, 'serif')
    label('« Écoute ! »', .8, 5.05, .65, 31)
    label('Du nom allemand Horch', 1.15, 5.05, .73, 20)

    label('Et cetera', 5.55, 10.05, .50, 89, gold, 'serif')
    label('« Et toutes les autres choses »', 5.9, 10.05, .65, 31)

    label('ASICS', 10.55, 16.05, .40, 83, gold, 'serif')
    for index, word in enumerate(['Anima', 'Sana', 'In', 'Corpore', 'Sano']):
        center = .15 + .175 * index
        label(word, 10.9 + .14 * index, 16.05, .54, 29 if portrait else 37,
              x=f'w*{center:.3f}-text_w/2')
    label('« Une âme saine dans un corps sain »', 11.8, 16.05, .68, 27)

    label('A priori', 16.55, duration, .50, 89, gold, 'serif')
    label('« Au premier abord »', 16.9, duration, .65, 31)
    return ','.join(filters)


def insert_cut(source, destination, work, start, duration):
    metadata = json.loads(subprocess.check_output([
        'ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_streams', '-of', 'json', str(source)
    ], text=True))['streams'][0]
    original_duration = float(metadata['duration'])
    if original_duration != 105:
        raise SystemExit(f'{source} must be the original 105-second export.')
    width, height = metadata['width'], metadata['height']
    work.mkdir(parents=True, exist_ok=True)
    tail = work / 'incognito.mp4'
    if sum(length for _, length in SHOTS) != duration:
        raise SystemExit('The shots must cover the entire epilogue.')
    inputs = []
    background = []
    fade = .55
    closing_fade = 1.2
    previous = 'shot0'
    for index, (filename, length) in enumerate(SHOTS):
        inputs.extend(['-threads', '2', '-i', ROOT / 'film/sources' / filename])
        shot_duration = length + (fade if index < len(SHOTS) - 1 else closing_fade)
        background.append(
            f'[{index}:v]fps=60,trim=duration={shot_duration},setpts=PTS-STARTPTS,'
            f'scale={width//2}:{height//2}:force_original_aspect_ratio=increase,crop={width//2}:{height//2},'
            f'setsar=1,format=yuv420p,eq=saturation=0.88:gamma=1.09,drawbox=c=black@0.27:t=fill,'
            f'vignette=angle=PI/6[shot{index}]'
        )
    offset = 0
    for index, (_, length) in enumerate(SHOTS[:-1], start=1):
        offset += length
        background.append(f'[{previous}][shot{index}]xfade=duration={fade}:offset={offset}[mix{index}]')
        previous = f'mix{index}'
    background.append(
        f'[{previous}]scale={width}:{height},format=yuv420p,fade=in:d=0.35,'
        + make_sequence(work, width, height, duration) + '[everyday]'
    )
    inputs.extend(['-threads', '2', '-ss', str(start), '-i', source])
    background.append(f'[{len(SHOTS)}:v]fps=60,setsar=1,format=yuv420p,setpts=PTS-STARTPTS[closing]')
    background.append(f'[everyday][closing]xfade=duration={closing_fade}:offset={duration},format=yuv420p[finale]')
    ffmpeg(
        *inputs, '-filter_complex_threads', 2, '-filter_complex', ';'.join(background),
        '-map', '[finale]', '-c:v', 'libx264', '-threads', 4, '-preset', 'veryfast',
        '-crf', 25, '-maxrate', '2900k', '-bufsize', '5800k',
        '-profile:v', 'main', '-level:v', '5.2', '-pix_fmt', 'yuv420p',
        '-video_track_timescale', 15360, tail,
    )
    key_times = subprocess.check_output([
        'ffprobe', '-v', 'error', '-select_streams', 'v:0', '-skip_frame', 'nokey',
        '-show_entries', 'frame=pts_time', '-of', 'json', str(source),
    ], text=True)
    key_seconds = [float(frame['pts_time']) for frame in json.loads(key_times)['frames']]
    key_frame = max(round(value * 60) for value in key_seconds if value < start)
    cut_frame = round(start * 60)
    bridge_frames = cut_frame - key_frame
    ffmpeg('-i', source, '-map', '0:v:0', '-an', '-c', 'copy', '-frames:v', key_frame, work / 'prefix.mp4')
    ffmpeg(
        '-ss', f'{key_frame / 60:.6f}', '-i', source, '-an', '-map', '0:v:0',
        '-frames:v', bridge_frames, '-c:v', 'libx264', '-threads', 4, '-preset', 'veryfast',
        '-crf', 24, '-profile:v', 'main', '-level:v', '5.2', '-video_track_timescale', 15360, work / 'bridge.mp4',
    )
    sequence = work / 'parts.ffconcat'
    sequence.write_text(
        f"ffconcat version 1.0\nfile 'prefix.mp4'\nduration {key_frame / 60:.6f}\n"
        f"file 'bridge.mp4'\nduration {bridge_frames / 60:.6f}\n"
        "file 'incognito.mp4'\n",
        encoding='utf-8',
    )
    total = original_duration + duration
    tempo = original_duration / total
    audio = f'[1:a]atempo={tempo:.10f},apad,atrim=end={total}[sound]'
    ffmpeg(
        '-f', 'concat', '-safe', 0, '-i', sequence, '-i', source,
        '-filter_complex', audio, '-map', '0:v:0', '-map', '[sound]',
        '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-t', original_duration + duration,
        '-video_track_timescale', 15360, '-movflags', '+faststart', destination,
    )


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source_directory', type=Path)
    parser.add_argument('output_directory', type=Path)
    args = parser.parse_args()
    os.chdir(ROOT)
    info = json.loads(Path('film/chapters.json').read_text(encoding='utf-8'))
    start = info['chapters'][-1]['end']
    duration = sum(length for _, length in SHOTS)
    work = Path('film/render/incognito/work')
    args.output_directory.mkdir(parents=True, exist_ok=True)
    for orientation, filename in [('landscape', 'latin-intro.mp4'), ('portrait', 'latin-intro-mobile.mp4')]:
        destination = args.output_directory / filename
        if destination.exists():
            raise SystemExit(f'Output already exists: {destination}')
        insert_cut(args.source_directory / filename, destination, work / orientation, start, duration)


if __name__ == '__main__':
    main()
