"""Pour la vie — animation, typography and camera blocking, in seconds from each cut."""

from bisect import bisect_right
from math import cos, pi, radians, sin

from graphics import (
    BLACK,
    DARKRED,
    INK,
    PAPER,
    RED,
    VERM,
    lin,
    measure,
    mix,
    out,
    smooth,
)


def title(
    a,
    s,
    x,
    y,
    size,
    t,
    delay,
    style="r",
    color=PAPER,
    align="center",
    speed=0.72,
    spacing=-0.026,
    alpha=1,
    angle=0,
):
    # Lift the line through a fixed mask. Include descenders in the open area.
    k = out(t, delay, speed)
    if k <= 0:
        return
    a.text(
        s,
        x,
        y + size * 1.12 * (1 - k),
        size,
        style,
        color,
        align,
        alpha=alpha * min(1, 2 * k),
        spacing=spacing,
        rot=angle * (1 - k),
        bounds=(0, 0, a.w, y + size * 0.28),
    )


def reveal(
    a, s, x, y, size, t, delay, style="r", color=PAPER, align="center", duration=0.75, spacing=-0.026, alpha=1
):
    k = lin(t, delay, duration)
    if k <= 0:
        return
    a.text(
        s,
        x,
        y,
        size,
        style,
        color,
        align,
        spacing=spacing,
        alpha=alpha,
        wipe=(0, 0.22, 1.42 * k - 0.31),
        skew=0.12 if k < 1 else 0,
    )


def caption(a, q, t, x, y, delay=1.45, align="center", light=True, wrap=None, width=None, alpha=1):
    width = width or (910 if a.v else 1510)
    lines = wrap if wrap else [q["translation"]]
    author = q["author"]
    size = min(52 if a.v else 48, width / max(measure(line, "b", -0.018) for line in lines))
    c = PAPER if light else INK
    for i, line in enumerate(lines):
        k = out(t, delay + i * 0.12, 0.6)
        a.text(line, x, y + i * size * 1.13 + 23 * (1 - k), size, "b", c, align, k * alpha, spacing=-0.018)
    j = out(t, delay + 0.33, 0.66)
    a.text(
        author,
        x,
        y + size * 1.13 * (len(lines) - 1) + (72 if a.v else 62) + 17 * (1 - j),
        min(38 if a.v else 34, width / measure(author, "s")),
        "s",
        c if light else DARKRED,
        align,
        j * alpha * 0.94,
    )


def radial_cut(a, t, end, x, y, c=RED, length=0.42):
    k = lin(t, end - length, length) ** 2.6
    if k > 0:
        a.circle(x, y, 2420 * k, c)


def rings(a, x, y, r, t, color=PAPER, alpha=1):
    a.circle(x, y, r, color, alpha, line=2, start=-80 + 15 * t, sweep=359.9 * out(t, 0, 1.6))
    for i in (0, 180):
        theta = radians(15 * t - 80 + i)
        a.seal(x + r * cos(theta), y + r * sin(theta), 22 * out(t, 0.38, 0.6), 35 * t, color, alpha)


def question(a, t, d, q):
    v = a.v
    a.clear(PAPER)
    x, y = (555, 1420) if v else (1400, 590)
    z = out(t, 0.72, 1.2)
    # Start in the marble eye. Reframe on the downbeat, revealing the headphones.
    scale = mix(5.7 if not v else 6.1, 1.03 if v else 1.1, z) - 0.035 * t / 6
    ax, ay = mix(a.cx, x, z), mix(a.cy, y, z)
    a.circle(x, y + 65, (467 if v else 469) * out(t, 0.86, 0.88), RED)
    a.picture(
        "portrait", ax, ay, 1300 * scale, anchor=(mix(0.379, 0.456, z), mix(0.42, 0.443, z)), rot=-6 * (1 - z)
    )
    a.focus = 0.08 * sin(pi * lin(t, 0.69, 0.56)) ** 2
    a.fill(INK, (1 - out(t, 0, 0.68)) * 0.64)
    x = 540 if v else 143
    align = "center" if v else "left"
    title(
        a,
        "Le latin,",
        x,
        338 if v else 395,
        275 if v else 311,
        t,
        1.03,
        "r",
        INK,
        align,
        spacing=-0.042,
        angle=3,
    )
    title(a, "une langue", x, 555 if v else 605, 222 if v else 210, t, 1.61, "r", INK, align, spacing=-0.039)
    title(
        a,
        "morte ?",
        x,
        783 if v else 852,
        260 if v else 270,
        t,
        2.36,
        "i",
        DARKRED,
        align,
        spacing=-0.036,
        angle=-3,
    )
    # Hand-drawn strike through the word, leaving the question mark.
    k = out(t, 4.42, 0.46)
    a.mark(446 if v else 383, 708 if v else 769, 571 if v else 548, INK, k, -5)
    for i in range(3):
        kk = out(t, 3.18 + 0.08 * i, 0.35)
        sx, sy = (924, 1285) if v else (1779, 443)
        a.line(sx, sy + 55 * i, sx + kk * (96 - 12 * abs(i - 1)), sy + 55 * i + kk * (i - 1) * 42, 9, INK, kk)
    radial_cut(a, t, d, 534 if v else 530, 715 if v else 736)


