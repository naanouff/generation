"""Flatten the chest of the winter coat of the man and of the teenage boy.

The author's picture paints a round light on each side of the chest, with folds turning around it,
and the leather bulges above a tight waist: it reads as breasts. The leather gets an even light
there, its folds nearly go, the waist gets wider and the chest flatter, so the coat falls straight.
A coat already repaired is left alone.

Usage: python scripts/repair-winter-chest.py
"""
import io
import json
import struct

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates

import outfitglb
from modelkit import TARGETS

COATS = ["tenue-peau-h-adulte.glb", "tenue-peau-h-adolescent.glb"]
MARK = "chest"
# The chest, in metres: half width, bottom, top, and the soft edge around it.
HALF, LOW, HIGH, EDGE = 0.215, 1.05, 1.43, 0.045
# The light is evened at the size of the painted rounds, and kept at the size of the whole chest.
ROUND, WHOLE, CELL = 0.022, 0.16, 0.002
FOLDS = 0.2
# The rounds were lighter than the sleeves, their edges darker: the even light sits between.
LIFT = 0.14
# The waist: height, reach and how much wider.
WAIST, REACH, WIDER = 1.04, 0.085, 0.17
# The bulge on each side of the chest: distance from the middle, height, reach of both, and how far it goes back.
BULGE = {"away": 0.13, "height": 1.23, "wide": 0.05, "tall": 0.06, "back": 0.014}


def spread(uvs, faces, points, size):
    """Where each texel sits on the coat, and which texels are used."""
    place, used = np.zeros((size, size, 3)), np.zeros((size, size), bool)
    for face in faces:
        a, b, c = uvs[face] * size - 0.5
        low = np.maximum(np.floor(np.min([a, b, c], 0)).astype(int) - 1, 0)
        high = np.minimum(np.ceil(np.max([a, b, c], 0)).astype(int) + 2, size)
        area = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
        if abs(area) < 1e-9 or (high <= low).any():
            continue
        x, y = np.meshgrid(np.arange(low[0], high[0]), np.arange(low[1], high[1]))
        v = ((x - a[0]) * (c[1] - a[1]) - (y - a[1]) * (c[0] - a[0])) / area
        w = ((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0])) / area
        near = 1.5 / np.sqrt(abs(area))
        inside = (v >= -near) & (w >= -near) & (v + w <= 1 + near)
        spot = points[face[0]] + v[..., None] * (points[face[1]] - points[face[0]]) + w[..., None] * (points[face[2]] - points[face[0]])
        place[y[inside], x[inside]], used[y[inside], x[inside]] = spot[inside], True
    return place, used


def rising(value):
    value = np.clip(value, 0, 1)
    return value * value * (3 - 2 * value)


def evened(picture, place, used):
    """The leather of the chest, without its rounds of light."""
    x, y, z = np.moveaxis(place, -1, 0)
    part = used * rising((HALF - abs(x)) / EDGE) * rising((y - LOW) / EDGE) * rising((HIGH - y) / EDGE) * rising((z + 0.02) / 0.03)
    light = picture @ [0.3, 0.59, 0.11]
    strength = 1 - picture.min(-1) / np.maximum(picture.max(-1), 1e-6)
    # Neither fur nor bone, which are pale, nor their dark holes and stitches.
    leather = rising((strength - 0.3) / 0.08) * rising((light - 0.16) / 0.08)
    seen = (part > 0) & (leather > 0.5)
    shape = tuple(int(round(v / CELL)) + 1 for v in (HIGH - LOW, 2 * HALF))
    at = np.stack([(y - LOW) / CELL, (x + HALF) / CELL])
    row, col = np.round(at[:, seen]).astype(int).clip(0, np.array(shape)[:, None] - 1)
    total, count = np.zeros(shape), np.zeros(shape)
    np.add.at(total, (row, col), np.log(light[seen]))
    np.add.at(count, (row, col), 1)
    total, count = total / np.maximum(count, 1), (count > 0).astype(float)

    def smooth(reach):
        blur = [gaussian_filter(field, reach / CELL, mode="nearest") for field in (total * count, count)]
        return map_coordinates(blur[0] / np.maximum(blur[1], 1e-6), at, order=1, mode="nearest")

    near = smooth(ROUND)
    # One light for each height: a light that changes from side to side would still draw two rounds.
    rows = [gaussian_filter(field.sum(1), WHOLE / CELL, mode="nearest") for field in (total * count, count)]
    whole = np.interp(at[0], np.arange(shape[0]), rows[0] / np.maximum(rows[1], 1e-6))
    wanted = whole + LIFT + FOLDS * (np.log(np.maximum(light, 1e-3)) - near)
    gain = np.exp((wanted - np.log(np.maximum(light, 1e-3))) * part * leather)
    return np.clip(picture * gain[..., None], 0, 1)


