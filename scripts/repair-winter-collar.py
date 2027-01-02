"""Round the fur roll at the nape of the woman's winter coat.

Behind the neck, the outside of the roll goes back through its inside: the two faces cross, and
torn triangles show under a raised hairstyle. These points come back outside. The other points,
the picture and the bones do not change. Running it twice changes nothing.

Usage: python scripts/repair-winter-collar.py
"""
import numpy as np

import outfitglb
from modelkit import TARGETS

COAT = "tenue-peau-f-adulte.glb"
# One half of the coat: where a point is, and where it goes. x goes to the side, y up, z to the front.
MOVES = [
    ((0, 1.540, -0.050), (0, 1.553, -0.066)),
    ((0, 1.539, -0.062), (0, 1.543, -0.074)),
    ((0, 1.530, -0.066), (0, 1.531, -0.078)),
    ((0, 1.520, -0.078), (0, 1.520, -0.084)),
    ((0.042, 1.541, -0.044), (0.042, 1.553, -0.062)),
    ((0.046, 1.539, -0.055), (0.046, 1.544, -0.070)),
    ((0.048, 1.530, -0.060), (0.049, 1.532, -0.074)),
    ((0.051, 1.522, -0.073), (0.051, 1.522, -0.080)),
    ((0.088, 1.538, -0.059), (0.088, 1.541, -0.071)),
]
NEAR = 0.0012


def lit(points, index, normals, moved):
    """New light on the faces that moved. Two points that shared their light still do."""
    _, spot = np.unique(np.c_[points, normals].round(4), axis=0, return_inverse=True)
    spot, faces = spot.ravel(), index.reshape(-1, 3)
    corners = points[faces]
    flat = np.cross(corners[:, 1] - corners[:, 0], corners[:, 2] - corners[:, 0])
    total = np.zeros((spot.max() + 1, 3))
    np.add.at(total, spot[faces.ravel()], np.repeat(flat, 3, 0))
    touched = np.zeros(len(total), bool)
    touched[spot[faces[moved[faces].any(1)].ravel()]] = True
    new = total[spot] / np.maximum(np.linalg.norm(total[spot], axis=1, keepdims=True), 1e-12)
    return np.where(touched[spot][:, None], new, normals)


def floats(doc, blob, name):
    entry = doc["accessors"][doc["meshes"][0]["primitives"][0]["attributes"][name]]
    view = doc["bufferViews"][entry["bufferView"]]
    start = view.get("byteOffset", 0) + entry.get("byteOffset", 0)
    return np.frombuffer(blob, "<f4", entry["count"] * 3, start).reshape(-1, 3).astype(float), start, entry


def repair(path):
    doc, blob = outfitglb.read_glb(path)
    points, start, entry = floats(doc, blob, "POSITION")
    normals, light, _ = floats(doc, blob, "NORMAL")
    index = outfitglb.accessor(doc, blob, doc["meshes"][0]["primitives"][0]["indices"]).ravel()
    after = points.copy()
    for old, new in MOVES:
        for side in {1, -1 if old[0] else 1}:
            after[np.linalg.norm(points - np.array(old) * [side, 1, 1], axis=1) < NEAR] += (np.array(new) - old) * [side, 1, 1]
    moved = (after != points).any(1)
    print(path.name, moved.sum(), "points moved")
    blob = bytearray(blob)
    for data, at in ((after, start), (lit(after, index, normals, moved), light)):
        flat = data.astype("<f4").tobytes()
        blob[at : at + len(flat)] = flat
    # The limits of the coat stay the same: only the binary part changes.
    assert np.allclose([entry["min"], entry["max"]], [after.min(0), after.max(0)], atol=1e-4)
    head = path.read_bytes()
    size = int.from_bytes(head[12:16], "little")
    path.write_bytes(head[: 28 + size] + bytes(blob))


if __name__ == "__main__":
    for folder in TARGETS:
        repair(folder / COAT)
