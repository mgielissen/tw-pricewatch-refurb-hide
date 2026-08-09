#!/usr/bin/env python3
"""Genereert icons/icon{16,32,48,128}.png: een doorgestreept recycle-symbool.

Alles wordt op 512x512 getekend en daarna verkleind, zodat de kleine formaten
netjes antialiased zijn.
"""

import math
import pathlib

from PIL import Image, ImageDraw

S = 512
BG = (198, 0, 60, 255)  # Tweakers-crimson
FG = (255, 255, 255, 255)

OUT = pathlib.Path(__file__).resolve().parent.parent / "icons"
SIZES = (16, 32, 48, 128)


def round_line(draw, p1, p2, width, fill):
    """Lijn met ronde uiteinden — ImageDraw.line laat die vierkant."""
    draw.line([p1, p2], fill=fill, width=width)
    for x, y in (p1, p2):
        r = width / 2
        draw.ellipse([x - r, y - r, x + r, y + r], fill=fill)


def build():
    img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)

    d.rounded_rectangle([0, 0, S - 1, S - 1], radius=int(S * 0.22), fill=BG)

    # Ring met een opening rechts.
    cx = cy = S / 2
    rad = S * 0.27
    w = int(S * 0.105)
    start, end = 35, 305
    d.arc([cx - rad, cy - rad, cx + rad, cy + rad], start=start, end=end, fill=FG, width=w)

    # Pijlpunt aan het uiteinde op `start`, wijzend tegen de boog in.
    a = math.radians(start)
    ux, uy = math.cos(a), math.sin(a)  # radiaal
    tx, ty = -math.sin(a), math.cos(a)  # tangentieel, richting oplopende hoek
    px, py = cx + rad * ux, cy + rad * uy
    d.polygon(
        [
            (px - tx * w * 1.35, py - ty * w * 1.35),
            (px + ux * w * 0.95, py + uy * w * 0.95),
            (px - ux * w * 0.95, py - uy * w * 0.95),
        ],
        fill=FG,
    )

    # Streep erdoorheen: eerst een brede crimson lijn als "gat" in de ring,
    # daarna de witte streep zelf.
    p1 = (S * 0.19, S * 0.81)
    p2 = (S * 0.81, S * 0.19)
    round_line(d, p1, p2, int(S * 0.205), BG)
    round_line(d, p1, p2, int(S * 0.095), FG)

    return img


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    master = build()
    for size in SIZES:
        master.resize((size, size), Image.LANCZOS).save(OUT / f"icon{size}.png")
        print(f"icons/icon{size}.png")


if __name__ == "__main__":
    main()
