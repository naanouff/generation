"""Model the hand tools of the camp, then write them as one GLB file.

One part per tool: axe, pick, mallet, basket, jar, bow, rod. The hand closes on the
origin. Handles run along +Y with the head up, and the working edge faces +Z.
The basket and the jar hang below the hand, along -Y. The line of the rod falls
straight down when the rod is held at ROD_LIFT above the horizon.

Usage: python scripts/build-tool-models.py
"""
import numpy as np
from PIL import Image, ImageFilter

from modelkit import SIZE, Part, blend, capsule, noise, write_glb

TILE = SIZE // 4
ROD_LIFT = np.radians(32)
WOOD, STONE, CORD, ANTLER, CLAY, WICKER, DARK, STRING = range(8)


def tile(paint, seed, grain):
    v, u = np.mgrid[0:TILE, 0:TILE] / TILE
    rough = noise(u.shape, grain, seed) * 0.65 + noise(u.shape, (40, 40), seed + 1) * 0.35
    return np.clip(paint(u, v) * (0.72 + 0.56 * rough)[..., None], 0, 1)


def flat(color):
    return lambda u, v: np.broadcast_to(np.array(color), (*u.shape, 3))


def atlas():
    wicker = lambda u, v: blend((0.44, 0.28, 0.13), (0.78, 0.57, 0.31), np.abs(np.sin(v * 44)) * np.abs(np.sin(u * 30)) ** 0.4)
    cord = lambda u, v: blend((0.42, 0.30, 0.18), (0.80, 0.66, 0.44), np.abs(np.sin((v + u * 0.15) * 40)))
    clay = lambda u, v: blend((0.70, 0.36, 0.20), (0.42, 0.20, 0.12), (np.abs(v - 0.30) < 0.045) * 0.9)
    tiles = [
        tile(flat((0.58, 0.37, 0.19)), 1, (4, 60)),
        tile(flat((0.52, 0.55, 0.58)), 3, (12, 12)),
        tile(cord, 5, (30, 30)),
        tile(flat((0.86, 0.78, 0.62)), 7, (5, 40)),
        tile(clay, 9, (16, 16)),
        tile(wicker, 11, (40, 40)),
        tile(flat((0.27, 0.17, 0.10)), 13, (10, 10)),
        tile(flat((0.88, 0.84, 0.72)), 15, (10, 10)),
    ]
    sheet = np.zeros((SIZE, SIZE, 3))
    for index, pixels in enumerate(tiles):
        row, column = divmod(index, 4)
        sheet[row * TILE : (row + 1) * TILE, column * TILE : (column + 1) * TILE] = pixels
    image = Image.fromarray((sheet * 255).astype(np.uint8))
    return image.filter(ImageFilter.GaussianBlur(0.5))


def skin(index, turns=False):
    """Fit the part in its tile: around the Y axis when `turns`, else from the side."""
    row, column = divmod(index, 4)

    def uv(points):
        lo, hi = points.min(0), points.max(0)
        span = np.maximum(hi - lo, 1e-6)
        if turns:
            u = np.abs(np.arctan2(points[:, 0], points[:, 2])) / np.pi
        else:
            u = ((points[:, 0] - lo[0]) + (points[:, 2] - lo[2])) / (span[0] + span[2])
        v = (hi[1] - points[:, 1]) / span[1]
        inside = lambda t: 0.04 + 0.92 * np.clip(t, 0, 1)
        return np.stack([(column + inside(u)) / 4, (row + inside(v)) / 4], -1)

    return uv


def path(points):
    return [capsule(p[:3], q[:3], p[3], q[3]) for p, q in zip(points, points[1:])]


def ring(y, radius, thick, steps=16, sway=0.0):
    at = lambda i: (np.sin(i / steps * 2 * np.pi) * radius, y + sway * (i % 2), np.cos(i / steps * 2 * np.pi) * radius)
    return [capsule(at(i), at(i + 1), thick, thick) for i in range(steps)]


