"""Gather the wood, stone, baskets, jars and carrots of the author, and add the missing food.

The game stacks these pieces one by one, so that a stock shows how much it holds.
Every piece is in metres and stands on y = 0.

Usage: python scripts/build-stock-models.py
"""
import io
import json
import struct

import numpy as np
from PIL import Image

import modelkit
from modelkit import ROOT, capsule, surface_nets, write_glb

SOURCE = ROOT / "documentation" / "mocup" / "models"
ATLAS = 1024
# Where each source texture lands in the atlas: left, top, size.
LOG, BASKET = (0, 0, 512), (512, 0, 512)
STONE, FIREWOOD, BEAM, PLANK = (0, 512, 256), (256, 512, 256), (0, 768, 256), (256, 768, 256)
CARROT, JAR, PAINT = (512, 512, 256), (768, 512, 256), (512, 768, 512)
COLORS = {
    "berry": (0.80, 0.10, 0.12),
    "leaf": (0.25, 0.52, 0.13),
    "egg": (0.93, 0.88, 0.76),
    "meat": (0.66, 0.24, 0.18),
    "bone": (0.93, 0.89, 0.78),
    "dried": (0.40, 0.17, 0.10),
    "straw": (0.78, 0.60, 0.33),
    "fur": (0.42, 0.27, 0.16),
    "scraped": (0.80, 0.66, 0.48),
    "sewn": (0.62, 0.43, 0.26),
    "fish": (0.44, 0.56, 0.62),
}


def read_model(name, mesh_name=None):
    data = (SOURCE / name).read_bytes()
    length = struct.unpack("<I", data[12:16])[0]
    doc, blob = json.loads(data[20 : 20 + length]), data[28 + length :]

    def accessor(index):
        entry = doc["accessors"][index]
        view = doc["bufferViews"][entry["bufferView"]]
        kind = {5126: "<f4", 5125: "<u4", 5123: "<u2"}[entry["componentType"]]
        width = {"VEC3": 3, "VEC2": 2, "SCALAR": 1}[entry["type"]]
        size = np.dtype(kind).itemsize
        stride = view.get("byteStride", width * size)
        start = view.get("byteOffset", 0) + entry.get("byteOffset", 0)
        rows = [np.frombuffer(blob, kind, width, start + i * stride) for i in range(entry["count"])] if stride != width * size else None
        flat = np.stack(rows) if rows else np.frombuffer(blob, kind, entry["count"] * width, start).reshape(-1, width)
        return flat[:, 0] if width == 1 else flat

    node = next(n for n in doc["nodes"] if "mesh" in n and mesh_name in (None, n.get("name")))
    primitive = doc["meshes"][node["mesh"]]["primitives"][0]
    points, normals, uvs = (accessor(primitive["attributes"][k]).astype(float) for k in ("POSITION", "NORMAL", "TEXCOORD_0"))
    x, y, z, w = node.get("rotation", (0, 0, 0, 1))
    turn = np.array(
        [
            [1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)],
            [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)],
            [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)],
        ]
    )
    tris = accessor(primitive["indices"]).astype(int).reshape(-1, 3)
    picture = doc["textures"][doc["materials"][0]["pbrMetallicRoughness"]["baseColorTexture"]["index"]]
    source = picture.get("extensions", {}).get("EXT_texture_webp", picture).get("source")
    view = doc["bufferViews"][doc["images"][source]["bufferView"]]
    image = Image.open(io.BytesIO(blob[view.get("byteOffset", 0) :][: view["byteLength"]])).convert("RGB")
    return (points @ turn.T, normals @ turn.T, uvs, tris), image


def pieces(model):
    """Split a mesh into its loose pieces, the largest first."""
    points, normals, uvs, tris = model
    _, welded = np.unique(np.round(points, 4), axis=0, return_inverse=True)
    group = np.arange(welded.max() + 1)
    corners = welded.reshape(-1)[tris]
    while True:
        lowest = group[corners].min(1)
        before = group.copy()
        for corner in range(3):
            np.minimum.at(group, corners[:, corner], lowest)
        if np.array_equal(before, group):
            break
    owner = group[corners[:, 0]]
    names, counts = np.unique(owner, return_counts=True)
    return [take(model, tris[owner == name]) for name in names[np.argsort(-counts)]]


def take(model, tris):
    points, normals, uvs, _ = model
    used, local = np.unique(tris, return_inverse=True)
    return points[used], normals[used], uvs[used], local.reshape(-1, 3)


