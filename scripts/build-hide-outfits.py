"""Build the placeholder hide outfit of the bodies that have none from the author: a belted tunic with short sleeves and legs, trimmed with fur.

The outfit is cut out of the body itself: its skin from the neck to mid thigh,
pushed outwards. It keeps the bones and the weights of the body, so it follows
every clip without one of its own.

Usage: python scripts/build-hide-outfits.py
"""
import io
import json
import struct

import numpy as np

from modelkit import SIZE, STRIP, SWATCHES, TARGETS, paint_atlas

BODIES = ["h-adulte", "h-adolescent", "f-adolescente", "h-enfant", "f-enfant"]
FUR, CORD = range(2)
COLORS = [(0.88, 0.80, 0.66), (0.42, 0.28, 0.16)]
SLEEVE, LEGGING = 0.62, 0.62  # share of the upper arm and of the thigh
TRIM = 0.3
CLOTH, THICK = 0.024, 0.040  # metres from the skin: hide, then fur


def read_glb(path):
    data = path.read_bytes()
    size = struct.unpack_from("<I", data, 12)[0]
    return json.loads(data[20 : 20 + size]), data[28 + size :]


def accessor(doc, blob, index):
    entry = doc["accessors"][index]
    view = doc["bufferViews"][entry["bufferView"]]
    kind = {5121: "u1", 5123: "<u2", 5125: "<u4", 5126: "<f4"}[entry["componentType"]]
    width = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4, "MAT4": 16}[entry["type"]]
    step = view.get("byteStride", np.dtype(kind).itemsize * width)
    start = view.get("byteOffset", 0) + entry.get("byteOffset", 0)
    rows = np.ndarray((entry["count"], width), kind, blob, start, (step, np.dtype(kind).itemsize))
    return rows.astype(float) if kind == "<f4" else rows.astype(int)


def smooth_normals(points, triangles):
    """One normal per place, even where the body is cut for its texture."""
    _, place = np.unique(np.round(points, 4), axis=0, return_inverse=True)
    place = place.reshape(-1)
    a, b, c = (points[triangles[:, k]] for k in range(3))
    face = np.cross(b - a, c - a)
    total = np.zeros((place.max() + 1, 3))
    for k in range(3):
        np.add.at(total, place[triangles[:, k]], face)
    total /= np.maximum(np.linalg.norm(total, axis=1, keepdims=True), 1e-9)
    return total[place]


class Cloth:
    """Triangles whose corners carry any number of values, cut along a level of one of them."""

    def __init__(self, values, triangles):
        self.values, self.triangles = values, triangles

    def cut(self, level_of, keep_below):
        level = level_of(self.values)
        rows, made, triangles = [self.values], {}, []
        count = len(self.values)

        def crossing(i, j):
            nonlocal count
            key = (min(i, j), max(i, j))
            if key not in made:
                i, j = key
                t = level[i] / (level[i] - level[j])
                rows.append((self.values[i] * (1 - t) + self.values[j] * t)[None])
                made[key] = count
                count += 1
            return made[key]

        for corners in self.triangles:
            up = [level[i] >= 0 for i in corners]
            if all(up) or (not any(up) and keep_below):
                triangles.append(corners)
                continue
            if not any(up):
                continue
            lone = next(k for k in range(3) if up.count(up[k]) == 1)
            a, b, c = corners[lone], corners[(lone + 1) % 3], corners[(lone + 2) % 3]
            ab, ac = crossing(a, b), crossing(a, c)
            if up[lone] or keep_below:
                triangles.append([a, ab, ac])
            if not up[lone] or keep_below:
                triangles += [[ab, b, c], [ab, c, ac]]
        self.values, self.triangles = np.concatenate(rows), np.array(triangles)


