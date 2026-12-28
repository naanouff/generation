"""Assemble r8-s9-puits.glb from the r8-r1 boulder and the r8-s2 log texture.

Usage: python scripts/build-well-model.py
"""
import io
import json
import math
import struct
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
MODELS = ROOT / "public" / "models"
TARGETS = [MODELS / "r8-s9-puits.glb", ROOT / "documentation" / "mocup" / "models" / "r8-s9-puits.glb"]
ATLAS = 512
HALF = ATLAS // 2


def read_glb(path):
    data = path.read_bytes()
    size = struct.unpack("<I", data[12:16])[0]
    return json.loads(data[20 : 20 + size]), data[28 + size :]


def accessor(doc, blob, index):
    acc = doc["accessors"][index]
    view = doc["bufferViews"][acc["bufferView"]]
    width = {"SCALAR": 1, "VEC2": 2, "VEC3": 3}[acc["type"]]
    code, step = {5121: ("B", 1), 5123: ("H", 2), 5125: ("I", 4), 5126: ("f", 4)}[acc["componentType"]]
    start = view.get("byteOffset", 0) + acc.get("byteOffset", 0)
    stride = view.get("byteStride", width * step)
    return [struct.unpack_from(f"<{width}{code}", blob, start + i * stride) for i in range(acc["count"])]


def albedo(doc, blob):
    view = doc["bufferViews"][doc["images"][0]["bufferView"]]
    start = view.get("byteOffset", 0)
    return Image.open(io.BytesIO(blob[start : start + view["byteLength"]])).convert("RGB")


def upright(v):
    """Apply the +90 degree X rotation carried by the r8-r1 node."""
    return (v[0], -v[2], v[1])


rock_doc, rock_blob = read_glb(MODELS / "r8-r1-gros-bloc.glb")
log_doc, log_blob = read_glb(MODELS / "r8-s2-tas-buches.glb")
rock = rock_doc["meshes"][0]["primitives"][0]
rock_pos = [upright(v) for v in accessor(rock_doc, rock_blob, rock["attributes"]["POSITION"])]
rock_nrm = [upright(v) for v in accessor(rock_doc, rock_blob, rock["attributes"]["NORMAL"])]
rock_uv = accessor(rock_doc, rock_blob, rock["attributes"]["TEXCOORD_0"])
rock_idx = [i[0] for i in accessor(rock_doc, rock_blob, rock["indices"])]

# Atlas: boulder on the left half, bark top right, water bottom right.
atlas = Image.new("RGB", (ATLAS, ATLAS), (24, 46, 54))
atlas.paste(albedo(rock_doc, rock_blob).resize((HALF, ATLAS)), (0, 0))
log_texture = albedo(log_doc, log_blob)
log_prim = log_doc["meshes"][0]["primitives"][0]
log_uv = accessor(log_doc, log_blob, log_prim["attributes"]["TEXCOORD_0"])
samples = [
    log_texture.getpixel((int((u % 1) * (log_texture.width - 1)), int((v % 1) * (log_texture.height - 1))))
    for u, v in log_uv
]
samples.sort(key=sum)
bark = samples[len(samples) // 3 : len(samples) * 2 // 3]
patch = Image.new("RGB", (32, 32))
patch.putdata([bark[(i * 37) % len(bark)] for i in range(32 * 32)])
atlas.paste(patch.resize((HALF, HALF), Image.Resampling.BICUBIC), (HALF, 0))

positions, normals, uvs, indices = [], [], [], []


def add(points, nrms, coords, tris):
    base = len(positions)
    positions.extend(points)
    normals.extend(nrms)
    uvs.extend(coords)
    indices.extend(base + i for i in tris)


def stone(angle, radius, height, size, turn):
    yaw = -angle + math.pi / 2 + turn
    c, s = math.cos(yaw), math.sin(yaw)
    cx, cz = math.cos(angle) * radius, math.sin(angle) * radius
    spin = lambda v: (v[0] * c + v[2] * s, v[1], -v[0] * s + v[2] * c)
    points = []
    for v in rock_pos:
        x, y, z = spin((v[0] * size[0], v[1] * size[1], v[2] * size[2]))
        points.append((x + cx, y + height, z + cz))
    add(points, [spin(n) for n in rock_nrm], [((u % 1) * 0.5, v % 1) for u, v in rock_uv], rock_idx)


def beam(start, end, radius, sides=8):
    axis = [end[i] - start[i] for i in range(3)]
    length = math.sqrt(sum(a * a for a in axis))
    axis = [a / length for a in axis]
    ref = (0, 0, 1) if abs(axis[2]) < 0.9 else (1, 0, 0)
    cross = lambda a, b: (a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0])
    side = cross(axis, ref)
    norm = math.sqrt(sum(a * a for a in side))
    side = [a / norm for a in side]
    up = cross(axis, side)
    points, nrms, coords, tris = [], [], [], []
    for i in range(sides + 1):
        a = i / sides * 2 * math.pi
        n = tuple(side[k] * math.cos(a) + up[k] * math.sin(a) for k in range(3))
        for t, origin in enumerate((start, end)):
            points.append(tuple(origin[k] + n[k] * radius for k in range(3)))
            nrms.append(n)
            coords.append((0.52 + 0.46 * i / sides, 0.02 + 0.46 * t))
    for i in range(sides):
        a = i * 2
        tris += [a, a + 2, a + 1, a + 1, a + 2, a + 3]
    for origin, sign in ((start, -1), (end, 1)):
        base = len(points)
        cap = tuple(sign * a for a in axis)
        points.append(tuple(origin))
        nrms.append(cap)
        coords.append((0.75, 0.25))
        for i in range(sides + 1):
            a = i / sides * 2 * math.pi
            n = [side[k] * math.cos(a) + up[k] * math.sin(a) for k in range(3)]
            points.append(tuple(origin[k] + n[k] * radius for k in range(3)))
            nrms.append(cap)
            coords.append((0.75 + 0.2 * math.cos(a), 0.25 + 0.2 * math.sin(a)))
        for i in range(sides):
            tri = [base, base + 1 + i, base + 2 + i]
            tris += tri if sign > 0 else tri[::-1]
    add(points, nrms, coords, tris)


