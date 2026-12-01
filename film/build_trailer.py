"""Render the short LATIN trailer from three clips and their readings."""

import argparse
from concurrent.futures import ThreadPoolExecutor
from dataclasses import dataclass
import json
import os
from pathlib import Path
import shutil
import subprocess

from PIL import Image, ImageDraw, ImageFont


ROOT = Path(__file__).resolve().parent.parent
FPS = 30
FRAME_SIZES = {'landscape': (2560, 1440), 'portrait': (1440, 2560)}
GOLD = '#f2ce83'
CREAM = '#fff8e9'
QUIET = '#e1ded3'


@dataclass
class Shot:
    media: dict
    seconds: float
    latin: str = ''
    translation: str = ''
    detail: str = ''
    title: bool = False
    end: bool = False


def ffmpeg(*args):
    subprocess.run(['ffmpeg', '-hide_banner', '-v', 'error', '-y', *map(str, args)], check=True)


def get_fonts():
    if os.name == 'nt':
        directory = Path(os.environ['WINDIR']) / 'Fonts'
        return directory / 'georgia.ttf', directory / 'arial.ttf'
    return tuple(
        Path(subprocess.check_output(['fc-match', '-f', '%{file}', family], text=True))
        for family in ('Liberation Serif', 'Liberation Sans')
    )


def wrapped(text, font, limit):
    if not text:
        return []
    lines, line = [], ''
    for word in text.split():
        candidate = f'{line} {word}'.strip()
        if line and font.getlength(candidate) > limit:
            lines.append(line)
            line = word
        else:
            line = candidate
    return [*lines, line]


def shade_file(work, width, height):
    shade = Image.new('RGBA', (1, height))
    shade.putdata([
        (8, 13, 15, round(203 * max(0, min(1, (row / height - .35) / .6)) ** 1.3))
        for row in range(height)
    ])
    shade.resize((width, height)).save(work / 'shade.png')
    return work / 'shade.png'


def artwork(shot, target, width, height, font_paths):
    if not shot.latin:
        return
    portrait = height > width
    unit = width / (720 if portrait else 1280)
    serif, sans = font_paths
    image = Image.new('RGBA', (width, height))
    draw = ImageDraw.Draw(image)
    margin = round(width * (.085 if portrait else .078))
    available = width - 2 * margin if portrait else width * .82
    quote_size = (95 if portrait else 142) if shot.title else (78 if portrait else 104)
    quote_font = ImageFont.truetype(serif, round(unit * quote_size))
    translation_font = ImageFont.truetype(sans, round(unit * (28 if portrait else 31)))
    author_font = ImageFont.truetype(sans, round(unit * (21 if portrait else 22)))
    blocks = [
        (wrapped(shot.latin, quote_font, available), quote_font, GOLD if not shot.title else CREAM, 1.06),
        (wrapped(shot.translation, translation_font, available), translation_font, CREAM, 1.23),
        (wrapped(shot.detail, author_font, available), author_font, QUIET, 1.22),
    ]
    blocks = [block for block in blocks if block[0]]
    spacing = round(15 * unit)
    block_height = sum(len(lines) * round(font.size * leading) for lines, font, _, leading in blocks)
    block_height += spacing * (len(blocks) - 1)
    bottom = height * (.85 if shot.title else (.82 if portrait else .84))
    cursor = round(bottom - block_height)
    if not shot.title:
        draw.rounded_rectangle((margin, cursor - round(24 * unit), margin + round(44 * unit),
                                cursor - round(21 * unit)), radius=2, fill=GOLD)
    for lines, font, color, leading in blocks:
        for line in lines:
            x = (width - font.getlength(line)) / 2 if shot.title else margin
            draw.text((x, cursor), line, font=font, fill=color, anchor='lt',
                      stroke_width=max(1, round(unit)), stroke_fill='#121513')
            cursor += round(font.size * leading)
        cursor += spacing
    image.save(target)


def picture_filter(shot, width, height):
    media = shot.media
    portrait = height > width
    region = media.get('portrait_crop_source', media.get('crop_source')) if portrait else media.get('crop_source')
    crop = f'crop={region[2]}:{region[3]}:{region[0]}:{region[1]},' if region else ''
    if media.get('framing') == 'fit':
        inner_width = round(width * .92 / 2) * 2 if shot.title else width
        inner_height = round(height * .67 / 2) * 2 if shot.title else height
        alignment = .20 if shot.title else .31
        framing = (f'scale={inner_width}:{inner_height}:force_original_aspect_ratio=decrease:force_divisible_by=2,'
                   f'pad={width}:{height}:(ow-iw)/2:(oh-ih)*{alignment}:black')
    else:
        framing = (f'scale={width}:{height}:force_original_aspect_ratio=increase:force_divisible_by=2,'
                   f'crop={width}:{height}:(iw-ow)/2:(ih-oh)*0.43')
    if media.get('type') == 'image':
        camera = (
            f',zoompan=z=\'1+{media.get("zoom", .065)}*on/{round(shot.seconds * FPS)}\':'
            f'x=\'iw/2-iw/zoom/2\':y=\'ih/2-ih/zoom/2\':d={round(shot.seconds * FPS)}:s={width}x{height}:fps={FPS}'
        )
        return crop + framing + camera
    return f'{crop}setpts=(PTS-STARTPTS)/{media.get("speed", 1)},{framing},fps={FPS}'


