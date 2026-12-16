"""A two-dimensional compositor for the print, camera and type animation in Pour la vie.

Coordinates are in 1080p design pixels (x rightwards, y downwards). Work at full
output resolution. Shape the text once, then only move masks on the GPU.
"""

import re
from functools import lru_cache
from io import BytesIO
from math import cos, hypot, radians, sin

import cv2
import moderngl as gl
import resvg_py
import uharfbuzz as hb
from edit import HERE, PUBLIC, ROOT, RUSHES, SOURCES
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.ttLib import TTFont
from PIL import Image, ImageEnhance, ImageFilter, ImageOps

INK = "191915"
BLACK = "090b0e"
PAPER = "f8f6ef"
RED = "e83b22"
VERM = "ff563a"
DARKRED = "c8311c"
WHITE = "ffffff"


def sat(x):
    return min(1.0, max(0.0, x))


def lin(t, start, duration):
    return sat((t - start) / duration)


def smooth(t, start=0, duration=1):
    x = lin(t, start, duration)
    return x * x * (3 - 2 * x)


def out(t, start=0, duration=1):
    return 1 - (1 - lin(t, start, duration)) ** 4


def mix(a, b, k):
    return a + (b - a) * k


@lru_cache(None)
def rgb(code):
    return tuple(i / 255 for i in bytes.fromhex(code))


def svg(width, height, body, scale=2):
    doc = f'<svg xmlns="http://www.w3.org/2000/svg" width="{round(width * scale)}" height="{round(height * scale)}" viewBox="0 0 {width} {height}">{body}</svg>'
    return Image.open(BytesIO(resvg_py.svg_to_bytes(svg_string=doc, skip_system_fonts=True))).convert("RGBA")


FONTS = {
    "r": "InstrumentSerif-Regular",
    "i": "InstrumentSerif-Italic",
    "s": "InstrumentSans-Regular",
    "b": "InstrumentSans-Bold",
    "hand": "NothingYouCouldDo-Regular",
}


@lru_cache(None)
def face(font):
    ft = TTFont(PUBLIC / "fonts" / (FONTS[font] + ".woff2"))
    buffer = BytesIO()
    ft.flavor = None
    ft.save(buffer)
    return hb.Font(hb.Face(buffer.getvalue())), ft.getGlyphSet(), ft.getGlyphOrder()


@lru_cache(None)
def glyph(font, i):
    _, gs, names = face(font)
    pen = SVGPathPen(gs)
    gs[names[i]].draw(pen)
    return pen.getCommands()


@lru_cache(None)
def shape(text, font, spacing):
    f, _, _ = face(font)
    em = f.face.upem
    buf = hb.Buffer()
    buf.add_str(text)
    buf.guess_segment_properties()
    hb.shape(f, buf)
    paths = []
    x = 0
    for info, p in zip(buf.glyph_infos, buf.glyph_positions):
        if not info.codepoint:
            raise ValueError(f"Missing glyph in {text} ({font})")
        paths.append(
            f'<path d="{glyph(font, info.codepoint)}" transform="translate({x + p.x_offset} {p.y_offset})"/>'
        )
        x += p.x_advance + spacing * em
    return x / em - spacing, em, "".join(paths)


def measure(text, font="r", spacing=0):
    return shape(text, font, spacing)[0]


def lettering(text, font, spacing, res):
    advance, em, paths = shape(text, font, spacing)
    # Include negative italic bearings and all marks. Trim transparent space
    # after rasterisation, recording the exact baseline and left bearing.
    alpha = svg(
        advance + 0.7, 2, f'<g transform="translate(.35 1.3) scale({1 / em} {-1 / em})">{paths}</g>', res
    ).getchannel("A")
    box = alpha.getbbox()
    x = (box[0] + box[2]) / (2 * res) - 0.35
    y = (box[1] + box[3]) / (2 * res) - 1.3
    return alpha.crop(box), x, y, advance