def rome(a, t, d, q):
    a.clear(RED)
    v = a.v
    x, y = (540, 790) if v else (960, 456)
    e = out(t, 0.04, 1.45)
    a.picture(
        "rome",
        x,
        y,
        mix(4560, 2150 if not v else 3220, e) + 113 * t / 5,
        anchor=(0.5, 0.55),
        aperture=(x, y, 1 + 1540 * out(t, 0, 1), 1),
        grade=(1.12, 1.29, 0, 1),
        tones="1c1511",
        c="ffedcd",
    )
    r = (416 if v else 343) * out(t, 0.5, 0.7)
    a.circle(x, y, r, RED)
    rings(a, x, y, r + 23, t - 0.5, PAPER)
    title(a, "Ave !", x, y + 46, 337 if v else 296, t, 0.63, "i", PAPER, angle=-6)
    k = out(t, 1.2, 0.42)
    a.mark(x, y + 96, 400, PAPER, k)
    if not v:
        a.fill(BLACK, 0.92, ramp=(0, 1, 651, 952))
    else:
        a.fill(BLACK, 1, ramp=(0, 1, 1040, 1480))
    caption(a, q, t, x, 1415 if v else 887, 1.5)
    a.seal(x, 518 if v else 216, 29 * out(t, 0.82, 0.45), t * 29, PAPER)
    a.focus = 0.09 * lin(t, 4.68, 0.32) ** 2


def dice(a, t, d, q):
    v = a.v
    # Follow the tumbling die. The last frame settles exactly as the full stop appears.
    times = [0, 0.25, 0.75, 1.25, 1.75, 2.25, 2.75, 3.25, 3.75, 4.25, 4.75, 5.25, 6.4]
    xs = [0.15, 0.22, 0.31, 0.44, 0.52, 0.47, 0.38, 0.40, 0.36, 0.346, 0.397, 0.408, 0.42]
    u = t * 1.055
    j = bisect_right(times, u) - 1
    x = mix(xs[j], xs[j + 1], smooth(u, times[j], times[j + 1] - times[j]))
    k = out(t, 0, 1.38)
    # Small overscan on the left edge is avoided by clamping the camera centre.
    w = (3550 if v else 2030) + (1320 if v else 2540) * (1 - k) + 380 * lin(t, 3.2, 2.8) ** 2
    centre = max(a.cx / w, min(1 - a.cx / w, x * 0.58 + 0.42 * 0.46 if v else 0.47))
    a.picture(
        "dice",
        a.cx,
        471 if v else 273,
        w,
        at=u,
        anchor=(centre, 0.36),
        grade=(1.05, 1.23, 0.75, 0),
        tones="080b0e",
        c="fff6e7",
    )
    a.fill("180d09", 1, ramp=(0, 1, 647 if v else 325, 1370 if v else 895))
    if v:
        title(a, "Alea", 540, 1130, 244, t, 0.4)
        title(a, "jacta est.", 540, 1355, 223, t, 1.08, "i")
    else:
        title(a, "Alea", 761, 742, 230, t, 0.4, "r", PAPER, "right")
        title(a, "jacta est.", 810, 742, 230, t, 1.08, "i", PAPER, "left")
    caption(a, q, t, a.cx, 1517 if v else 871, 1.9)
    a.focus = 0.055 * (1 - out(t, 0, 0.45))
    radial_cut(a, t, d, a.cx, 660 if v else 420, BLACK, 0.38)


