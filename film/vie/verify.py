"""Check the published files against the edit and decode them in full."""

import argparse
import hashlib
import json
import subprocess as sp

from edit import FPS, LENGTH, PUBLIC, QUOTES, WORK, chapters


def digest(file):
    with file.open("rb") as stream:
        return hashlib.file_digest(stream, "sha256").hexdigest()


def verify(published):
    media = PUBLIC / "assets" if published else WORK
    index = PUBLIC / "film" if published else WORK
    data = json.loads((index / "chapters.json").read_text(encoding="utf8"))
    assert data == chapters()
    for q in QUOTES:
        assert sum(all(c[k] == q[k] for k in ("latin", "translation", "author")) for c in data["chapters"]) == 1
    audio = []
    report = {}
    for mobile in (False, True):
        video = media / ("latin-intro-mobile.mp4" if mobile else "latin-intro.mp4")
        assert video.stat().st_size < 100_000_000
        poster = media / (video.stem + "-poster.webp")
        assert poster.stat().st_size > 0
        info = json.loads(
            sp.check_output(["ffprobe", "-v", "error", "-show_streams", "-show_chapters", "-of", "json", video])
        )
        v, a = info["streams"][:2]
        assert v["codec_name"] == "h264" and v["pix_fmt"] == "yuv420p" and v["color_space"] == "bt709"
        assert (v["width"], v["height"]) == ((2160, 3840) if mobile else (3840, 2160))
        assert int(v["nb_frames"]) == FPS * LENGTH and v["r_frame_rate"] == f"{FPS}/1"
        assert a["codec_name"] == "aac" and a["channels"] == 2 and int(a["sample_rate"]) == 48000
        assert float(v["duration"]) == float(a["duration"]) == data["duration"]
        for chapter, cut in zip(info["chapters"], data["chapters"], strict=True):
            assert float(chapter["start_time"]) == cut["start"] and float(chapter["end_time"]) == cut["end"]
            assert chapter["tags"]["title"] == cut["latin"]
        with video.open("rb") as f:
            head = f.read(1_000_000)
            assert 0 < head.index(b"moov") < head.index(b"mdat")
        audio.append(
            sp.check_output(
                ["ffmpeg", "-v", "error", "-i", video, "-map", "0:a", "-c", "copy", "-f", "hash", "-"]
            )
        )
        sp.run(
            ["ffmpeg", "-xerror", "-v", "error", "-i", video, "-map", "0:v", "-map", "0:a", "-f", "null", "-"],
            check=True,
        )
        report[video.name] = {
            "bytes": video.stat().st_size,
            "sha256": digest(video),
            "poster_sha256": digest(poster),
            "frames": int(v["nb_frames"]),
            "width": v["width"],
            "height": v["height"],
            "fps": FPS,
            "seconds": LENGTH,
            "chapters": len(info["chapters"]),
            "aac": audio[-1].decode().strip(),
        }
        print(video.name, "OK", flush=True)
    assert audio[0] == audio[1]
    (WORK / "verified.json").write_text(json.dumps(report, indent=2) + "\n", encoding="utf8")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--published", action="store_true")
    verify(parser.parse_args().published)