def portrait():
    """Re-use the site's own traced marble silhouette and two headset layers."""
    source = (ROOT / "src/components/Portrait.tsx").read_text(encoding="utf8")
    path = re.search(r"const marble = \x60([^\x60]+)", source)[1]
    cable = re.search(r"const cable = '([^']+)", source)[1]
    assets = PUBLIC / "assets"
    marble = Image.open(assets / "roman-portrait.webp").convert("L")
    marble = ImageEnhance.Contrast(marble).enhance(1.24)
    marble = ImageOps.colorize(marble, "#151514", "#fffdf7").convert("RGBA")
    marble = marble.resize((2244, 2804), Image.Resampling.LANCZOS)
    marble.putalpha(svg(1122, 1402, f'<path d="{path}"/>').getchannel("A"))
    model = Image.new("RGBA", (2600, 2804))
    phones = Image.open(assets / "headphones.webp").convert("RGBA")
    model.alpha_composite(phones, (382, 292))
    shadow = (
        svg(
            1122,
            1402,
            '<ellipse cx="781" cy="657" rx="114" ry="153"/><path d="M516 243Q722 270 753 579L860 532Q767 290 516 243Z"/>',
        )
        .getchannel("A")
        .filter(ImageFilter.GaussianBlur(29))
    )
    shadowed = Image.composite(
        Image.new("RGBA", marble.size, (24, 10, 3, 255)), marble, shadow.point(lambda p: p * 0.63)
    )
    shadowed.putalpha(marble.getchannel("A"))
    model.alpha_composite(shadowed)
    top = Image.new("RGBA", model.size)
    top.alpha_composite(phones, (382, 292))
    top = Image.composite(
        top,
        Image.new("RGBA", model.size),
        svg(1300, 1402, '<path d="M200 140H1030V890H565V368L459 318H200Z"/>').getchannel("A"),
    )
    model.alpha_composite(top)
    model.alpha_composite(
        svg(
            1300,
            1402,
            f'<path stroke="#9d2512" stroke-width="12" fill="none" d="{cable}"/><path stroke="#f13a20" stroke-width="8" fill="none" d="{cable}"/>',
        )
    )
    return model


def image_source(key):
    if key == "portrait":
        return portrait()
    if key == "maze":
        return Image.open(
            BytesIO(resvg_py.svg_to_bytes(svg_path=str(RUSHES / SOURCES[key]), width=3170))
        ).convert("RGBA")
    im = Image.open(RUSHES / SOURCES[key]).convert("RGB")
    if key == "earth":
        im = im.crop((1300, 1529, 3022, 3251))
    if key == "rome":
        im = im.crop((65, 67, 3330, 2310))
    return im


class Video:
    """Stream the two neighbouring source frames used for the shutter blend."""

    def __init__(self, ctx, key):
        self.v = cv2.VideoCapture(str(RUSHES / SOURCES[key]))
        if not self.v.isOpened():
            raise OSError(SOURCES[key])
        self.fps = self.v.get(cv2.CAP_PROP_FPS)
        self.frames = int(self.v.get(cv2.CAP_PROP_FRAME_COUNT))
        self.size = tuple(int(self.v.get(i)) for i in (3, 4))
        self.pair = [ctx.texture(self.size, 3) for _ in range(2)]
        for tex in self.pair:
            tex.swizzle = "BGR1"
            tex.repeat_x = tex.repeat_y = False
        self.last = -1

    def sample(self, seconds):
        p = min(max(seconds * self.fps, 0), self.frames - 1.001)
        i = int(p)
        if i + 1 < self.last or i > self.last + 18:
            self.v.set(cv2.CAP_PROP_POS_FRAMES, i)
            self.last = i - 1
        while self.last < i + 1:
            ok, a = self.v.read()
            if not ok:
                raise ValueError(f"Cannot decode frame {self.last + 1} ({self.frames})")
            self.last += 1
            if self.last >= i:
                self.pair[self.last % 2].write(a)
        return self.pair[i % 2], self.pair[(i + 1) % 2], p - i

    def close(self):
        self.v.release()
        for tex in self.pair:
            tex.release()