def encode_shot(shot, index, work, size, shade, font_paths):
    width, height = size
    target = work / f'shot-{index:02}.mp4'
    title = target.with_suffix('.png')
    artwork(shot, title, width, height, font_paths)
    media = shot.media
    source = ROOT / media['path']
    inputs = ['-threads', '2']
    if media.get('start'):
        inputs.extend(['-ss', media['start']])
    inputs.extend(['-i', source])
    saturation = media.get('saturation', .95)
    filters = [
        f'[0:v]{picture_filter(shot, width, height)},setsar=1,format=yuv420p,'
        f'eq=saturation={saturation}:contrast=1.04:gamma=1.04,'
        f'tpad=stop_mode=clone:stop_duration=1,trim=duration={shot.seconds}[picture]'
    ]
    active = 'picture'
    if shot.latin:
        with Image.open(shade) as backdrop, Image.open(title) as lettering:
            Image.alpha_composite(backdrop, lettering).save(title)
        inputs.extend(['-i', title])
        filters.append('[picture][1:v]overlay[captioned]')
        active = 'captioned'
    motion = f',fade=t=out:st={shot.seconds - .32}:d=0.32' if shot.end else ''
    filters.append(f'[{active}]format=yuv420p{motion}[output]')
    ffmpeg(
        *inputs, '-filter_complex_threads', 2, '-filter_complex', ';'.join(filters),
        '-map', '[output]', '-an', '-frames:v', round(shot.seconds * FPS),
        '-c:v', 'libx264', '-threads', 3, '-preset', 'veryfast', '-crf', 22,
        '-maxrate', '7000k', '-bufsize', '12000k',
        '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', target,
    )
    return target


def timeline(recipe):
    clips = {Path(clip['path']).name: clip for clip in recipe['clips']}
    titles = {title['text']: title for title in recipe['titles'] if title['kind'] == 'quote'}
    selection = [
        ('flower.mp4', 'Carpe diem.', .2, 1),
        ('rolling-dice-pexels.mp4', 'Alea jacta est.', .5, 1),
        ('eso-yepun-4k.mp4', 'Ad astra per ardua.', 3, 1),
    ]
    return [
        Shot({**clips[filename], 'start': start, 'speed': speed}, 4, quote, titles[quote]['translation'],
             end=index == len(selection) - 1)
        for index, (filename, quote, start, speed) in enumerate(selection)
    ]


def render(shots, output, score, voice, orientation, workers, picture_mode):
    suffix = '-mobile' if orientation == 'portrait' else ''
    target = output / f'latin-intro{suffix}.mp4'
    size = FRAME_SIZES[orientation]
    work = output / orientation
    work.mkdir(parents=True, exist_ok=True)
    parts = work / 'parts.ffconcat'
    if picture_mode != 'mix':
        fonts = get_fonts()
        shade = shade_file(work, *size)
        with ThreadPoolExecutor(max_workers=workers) as pool:
            tasks = [pool.submit(encode_shot, shot, index, work, size, shade, fonts)
                     for index, shot in enumerate(shots)]
            segments = [task.result() for task in tasks]
        parts.write_text('ffconcat version 1.0\n' + ''.join(f"file '{segment.name}'\n" for segment in segments),
                         encoding='utf-8')
        poster = output / f'latin-intro{suffix}-poster.webp'
        ffmpeg('-ss', 1.15, '-i', segments[0], '-vf', f'scale={size[0]//2}:-2', '-frames:v', 1,
               '-c:v', 'libwebp', '-quality', 90, poster)
        print(f'{orientation}: picture ready', flush=True)
    if picture_mode != 'picture':
        duration = sum(shot.seconds for shot in shots)
        mix = (
            '[1:a]volume=0.65[bed];[2:a]pan=stereo|c0=c0|c1=c0[voice];'
            '[bed][voice]amix=inputs=2:duration=first:normalize=0,'
            f'alimiter=limit=0.88:level=0:latency=1,apad,atrim=end={duration}[audio]'
        )
        ffmpeg('-f', 'concat', '-safe', 0, '-i', parts, '-i', score, '-i', voice,
               '-filter_complex', mix, '-map', '0:v:0', '-map', '[audio]',
               '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', target)
        print(f'{orientation}: {target.name}', flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('output', type=Path)
    parser.add_argument('--score', type=Path, default=Path('film/render/quotes-trailer/score.wav'))
    parser.add_argument('--voice', type=Path, default=Path('film/render/quotes-trailer/voice.wav'))
    parser.add_argument('--orientation', choices=('landscape', 'portrait', 'both'), default='both')
    parser.add_argument('--workers', type=int, default=2)
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument('--pictures-only', action='store_const', const='picture', dest='picture_mode')
    mode.add_argument('--mix-only', action='store_const', const='mix', dest='picture_mode')
    args = parser.parse_args()
    os.chdir(ROOT)
    recipe = json.loads(Path('film/edit.json').read_text(encoding='utf-8'))
    shots = timeline(recipe)
    if args.picture_mode != 'picture' and not (args.score.is_file() and args.voice.is_file()):
        raise SystemExit('Render the music and the narration before mixing the trailer.')
    if not shutil.which('ffmpeg'):
        raise SystemExit('FFmpeg is required.')
    missing = sorted({shot.media['path'] for shot in shots if not Path(shot.media['path']).is_file()})
    if missing and args.picture_mode != 'mix':
        raise SystemExit('Missing picture sources: ' + ', '.join(missing))
    for orientation in FRAME_SIZES:
        if args.orientation in (orientation, 'both'):
            render(shots, args.output, args.score, args.voice, orientation, args.workers, args.picture_mode)


if __name__ == '__main__':
    main()