def moon(a, t, d, q):
    v = a.v
    # Three shutter beats expand the field of view from a tread to a footprint.
    step = 0 if t < 0.5 else 1 if t < 1 else 2
    w = ([4780, 3090, 2150] if v else [6400, 4180, 2920])[step] - 210 * t / 6
    x, y = (540, 501) if v else (1350, 531)
    a.picture(
        "moon",
        x,
        y,
        w,
        anchor=(0.644, 0.644),
        rot=7 * (1 - t / 6),
        grade=(1, 1.18, 0.18, 0),
        tones="090b10",
        c="f3f5ff",
    )
    a.fill("070a11", 1, ramp=(0, 1, 710, 1150) if v else (-1, 0, -1300, -425))
    if v:
        for i, (word, h) in enumerate(zip(("Veni,", "vidi,", "vici."), (1058, 1244, 1428))):
            title(
                a,
                word,
                540,
                h,
                220,
                t,
                0.08 + 0.5 * i,
                "i" if i == 2 else "r",
                VERM if i == 2 else PAPER,
                speed=0.49,
            )
    else:
        for i, word in enumerate(("Veni,", "vidi,", "vici.")):
            title(
                a,
                word,
                168 + i * 130,
                313 + i * 198,
                227,
                t,
                0.08 + 0.5 * i,
                "i" if i == 2 else "r",
                VERM if i == 2 else PAPER,
                "left",
                speed=0.49,
            )
    caption(a, q, t, 540 if v else 175, 1570 if v else 855, 1.76, "center" if v else "left", width=900)
    if t > 4.9:
        a.fill("100c08", smooth(t, 4.9, 1.1) * 0.6)


def caesar(a, t, d, q):
    v = a.v
    k = out(t, 0.62, 2.12)
    w = mix(4940, 3540 if v else 1970, k) + 87 * t / 6
    h = 1250 if v else 686
    a.picture(
        "caesar",
        a.cx,
        h,
        w,
        anchor=(mix(0.346, 0.45 if v else 0.5, k), 0.61),
        grade=(1.14, 1.1, 1.06, 0),
        tones="0b0704",
    )
    a.fill("110c09", 1, ramp=(0, -1, -1200, -642) if v else (0, -1, -638, -277))
    if v:
        title(a, "Tu quoque,", 540, 391, 186, t, 0.43)
        title(a, "mi fili !", 540, 591, 216, t, 1.18, "i", "ffb89a")
    else:
        title(a, "Tu quoque,", 1060, 250, 187, t, 0.43, align="right")
        title(a, "mi fili !", 1102, 250, 187, t, 1.18, "i", "ffb89a", "left")
    caption(a, q, t, a.cx, 751 if v else 365, 1.8)
    a.fill("050505", smooth(t, 5.56, 0.44))


def saturn(a, t, d, q):
    a.clear("000000")
    v = a.v
    x, y = (560, 580) if v else (1475, 535)
    k = out(t, 0, 2.3)
    w = mix(5650 if v else 6200, 1820 if v else 2260, k) - 235 * t / d
    a.picture(
        "saturn",
        x,
        y,
        w,
        anchor=(0.5, 0.496),
        rot=mix(-36, -16, k) + 6 * t / d,
        grade=(1.12, 1.02, 0.82, 0),
        tones="000000",
        c="fff3e6",
    )
    a.fill("000000", 0.98, ramp=(0, 1, 810, 1070) if v else (-1, 0, -1080, -745))
    tx, ty = (540, 1154) if v else (150, 459)
    align = "center" if v else "left"
    reveal(a, "Dura lex,", tx, ty, 216, t, 0.44, align=align)
    title(a, "sed lex.", tx, ty + 196, 217, t, 1.22, "i", "f1c582", align)
    caption(a, q, t, tx, 1496 if v else 801, 1.97, align, width=875)
    a.fill("000000", smooth(t, 5.38, 0.6), ramp=(0, -1, -1130, -270) if v else (1, 0, 530, 1200))


def sun(a, t, d, q):
    v = a.v
    x, y = (540, 514) if v else (1470, 541)
    k = out(t, 0, 1.6)
    w = mix(999, 1510 if v else 1660, k) + t * 60
    a.picture(
        "sun",
        x,
        y,
        w,
        at=6 + 4 * t,
        anchor=(0.5, 0.5),
        rot=-9 + 3 * t,
        aperture=(x, y, 0.431 * w, 12),
        grade=(1.13, 1.05, 0.99, 0),
    )
    a.fill(BLACK, 0.97, ramp=(0, 1, 700, 1080) if v else (-1, 0, -1310, -755))
    tx, ty = (540, 1110) if v else (148, 436)
    align = "center" if v else "left"
    title(a, "Si vis pacem,", tx, ty, 169 if v else 177, t, 0.37, align=align)
    title(a, "para bellum.", tx, ty + 185, 182, t, 1.16, "i", "ff935b", align)
    caption(
        a,
        q,
        t,
        tx,
        1470 if v else 786,
        1.92,
        align,
        width=900,
        wrap=["Si tu veux la paix,", "prépare la guerre."] if v else None,
    )
    radial_cut(a, t, d, x, y, PAPER, 0.54)