def lashing(part, y, reach=0.030):
    for step in (-0.030, 0, 0.030):
        part.add(ring(y + step, reach, 0.0085, 8), skin(CORD), 0.004, 0.0065)


def axe():
    part = Part("axe", (0, 0, 0))
    part.add(path([(0, -0.40, 0.02, 0.021), (0, -0.15, 0, 0.018), (0, 0.10, 0, 0.018), (0, 0.36, 0.012, 0.024)]), skin(WOOD), 0.01, 0.010)
    blade = [
        capsule((0, 0.29, -0.07), (0, 0.29, 0.05), 0.030, 0.046, (0.62, 1, 1)),
        capsule((0, 0.245, 0.135), (0, 0.335, 0.135), 0.036, 0.036, (0.30, 1, 1)),
    ]
    part.add(blade, skin(STONE), 0.05, 0.010)
    lashing(part, 0.29, 0.037)
    return part


def pick():
    """A red deer antler: the long tine digs, the burr balances."""
    part = Part("pick", (0, 0, 0))
    part.add(path([(0, -0.58, 0, 0.022), (0, -0.2, 0.006, 0.019), (0, 0.32, 0, 0.022)]), skin(WOOD), 0.01, 0.011)
    tine = [(0, 0.29, -0.13, 0.032), (0, 0.31, 0.02, 0.033), (0, 0.285, 0.18, 0.026), (0, 0.21, 0.31, 0.009)]
    part.add(path(tine), skin(ANTLER), 0.02, 0.010)
    part.add([capsule((0, 0.29, -0.13), (0, 0.28, -0.155), 0.045, 0.040)], skin(ANTLER), 0.01, 0.012)
    lashing(part, 0.295, 0.036)
    return part


def mallet():
    part = Part("mallet", (0, 0, 0))
    part.add(path([(0, -0.34, 0, 0.021), (0, 0.0, 0, 0.018), (0, 0.33, 0, 0.021)]), skin(WOOD), 0.01, 0.010)
    part.add([capsule((0, 0.27, -0.08), (0, 0.27, 0.08), 0.070, 0.070, (1, 1, 0.8))], skin(WOOD), 0.01, 0.014)
    for z in (-0.095, 0.095):
        hoop = [
            capsule(
                (np.cos(a) * 0.069, 0.27 + np.sin(a) * 0.069, z * 0.75),
                (np.cos(b) * 0.069, 0.27 + np.sin(b) * 0.069, z * 0.75),
                0.009,
                0.009,
            )
            for a, b in zip(np.arange(12) / 6 * np.pi, (np.arange(12) + 1) / 6 * np.pi)
        ]
        part.add(hoop, skin(DARK), 0.004, 0.0065)
    return part


def basket():
    part = Part("basket", (0, 0, 0))
    floor, rim = -0.36, -0.20
    walls = []
    for step in range(7):
        t = step / 6
        walls += ring(floor + t * (rim - floor), 0.095 + 0.045 * t**0.7, 0.0145, 16, 0.006)
    bottom = capsule((0, floor, 0), (0.001, floor, 0), 0.098, 0.098, (1, 0.16, 1))
    part.add([*walls, bottom], skin(WICKER, True), 0.006, 0.0125)
    part.add(ring(rim + 0.012, 0.143, 0.017, 16), skin(CORD, True), 0.004, 0.011)
    angles = np.linspace(-np.pi / 2, np.pi / 2, 9)
    hoop = [(0, rim + np.cos(a) * -rim, np.sin(a) * 0.14, 0.012) for a in angles]
    part.add(path(hoop), skin(WICKER), 0.004, 0.010)
    return part