def join(parts):
    offsets = np.cumsum([0, *[len(p[0]) for p in parts[:-1]]])
    return tuple(np.concatenate([p[k] for p in parts]) for k in range(3)) + (
        np.concatenate([p[3] + o for p, o in zip(parts, offsets)]),
    )


def extent(piece):
    return piece[0].max(0) - piece[0].min(0)


def center(piece):
    return (piece[0].max(0) + piece[0].min(0)) / 2


class Piece:
    """What `write_glb` needs: a name, a pivot and arrays."""

    def __init__(self, name, piece, scale, slot):
        points, normals, uvs, tris = piece
        points = points * scale
        middle = (points.max(0) + points.min(0)) / 2
        left, top, size = slot or (0, 0, ATLAS)
        self.name, self.pivot = name, np.zeros(3)
        self.data = (
            points - [middle[0], points[:, 1].min(), middle[2]],
            normals,
            (np.mod(uvs, 1) if slot else uvs) * size / ATLAS + np.array([left, top]) / ATLAS,
            tris,
        )

    def arrays(self):
        points, normals, uvs, tris = self.data
        return points.astype("<f4"), normals.astype("<f4"), uvs.astype("<f4"), tris.astype("<u4").reshape(-1)


def laid(model, size):
    """Lay a piece along z and give it this width, height and length, in metres."""
    points, normals, uvs, tris = model
    if np.ptp(points[:, 0]) > np.ptp(points[:, 2]):
        turn = np.array([[0, 0, -1], [0, 1, 0], [1, 0, 0]])
        points, normals = points @ turn.T, normals @ turn.T
    scale = np.array(size) / np.ptp(points, axis=0)
    normals = normals / scale
    return points * scale, normals / np.linalg.norm(normals, axis=1, keepdims=True), uvs, tris


def matched(image, model, keep=0.35):
    """Bring a texture to the average colour of another, keeping its light and a share of its hues."""
    pixels = np.asarray(image).astype(float)
    grey = pixels.mean(2, keepdims=True)
    pixels = grey + (pixels - grey) * keep
    target = np.asarray(model).astype(float).reshape(-1, 3).mean(0)
    return Image.fromarray(np.clip(pixels * target / pixels.reshape(-1, 3).mean(0), 0, 255).astype("u1"))


def painted(color, shapes, cell=0.012, blend=0.004):
    points, normals, tris = surface_nets(shapes, blend, cell)
    left, top, size = PAINT
    row = (list(COLORS).index(color) + 0.5) / len(COLORS)
    uv = np.array([left + size / 2, top + size / 2 * row]) / ATLAS
    return points, normals, np.tile(uv, (len(points), 1)), tris


def berries():
    spots = [(0, 0.045, 0), (0.06, 0.04, 0.02), (-0.045, 0.04, 0.045), (-0.03, 0.04, -0.05), (0.01, 0.095, 0.005)]
    fruit = [capsule(s, (s[0], s[1] + 0.002, s[2]), 0.04, 0.04) for s in spots]
    leaf = capsule((0.0, 0.135, 0.0), (0.07, 0.14, 0.03), 0.026, 0.008, (1, 0.35, 1))
    return join([painted("berry", fruit, 0.0135), painted("leaf", [leaf], 0.01)])


def haunch():
    flesh = [capsule((0, 0.10, 0), (0, 0.17, 0.02), 0.095, 0.06), capsule((0, 0.17, 0.02), (0, 0.25, 0.04), 0.06, 0.035)]
    bone = [
        capsule((0, 0.24, 0.04), (0, 0.33, 0.055), 0.02, 0.02),
        capsule((-0.018, 0.34, 0.057), (0.018, 0.34, 0.057), 0.024, 0.024),
    ]
    return join([painted("meat", flesh, 0.02, 0.03), painted("bone", bone, 0.012, 0.01)])


def strips():
    meat = [
        capsule((x, 0.03, z), (x * 1.9, 0.31, z * 1.9), 0.034, 0.026, (1, 1, 0.4))
        for x, z in ((-0.045, 0.012), (0.0, -0.014), (0.045, 0.012))
    ]
    tie = [capsule((-0.075, 0.14, 0), (0.075, 0.14, 0), 0.03, 0.03, (1, 0.5, 1))]
    return join([painted("dried", meat, 0.014), painted("straw", tie, 0.011)])