def maze(a, t, d, q):
    a.clear(PAPER)
    v = a.v
    x, y = (540, 519) if v else (1450, 522)
    k = out(t, 0, 1.5)
    w = (833 if v else 813) + 1450 * (1 - k)
    angle = -33 * (1 - k) + 6 * t
    a.picture("maze", x, y, w, rot=angle, grade=(1, 1, 1, 1), tones=INK, c=PAPER)
    # Animate a bead along the outer white alley. It takes the same detour twice.
    progress = smooth(t, 0.62, 2.45) - smooth(t, 3.07, 1.05) + smooth(t, 4.12, 2.36) - smooth(t, 6.48, 1.42)
    theta = radians(angle - 78 + 335 * progress)
    r = w * 277.5 / 620
    a.circle(x + r * cos(theta), y + r * sin(theta), 15, RED)
    a.circle(x, y, 22 + 5 * sin(2 * pi * t), RED)
    if v:
        reveal(a, "Errare humanum est,", 540, 1130, 112, t, 0.35, "r", INK)
        title(a, "perseverare", 540, 1278, 144, t, 1.64, "i", DARKRED)
        title(a, "diabolicum.", 540, 1415, 144, t, 2.05, "i", DARKRED)
        caption(
            a, q, t, 540, 1543, 2.63, light=False, wrap=["L'erreur est humaine,", "persévérer est diabolique."]
        )
    else:
        reveal(a, "Errare humanum est,", 135, 402, 123, t, 0.35, "r", INK, "left")
        title(a, "perseverare", 135, 552, 166, t, 1.64, "i", DARKRED, "left")
        title(a, "diabolicum.", 135, 698, 166, t, 2.05, "i", DARKRED, "left")
        caption(a, q, t, 142, 820, 2.63, "left", False, ["L'erreur est humaine,", "persévérer est diabolique."])
    radial_cut(a, t, d, x, y, BLACK, 0.54)


def eclipse(a, t, d, q):
    a.clear("000000")
    v = a.v
    x, y = (540, 555) if v else (490, 533)
    r = 378 if v else 347
    k = out(t, 0.05, 1.82)
    radius = r * (1.6 - 0.6 * k)
    a.picture(
        "eclipse",
        x,
        y,
        radius * 4.53,
        anchor=(0.495, 0.507),
        alpha=smooth(t, 0, 0.65),
        aperture=(x, y, radius * 2, radius * 0.36),
        grade=(1, 1.1, 0.21, 0),
        c="ffe8ce",
    )
    a.fill("000000", 1, ramp=(0, 1, 858, 1144) if v else (1, 0, 727, 1123))
    for j in range(60):
        th = j * pi / 30 - pi / 2
        length = 31 if j % 5 == 0 else 12
        r1 = radius * 0.77
        r2 = r1 - length
        a.line(
            x + r1 * cos(th),
            y + r1 * sin(th),
            x + r2 * cos(th),
            y + r2 * sin(th),
            4 if j % 5 == 0 else 2,
            PAPER,
            smooth(t, j * 0.017, 0.34) * (0.9 if j % 5 == 0 else 0.58),
        )
    th = -pi + pi / 6 * (int(t) + out(t % 1, 0, 0.21))
    a.line(
        x - 43 * cos(th),
        y - 43 * sin(th),
        x + (radius * 0.77 - 36) * cos(th),
        y + (radius * 0.77 - 36) * sin(th),
        6,
        VERM,
        k,
    )
    a.circle(x, y, 13, VERM, k)
    # The unspoken subject of 'omnes' is the hours on a sundial.
    reveal(a, "Les heures", x, y + 146, 61, t, 0.85, "i", PAPER, alpha=1 - smooth(t, 5.6, 0.7))
    tx, ty = (540, 1183) if v else (962, 450)
    align = "center" if v else "left"
    title(a, "Omnes vulnerant,", tx, ty, 154 if v else 140, t, 0.61, align=align)
    title(a, "ultima necat.", tx, ty + 174, 174 if v else 162, t, 1.53, "i", "ff9a7f", align)
    caption(a, q, t, tx, 1511 if v else 785, 2.1, align, width=841)
    a.fill("000000", smooth(t, 6.13, 0.84))


