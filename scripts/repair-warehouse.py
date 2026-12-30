"""Close the warehouse: drop the loose panels that stick out of the roof, and set real walls.

The walls stand just behind the beams, facing out, and rise under the thatch.
Running it twice changes nothing: the walls it adds carry their own mesh.

Usage: python scripts/repair-warehouse.py
"""
import json
import struct

import numpy as np

from modelkit import TARGETS

NAME = "r8-s8-entrepot.glb"
MARK = "scripts/repair-warehouse.py"
# The straw of the front wall in the atlas: u follows the height, v the width.
STRAW_U, STRAW_V = (0.275, 0.345), (0.865, 0.915)
LEFT, RIGHT, BACK, FRONT, FLOOR = -0.27, 0.287, -0.408, 0.362, 0.085
EAVES = 0.4


def read(path):
    data = path.read_bytes()
    size = struct.unpack_from("<I", data, 12)[0]
    return json.loads(data[20 : 20 + size]), data[28 + size :]


def values(doc, blob, index, kind, width):
    accessor = doc["accessors"][index]
    view = doc["bufferViews"][accessor["bufferView"]]
    start = view.get("byteOffset", 0) + accessor.get("byteOffset", 0)
    stride = view.get("byteStride", np.dtype(kind).itemsize * width)
    rows = np.ndarray((accessor["count"], width), kind, blob, start, (stride, np.dtype(kind).itemsize))
    return np.array(rows)


def islands(points, tris):
    """Triangles that touch, seams included, share a number."""
    _, weld = np.unique(np.round(points, 4), axis=0, return_inverse=True)
    parent = np.arange(weld.max() + 1)

    def root(k):
        while parent[k] != k:
            parent[k] = parent[parent[k]]
            k = parent[k]
        return k

    corners = weld.reshape(-1)[tris]
    for a, b, c in corners:
        parent[root(b)] = root(a)
        parent[root(c)] = root(a)
    return np.array([root(a) for a in corners[:, 0]])


def loose_panels(points, tris):
    ids = islands(points, tris)
    area = np.linalg.norm(np.cross(points[tris[:, 1]] - points[tris[:, 0]], points[tris[:, 2]] - points[tris[:, 0]]), axis=1) / 2
    names, counts = np.unique(ids, return_counts=True)
    flat = [n for n, c in zip(names, counts) if c == 2 and area[ids == n].sum() > 0.2]
    return np.isin(ids, flat), ids[~np.isin(ids, flat)]


def roof_line(points, tris, ids):
    """Height of the thatch across the width, half way through its thickness."""
    names, counts = np.unique(ids, return_counts=True)
    roof = points[np.unique(tris[ids == names[counts.argmax()]])]

    def height(x):
        near = roof[np.abs(roof[:, 0] - x) < 0.02]
        near = near[np.abs(near[:, 2]) < 0.3]
        return max(FLOOR, near[:, 1].max() - 0.022)

    return height


def quad(corners, normal):
    a, b, c, d = corners
    uv = [(STRAW_U[0], STRAW_V[0]), (STRAW_U[0], STRAW_V[1]), (STRAW_U[1], STRAW_V[1]), (STRAW_U[1], STRAW_V[0])]
    facing = np.dot(np.cross(np.subtract(b, a), np.subtract(c, a)), normal) > 0
    return [a, b, c, d], [normal] * 4, uv, [(0, 1, 2), (0, 2, 3)] if facing else [(0, 2, 1), (0, 3, 2)]


def walls(height):
    quads = []
    cuts = np.linspace(BACK, FRONT, 7)
    for x, side in ((LEFT, -1), (RIGHT, 1)):
        for near, far in zip(cuts, cuts[1:]):
            quads.append(quad([(x, FLOOR, near), (x, FLOOR, far), (x, EAVES, far), (x, EAVES, near)], (side, 0, 0)))
    cuts = np.linspace(LEFT, RIGHT, 13)
    for z, side in ((BACK, -1), (FRONT, 1)):
        for near, far in zip(cuts, cuts[1:]):
            low, high = height(near), height(far)
            split = min(low, high, EAVES - 0.05)
            quads.append(quad([(near, FLOOR, z), (far, FLOOR, z), (far, split, z), (near, split, z)], (0, 0, side)))
            quads.append(quad([(near, split, z), (far, split, z), (far, high, z), (near, low, z)], (0, 0, side)))
    points, normals, uvs, tris = [], [], [], []
    for corner, normal, uv, faces in quads:
        tris += [[i + len(points) for i in face] for face in faces]
        points += corner
        normals += normal
        uvs += uv
    return [np.array(k, "<f4") for k in (points, normals, uvs)] + [np.array(tris)]


def repair(path):
    doc, blob = read(path)
    if MARK in doc["asset"].get("generator", ""):
        print(path, "already repaired")
        return
    primitive = doc["meshes"][0]["primitives"][0]
    names = primitive["attributes"]
    points = values(doc, blob, names["POSITION"], "<f4", 3)
    normals = values(doc, blob, names["NORMAL"], "<f4", 3)
    uvs = values(doc, blob, names["TEXCOORD_0"], "<f4", 2)
    kind = {5123: "<u2", 5125: "<u4"}[doc["accessors"][primitive["indices"]]["componentType"]]
    tris = values(doc, blob, primitive["indices"], kind, 1).reshape(-1, 3).astype(int)

    loose, ids = loose_panels(points, tris)
    kept = tris[~loose]
    more = walls(roof_line(points, kept, ids))
    tris = np.concatenate([kept, more[3] + len(points)])
    arrays = [np.concatenate(pair).astype("<f4") for pair in ((points, more[0]), (normals, more[1]), (uvs, more[2]))]
    used, tris = np.unique(tris, return_inverse=True)
    arrays = [a[used] for a in arrays] + [tris.reshape(-1).astype("<u4")]

    picture = doc["bufferViews"][doc["images"][0]["bufferView"]]
    start = picture.get("byteOffset", 0)
    chunks = [a.tobytes() for a in arrays] + [blob[start : start + picture["byteLength"]]]
    views, out = [], b""
    for chunk in chunks:
        views.append({"buffer": 0, "byteOffset": len(out), "byteLength": len(chunk)})
        out += chunk + b"\0" * (-len(chunk) % 4)
    doc["bufferViews"] = views
    doc["images"][0]["bufferView"] = 4
    shapes = [(5126, "VEC3"), (5126, "VEC3"), (5126, "VEC2"), (5125, "SCALAR")]
    doc["accessors"] = [
        {"bufferView": k, "componentType": code, "type": shape, "count": len(arrays[k])} for k, (code, shape) in enumerate(shapes)
    ]
    doc["accessors"][0].update(min=arrays[0].min(0).tolist(), max=arrays[0].max(0).tolist())
    primitive["attributes"] = {"POSITION": 0, "NORMAL": 1, "TEXCOORD_0": 2}
    primitive["indices"] = 3
    doc["buffers"] = [{"byteLength": len(out)}]
    doc["asset"]["generator"] = f"{doc['asset'].get('generator', '')} + {MARK}"
    text = json.dumps(doc, separators=(",", ":")).encode()
    text += b" " * (-len(text) % 4)
    glb = struct.pack("<III", 0x46546C67, 2, 28 + len(text) + len(out)) + struct.pack("<II", len(text), 0x4E4F534A) + text
    path.write_bytes(glb + struct.pack("<II", len(out), 0x004E4942) + out)
    print(path, loose.sum(), "loose triangles removed,", len(more[3]), "added")


if __name__ == "__main__":
    for folder in TARGETS:
        repair(folder / NAME)
