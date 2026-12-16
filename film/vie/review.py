"""Make side-by-side proofs of selected frames at the final aspect ratio."""

import argparse

import scenes
from edit import LENGTH, QUOTES, SCENES, WORK
from graphics import Canvas
from PIL import Image


def frame(a, time):
    i = max(i for i, (t, _, _) in enumerate(SCENES) if t <= time)
    start, name, q = SCENES[i]
    end = SCENES[i + 1][0] if i + 1 < len(SCENES) else LENGTH
    a.begin(name)
    getattr(scenes, name)(a, time - start, end - start, QUOTES[q] if isinstance(q, int) else None)
    return a.end()


def sheet(times, vertical, scale, cols, path):
    canvas = Canvas(vertical, scale)
    w, h = canvas.size
    gutter = 4
    n = (len(times) + cols - 1) // cols
    page = Image.new("RGB", ((w + gutter) * cols, (h + gutter) * n), "#636363")
    for i, t in enumerate(times):
        img = Image.frombytes("RGBA", (w, h), frame(canvas, t))
        page.paste(img, (i % cols * (w + gutter), i // cols * (h + gutter)))
    page.save(WORK / path, quality=95, subsampling=0)


if __name__ == "__main__":
    p = argparse.ArgumentParser()
    p.add_argument("times", nargs="+", type=float)
    p.add_argument("--portrait", action="store_true")
    p.add_argument("--cols", type=int, default=2)
    p.add_argument("--scale", type=float, default=1 / 3)
    p.add_argument("--name", default="proof.jpg")
    args = p.parse_args()
    sheet(args.times, args.portrait, args.scale, args.cols, args.name)