def coverage(points, weights, bones):
    """1 well inside the outfit, 0 on its edge, below 0 on bare skin."""

    def along(bone, tip, share):
        start, end = bones[bone][0], bones[tip][0]
        axis = end - start
        return np.clip((share - (points - start) @ axis / (axis @ axis)) * 2.6, -1, 1)

    total = np.zeros(len(points))
    for name, (_, index) in bones.items():
        if name in ("Hips", "Spine", "Spine01", "Spine02", "LeftShoulder", "RightShoulder"):
            cover = 1
        elif name.endswith("ForeArm") or not name.endswith(("Arm", "UpLeg")):
            cover = -1
        else:
            side = "Left" if name.startswith("Left") else "Right"
            cover = along(name, side + ("ForeArm" if name.endswith("Arm") else "Leg"), SLEEVE if name.endswith("Arm") else LEGGING)
        total += weights[:, index] * cover
    return total


def build(body, atlas):
    doc, blob = read_glb(TARGETS[0] / f"corps-{body}.glb")
    shape = doc["meshes"][0]["primitives"][0]
    read = lambda name: accessor(doc, blob, shape["attributes"][name])
    points, joints = read("POSITION"), read("JOINTS_0")
    share = read("WEIGHTS_0")
    triangles = accessor(doc, blob, shape["indices"]).reshape(-1, 3)
    skin = doc["skins"][0]
    inverse = accessor(doc, blob, skin["inverseBindMatrices"])
    bones = {
        doc["nodes"][node]["name"]: (np.linalg.inv(inverse[k].reshape(4, 4).T)[:3, 3], k)
        for k, node in enumerate(skin["joints"])
    }
    weights = np.zeros((len(points), len(bones)))
    for k in range(4):
        np.add.at(weights, (np.arange(len(points)), joints[:, k]), share[:, k])
    arms = weights[:, [k for name, (_, k) in bones.items() if "Arm" in name or "Hand" in name]].sum(1)
    normals = smooth_normals(points, triangles)
    waist = (bones["Spine02"][0] * 0.55 + bones["Spine01"][0] * 0.45)[1]

    cloth = Cloth(np.column_stack([points, normals, coverage(points, weights, bones), arms, weights]), triangles)
    cloth.cut(lambda v: v[:, 6], False)
    for level in (TRIM / 2, TRIM):
        cloth.cut(lambda v: v[:, 6] - level, True)
    for edge in (-0.022, 0.022):
        cloth.cut(lambda v: v[:, 1] - waist - edge, True)
    v, tris = cloth.values, cloth.triangles

    middle = v[tris].mean(1)
    fur = middle[:, 6] < TRIM
    belt = ~fur & (np.abs(middle[:, 1] - waist) < 0.022) & (middle[:, 7] < 0.4)
    bands = np.where(fur, 1, np.where(belt, 2, 0))
    trim = 1 - np.abs(np.clip(v[:, 6] / TRIM, 0, 1) * 2 - 1)
    push = np.where(v[:, 6] < TRIM, 0.012 + (THICK - 0.012) * np.sqrt(trim), CLOTH)
    push = np.where(v[:, 6] >= TRIM - 1e-6, CLOTH, push)
    tight = np.clip(1 - np.abs(v[:, 1] - waist) / 0.05, 0, 1) * (v[:, 7] < 0.4)
    push = push - 0.012 * tight
    placed = v[:, :3] + v[:, 3:6] * push[:, None]
    shade = smooth_normals(placed, tris)

    corner = np.stack([tris.reshape(-1), np.repeat(bands, 3)], 1)
    used, index = np.unique(corner, axis=0, return_inverse=True)
    index = index.reshape(-1)
    source, band = used[:, 0], used[:, 1]
    p, w = placed[source], v[source][:, 8:]
    around = np.abs(np.arctan2(p[:, 0], p[:, 2])) / np.pi
    low, high = p[:, 1].min(), p[:, 1].max()
    uv = np.stack([0.02 + 0.96 * around, (0.02 + 0.96 * (high - p[:, 1]) / (high - low)) * (SIZE - STRIP - 4) / SIZE], -1)
    for number, swatch in ((1, FUR), (2, CORD)):
        uv[band == number] = ((swatch + 0.5) / SWATCHES, 1 - STRIP / SIZE / 2)
    strongest = np.argsort(-w, axis=1)[:, :4]
    held = np.take_along_axis(w, strongest, 1)
    held /= held.sum(1, keepdims=True)
    write(body, doc, inverse, atlas, p, shade[source], uv, strongest, held, index)