def nebula(a, t, d, q):
    a.clear("030303")
    v = a.v
    x, y = (540, 574) if v else (1267, 521)
    k = out(t, 0, 2.9)
    w = mix(4970, 1900 if v else 2240, k) - 250 * lin(t, 1, 5)
    a.picture(
        "nebula",
        x,
        y,
        w,
        anchor=(0.497, 0.47),
        alpha=smooth(t, 0, 1.07),
        rot=mix(-15, 4, k) + t,
        grade=(1.08, 1.08, 1.12, 0),
        aperture=(x, y, 0.443 * w, 0.051 * w),
    )
    a.fill("030303", 1, ramp=(0, 1, 770, 1110) if v else (-1, 0, -1110, -371))
    tx, ty = (540, 1182) if v else (148, 455)
    align = "center" if v else "left"
    reveal(a, "Memento", tx, ty, 247 if v else 220, t, 0.52, align=align, duration=1.04)
    reveal(a, "mori.", tx, ty + 220, 269, t, 1.36, "i", "ffd2b1", align, duration=1.1)
    caption(a, q, t, tx, 1551 if v else 833, 2.2, align, width=810)
    a.fill("030303", smooth(t, 4.84, 0.86))
    a.circle(a.cx, a.cy, 11 * out(t, 5.56, 0.27), RED)


def flower(a, t, d, q):
    v = a.v
    x, y = a.cx, 907 if v else 467
    a.clear("030303")
    a.circle(a.cx, a.cy, 11 + 1240 * smooth(t, 0, 0.52), PAPER)
    r = (351 if v else 281) * out(t, 0.14, 0.98)
    if r > 0:
        a.circle(x, y, r, RED)
        a.picture(
            "flower",
            x,
            y,
            1545 if v else 1260,
            at=0.02 + 0.818 * t,
            anchor=(0.475, 0.51),
            grade=(1, 1.06, 1.05, 0),
            aperture=(x, y, r, 1),
        )
        rings(a, x, y, r + 24, t - 0.34, DARKRED)
    if v:
        title(a, "Carpe", 540, 412, 299, t, 0.51, "r", INK)
        title(a, "diem.", 540, 1511, 285, t, 1.14, "i", DARKRED)
        caption(a, q, t, 540, 1625, 1.93, light=False)
    else:
        title(a, "Carpe", 603, 567, 265, t, 0.51, "r", INK, "right")
        title(a, "diem.", 1318, 567, 258, t, 1.14, "i", DARKRED, "left")
        caption(a, q, t, 960, 907, 1.93, light=False)
    radial_cut(a, t, d, x, y, "064f62", 0.39)


def swim(a, t, d, q):
    v = a.v
    if v:
        a.picture("swim", 540, 960, 1105, at=3.55 + t, grade=(1.04, 1.08, 1.03, 0))
        a.fill("052233", 0.97, ramp=(0, -1, -1155, -566))
    else:
        a.clear("042331")
        # A vertical triptych of the same swim, staggered in time, like a contact print.
        gap = 8
        for i in range(3):
            x = 320 + 640 * i
            w = 648 + 142 * (1 - out(t, i * 0.18, 0.78))
            a.picture(
                "swim",
                x,
                530,
                w,
                at=2.02 + i * 1.42 + t,
                anchor=(0.5, 0.475),
                track=i,
                grade=(0.82 if i != 1 else 1.11, 1.12, 1, 0),
                bounds=(i * 640 + (gap if i else 0), 0, (i + 1) * 640, 1080),
            )
        a.fill("042331", 0.98, ramp=(0, -1, -700, -319))
    if v:
        title(a, "Mens sana", 540, 363, 206, t, 0.33)
        title(a, "in corpore sano.", 540, 544, 157, t, 0.92, "i", "a1f4fa")
    else:
        title(a, "Mens sana", 791, 252, 160, t, 0.33, align="right")
        title(a, "in corpore sano.", 827, 252, 160, t, 0.92, "i", "a1f4fa", "left")
    caption(a, q, t, a.cx, 702 if v else 365, 1.55)
    for j in range(3):
        a.layer(
            (j + 0.5) * a.w / 3, a.h * (1.5 - smooth(t, 5.37 + j * 0.084, 0.42)), a.w / 3 + 1, a.h, "062e3d"
        )


