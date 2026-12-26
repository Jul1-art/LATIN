"""Make the 1080p and 720p web editions from the published 4K masters."""

import argparse
import hashlib
import json
from pathlib import Path
import shutil
import struct
import subprocess as sp
from time import perf_counter

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
ASSETS = ROOT / "public" / "assets"
WORK = ROOT / "film" / "render" / "vie" / "web"
INDEX = ROOT / "public" / "film" / "chapters.json"
FPS = 30
COLOR = ["-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709", "-color_range", "tv"]


def probe(path):
    return json.loads(sp.check_output([
        "ffprobe", "-v", "error", "-show_streams", "-show_chapters", "-of", "json", str(path)
    ]))


def has_faststart(path):
    boxes = []
    with path.open("rb") as stream:
        length = path.stat().st_size
        while stream.tell() < length:
            offset = stream.tell()
            header = stream.read(8)
            if len(header) != 8:
                break
            size, kind = struct.unpack(">I4s", header)
            if size == 1:
                size = struct.unpack(">Q", stream.read(8))[0]
            if size == 0:
                size = length - offset
            if size < 8:
                return False
            boxes.append(kind)
            stream.seek(offset + size)
    return b"moov" in boxes and b"mdat" in boxes and boxes.index(b"moov") < boxes.index(b"mdat")


def editions(vertical):
    stem = "latin-intro" + ("-mobile" if vertical else "")
    return [
        (stem + "-web.mp4", (1080, 1920) if vertical else (1920, 1080), "22", "3000k", "6000k", 6),
        (stem + "-lite.mp4", (720, 1280) if vertical else (1280, 720), "24", "1400k", "2800k", 4),
    ]


def encode(vertical, data):
    source = ASSETS / ("latin-intro-mobile.mp4" if vertical else "latin-intro.mp4")
    variants = editions(vertical)
    hd, lite = (item[1] for item in variants)
    filters = (
        "[0:v:0]fps=30,split=2[hd-input][lite-input];"
        f"[hd-input]scale={hd[0]}:{hd[1]}:flags=lanczos,setsar=1[hd];"
        f"[lite-input]scale={lite[0]}:{lite[1]}:flags=lanczos,setsar=1[lite]"
    )
    command = [
        "ffmpeg", "-y", "-hide_banner", "-loglevel", "warning", "-stats", "-stats_period", "5",
        "-threads", "4", "-i", str(source),
        "-filter_complex_threads", "2", "-filter_complex", filters,
    ]
    cuts = ",".join(str(chapter["start"]) for chapter in data["chapters"])
    for label, (name, _, crf, rate, buffer, threads) in zip(("hd", "lite"), variants, strict=True):
        command.extend([
            "-map", f"[{label}]", "-map", "0:a:0", "-map_metadata", "0", "-map_chapters", "0",
            "-c:v", "libx264", "-preset", "fast", "-crf", crf,
            "-maxrate", rate, "-bufsize", buffer, "-threads:v", str(threads),
            "-profile:v", "high", "-level:v", "4.0", "-pix_fmt", "yuv420p", *COLOR,
            "-g", "60", "-force_key_frames", cuts, "-fps_mode", "cfr", "-video_track_timescale", "30000",
            "-c:a", "aac", "-b:a", "128k", "-ar", "48000", "-ac", "2",
            "-movflags", "+faststart", str(WORK / name),
        ])
    started = perf_counter()
    print(f"Encoding {source.name} into both web editions", flush=True)
    sp.run(command, check=True)
    print(f"Encoded {source.name} in {perf_counter() - started:.1f}s", flush=True)


def verify(path, dimensions, data):
    info = probe(path)
    video = next(stream for stream in info["streams"] if stream["codec_type"] == "video")
    audio = next(stream for stream in info["streams"] if stream["codec_type"] == "audio")
    expected = float(data["duration"])
    assert video["codec_name"] == "h264" and video["pix_fmt"] == "yuv420p"
    assert video["profile"] == "High" and video["level"] == 40
    assert (video["width"], video["height"]) == dimensions
    assert video["r_frame_rate"] == "30/1" and int(video["nb_frames"]) == round(expected * FPS)
    assert abs(float(video["duration"]) - expected) < .02
    assert audio["codec_name"] == "aac" and audio["channels"] == 2 and int(audio["sample_rate"]) == 48000
    assert abs(float(audio["duration"]) - expected) < .03
    assert abs(float(video["start_time"]) - float(audio["start_time"])) < .03
    assert has_faststart(path)
    for chapter, original in zip(info["chapters"], data["chapters"], strict=True):
        assert float(chapter["start_time"]) == original["start"]
        assert float(chapter["end_time"]) == original["end"]
        assert chapter["tags"]["title"] == original["latin"]
    keys = json.loads(sp.check_output([
        "ffprobe", "-v", "error", "-select_streams", "v:0", "-show_packets",
        "-show_entries", "packet=pts_time,flags", "-of", "json", str(path)
    ]))["packets"]
    times = [float(packet["pts_time"]) for packet in keys if "K" in packet["flags"]]
    assert max(end - start for start, end in zip(times, times[1:])) <= 2.001
    assert all(any(abs(start - chapter["start"]) < .02 for start in times) for chapter in data["chapters"])
    sp.run([
        "ffmpeg", "-xerror", "-v", "error", "-threads", "4", "-i", str(path),
        "-map", "0:v:0", "-map", "0:a:0", "-f", "null", "-",
    ], check=True)
    audio_hash = sp.check_output([
        "ffmpeg", "-v", "error", "-i", str(path), "-map", "0:a:0",
        "-c", "copy", "-f", "hash", "-",
    ]).decode().strip()
    with path.open("rb") as stream:
        digest = hashlib.file_digest(stream, "sha256").hexdigest()
    return {
        "bytes": path.stat().st_size, "width": dimensions[0], "height": dimensions[1],
        "fps": FPS, "seconds": expected, "chapters": len(info["chapters"]),
        "video_bitrate": int(video["bit_rate"]), "audio_bitrate": int(audio["bit_rate"]),
        "faststart": True, "decoded": True, "sha256": digest, "aac": audio_hash,
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--format", choices=["both", "landscape", "portrait"], default="both")
    parser.add_argument("--verify-only", action="store_true", help="Check the published web editions without encoding")
    args = parser.parse_args()
    for command in ("ffmpeg", "ffprobe"):
        if not shutil.which(command):
            parser.error(f"{command} must be available on PATH")
    data = json.loads(INDEX.read_text(encoding="utf8"))
    WORK.mkdir(parents=True, exist_ok=True)
    report = {}
    for vertical in (False, True):
        if args.format not in ("both", "portrait" if vertical else "landscape"):
            continue
        if not args.verify_only:
            encode(vertical, data)
        for name, dimensions, *_ in editions(vertical):
            path = (ASSETS if args.verify_only else WORK) / name
            report[name] = verify(path, dimensions, data)
            print(f"Verified {name}  {report[name]['bytes'] / 1e6:.2f} MB", flush=True)
    assert len({item["aac"] for item in report.values()}) == 1, "Web editions must share identical audio"
    if not args.verify_only:
        for name in report:
            shutil.copyfile(WORK / name, ASSETS / name)
    (WORK / "verified.json").write_text(json.dumps(report, indent=2) + "\n", encoding="utf8")
    print("Published web editions verified", flush=True)


if __name__ == "__main__":
    main()
