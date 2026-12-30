"""Build the hide frame: four lashed branches and a hide stretched between them by cords.

A stand-in for the blocking stage, in metres, standing on y = 0.

Usage: python scripts/build-hide-frame.py
"""
import numpy as np

from modelkit import SWATCHES, Part, capsule, paint_atlas, swatch_uv, write_glb

BARK, HIDE, CORD, CUT = range(4)
COLORS = [(0.38, 0.26, 0.16), (0.74, 0.56, 0.38), (0.72, 0.62, 0.42), (0.66, 0.50, 0.32)]
LEFT, RIGHT, LOW, HIGH = -0.62, 0.62, 0.32, 1.5


def color(index):
    return lambda points: swatch_uv(len(points), index)


def branches():
    posts = [capsule((x * 1.12, 0.0, 0), (x, 1.7, 0), 0.045, 0.034) for x in (LEFT, RIGHT)]
    rails = [capsule((-0.8, y, 0.02), (0.8, y + 0.03, 0.02), 0.036, 0.03) for y in (LOW, HIGH)]
    props = [capsule((x, 1.35, -0.02), (x * 1.05, 0.0, -0.6), 0.034, 0.034) for x in (LEFT, RIGHT)]
    return posts + rails + props


def hide():
    flat = (1, 1, 0.16)
    body = capsule((0, 0.62, 0.02), (0, 1.18, 0.02), 0.32, 0.27, flat)
    legs = [
        capsule((side * 0.2, y, 0.02), (side * 0.43, y + lift, 0.02), 0.11, 0.05, flat)
        for side in (-1, 1)
        for y, lift in ((0.55, -0.1), (1.2, 0.12))
    ]
    return [body, *legs]


def cords():
    corners = [(side * 0.42, y, side * 0.6, y + lift) for side in (-1, 1) for y, lift in ((0.46, -0.1), (1.32, 0.13))]
    middles = [(side * 0.3, 0.9, side * 0.62, 0.92) for side in (-1, 1)]
    return [capsule((a, b, 0.02), (c, d, 0.02), 0.02, 0.02) for a, b, c, d in corners + middles]


def main():
    atlas = paint_atlas((0, 1, 0, 1), lambda z, y: np.full((*z.shape, 3), 0.4), COLORS + [COLORS[CUT]] * (SWATCHES - 4), 7)
    frame = Part("hide-frame", (0, 0, 0))
    frame.add(branches(), color(BARK), blend=0.012, cell=0.042)
    frame.add(hide(), color(HIDE), blend=0.06, cell=0.045)
    for cord in cords():
        frame.add([cord], color(CORD), blend=0.004, cell=0.03)
    write_glb("r8-s11-cadre-peaux.glb", [frame], atlas, "scripts/build-hide-frame.py")


if __name__ == "__main__":
    main()