def asics(a, t, d, q):
    v = a.v
    a.clear("062e3d")
    words = ("Anima", "Sana", "In", "Corpore", "Sano")
    alignX = 540 if v else 960
    small = 134 if v else 101
    big = 357 if v else 405
    initials = [measure(s[0], "r") * big for s in words]
    widths = [measure(s[0], "r") * small + measure(s[1:], "r") * small for s in words]
    steps = sum(widths) + 4 * 61
    target = alignX - sum(initials) / 2
    for i, s in enumerate(words):
        k = smooth(t, 2.34 + i * 0.08, 0.89)
        show = out(t, 0.23 + 0.25 * i, 0.6)
        x = 302 if v else 960 - steps / 2 + sum(widths[:i]) + 61 * i
        y = (523 + 156 * i if v else 542) + (1 - show) * 56
        rest = 1 - smooth(t, 2.04 if v else 2.17 + i * 0.08, 0.25 if v else 0.34)
        a.text(s[1:], x + measure(s[0]) * small, y, small, "r", PAPER, "left", show * rest)
        # For the phone, fan the initials out horizontally before closing up vertically.
        hx = smooth(t, 2.28, 0.5) if v else k
        hy = smooth(t, 2.76, 0.6) if v else k
        grow = smooth(t, 2.76, 0.6) if v else k
        a.text(
            s[0],
            mix(x, target, hx),
            mix(y, 901 if v else 589, hy),
            mix(small, big, grow),
            "r",
            "ff7958",
            "left",
            show,
        )
        target += initials[i]
    rr = out(t, 3.55, 0.45)
    a.mark(alignX, 985 if v else 665, 811, "ff7958", rr)
    phrase = "Anima Sana In Corpore Sano"
    reveal(a, phrase, alignX, 1177 if v else 804, 68 if v else 62, t, 3.54, "i", "aff6fd", duration=0.69)
    title(
        a,
        "Une âme saine dans un corps sain.",
        alignX,
        1330 if v else 904,
        50 if v else 48,
        t,
        4.08,
        "b",
        PAPER,
        spacing=-0.018,
    )
    a.fill(BLACK, smooth(t, 6.55, 0.45))


def road(a, t, d, q):
    v = a.v
    w = (3550 if v else 2120) + 170 * lin(t, 0, 5)
    a.picture(
        "road",
        a.cx,
        717 if v else 354,
        w,
        at=0.34 + 1.23 * t,
        anchor=(0.49, 0.415),
        grade=(1.14, 1.09, 0.75, 0),
        tones="030508",
    )
    a.fill("060910", 1, ramp=(0, 1, 728 if v else 286, 1400 if v else 729))
    k = smooth(t, 1.25, 0.56)
    x, y = a.cx, 1250 if v else 713
    a.text("Horch", x - 159 * k, y - 98 * k, 276 if v else 259, "r", PAPER, alpha=(1 - k) * out(t, 0.13, 0.52))
    title(a, "Audi", x, y, 304 if v else 271, t, 1.42, "i", PAPER)
    reveal(a, "Écoute !", x, y + 129, 75, t, 0.66, "b", "ff936f", duration=0.45)
    title(
        a,
        "Horch en allemand, audi en latin.",
        x,
        y + 234 if v else y + 220,
        47 if v else 40,
        t,
        2.07,
        "s",
        spacing=-0.01,
    )
    a.focus = 0.055 * lin(t, 4.61, 0.39) ** 2


def pen(a, t, d, q):
    v = a.v
    # Frame the pen point inside a porthole next to the abbreviation.
    a.clear(PAPER)
    x, y = (540, 573) if v else (1390, 522)
    k = out(t, 0, 1.12)
    r = (420 if v else 416) + 1104 * (1 - k)
    w = (1770 if v else 1870) + 3620 * (1 - k)
    a.picture(
        "pen",
        x,
        y,
        w,
        at=0.6 + t * 0.859,
        anchor=(0.572 - 0.033 * t, 0.562),
        grade=(1.13, 1.1, 0.47, 0),
        aperture=(x, y, r, 1),
    )
    rings(a, x, y, r + 23, t - 0.27, DARKRED)
    tx, ty = (540, 1346) if v else (466, 549)
    a.text(
        "etc.",
        tx,
        ty - 44,
        315,
        "hand",
        INK,
        alpha=1 - smooth(t, 1.1, 0.38),
        wipe=(0, 0.03, out(t, 0.19, 0.89)),
    )
    title(a, "Et cetera", tx, ty, 219 if v else 203, t, 1.28, "i", INK)
    a.mark(tx, ty + 59, 559, RED, out(t, 1.95, 0.51))
    title(a, "Et les autres choses.", tx, ty + 211, 54 if v else 50, t, 2.14, "b", INK, spacing=-0.013)