class Canvas:
    def __init__(self, vertical=False, scale=2):
        self.v = vertical
        self.w, self.h = (1080, 1920) if vertical else (1920, 1080)
        self.cx, self.cy = self.w * 0.5, self.h * 0.5
        self.size = round(self.w * scale), round(self.h * scale)
        self.ctx = ctx = gl.create_standalone_context(require=330)
        self.textures = {}
        self.labels = {}
        self.movies = {}
        self.p = ctx.program(
            vertex_shader=(HERE / "layer.vert").read_text(), fragment_shader=(HERE / "layer.frag").read_text()
        )
        self.final = ctx.program(
            vertex_shader="""#version 330
            out vec2 uv;
            void main(){uv=vec2(gl_VertexID&1,gl_VertexID>>1);gl_Position=vec4(uv*2.-1.,0.,1.);}""",
            fragment_shader=(HERE / "finish.frag").read_text(),
        )
        self.quad = ctx.vertex_array(self.p, [])
        self.screen = ctx.vertex_array(self.final, [])
        self.p["screen"].value = (self.w, self.h)
        self.p["img"].value = 0
        self.p["nextImg"].value = 1
        self.final["size"].value = self.size
        self.final["frame"].value = 0
        self.buffer = ctx.texture(self.size, 4)
        self.buffer.repeat_x = self.buffer.repeat_y = False
        self.fbo = ctx.framebuffer([self.buffer])
        self.target = ctx.simple_framebuffer(self.size, components=4)
        self.ctx.blend_func = gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA
        self.current = None

    def begin(self, key):
        if self.current != key:
            for v in self.movies.values():
                v.close()
            for a in self.textures.values():
                a.release()
            for a, *_ in self.labels.values():
                a.release()
            self.textures.clear()
            self.labels.clear()
            self.movies.clear()
            self.current = key
        self.fbo.use()
        self.ctx.enable(gl.BLEND)
        self.focus = 0
        self.centre = (0.5, 0.5)
        self.fade = 1
        self.grain = 0.024
        self.clear(BLACK)

    def clear(self, c):
        self.fbo.clear(*rgb(c), 1)

    def end(self):
        self.ctx.disable(gl.BLEND)
        self.target.use()
        self.buffer.use(0)
        for k in ("grain", "fade", "focus", "centre"):
            self.final[k].value = getattr(self, k)
        self.screen.render(gl.TRIANGLE_STRIP, vertices=4)
        return self.target.read(components=4, alignment=1)

    def texture(self, im):
        a = self.ctx.texture(im.size, len(im.getbands()), im.tobytes())
        a.repeat_x = a.repeat_y = False
        a.build_mipmaps()
        return a

    def layer(
        self,
        x,
        y,
        w,
        h,
        c=WHITE,
        alpha=1,
        rot=0,
        tex=None,
        mode=0,
        aperture=(0, 0, 0, 1),
        bounds=(0, 0, 1920, 1920),
        ramp=(0, 0, 0, 1),
        wipe=(0, 0.01, 1),
        skew=0,
        grade=(1, 1, 1, 0),
        tones="000000",
        arc=(0, 0, 0, 0),
    ):
        if alpha <= 0 or w <= 0 or h <= 0:
            return
        blend = 0
        if isinstance(tex, tuple):
            tex, other, blend = tex
            other.use(1)
        if tex is not None:
            tex.use(0)
        p = self.p
        p["centre"].value = x, y
        p["dims"].value = w, h
        p["rot"].value = radians(rot)
        p["color"].value = (*rgb(c), sat(alpha))
        p["mode"].value = mode
        p["grade"].value = grade
        p["aperture"].value = aperture
        p["bounds"].value = bounds
        p["ramp"].value = ramp
        p["wipe"].value = wipe
        p["skew"].value = skew
        p["tones"].value = rgb(tones)
        p["arc"].value = arc
        p["texMix"].value = blend
        self.quad.render(gl.TRIANGLE_STRIP, vertices=4)

    def fill(self, c, alpha=1, **kw):
        self.layer(self.cx, self.cy, self.w, self.h, c, alpha, **kw)

    def circle(self, x, y, r, c, alpha=1, line=0, start=0, sweep=360, soft=False, **kw):
        if r <= 0 or sweep <= 0:
            return
        self.layer(
            x,
            y,
            2 * r + 4,
            2 * r + 4,
            c,
            alpha,
            mode=5 if soft else (4 if sweep < 360 else 3),
            arc=(r, max(0, r - line) if line else 0, radians(start), radians(sweep)),
            **kw,
        )

    def line(self, x0, y0, x1, y1, width, c, alpha=1, **kw):
        from math import atan2, degrees

        self.layer(
            (x0 + x1) / 2,
            (y0 + y1) / 2,
            hypot(x1 - x0, y1 - y0),
            width,
            c,
            alpha,
            degrees(atan2(y1 - y0, x1 - x0)),
            **kw,
        )

    def picture(self, key, x, y, w, at=None, anchor=(0.5, 0.5), rot=0, track=0, **kw):
        if at is None:
            if key not in self.textures:
                self.textures[key] = self.texture(image_source(key))
            tex = self.textures[key]
            sw, sh = tex.size
        else:
            slot = (key, track)
            if slot not in self.movies:
                self.movies[slot] = Video(self.ctx, key)
            movie = self.movies[slot]
            tex = movie.sample(at)
            sw, sh = movie.size
        h = w * sh / sw
        u, v = (0.5 - anchor[0]) * w, (0.5 - anchor[1]) * h
        a = radians(rot)
        self.layer(
            x + cos(a) * u - sin(a) * v, y + sin(a) * u + cos(a) * v, w, h, tex=tex, mode=1, rot=rot, **kw
        )

    def text(self, text, x, y, size, font="r", c=PAPER, align="center", alpha=1, spacing=0, rot=0, **kw):
        if alpha <= 0 or not text or size <= 0:
            return
        key = text, font, spacing
        if key not in self.labels:
            res = min(1200, max(144, round(size * 2.15)), int(7480 / (measure(text, font, spacing) + 0.7)))
            im, dx, dy, advance = lettering(text, font, spacing, res)
            self.labels[key] = self.texture(im), dx, dy, advance, res
        tex, dx, dy, advance, res = self.labels[key]
        u = (dx - {"center": 0.5, "left": 0, "right": 1}[align] * advance) * size
        v = dy * size
        a = radians(rot)
        self.layer(
            x + cos(a) * u - sin(a) * v,
            y + sin(a) * u + cos(a) * v,
            tex.width * size / res,
            tex.height * size / res,
            c,
            alpha,
            rot,
            tex=tex,
            mode=2,
            **kw,
        )

    def knockout(self, text, x, y, size, c, style="i", spacing=-0.026):
        key = (text, style, spacing)
        if key not in self.labels:
            im, dx, dy, advance = lettering(text, style, spacing, 1140)
            self.labels[key] = self.texture(im), dx, dy, advance, 1140
        tex, dx, dy, advance, res = self.labels[key]
        self.p["windowRect"].value = (
            x + (dx - advance / 2) * size,
            y + dy * size,
            tex.width * size / res,
            tex.height * size / res,
        )
        self.fill(c, tex=tex, mode=6)

    def seal(self, x, y, r, angle, c, alpha=1):
        for j in range(6):
            self.layer(x, y, r * 0.17, r * 2, c, alpha, rot=angle + 30 * j)

    def mark(self, x, y, w, c, k, rot=0):
        if k <= 0:
            return
        if "mark" not in self.textures:
            a = svg(
                495,
                47,
                '<path d="M6 40C119 12 300 1 483 12C433 9 283 13 207 29" fill="none" stroke="black" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>',
                4,
            )
            self.textures["mark"] = self.texture(a.getchannel("A"))
        self.layer(x, y, w, w * 47 / 495, c, rot=rot, tex=self.textures["mark"], mode=2, wipe=(0, 0.01, k))
