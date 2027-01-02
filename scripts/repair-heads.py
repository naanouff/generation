"""Close the heads that let the sky show through: a forehead under the parting, a patch at the temple.

The adolescent girl's skull stops at the brows and her hair is parted above it:
a dome rises from the open rim, inside the hair. The adult man misses a few
triangles at the left temple. The skin added follows the head bone.
Running it twice changes nothing.

Usage: python scripts/repair-heads.py
"""
import io
import json
import struct

import numpy as np
from PIL import Image

from modelkit import TARGETS

MARK = "scripts/repair-heads.py"
KINDS = {5121: "u1", 5123: "<u2", 5125: "<u4", 5126: "<f4"}
WIDTHS = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4}
NAMES = ["POSITION", "NORMAL", "TEXCOORD_0", "JOINTS_0", "WEIGHTS_0"]


def read(path):
    data = path.read_bytes()
    size = struct.unpack_from("<I", data, 12)[0]
    return json.loads(data[20 : 20 + size]), data[28 + size :]


def values(doc, blob, index):
    accessor = doc["accessors"][index]
    view = doc["bufferViews"][accessor["bufferView"]]
    kind, width = np.dtype(KINDS[accessor["componentType"]]), WIDTHS[accessor["type"]]
    start = view.get("byteOffset", 0) + accessor.get("byteOffset", 0)
    stride = view.get("byteStride", kind.itemsize * width)
    return np.array(np.ndarray((accessor["count"], width), kind, blob, start, (stride, kind.itemsize)))


def open_rims(points, tris):
    """Each ring of edges that belong to one triangle only, in the order that turns a new face outwards."""
    _, first, weld = np.unique(np.round(points, 5), axis=0, return_index=True, return_inverse=True)
    corners = weld.reshape(-1)[tris]
    edges = {(a, b) for t in corners if len(set(t)) == 3 for a, b in zip(t, np.roll(t, -1))}
    after = {b: a for a, b in edges if (b, a) not in edges}
    rims = []
    while after:
        start = place = next(iter(after))
        rim = []
        while place in after:
            rim.append(first[place])
            place = after.pop(place)
        if place == start:
            rims.append(np.array(rim))
    return rims


def skin_spot(doc, blob, points, uvs, rim):
    """An even spot of the face with the tint of the rim, so the patch does not show."""
    view = doc["bufferViews"][doc["images"][0]["bufferView"]]
    start = view.get("byteOffset", 0)
    picture = np.asarray(Image.open(io.BytesIO(blob[start : start + view["byteLength"]])).convert("RGB"), float)
    size, reach = picture.shape[0], picture.shape[0] // 100
    face = np.flatnonzero((points[:, 1] > 1.66) & (points[:, 2] > 0.1) & (np.abs(points[:, 0]) < 0.1))

    def look(index):
        x, y = (uvs[index] % 1 * size).astype(int)
        return picture[max(0, y - reach) : y + reach + 1, max(0, x - reach) : x + reach + 1].reshape(-1, 3)

    front = rim[points[rim][:, 2] > points[rim][:, 2].max() - 0.03]
    wanted = np.median([np.median(look(index), axis=0) for index in front], axis=0)
    best = None
    for index in face:
        around = look(index)
        tint = around.mean(0)
        if tint[0] < 200 or tint[0] - tint[2] < 60:
            continue
        spread = around.std(0).sum() + np.abs(tint - wanted).sum()
        if best is None or spread < best[0]:
            best = (spread, uvs[index])
    return best[1]


def dome(points, rim, middle, height, steps):
    """Rings that rise from the rim and close above it, as a forehead does under the hair."""
    ring, rows, normals = points[rim], [], []
    for step in range(1, steps + 1):
        turn = step / steps * np.pi / 2
        out = (ring - middle) * [1, 0, 1]
        row = middle * [1, 0, 1] + out * np.cos(turn) + [0, 1, 0] * (ring[:, 1:2] * np.cos(turn) + middle[1] * (1 - np.cos(turn)))
        row = row + np.array([0, height * np.sin(turn), 0])
        side = out / np.maximum(np.linalg.norm(out, axis=1, keepdims=True), 1e-9)
        rows.append(row)
        normals.append(side * np.cos(turn) + np.array([0, np.sin(turn), 0]))
    tris, count = [], len(rim)
    for step in range(steps):
        for k in range(count):
            a, b = step * count + k, step * count + (k + 1) % count
            tris.append((a, b, b + count))
            if step < steps - 1:
                tris.append((a, b + count, a + count))
    return np.concatenate([ring, *rows]), normals, np.array(tris)