def chat(a, t, d, q):
    v = a.v
    a.clear("351413")
    if v:
        a.picture("chat", 540, 852, 1224, at=0.14 + 0.94 * t, grade=(1.05, 1.09, 0.82, 0))
        a.fill("341313", 1, ramp=(0, 1, 709, 1480))
    else:
        a.picture(
            "chat",
            960,
            296,
            1970 + 70 * t / 5,
            at=0.14 + 0.94 * t,
            anchor=(0.5, 0.322),
            grade=(1.05, 1.09, 0.82, 0),
        )
        a.fill("341313", 0.99, ramp=(0, 1, 334, 754))
    ty = 1270 if v else 784
    title(a, "A priori", a.cx, ty, 272 if v else 238, t, 0.36, "i")
    title(a, "Au premier abord.", a.cx, ty + 147, 61 if v else 56, t, 1.28, "b", spacing=-0.016)
    radial_cut(a, t, d, a.cx, ty - 75, RED, 0.41)


def question2(a, t, d, q):
    v = a.v
    a.clear(RED)
    x, y = a.cx, a.cy
    a.seal(x, y - (305 if v else 236), 48 * out(t, 0, 0.6), -25 + t * 64, PAPER)
    if v:
        title(a, "Et", x, y - 65, 219, t, 0.08)
        title(a, "demain ?", x, y + 210, 268, t, 0.53, "i")
    else:
        title(a, "Et", 594, y + 117, 312, t, 0.08, align="right")
        title(a, "demain ?", 652, y + 117, 312, t, 0.53, "i", align="left")
    a.mark(x + 24, y + (298 if v else 222), 715, INK, out(t, 1.32, 0.44))
    a.focus = 0.15 * lin(t, 2.7, 0.3) ** 2


def ocean(a, t, d, q):
    v = a.v
    w = 3800 if v else 2125
    # The seam is on the horizon. The water continues in real time below the type.
    a.picture(
        "ocean",
        a.cx,
        1090 if v else 551,
        w + 218 * (1 - t / 7),
        at=0.704 * t,
        anchor=(0.782 - 0.038 * t / 7 if v else 0.53, 0.494),
        grade=(1.02, 1.09, 1.28, 0),
    )
    a.fill("10141e", 0.86, ramp=(0, -1, -1080, -482) if v else (0, -1, -540, -260))
    a.fill("0e1723", 0.93, ramp=(0, 1, 1050, 1550) if v else (0, 1, 612, 954))
    if v:
        title(a, "Audacibus", 540, 548, 218, t, 0.49)
        title(a, "fortuna juvat.", 540, 765, 186, t, 1.12, "i", "ffe0a3")
    else:
        title(a, "Audacibus", 849, 360, 178, t, 0.49, align="right")
        title(a, "fortuna juvat.", 885, 360, 178, t, 1.12, "i", "ffe0a3", "left")
    caption(a, q, t, a.cx, 1471 if v else 852, 1.86)
    a.fill("071022", smooth(t, 6.31, 0.69), ramp=(0, -1, -1772 if v else -1020, -424))


def stars(a, t, d, q):
    v = a.v
    w = 3590 if v else 2050
    k = out(t, 0.04, 2.48)
    a.picture(
        "stars",
        a.cx,
        a.cy,
        w + 510 * (1 - k),
        at=0.25 + 1.067 * t,
        anchor=(0.578 if v else 0.51, 0.5),
        grade=(1.18, 1.135, 1.34, 0),
        tones="050916",
        c="f2f4ff",
    )
    a.fill("060915", 0.94, ramp=(0, 1, 494 if v else 98, 1489 if v else 760))
    a.circle(
        a.cx,
        1056 if v else 464,
        742 if v else 760,
        "050613",
        0.73 * smooth(t, 0.7, 0.67) * (1 - smooth(t, 8.43, 0.85)),
        soft=True,
    )
    a.focus = 0.125 * (1 - out(t, 0, 0.71))
    alpha = 1 - smooth(t, 8.3, 0.86)
    title(a, "Ad astra", a.cx, 1072 if v else 526, 273 if v else 245, t, 1.07, "r", PAPER, alpha=alpha)
    title(a, "per ardua.", a.cx, 1310 if v else 722, 235 if v else 206, t, 1.78, "i", "fed9aa", alpha=alpha)
    caption(
        a,
        q,
        t,
        a.cx,
        1483 if v else 867,
        2.54,
        wrap=["Vers les étoiles", "à travers les difficultés."] if v else None,
        alpha=alpha,
    )
    # A star on the optical axis is carried into the asterisk on the reply.
    a.seal(
        a.cx,
        mix(707 if v else 243, a.cy, smooth(t, 8.38, 1.25)),
        (29 + 24 * smooth(t, 8.38, 1.31)) * out(t, 0.53, 1),
        t * 36,
        PAPER,
    )
    a.circle(a.cx, a.cy, 2400 * lin(t, 9.51, 0.49) ** 3, RED)
    if t >= 9.55:
        a.seal(a.cx, a.cy, 53, t * 36, PAPER)


