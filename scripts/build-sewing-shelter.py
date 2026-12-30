"""Build the sewing shelter: a hide roof on four posts, a log to sit on, and an outfit hung to dry.

A stand-in for the blocking stage, in metres, standing on y = 0, open towards +Z.

Usage: python scripts/build-sewing-shelter.py
"""
import numpy as np

from modelkit import SWATCHES, Part, capsule, paint_atlas, swatch_uv, write_glb

BARK, HIDE, CORD, CUT, FUR = range(5)
COLORS = [(0.38, 0.26, 0.16), (0.74, 0.56, 0.38), (0.72, 0.62, 0.42), (0.66, 0.50, 0.32), (0.86, 0.78, 0.64)]
SIDE, FRONT, BACK, HIGH, LOW = 0.95, 0.72, -0.72, 2.0, 1.42


def color(index):
    return lambda points: swatch_uv(len(points), index)


def frame():
    posts = [
        capsule((x * 1.05, 0.0, z * 1.05), (x, top + 0.03, z), 0.05, 0.038)
        for x in (-SIDE, SIDE)
        for z, top in ((FRONT, HIGH), (BACK, LOW))
    ]
    rails = [capsule((-1.15, y, z), (1.15, y + 0.03, z), 0.038, 0.034) for z, y in ((FRONT, HIGH), (BACK, LOW))]
    rafters = [capsule((x, HIGH + 0.04, FRONT + 0.1), (x, LOW + 0.04, BACK - 0.06), 0.032, 0.032) for x in (-SIDE, SIDE)]
    return posts + rails + rafters


def roof(part):
    """One sheet with two faces: it sags between the rafters and its edge is cut by hand."""
    columns, rows, thick = 14, 9, 0.025
    u, v = np.meshgrid(np.linspace(-1, 1, columns), np.linspace(0, 1, rows), indexing="ij")
    ragged = 0.035 * np.sin(np.arange(columns) * 0.9 + 0.4)[:, None] * (np.abs(v - 0.5) * 2) ** 4
    x = u * (1.16 + 0.04 * np.sin(v * 9))
    along = np.clip(v, 0, 1) * 1.16 - 0.08 + np.where(v > 0.5, ragged, -ragged)
    z = FRONT + (BACK - FRONT) * along
    y = HIGH + (LOW - HIGH) * along + 0.13 - 0.12 * (1 - (u * 1.2) ** 2).clip(0) * np.sin(np.pi * v)
    top = np.stack([x, y, z], -1).reshape(-1, 3)
    bottom = top - (0, thick, 0)
    index = np.arange(columns * rows).reshape(columns, rows)
    a, b, c, d = index[:-1, :-1].ravel(), index[1:, :-1].ravel(), index[1:, 1:].ravel(), index[:-1, 1:].ravel()
    face = np.concatenate([np.stack([a, b, c], -1), np.stack([a, c, d], -1)])
    edge = np.concatenate([index[:, 0], index[-1, 1:], index[-2::-1, -1], index[0, -2:0:-1]])
    near, far = edge, np.roll(edge, -1)
    count = len(top)
    rim = np.concatenate([np.stack([near, near + count, far], -1), np.stack([far, near + count, far + count], -1)])
    tilt = np.array([0, FRONT - BACK, HIGH - LOW]) * (0, 1, -1)
    up = tilt / np.linalg.norm(tilt)
    normals = np.concatenate([np.tile(up, (count, 1)), np.tile(-up, (count, 1))])
    part.points.append(np.concatenate([top, bottom]))
    part.normals.append(normals)
    part.uvs.append(swatch_uv(count * 2, HIDE))
    part.tris.append(np.concatenate([face, face[:, ::-1] + count, rim]) + part.count)
    part.count += count * 2


def outfit(x, z):
    """A tunic hung by the shoulders from the front rail."""
    flat = (1, 1, 0.3)
    body = capsule((x, 1.58, z), (x, 1.05, z), 0.17, 0.24, flat)
    sleeves = [capsule((x + side * 0.1, 1.64, z), (x + side * 0.33, 1.44, z), 0.09, 0.075, flat) for side in (-1, 1)]
    hem = [capsule((x - 0.2, 0.9, z), (x + 0.2, 0.9, z), 0.055, 0.055, (1, 1, 1.5))]
    strings = [capsule((x + side * 0.12, 1.66, z), (x + side * 0.13, HIGH, z), 0.018, 0.018) for side in (-1, 1)]
    return [body, *sleeves], hem, strings


def main():
    atlas = paint_atlas((0, 1, 0, 1), lambda z, y: np.full((*z.shape, 3), 0.4), COLORS + [COLORS[CUT]] * (SWATCHES - 5), 7)
    part = Part("sewing-shelter", (0, 0, 0))
    part.add(frame(), color(BARK), blend=0.012, cell=0.05)
    roof(part)
    part.add([capsule((-0.55, 0.2, -0.25), (0.5, 0.2, -0.2), 0.19, 0.18)], color(BARK), blend=0.01, cell=0.06)
    part.add([capsule((0.68, 0.06, 0.1), (0.68, 0.2, 0.1), 0.2, 0.17, (1, 0.5, 1))], color(HIDE), blend=0.01, cell=0.05)
    cloth, hem, strings = outfit(-0.48, FRONT)
    part.add(cloth, color(HIDE), blend=0.05, cell=0.04)
    part.add(hem, color(FUR), blend=0.01, cell=0.035)
    for string in strings:
        part.add([string], color(CORD), blend=0.004, cell=0.03)
    write_glb("r8-s12-atelier-couture.glb", [part], atlas, "scripts/build-sewing-shelter.py")


if __name__ == "__main__":
    main()
