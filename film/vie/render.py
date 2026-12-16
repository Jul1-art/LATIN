"""Render individual, independently replaceable UHD 60p reels, then make the web edition."""

import argparse
import json
import os
import subprocess as sp
from time import perf_counter

from edit import FPS, HERE, LENGTH, SCENES, SOURCES, WORK, chapters
from graphics import Canvas
from PIL import Image
from review import frame
from scenes import poster

COLOR = ["-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709", "-color_range", "tv"]
FF = ["ffmpeg", "-y", "-hide_banner", "-loglevel", "error"]


def check(path, frames):
    data = json.loads(sp.check_output(["ffprobe", "-v", "error", "-show_streams", "-of", "json", path]))[
        "streams"
    ][0]
    if int(data["nb_frames"]) != frames or data["r_frame_rate"] != "60/1":
        raise ValueError(f"Unexpected frame count for {path}")


def render(directory, vertical, selection, cpu):
    a = Canvas(vertical, 2)
    w, h = a.size
    print(a.ctx.info["GL_RENDERER"], w, h, flush=True)
    codec = (
        ["-c:v", "libx264", "-preset", "veryfast", "-crf", "12"]
        if cpu
        else ["-c:v", "h264_nvenc", "-preset", "p4", "-rc", "constqp", "-qp", "12", "-bf", "3"]
    )
    for i, (start, key, _) in enumerate(SCENES):
        if selection and key not in selection:
            continue
        end = SCENES[i + 1][0] if i + 1 < len(SCENES) else LENGTH
        temp = directory / "rendering.mp4"
        output = directory / (key + ".mp4")
        tic = perf_counter()
        with sp.Popen(
            [
                *FF,
                "-f",
                "rawvideo",
                "-pix_fmt",
                "rgba",
                "-s",
                f"{w}x{h}",
                "-r",
                str(FPS),
                "-i",
                "-",
                "-an",
                "-vf",
                "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p",
                *COLOR,
                *codec,
                "-g",
                "120",
                "-video_track_timescale",
                "60000",
                temp,
            ],
            stdin=sp.PIPE,
        ) as encoder:
            for n in range(start * FPS, end * FPS):
                encoder.stdin.write(frame(a, n / FPS))
            encoder.stdin.close()
            if encoder.wait():
                raise RuntimeError(key)
        check(temp, (end - start) * FPS)
        temp.replace(output)
        print(
            f"{i + 1:2} {key:10} {perf_counter() - tic:.1f}s   {output.stat().st_size / 1e6:.2f} MB", flush=True
        )
    a.begin("poster")
    poster(a)
    cover = Image.frombytes("RGBA", a.size, a.end()).convert("RGB")
    cover.resize((w // 2, h // 2), Image.Resampling.LANCZOS).save(
        directory / "poster.webp", quality=89, method=6
    )


def encode(directory, cpu, rate):
    listing = directory / "shots.ffconcat"
    listing.write_text(
        "ffconcat version 1.0\n" + "".join(f"file {scene}.mp4\n" for _, scene, _ in SCENES), encoding="ascii"
    )
    output = directory / "silent.mp4"
    source = ["-f", "concat", "-safe", "1", "-i", listing]
    if not cpu:
        source = ["-hwaccel", "cuda", "-hwaccel_output_format", "cuda", *source]
    cuts = ",".join(str(t) for t, _, _ in SCENES)
    for step in [1, 2] if cpu else [0]:
        codec = (
            [
                "-c:v",
                "libx264",
                "-preset",
                "medium",
                "-pass",
                str(step),
                "-passlogfile",
                directory / "rate",
                "-x264-params",
                "aq-mode=3:aq-strength=0.85:rc-lookahead=70",
            ]
            if cpu
            else [
                "-c:v",
                "h264_nvenc",
                "-preset",
                "p7",
                "-rc",
                "vbr",
                "-multipass",
                "fullres",
                "-rc-lookahead",
                "32",
                "-spatial-aq",
                "1",
                "-aq-strength",
                "7",
                "-temporal-aq",
                "1",
                "-bf",
                "4",
                "-b_ref_mode",
                "middle",
                "-forced-idr",
                "1",
            ]
        )
        sp.run(
            [
                *FF,
                *source,
                "-an",
                *codec,
                *COLOR,
                "-b:v",
                rate,
                "-maxrate",
                "15500k",
                "-bufsize",
                "24000k",
                "-profile:v",
                "high",
                "-level",
                "5.2",
                "-g",
                "120",
                "-force_key_frames",
                cuts,
                "-r",
                str(FPS),
                "-video_track_timescale",
                "60000",
                "-f",
                "mp4",
                os.devnull if step == 1 else output,
            ],
            check=True,
        )
    check(output, LENGTH * FPS)
    print("Video:", output, output.stat().st_size, flush=True)


def mux(directory, stem):
    metadata = WORK / "index.ffmetadata"
    data = chapters()
    metadata.write_text(
        ";FFMETADATA1\ntitle="
        + data["title"]
        + "\n"
        + "".join(
            f"[CHAPTER]\nTIMEBASE=1/1000\nSTART={c['start'] * 1000}\nEND={c['end'] * 1000}\ntitle={c['latin']}\n"
            for c in data["chapters"]
        ),
        encoding="utf8",
    )
    output = WORK / (stem + ".mp4")
    sp.run(
        [
            *FF,
            "-i",
            directory / "silent.mp4",
            "-i",
            WORK / "score.wav",
            "-i",
            metadata,
            "-map",
            "0:v:0",
            "-map",
            "1:a:0",
            "-map_metadata",
            "2",
            "-map_chapters",
            "2",
            "-c:v",
            "copy",
            "-c:a",
            "aac",
            "-b:a",
            "224k",
            "-ar",
            "48000",
            "-movflags",
            "+faststart",
            output,
        ],
        check=True,
    )
    check(output, LENGTH * FPS)
    if output.stat().st_size >= 100_000_000:
        raise ValueError(f"Lower bitrate for {output}")
    (WORK / (stem + "-poster.webp")).write_bytes((directory / "poster.webp").read_bytes())
    (WORK / "chapters.json").write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf8")
    print("Film:", output, output.stat().st_size, flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("stage", choices=["render", "encode", "mux", "all", "prepare"])
    parser.add_argument("--format", choices=["both", "landscape", "portrait"], default="both")
    parser.add_argument("--only", nargs="+", choices=[s[1] for s in SCENES])
    parser.add_argument("--cpu", action="store_true", help="Use x264 for encoding instead of NVENC")
    parser.add_argument("--rate", default="5700k")
    args = parser.parse_args()
    if args.stage == "prepare":
        import sys

        sp.run([sys.executable, HERE.parent / "prepare_sources.py", *SOURCES.values()], check=True)
        sp.run([sys.executable, HERE / "samples.py"], check=True)
    else:
        for vertical in [False, True]:
            fmt = "portrait" if vertical else "landscape"
            if args.format not in ["both", fmt]:
                continue
            directory = WORK / fmt
            directory.mkdir(exist_ok=True)
            if args.stage in ["render", "all"]:
                render(directory, vertical, args.only, args.cpu)
            if args.stage in ["encode", "all"]:
                encode(directory, args.cpu, args.rate)
            if args.stage in ["mux", "all"]:
                mux(directory, "latin-intro" + ("-mobile" if vertical else ""))