def write(body, source, inverse, atlas, points, normals, uvs, joints, weights, index, folders=TARGETS):
    picture = io.BytesIO()
    atlas.save(picture, "WEBP", quality=90)
    views, accessors, blob = [], [], b""

    def add(data):
        nonlocal blob
        views.append({"buffer": 0, "byteOffset": len(blob), "byteLength": len(data)})
        blob += data + b"\0" * (-len(data) % 4)
        return len(views) - 1

    def attribute(array, kind, code, **more):
        array = np.asarray(array)
        shape = {1: "SCALAR", 2: "VEC2", 3: "VEC3", 4: "VEC4", 16: "MAT4"}[1 if array.ndim == 1 else array.shape[1]]
        accessors.append({"bufferView": add(array.astype(kind).tobytes()), "componentType": code, "count": len(array), "type": shape, **more})
        return len(accessors) - 1

    attributes = {
        "POSITION": attribute(points, "<f4", 5126, min=points.min(0).tolist(), max=points.max(0).tolist()),
        "NORMAL": attribute(normals, "<f4", 5126),
        "TEXCOORD_0": attribute(uvs, "<f4", 5126),
        "JOINTS_0": attribute(joints, "u1", 5121),
        "WEIGHTS_0": attribute(weights, "<f4", 5126),
    }
    shape = {"attributes": attributes, "indices": attribute(index, "<u2", 5123), "material": 0}
    skin = {**source["skins"][0], "inverseBindMatrices": attribute(inverse, "<f4", 5126)}
    doc = {
        "asset": {"version": "2.0", "generator": "Tison"},
        "extensionsUsed": ["EXT_texture_webp"],
        "extensionsRequired": ["EXT_texture_webp"],
        "scene": source.get("scene", 0),
        "scenes": source["scenes"],
        "nodes": source["nodes"],
        "skins": [skin],
        "meshes": [{"name": "outfit", "primitives": [shape]}],
        "materials": [{"pbrMetallicRoughness": {"baseColorTexture": {"index": 0}, "metallicFactor": 0, "roughnessFactor": 1}}],
        "textures": [{"extensions": {"EXT_texture_webp": {"source": 0}}}],
        "images": [{"bufferView": add(picture.getvalue()), "mimeType": "image/webp"}],
        "accessors": accessors,
        "bufferViews": views,
        "buffers": [{"byteLength": len(blob)}],
    }
    text = json.dumps(doc, separators=(",", ":")).encode()
    text += b" " * (-len(text) % 4)
    glb = struct.pack("<III", 0x46546C67, 2, 28 + len(text) + len(blob)) + struct.pack("<II", len(text), 0x4E4F534A) + text
    glb += struct.pack("<II", len(blob), 0x004E4942) + blob
    for folder in folders:
        (folder / f"tenue-peau-{body}.glb").write_bytes(glb)
    print(f"tenue-peau-{body}.glb", len(index) // 3, "triangles", len(glb), "bytes")


def main():
    hide = lambda z, y: np.array((0.60, 0.42, 0.26)) * (0.94 + 0.10 * np.sin(z * 9 + y * 4) * np.sin(y * 13))[..., None]
    atlas = paint_atlas((0, 1, 0, 1), hide, COLORS + [COLORS[CORD]] * (SWATCHES - 2), 21)
    for body in BODIES:
        build(body, atlas)


if __name__ == "__main__":
    main()