def jar():
    part = Part("jar", (0, 0, 0))
    body = [
        capsule((0, -0.30, 0), (0, -0.24, 0), 0.100, 0.122),
        capsule((0, -0.20, 0), (0, -0.12, 0), 0.090, 0.050),
        capsule((0, -0.12, 0), (0, -0.07, 0), 0.046, 0.050),
        *ring(-0.062, 0.050, 0.014, 12),
    ]
    part.add(body, skin(CLAY, True), 0.03, 0.013)
    part.add([capsule((0, -0.050, 0), (0.001, -0.050, 0), 0.044, 0.044, (1, 0.2, 1))], skin(DARK), 0.004, 0.009)
    for side in (1, -1):
        part.add(path([(0, -0.07, side * 0.055, 0.007), (0, 0.0, 0, 0.007)]), skin(CORD), 0.004, 0.0055)
    return part


def bow():
    """In the XY plane, belly towards +X, string on the archer side."""
    part = Part("bow", (0, 0, 0))
    half = [(0, 0, 0, 0.019), (-0.012, 0.12, 0, 0.018), (-0.035, 0.26, 0, 0.016), (-0.085, 0.42, 0, 0.013), (-0.15, 0.55, 0, 0.010), (-0.155, 0.60, 0, 0.008)]
    down = [(x, -y, z, r) for x, y, z, r in half]
    part.add(path(half) + path(down), skin(WOOD), 0.008, 0.0095)
    part.add([capsule((0, -0.055, 0), (0, 0.055, 0), 0.025, 0.025)], skin(CORD), 0.004, 0.009)
    part.add([capsule((-0.152, -0.575, 0), (-0.152, 0.575, 0), 0.0045, 0.0045)], skin(STRING), 0.002, 0.0055)
    return part


def tube(part, points, uv, sides=6):
    """A thin round branch: rings of points `(x, y, z, radius)`, too long and fine for the capsules."""
    centres, radii = np.array([p[:3] for p in points], float), np.array([p[3] for p in points])
    axis = (centres[-1] - centres[0]) / np.linalg.norm(centres[-1] - centres[0])
    across = np.cross(axis, (1.0, 0, 0))
    across /= np.linalg.norm(across)
    turns = np.arange(sides) / sides * 2 * np.pi
    around = np.outer(np.cos(turns), across) + np.outer(np.sin(turns), np.cross(axis, across))
    shell = (centres[:, None] + around[None] * radii[:, None, None]).reshape(-1, 3)
    tris = []
    for ring_start in range(0, (len(points) - 1) * sides, sides):
        for i in range(sides):
            a, b = ring_start + i, ring_start + (i + 1) % sides
            tris += [[a, b, a + sides], [b, b + sides, a + sides]]
    part.points.append(shell)
    part.normals.append(np.tile(around, (len(points), 1)))
    part.uvs.append(uv(shell))
    part.tris.append(np.array(tris) + part.count)
    part.count += len(shell)


def rod():
    """A straight hazel pole, a line of twisted fibre and a float of bark."""
    part = Part("rod", (0, 0, 0))
    tip = np.array((0, 2.0, 0.03))
    tube(part, [(0, -0.2, 0, 0.017), (0, 0.4, 0.006, 0.015), (0, 1.2, 0.0, 0.011), (*tip, 0.006)], skin(WOOD), 8)
    for y in (1.96, 1.98):
        tube(part, [(0, y - 0.01, 0.03, 0.011), (0, y + 0.01, 0.03, 0.011)], skin(CORD))
    down = np.array((0, -np.sin(ROD_LIFT), np.cos(ROD_LIFT)))
    drop = 2.72  # to the river, from a bank 0.43 m above it
    tube(part, [(*tip, 0.0045), (*(tip + down * drop), 0.0045)], skin(STRING), 4)
    float_at = tip + down * (drop - 0.06)
    part.add([capsule(float_at - down * 0.05, float_at + down * 0.04, 0.03, 0.018)], skin(DARK), 0.004, 0.014)
    return part


if __name__ == "__main__":
    tools = [axe(), pick(), mallet(), basket(), jar(), bow(), rod()]
    write_glb("r8-o1-outils.glb", tools, atlas(), "scripts/build-tool-models.py")