for course, (count, height, size) in enumerate([(9, 0.2, (0.72, 0.56, 0.62)), (9, 0.52, (0.68, 0.48, 0.56))]):
    for i in range(count):
        angle = (i + 0.5 * course) / count * 2 * math.pi
        wobble = 0.03 * math.sin(i * 2.4 + course)
        stone(angle, 0.8 + wobble, height, size, 0.25 * math.sin(i * 1.7 + course * 2))

rim = [(math.cos(i / 20 * 2 * math.pi) * 0.72, 0.42, math.sin(i / 20 * 2 * math.pi) * 0.72) for i in range(20)]
add(
    [(0, 0.42, 0)] + rim,
    [(0, 1, 0)] * 21,
    [(0.75, 0.75)] * 21,
    [k for i in range(20) for k in (0, 1 + (i + 1) % 20, 1 + i)],
)
beam((-0.98, 0, 0), (-0.86, 1.78, 0.05), 0.075)
beam((0.98, 0, 0), (0.88, 1.84, -0.04), 0.075)
beam((-1.08, 1.62, 0.04), (1.1, 1.68, -0.03), 0.06)
beam((0.06, 0.95, 0), (0.06, 1.64, 0), 0.018, 6)
beam((0.06, 0.74, 0), (0.06, 0.96, 0), 0.13, 10)

# Keep outward-facing winding consistent with the normals.
for t in range(0, len(indices), 3):
    a, b, c = (positions[i] for i in indices[t : t + 3])
    u = [b[k] - a[k] for k in range(3)]
    v = [c[k] - a[k] for k in range(3)]
    face = (u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0])
    mean = [sum(normals[i][k] for i in indices[t : t + 3]) for k in range(3)]
    if sum(f * m for f, m in zip(face, mean)) < 0:
        indices[t + 1], indices[t + 2] = indices[t + 2], indices[t + 1]

image = io.BytesIO()
atlas.save(image, "WEBP", quality=88)
chunks = [
    b"".join(struct.pack("<3f", *p) for p in positions),
    b"".join(struct.pack("<3f", *n) for n in normals),
    b"".join(struct.pack("<2f", *u) for u in uvs),
    struct.pack(f"<{len(indices)}I", *indices),
    image.getvalue(),
]
views, blob = [], b""
for chunk in chunks:
    views.append({"buffer": 0, "byteOffset": len(blob), "byteLength": len(chunk)})
    blob += chunk + b"\0" * (-len(chunk) % 4)
count = len(positions)
doc = {
    "asset": {"version": "2.0", "generator": "scripts/build-well-model.py"},
    "extensionsUsed": ["EXT_texture_webp"],
    "extensionsRequired": ["EXT_texture_webp"],
    "scene": 0,
    "scenes": [{"nodes": [0]}],
    "nodes": [{"mesh": 0, "name": "puits"}],
    "meshes": [
        {"primitives": [{"attributes": {"POSITION": 0, "NORMAL": 1, "TEXCOORD_0": 2}, "indices": 3, "material": 0}]}
    ],
    "materials": [
        {
            "pbrMetallicRoughness": {
                "baseColorTexture": {"index": 0},
                "metallicFactor": 0,
                "roughnessFactor": 1,
            }
        }
    ],
    "textures": [{"extensions": {"EXT_texture_webp": {"source": 0}}}],
    "images": [{"bufferView": 4, "mimeType": "image/webp"}],
    "accessors": [
        {
            "bufferView": 0,
            "componentType": 5126,
            "count": count,
            "type": "VEC3",
            "min": [min(p[k] for p in positions) for k in range(3)],
            "max": [max(p[k] for p in positions) for k in range(3)],
        },
        {"bufferView": 1, "componentType": 5126, "count": count, "type": "VEC3"},
        {"bufferView": 2, "componentType": 5126, "count": count, "type": "VEC2"},
        {"bufferView": 3, "componentType": 5125, "count": len(indices), "type": "SCALAR"},
    ],
    "bufferViews": views,
    "buffers": [{"byteLength": len(blob)}],
}
text = json.dumps(doc, separators=(",", ":")).encode()
text += b" " * (-len(text) % 4)
glb = (
    struct.pack("<4sII", b"glTF", 2, 28 + len(text) + len(blob))
    + struct.pack("<I4s", len(text), b"JSON")
    + text
    + struct.pack("<I4s", len(blob), b"BIN\0")
    + blob
)
for target in TARGETS:
    target.write_bytes(glb)
print(f"{len(indices) // 3} triangles, {len(glb)} bytes")