def fish():
    """A whole fish, tail up, leaning out of its basket."""
    body = [capsule((0, 0.085, 0), (0, 0.2, 0), 0.062, 0.035, (0.55, 1, 1))]
    tail = [capsule((0, 0.25, 0), (0, 0.3, side), 0.02, 0.016, (0.6, 1, 1)) for side in (-0.05, 0.05)]
    return painted("fish", body + tail, 0.012, 0.02)


def egg():
    return painted("egg", [capsule((0, 0.055, 0), (0, 0.078, 0), 0.052, 0.04)], 0.014)


def folded(color, tie=None):
    """A hide folded flat, eight centimetres thick."""
    slab = [capsule((-0.13, 0.04, z), (0.13, 0.04, z), 0.125, 0.125, (1, 0.32, 1)) for z in (-0.09, 0.09)]
    parts = [painted(color, slab, 0.045, 0.02)]
    if tie:
        parts.append(painted(tie, [capsule((0, 0.048, -0.2), (0, 0.048, 0.2), 0.036, 0.036, (1, 0.95, 1))], 0.022))
    return join(parts)


def main():
    atlas = Image.new("RGB", (ATLAS, ATLAS))
    log, log_skin = read_model("r8-s23-buche.glb")
    stone, stone_skin = read_model("r8-s24-pierre-taillee.glb")
    firewood, firewood_skin = read_model("r8-s25-bois-chauffage.glb")
    beam, beam_skin = read_model("r8-s26-poutre.glb")
    plank, plank_skin = read_model("r8-s27-planche.glb")
    paniers, basket_skin = read_model("r8-s4-paniers.glb")
    # The rocks of the valley are grey: so is the stone cut from them.
    stone_skin = matched(stone_skin, read_model("r8-r1-gros-bloc.glb")[1])
    bunch, carrot_skin = read_model("r8-v11-carotte-sauvage.glb")
    carried, jar_skin = read_model("r8-o10-jarre-eau.glb")
    for image, (left, top, size) in ((log_skin, LOG), (basket_skin, BASKET), (stone_skin, STONE), (firewood_skin, FIREWOOD), (beam_skin, BEAM), (plank_skin, PLANK), (carrot_skin, CARROT), (jar_skin, JAR)):
        atlas.paste(image.resize((size, size), Image.Resampling.LANCZOS), (left, top))
    left, top, size = PAINT
    for index, color in enumerate(COLORS.values()):
        swatch = tuple(int(c * 255) for c in color)
        atlas.paste(swatch, (left, top + round(index * size / 2 / len(COLORS)), left + size, top + round((index + 1) * size / 2 / len(COLORS))))

    # The pot and the rope of its neck: the carrying cord stays in the hand.
    pot = join(pieces(carried)[:2])
    basket = max(pieces(paniers), key=lambda p: extent(p)[0])
    roots = pieces(bunch)
    # Four roots, then their leaves.
    carrot = roots[0]
    leaves = sorted(roots[4:], key=lambda p: np.linalg.norm((center(p) - center(carrot))[[0, 2]]))[:3]

    write_glb(
        "r8-s10-reserves.glb",
        [
            Piece("log", laid(log, (0.2, 0.19, 0.7)), 1, LOG),
            Piece("stone", laid(stone, (0.275, 0.2, 0.34)), 1, STONE),
            Piece("firewood", laid(firewood, (0.19, 0.11, 0.38)), 1, FIREWOOD),
            Piece("beam", laid(beam, (0.24, 0.22, 1.15)), 1, BEAM),
            Piece("plank", laid(plank, (0.42, 0.1, 1.1)), 1, PLANK),
            Piece("basket", basket, 0.56 / extent(basket)[0], BASKET),
            Piece("jar", pot, 0.48 / extent(pot)[1], JAR),
            Piece("vegetable", join([carrot, *leaves]), 0.45, CARROT),
            Piece("fruit", berries(), 1, None),
            Piece("egg", egg(), 1, None),
            Piece("meat", haunch(), 1, None),
            Piece("fish", fish(), 1, None),
            Piece("dried", strips(), 1, None),
            Piece("hide", folded("fur"), 1, None),
            Piece("scrapedHide", folded("scraped"), 1, None),
            Piece("outfit", folded("sewn", "straw"), 1, None),
        ],
        atlas,
        "scripts/build-stock-models.py",
    )


if __name__ == "__main__":
    main()