def reply(a, t, d, q):
    v = a.v
    a.clear(RED)
    x, y = a.cx, a.cy
    size = 301 if v else 308
    if t < 2.34:
        a.seal(x, y - (319 if v else 288) * out(t, 0, 0.67), 53, 360 + t * 48, PAPER)
        title(a, "Une langue", x, y - 13, 211 if v else 225, t, 0.33)
        title(a, "vivante.", x, y + 242, size, t, 0.95, "i", PAPER)
        a.mark(x, y + 321, 766, INK, out(t, 1.83, 0.38))
        return
    # On the last four beats, pull the edited pictures through the lettering.
    k = smooth(t, 2.34, 0.61)
    zoom = lin(t, 4.19, 0.81) ** 4
    size = mix(size, 337 if v else 584, k) * (1 + 32 * zoom)
    base = mix(y + 242, y + (115 if v else 182), k) + size * 0.32 * zoom
    a.clear(PAPER)
    if t < 3:
        a.picture(
            "rome", x, y, 2460 - 460 * k, anchor=(0.5, 0.55), grade=(1.3, 1.25, 0, 1), tones="184351", c=PAPER
        )
    elif t < 3.5:
        a.picture("swim", x, y, 2010 if not v else 1180, at=4.8 + 2 * (t - 3), anchor=(0.5, 0.47))
    elif t < 4:
        a.picture("ocean", x, y, 2180, at=1.44 + 2 * (t - 3.5), anchor=(0.5, 0.48))
    else:
        a.picture(
            "stars",
            x,
            y,
            3640 if v else 2430,
            at=1 + 5 * (t - 4),
            anchor=(0.55, 0.44),
            grade=(1.46, 1.09, 1, 0),
        )
    a.fill(PAPER, 1 - (0.69 if t < 3 else 0.76) * k)
    a.knockout("vivante.", x, base, size, RED if t < 3 else "090b10")
    a.text("Une langue", x, y - 13 - 350 * k, 211 if v else 225, "r", PAPER, spacing=-0.026, alpha=1 - k)
    a.seal(x, y - (319 if v else 288) - 350 * k, 53, 360 + t * 48, PAPER, 1 - k)
    if k < 0.99:
        a.mark(x, y + 321 + 510 * k, 766, INK, 1 - k)
    a.focus = 0.08 * zoom
    a.fade = 1 - smooth(t, 4.75, 0.25)


def earth(a, t, d, q):
    v = a.v
    a.clear("000000")
    x, y = (540, 576) if v else (1419, 540)
    k = out(t, 0, 2.54)
    w = mix(2640, 951 if v else 975, k) - 52 * t / 6
    a.picture(
        "earth",
        x,
        y,
        w,
        alpha=smooth(t, 0, 0.74),
        rot=mix(-18, 1, k) + 6 * t / d,
        c="f4f8ff",
        grade=(1.05, 1.08, 1.25, 0),
    )
    rings(a, x, y, 0.50 * w, t - 0.73, PAPER, 0.69)
    tx, ty = (540, 1340) if v else (146, 515)
    align = "center" if v else "left"
    title(a, "Le latin.", tx, ty, 256 if v else 253, t, 0.65, "r", PAPER, align, spacing=-0.041)
    title(a, "Pour la vie.", tx, ty + 223, 226 if v else 199, t, 1.27, "i", VERM, align, spacing=-0.034)
    a.mark(tx if v else tx + 362, ty + 298, 655, VERM, out(t, 2.04, 0.48))
    a.fade = 1 - smooth(t, 4.93, 0.99)


def poster(a):
    a.clear(INK)
    x, y = (540, 580) if a.v else (1348, 559)
    a.picture("rome", a.cx, a.cy, 3090 if a.v else 2300, grade=(1.16, 1.38, 0, 1), tones="190d0a", c="ca4729")
    a.circle(x, y, 464 if a.v else 470, RED)
    a.picture("portrait", x, y + 59, 1370 if a.v else 1470, anchor=(0.453, 0.43))
    if a.v:
        a.fill(INK, 1, ramp=(0, 1, 918, 1460))
    a.seal(x + (396 if a.v else 421), y - 260, 51, 12, PAPER)
    a.seal(x + (448 if a.v else 485), y - 311, 23, -6, PAPER)
