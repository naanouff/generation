"""Lay three eggs in the author's nest, then write the full nest.

The empty nest comes from scripts/prepare-author-models.py: run it first.

Usage: python scripts/build-nest-models.py
"""
import numpy as np
from PIL import ImageDraw

import modelkit
from modelkit import Part, capsule, write_glb
from authormodel import read_model

SHELL = (237, 224, 194)
# Eggs, in the units of the nest, one across: place on the floor and heading.
EGGS = ((-0.095, 0.06, 0.4), (0.105, 0.075, 1.6), (0.01, -0.11, 2.7))
FLOOR = -0.115
PATCH = 16


def spare_corner(uvs, tris, size):
    """A square of the texture that no face reads, to paint the shell in."""
    used = np.zeros((size // PATCH, size // PATCH), bool)
    corners = np.clip(uvs[tris] * size / PATCH, 0, size // PATCH - 1e-6)
    for low, high in zip(corners.min(1).astype(int), corners.max(1).astype(int)):
        used[low[1] : high[1] + 1, low[0] : high[0] + 1] = True
    free = np.argwhere(~used)
    assert len(free), "no free square in the texture of the nest"
    return free[0][::-1] * PATCH


def main():
    (points, normals, uvs, tris), image = read_model("r8-v14-nid-vide.glb")
    image = image.resize((modelkit.SIZE, modelkit.SIZE))
    left, top = spare_corner(uvs, tris, modelkit.SIZE)
    ImageDraw.Draw(image).rectangle((left, top, left + PATCH - 1, top + PATCH - 1), fill=SHELL)
    shell = (np.array([left, top]) + PATCH / 2) / modelkit.SIZE

    nest = Part("body", (0, 0, 0))
    nest.points, nest.normals, nest.uvs, nest.tris, nest.count = [points], [normals], [uvs], [tris], len(points)
    for x, z, turn in EGGS:
        dx, dz = np.cos(turn) * 0.03, np.sin(turn) * 0.03
        egg = capsule((x - dx, FLOOR + 0.08, z - dz), (x + dx, FLOOR + 0.088, z + dz), 0.085, 0.07)
        nest.add([egg], lambda placed: np.tile(shell, (len(placed), 1)), 0.006, 0.03)
    write_glb("r8-v13-nid.glb", [nest], image, "scripts/build-nest-models.py")


if __name__ == "__main__":
    main()
