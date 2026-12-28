"""Model the nests, then write them as GLB files.

The game animals come from the author: see scripts/prepare-wildlife-models.py.

Usage: python scripts/build-nest-models.py
"""
from functools import partial

import numpy as np

import modelkit
from modelkit import SIZE, STRIP, Part, blend, capsule, noise, paint_atlas, swatch_uv

write_glb = partial(modelkit.write_glb, generator="scripts/build-nest-models.py")

SHELL = 4


def nest(name, eggs):
    bounds = (-0.36, 0.36, -0.36, 0.36)
    rng = np.random.default_rng(5)
    twigs = []
    for index in range(46):
        angle = index / 46 * np.pi * 2 + rng.normal(0, 0.06)
        ring = 0.215 + rng.normal(0, 0.022)
        height = 0.045 + rng.random() * 0.085
        sweep = 0.42 + rng.random() * 0.25
        a = (np.cos(angle) * ring, height + rng.normal(0, 0.012), np.sin(angle) * ring)
        b = (np.cos(angle + sweep) * ring * 1.05, height + rng.normal(0, 0.018), np.sin(angle + sweep) * ring * 1.05)
        twigs.append(capsule(a, b, 0.021, 0.014))
    top = lambda points: np.stack(
        [(points[:, 0] + 0.36) / 0.72, (points[:, 2] + 0.36) / 0.72 * (SIZE - STRIP) / SIZE], -1
    )

    def straw(x, z):
        radius = np.hypot(x, z)
        rgb = blend((0.80, 0.63, 0.36), (0.55, 0.38, 0.19), noise(x.shape, (60, 60), 9) * 1.3 - 0.2)
        return blend(rgb, (0.36, 0.24, 0.13), (0.17 - radius) / 0.08)

    part = Part("body", (0, 0, 0)).add(
        [capsule((0, 0.030, 0), (0.001, 0.030, 0), 0.215, 0.215, (1, 0.2, 1)), *twigs], top, 0.012, 0.0165
    )
    if eggs:
        for x, z, turn in ((-0.055, 0.035, 0.4), (0.060, 0.045, 1.6), (0.005, -0.062, 2.7)):
            dx, dz = np.cos(turn) * 0.018, np.sin(turn) * 0.018
            shape = capsule((x - dx, 0.105, z - dz), (x + dx, 0.112, z + dz), 0.050, 0.041)
            part.add([shape], lambda points: swatch_uv(len(points), SHELL), 0.004, 0.017)
    swatches = [(0.2, 0.15, 0.1), (0, 0, 0), (0.5, 0.4, 0.3), (0.5, 0.3, 0.3), (0.93, 0.88, 0.76)]
    write_glb(name, [part], paint_atlas(bounds, straw, swatches, 3))


if __name__ == "__main__":
    nest("r8-v13-nid.glb", True)
    nest("r8-v14-nid-vide.glb", False)