def widened(points, normals):
    """A wider waist: x' = x f(y). The light turns with the surface."""
    bump = WIDER * np.exp(-(((points[:, 1] - WAIST) / REACH) ** 2) / 2) * rising((0.3 - abs(points[:, 0])) / 0.05)
    slope = -bump * (points[:, 1] - WAIST) / REACH**2
    after, turned = points.copy(), normals.copy()
    after[:, 0] *= 1 + bump
    turned[:, 0] /= 1 + bump
    turned[:, 1] -= points[:, 0] * slope * turned[:, 0]
    return after, turned / np.linalg.norm(turned, axis=1, keepdims=True)


def flattened(points, normals):
    """The bulge on each side goes back into the chest: z' = z - g(x, y)."""
    x, y, z = points.T
    side, height = (abs(x) - BULGE["away"]) / BULGE["wide"], (y - BULGE["height"]) / BULGE["tall"]
    push = BULGE["back"] * np.exp(-(side**2 + height**2) / 2) * rising(z / 0.04)
    after, turned = points.copy(), normals.copy()
    after[:, 2] -= push
    turned[:, 0] -= normals[:, 2] * push * side / BULGE["wide"] * np.sign(x)
    turned[:, 1] -= normals[:, 2] * push * height / BULGE["tall"]
    return after, turned / np.linalg.norm(turned, axis=1, keepdims=True)


def repair(path):
    doc, blob = outfitglb.read_glb(path)
    if doc["asset"].get("extras", {}).get(MARK):
        print(path.name, "already flat")
        return
    shape = doc["meshes"][0]["primitives"][0]
    names = shape["attributes"]
    points, normals, uvs = (outfitglb.accessor(doc, blob, names[name]) for name in ("POSITION", "NORMAL", "TEXCOORD_0"))
    faces = outfitglb.accessor(doc, blob, shape["indices"]).reshape(-1, 3)
    view = doc["bufferViews"][doc["images"][0]["bufferView"]]
    start = view["byteOffset"]
    assert start == max(entry["byteOffset"] for entry in doc["bufferViews"]), "the picture comes last"
    image = Image.open(io.BytesIO(blob[start : start + view["byteLength"]])).convert("RGB")
    picture = evened(np.asarray(image) / 255, *spread(uvs, faces, points, image.width))
    after, turned = flattened(*widened(points, normals))

    held = bytearray(blob[:start])
    for name, data in (("POSITION", after), ("NORMAL", turned)):
        entry = doc["accessors"][names[name]]
        at = doc["bufferViews"][entry["bufferView"]].get("byteOffset", 0) + entry.get("byteOffset", 0)
        flat = data.astype("<f4").tobytes()
        held[at : at + len(flat)] = flat
    entry = doc["accessors"][names["POSITION"]]
    entry["min"], entry["max"] = after.min(0).tolist(), after.max(0).tolist()
    out = io.BytesIO()
    Image.fromarray((picture * 255).round().astype(np.uint8)).save(out, "WEBP", quality=92)
    view["byteLength"] = len(out.getvalue())
    held += out.getvalue() + b"\0" * (-len(out.getvalue()) % 4)
    doc["buffers"][0]["byteLength"] = len(held)
    doc["asset"].setdefault("extras", {})[MARK] = "flat"
    text = json.dumps(doc, separators=(",", ":")).encode()
    text += b" " * (-len(text) % 4)
    head = struct.pack("<III", 0x46546C67, 2, 28 + len(text) + len(held)) + struct.pack("<II", len(text), 0x4E4F534A)
    path.write_bytes(head + text + struct.pack("<II", len(held), 0x004E4942) + bytes(held))
    print(path.name, "flattened")


if __name__ == "__main__":
    for folder in TARGETS:
        for coat in COATS:
            repair(folder / coat)