def patch(points, rim):
    """A flat fan over a small gap."""
    ring = points[rim]
    count = len(rim)
    return np.concatenate([ring, ring.mean(0)[None]]), np.array([(k, (k + 1) % count, count) for k in range(count)])


def repair(path, build):
    doc, blob = read(path)
    if MARK in doc["asset"].get("generator", ""):
        print(path, "already repaired")
        return
    primitive = doc["meshes"][0]["primitives"][0]
    index = [primitive["attributes"][name] for name in NAMES] + [primitive["indices"]]
    points, normals, uvs, joints, weights, tris = (values(doc, blob, k) for k in index)
    tris = tris.reshape(-1, 3).astype(int)
    rims = open_rims(points.astype(float), tris)
    more, shade, faces = build(points.astype(float), normals.astype(float), rims)
    spot = skin_spot(doc, blob, points, uvs, rims[0] if len(rims) == 1 else skull(points, rims))
    head = next(k for k, node in enumerate(doc["skins"][0]["joints"]) if doc["nodes"][node]["name"] == "Head")
    count = len(more)
    arrays = [
        np.concatenate([points, more.astype("<f4")]),
        np.concatenate([normals, shade.astype("<f4")]),
        np.concatenate([uvs, np.tile(spot, (count, 1)).astype("<f4")]),
        np.concatenate([joints, np.tile([head, 0, 0, 0], (count, 1)).astype(joints.dtype)]),
        np.concatenate([weights, np.tile([1, 0, 0, 0], (count, 1)).astype(weights.dtype)]),
        np.concatenate([tris, faces + len(points)]).reshape(-1, 1).astype("<u2"),
    ]
    fresh = {}
    for place, array in zip(index, arrays):
        accessor = doc["accessors"][place]
        accessor["count"] = len(array)
        accessor["componentType"] = 5123 if array is arrays[-1] else accessor["componentType"]
        if "min" in accessor:
            accessor.update(min=array.min(0).tolist(), max=array.max(0).tolist())
        fresh[accessor["bufferView"]] = array.tobytes()
    out = b""
    for k, view in enumerate(doc["bufferViews"]):
        start = view.get("byteOffset", 0)
        chunk = fresh.get(k, blob[start : start + view["byteLength"]])
        view.update(byteOffset=len(out), byteLength=len(chunk))
        out += chunk + b"\0" * (-len(chunk) % 4)
    doc["buffers"] = [{"byteLength": len(out)}]
    doc["asset"]["generator"] = f"{doc['asset'].get('generator', '')} + {MARK}"
    text = json.dumps(doc, separators=(",", ":")).encode()
    text += b" " * (-len(text) % 4)
    glb = struct.pack("<III", 0x46546C67, 2, 28 + len(text) + len(out)) + struct.pack("<II", len(text), 0x4E4F534A) + text
    path.write_bytes(glb + struct.pack("<II", len(out), 0x004E4942) + out)
    print(path, len(faces), "triangles added")


def skull(points, rims):
    """The rim of the skull comes further forward than the hair's."""
    return max((r for r in rims if len(r) > 20), key=lambda r: points[r][:, 2].max())


def forehead(points, normals, rims):
    rim = skull(points, rims)
    more, rows, faces = dome(points, rim, np.array([0, 1.735, 0.07]), 0.105, 6)
    return more, np.concatenate([normals[rim], *rows]), faces


def temple(points, normals, rims):
    more, faces = patch(points, rims[0])
    out = more.mean(0) - [0, 1.75, 0]
    return more, np.tile(out / np.linalg.norm(out), (len(more), 1)), faces


if __name__ == "__main__":
    for folder in TARGETS:
        repair(folder / "corps-f-adolescente.glb", forehead)
        repair(folder / "corps-h-adulte.glb", temple)
