"""Model the game animals and the nests, then write them as GLB files.

Each animal is a soft union of capsules, meshed by surface nets, and split in
parts (body, head, four legs) so the game can swing legs and lower the head.
Animals face +Z, in metres, with their feet at y = 0.

Usage: python scripts/build-wildlife-models.py
"""
import io
import json
import struct
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
TARGETS = [ROOT / "public" / "models", ROOT / "documentation" / "mocup" / "models"]
SIZE = 512
STRIP = 64  # bottom rows of the atlas: flat swatches for hooves, eyes, horn
SWATCHES = 8


# --- Shapes -----------------------------------------------------------------


def capsule(a, b, ra, rb, squash=(1.0, 1.0, 1.0)):
    """Distance to a tapered capsule; `squash` flattens it along an axis."""
    s = np.array(squash)
    a, b = np.array(a, float) / s, np.array(b, float) / s

    def distance(p):
        q = p / s
        axis = b - a
        t = np.clip(((q - a) @ axis) / max(axis @ axis, 1e-9), 0, 1)
        return (np.linalg.norm(q - (a + t[..., None] * axis), axis=-1) - (ra + (rb - ra) * t)) * s.min()

    reach = max(ra, rb) * np.array(squash)
    lo = np.minimum(a * s, b * s) - reach
    hi = np.maximum(a * s, b * s) + reach
    return distance, lo, hi


def mirror(points):
    return [tuple([-p[0], *p[1:]]) for p in points]


def surface_nets(shapes, blend, cell):
    lo = np.min([s[1] for s in shapes], axis=0) - cell * 2.5
    hi = np.max([s[2] for s in shapes], axis=0) + cell * 2.5
    dims = np.ceil((hi - lo) / cell).astype(int) + 1

    def field(p):
        d = shapes[0][0](p)
        for shape in shapes[1:]:
            e = shape[0](p)
            h = np.clip(0.5 + 0.5 * (e - d) / blend, 0, 1)
            d = e + (d - e) * h - blend * h * (1 - h)
        return d

    grid = np.stack(np.meshgrid(*[lo[k] + np.arange(dims[k]) * cell for k in range(3)], indexing="ij"), -1)
    values = field(grid)
    inside = values < 0
    corners = [(i, j, k) for i in (0, 1) for j in (0, 1) for k in (0, 1)]
    cut = lambda c: tuple(slice(o, n - 1 + o) for o, n in zip(c, dims))
    count = sum(inside[cut(c)].astype(int) for c in corners)
    active = (count > 0) & (count < 8)
    ids = -np.ones(active.shape, int)
    cells = np.argwhere(active)
    ids[active] = np.arange(len(cells))

    total, weight = np.zeros((len(cells), 3)), np.zeros(len(cells))
    for c in corners:
        for axis in range(3):
            if c[axis]:
                continue
            d = list(c)
            d[axis] = 1
            va = values[tuple((cells + c).T)]
            vb = values[tuple((cells + d).T)]
            hit = (va < 0) != (vb < 0)
            t = np.where(hit, va / np.where(hit, va - vb, 1), 0)
            point = np.repeat(np.array(c, float)[None], len(cells), 0)
            point[:, axis] = t
            total += point * hit[:, None]
            weight += hit
    points = lo + (cells + total / weight[:, None]) * cell

    quads = []
    for axis in range(3):
        u, v = (axis + 1) % 3, (axis + 2) % 3
        near = [slice(None)] * 3
        far = [slice(None)] * 3
        near[axis], far[axis] = slice(0, -1), slice(1, None)
        flips = np.argwhere(inside[tuple(near)] != inside[tuple(far)])
        for e in flips:
            if e[u] == 0 or e[v] == 0 or e[u] >= dims[u] - 1 or e[v] >= dims[v] - 1:
                continue
            around = []
            for du, dv in ((-1, -1), (0, -1), (0, 0), (-1, 0)):
                c = e.copy()
                c[u] += du
                c[v] += dv
                around.append(ids[tuple(c)])
            quads.append(around)
    quads = np.array(quads)
    tris = np.concatenate([quads[:, [0, 1, 2]], quads[:, [0, 2, 3]]])

    step = cell * 0.5
    normals = np.stack(
        [field(points + np.eye(3)[k] * step) - field(points - np.eye(3)[k] * step) for k in range(3)], -1
    )
    normals /= np.linalg.norm(normals, axis=1, keepdims=True)
    face = np.cross(points[tris[:, 1]] - points[tris[:, 0]], points[tris[:, 2]] - points[tris[:, 0]])
    flip = np.einsum("ij,ij->i", face, normals[tris].sum(1)) < 0
    tris[flip] = tris[flip][:, [0, 2, 1]]
    return points, normals, tris


# --- Painting ---------------------------------------------------------------


def noise(shape, cells, seed):
    rng = np.random.default_rng(seed)
    small = Image.fromarray((rng.random(cells) * 255).astype(np.uint8))
    return np.asarray(small.resize((shape[1], shape[0]), Image.Resampling.BICUBIC), float) / 255


def paint_atlas(bounds, fur, swatches, seed):
    """Side view painted once, shared by both flanks."""
    z0, z1, y0, y1 = bounds
    height = SIZE - STRIP
    v, u = np.mgrid[0:height, 0:SIZE]
    z = z0 + (u + 0.5) / SIZE * (z1 - z0)
    y = y1 - (v + 0.5) / height * (y1 - y0)
    rgb = fur(z, y)
    strokes = noise(z.shape, (90, 28), seed) * 0.6 + noise(z.shape, (170, 60), seed + 1) * 0.4
    rgb = rgb * (0.82 + 0.36 * strokes)[..., None]
    atlas = np.zeros((SIZE, SIZE, 3))
    atlas[:height] = rgb
    width = SIZE // SWATCHES
    for index, color in enumerate(swatches):
        atlas[height:, index * width : (index + 1) * width] = color
    image = Image.fromarray((np.clip(atlas, 0, 1) * 255).astype(np.uint8))
    soft = image.filter(ImageFilter.GaussianBlur(0.7))
    soft.paste(image.crop((0, height, SIZE, SIZE)), (0, height))
    return soft


def side_uv(points, bounds):
    z0, z1, y0, y1 = bounds
    u = (points[:, 2] - z0) / (z1 - z0)
    v = (y1 - points[:, 1]) / (y1 - y0) * (SIZE - STRIP) / SIZE
    return np.stack([np.clip(u, 0.002, 0.998), np.clip(v, 0.002, 0.87)], -1)


def swatch_uv(count, index):
    return np.tile([(index + 0.5) / SWATCHES, 1 - STRIP / SIZE / 2], (count, 1))


def blend(a, b, t):
    t = np.clip(t, 0, 1)[..., None]
    return np.array(a) * (1 - t) + np.array(b) * t


# --- Parts ------------------------------------------------------------------


class Part:
    def __init__(self, name, pivot):
        self.name, self.pivot = name, np.array(pivot, float)
        self.points, self.normals, self.uvs, self.tris, self.count = [], [], [], [], 0

    def add(self, shapes, uv, blend=0.05, cell=0.03):
        points, normals, tris = surface_nets(shapes, blend, cell)
        self.points.append(points - self.pivot)
        self.normals.append(normals)
        self.uvs.append(uv(points))
        self.tris.append(tris + self.count)
        self.count += len(points)
        return self

    def arrays(self):
        return (
            np.concatenate(self.points).astype("<f4"),
            np.concatenate(self.normals).astype("<f4"),
            np.concatenate(self.uvs).astype("<f4"),
            np.concatenate(self.tris).astype("<u4").reshape(-1),
        )


def write_glb(name, parts, atlas):
    image = io.BytesIO()
    atlas.save(image, "WEBP", quality=90)
    views, accessors, meshes, nodes, blob = [], [], [], [], b""

    def view(data):
        nonlocal blob
        views.append({"buffer": 0, "byteOffset": len(blob), "byteLength": len(data)})
        blob += data + b"\0" * (-len(data) % 4)
        return len(views) - 1

    triangles = 0
    for part in parts:
        points, normals, uvs, tris = part.arrays()
        first = len(accessors)
        accessors.append(
            {
                "bufferView": view(points.tobytes()),
                "componentType": 5126,
                "count": len(points),
                "type": "VEC3",
                "min": points.min(0).tolist(),
                "max": points.max(0).tolist(),
            }
        )
        accessors.append({"bufferView": view(normals.tobytes()), "componentType": 5126, "count": len(points), "type": "VEC3"})
        accessors.append({"bufferView": view(uvs.tobytes()), "componentType": 5126, "count": len(points), "type": "VEC2"})
        accessors.append({"bufferView": view(tris.tobytes()), "componentType": 5125, "count": len(tris), "type": "SCALAR"})
        attributes = {"POSITION": first, "NORMAL": first + 1, "TEXCOORD_0": first + 2}
        meshes.append({"primitives": [{"attributes": attributes, "indices": first + 3, "material": 0}]})
        nodes.append({"mesh": len(meshes) - 1, "name": part.name, "translation": part.pivot.tolist()})
        triangles += len(tris) // 3
    picture = view(image.getvalue())
    doc = {
        "asset": {"version": "2.0", "generator": "scripts/build-wildlife-models.py"},
        "extensionsUsed": ["EXT_texture_webp"],
        "extensionsRequired": ["EXT_texture_webp"],
        "scene": 0,
        "scenes": [{"nodes": list(range(len(nodes)))}],
        "nodes": nodes,
        "meshes": meshes,
        "materials": [
            {"pbrMetallicRoughness": {"baseColorTexture": {"index": 0}, "metallicFactor": 0, "roughnessFactor": 1}}
        ],
        "textures": [{"extensions": {"EXT_texture_webp": {"source": 0}}}],
        "images": [{"bufferView": picture, "mimeType": "image/webp"}],
        "accessors": accessors,
        "bufferViews": views,
        "buffers": [{"byteLength": len(blob)}],
    }
    text = json.dumps(doc, separators=(",", ":")).encode()
    text += b" " * (-len(text) % 4)
    total = 28 + len(text) + len(blob)
    glb = struct.pack("<III", 0x46546C67, 2, total) + struct.pack("<II", len(text), 0x4E4F534A) + text
    glb += struct.pack("<II", len(blob), 0x004E4942) + blob
    for folder in TARGETS:
        (folder / name).write_bytes(glb)
    print(name, triangles, "triangles", len(glb), "bytes")


HOOF, EYE, HORN, NOSE, SHELL, STRAW_DARK, EAR, TUSK = range(8)


def animal(bounds, fur, swatches, seed, spec):
    side = lambda points: side_uv(points, bounds)
    flat = lambda index: lambda points: swatch_uv(len(points), index)
    body = Part("body", (0, 0, 0)).add(spec["body"], side, spec["blend"], spec["cell"])
    head = Part("head", spec["neck"]).add(spec["head"], side, spec["blend"] * 0.6, spec["cell"] * 0.8)
    for shapes, swatch, cell in spec["details"]:
        head.add(shapes, flat(swatch), 0.004, cell)
    parts = [body, head]
    for name, hip, joints, hoof in spec["legs"]:
        for prefix, points in (("L", joints), ("R", mirror(joints))):
            pivot = hip if prefix == "L" else mirror([hip])[0]
            shapes = [
                capsule(p[:3], q[:3], p[3], q[3]) for p, q in zip(points, points[1:])
            ]
            leg = Part(f"{name}{prefix}", pivot).add(shapes, side, 0.02, spec["cell"] * 0.6)
            if hoof:
                x, y, z, r = points[-1]
                leg.add([capsule((x, hoof, z), (x, hoof * 0.7, z + r * 0.9), r * 1.25, r * 1.1)], flat(HOOF), 0.004, r * 0.55)
            parts.append(leg)
    return parts, paint_atlas(bounds, fur, swatches, seed)


# --- Species ----------------------------------------------------------------


def deer():
    bounds = (-0.75, 0.95, 0.0, 1.45)

    def fur(z, y):
        back, flank, belly = (0.50, 0.27, 0.12), (0.68, 0.40, 0.19), (0.86, 0.70, 0.50)
        rgb = blend(flank, back, (y - 0.80) / 0.14)
        rgb = blend(rgb, belly, (0.62 - y) / 0.07 * (np.abs(z) < 0.42))
        rgb = blend(rgb, (0.36, 0.21, 0.11), (0.34 - y) / 0.22)
        rump = np.exp(-(((z + 0.55) / 0.10) ** 2 + ((y - 0.76) / 0.12) ** 2) * 1.4)
        rgb = blend(rgb, (0.97, 0.93, 0.84), rump * 1.5 - 0.25)
        muzzle = np.clip((z - 0.70) / 0.10, 0, 1) * (y > 0.9)
        rgb = blend(rgb, (0.40, 0.25, 0.16), muzzle * 0.75)
        throat = np.exp(-(((z - 0.50) / 0.07) ** 2 + ((y - 0.92) / 0.10) ** 2))
        return blend(rgb, (0.93, 0.82, 0.65), throat * 0.8)

    ear = lambda s: capsule((s * 0.07, 1.22, 0.50), (s * 0.19, 1.34, 0.46), 0.045, 0.022, (1, 1, 0.55))
    antler = lambda s: [
        capsule((s * 0.04, 1.24, 0.53), (s * 0.07, 1.38, 0.50), 0.016, 0.013),
        capsule((s * 0.07, 1.38, 0.50), (s * 0.10, 1.47, 0.44), 0.013, 0.007),
        capsule((s * 0.065, 1.35, 0.50), (s * 0.075, 1.42, 0.58), 0.011, 0.006),
    ]
    spec = {
        "blend": 0.09,
        "cell": 0.032,
        "body": [
            capsule((0, 0.75, -0.32), (0, 0.76, 0.02), 0.175, 0.165),
            capsule((0, 0.76, 0.02), (0, 0.77, 0.30), 0.165, 0.18, (0.9, 1, 1)),
            capsule((0, 0.72, -0.40), (0, 0.80, -0.40), 0.15, 0.13),
            capsule((0, 0.82, 0.34), (0, 0.96, 0.44), 0.13, 0.095),
            capsule((0, 0.86, -0.54), (0, 0.80, -0.60), 0.045, 0.03),
            *[capsule((s * 0.09, 0.70, -0.38), (s * 0.10, 0.56, -0.36), 0.12, 0.075) for s in (1, -1)],
            *[capsule((s * 0.09, 0.70, 0.28), (s * 0.095, 0.56, 0.28), 0.10, 0.06) for s in (1, -1)],
        ],
        "neck": (0, 0.88, 0.38),
        "head": [
            capsule((0, 0.86, 0.38), (0, 1.12, 0.51), 0.105, 0.075),
            capsule((0, 1.16, 0.53), (0, 1.13, 0.64), 0.088, 0.066),
            capsule((0, 1.12, 0.64), (0, 1.07, 0.77), 0.058, 0.040),
            ear(1),
            ear(-1),
        ],
        "details": [
            ([capsule((s * 0.068, 1.17, 0.615), (s * 0.070, 1.17, 0.622), 0.021, 0.021)], EYE, 0.009) for s in (1, -1)
        ]
        + [([capsule((-0.012, 1.075, 0.805), (0.012, 1.075, 0.805), 0.022, 0.022)], NOSE, 0.010)]
        + [(antler(s), HORN, 0.0085) for s in (1, -1)],
        "legs": [
            ("front", (0.095, 0.66, 0.28), [(0.095, 0.62, 0.28, 0.062), (0.092, 0.36, 0.29, 0.034), (0.090, 0.08, 0.28, 0.024)], 0.035),
            ("hind", (0.10, 0.68, -0.37), [(0.10, 0.62, -0.36, 0.085), (0.098, 0.42, -0.42, 0.045), (0.095, 0.24, -0.46, 0.029), (0.095, 0.08, -0.42, 0.025)], 0.035),
        ],
    }
    swatches = [(0.13, 0.09, 0.07), (0.04, 0.03, 0.03), (0.62, 0.48, 0.32), (0.09, 0.07, 0.07)]
    write_glb("r8-a2-chevreuil.glb", *animal(bounds, fur, swatches, 11, spec))


def boar():
    bounds = (-0.80, 0.95, 0.0, 1.10)

    def fur(z, y):
        back, flank, belly = (0.17, 0.11, 0.08), (0.33, 0.23, 0.16), (0.24, 0.17, 0.12)
        rgb = blend(flank, back, (y - 0.70) / 0.16)
        rgb = blend(rgb, belly, (0.46 - y) / 0.10)
        rgb = blend(rgb, (0.12, 0.08, 0.06), (0.30 - y) / 0.10)
        cheek = np.exp(-(((z - 0.52) / 0.10) ** 2 + ((y - 0.56) / 0.09) ** 2))
        rgb = blend(rgb, (0.52, 0.41, 0.30), cheek * 0.7)
        return blend(rgb, (0.30, 0.20, 0.17), np.clip((z - 0.74) / 0.10, 0, 1))

    ear = lambda s: capsule((s * 0.10, 0.83, 0.42), (s * 0.15, 0.95, 0.40), 0.05, 0.018, (1, 1, 0.5))
    tusk = lambda s: [capsule((s * 0.062, 0.475, 0.74), (s * 0.095, 0.535, 0.765), 0.014, 0.005)]
    spec = {
        "blend": 0.10,
        "cell": 0.036,
        "body": [
            capsule((0, 0.60, -0.34), (0, 0.62, 0.02), 0.21, 0.235, (0.86, 1, 1)),
            capsule((0, 0.64, 0.02), (0, 0.67, 0.24), 0.235, 0.235, (0.84, 1, 1)),
            capsule((0, 0.86, 0.22), (0, 0.80, -0.20), 0.055, 0.05, (0.55, 1, 1)),
            capsule((0, 0.70, -0.55), (0, 0.50, -0.62), 0.022, 0.014),
            *[capsule((s * 0.11, 0.56, -0.38), (s * 0.115, 0.42, -0.36), 0.13, 0.085) for s in (1, -1)],
            *[capsule((s * 0.11, 0.56, 0.22), (s * 0.115, 0.42, 0.23), 0.12, 0.078) for s in (1, -1)],
        ],
        "neck": (0, 0.66, 0.30),
        "head": [
            capsule((0, 0.68, 0.28), (0, 0.68, 0.46), 0.20, 0.155, (0.86, 1, 1)),
            capsule((0, 0.66, 0.48), (0, 0.53, 0.72), 0.135, 0.072, (0.9, 1, 1)),
            capsule((0, 0.53, 0.72), (0, 0.50, 0.81), 0.070, 0.062),
            ear(1),
            ear(-1),
        ],
        "details": [
            ([capsule((s * 0.098, 0.715, 0.575), (s * 0.100, 0.715, 0.580), 0.019, 0.019)], EYE, 0.009) for s in (1, -1)
        ]
        + [([capsule((0, 0.497, 0.855), (0, 0.495, 0.872), 0.054, 0.050, (1, 0.85, 1))], NOSE, 0.016)]
        + [(tusk(s), TUSK, 0.007) for s in (1, -1)],
        "legs": [
            ("front", (0.115, 0.46, 0.23), [(0.115, 0.44, 0.23, 0.080), (0.112, 0.24, 0.24, 0.045), (0.11, 0.08, 0.23, 0.034)], 0.040),
            ("hind", (0.115, 0.46, -0.37), [(0.115, 0.44, -0.36, 0.090), (0.112, 0.28, -0.42, 0.050), (0.11, 0.08, -0.39, 0.035)], 0.040),
        ],
    }
    swatches = [(0.10, 0.07, 0.06), (0.03, 0.02, 0.02), (0.5, 0.4, 0.3), (0.34, 0.20, 0.18), (0.9, 0.85, 0.75), (0.3, 0.2, 0.1), (0.3, 0.2, 0.2), (0.90, 0.85, 0.72)]
    write_glb("r8-a3-sanglier.glb", *animal(bounds, fur, swatches, 23, spec))


def rabbit():
    bounds = (-0.32, 0.34, 0.0, 0.56)

    def fur(z, y):
        back, flank, belly = (0.45, 0.33, 0.22), (0.60, 0.47, 0.33), (0.90, 0.84, 0.74)
        rgb = blend(flank, back, (y - 0.20) / 0.08)
        rgb = blend(rgb, belly, (0.10 - y) / 0.04)
        tail = np.exp(-(((z + 0.245) / 0.035) ** 2 + ((y - 0.15) / 0.045) ** 2))
        rgb = blend(rgb, (0.97, 0.94, 0.88), tail * 1.6)
        nape = np.exp(-(((z - 0.07) / 0.04) ** 2 + ((y - 0.25) / 0.04) ** 2))
        rgb = blend(rgb, (0.72, 0.48, 0.27), nape * 0.7)
        return blend(rgb, (0.32, 0.22, 0.15), (y - 0.47) / 0.05)

    ear = lambda s: capsule((s * 0.026, 0.325, 0.125), (s * 0.050, 0.485, 0.065), 0.024, 0.019, (1, 1, 0.6))
    spec = {
        "blend": 0.05,
        "cell": 0.016,
        "body": [
            capsule((0, 0.140, -0.13), (0, 0.150, -0.05), 0.108, 0.105, (0.88, 1, 1)),
            capsule((0, 0.145, -0.05), (0, 0.165, 0.07), 0.098, 0.074, (0.88, 1, 1)),
            capsule((0, 0.150, -0.235), (0, 0.158, -0.243), 0.036, 0.034),
            *[capsule((s * 0.062, 0.105, -0.12), (s * 0.066, 0.075, -0.09), 0.070, 0.055) for s in (1, -1)],
        ],
        "neck": (0, 0.20, 0.08),
        "head": [
            capsule((0, 0.19, 0.07), (0, 0.26, 0.13), 0.055, 0.056),
            capsule((0, 0.272, 0.135), (0, 0.255, 0.195), 0.062, 0.040, (0.92, 1, 1)),
            ear(1),
            ear(-1),
        ],
        "details": [
            ([capsule((s * 0.050, 0.288, 0.165), (s * 0.051, 0.288, 0.168), 0.0135, 0.0135)], EYE, 0.006) for s in (1, -1)
        ]
        + [([capsule((-0.004, 0.262, 0.234), (0.004, 0.262, 0.234), 0.009, 0.009)], NOSE, 0.0045)],
        "legs": [
            ("front", (0.038, 0.12, 0.07), [(0.038, 0.12, 0.07, 0.030), (0.038, 0.025, 0.085, 0.019), (0.038, 0.018, 0.105, 0.017)], 0),
            ("hind", (0.066, 0.09, -0.10), [(0.066, 0.08, -0.10, 0.045), (0.068, 0.028, -0.10, 0.025), (0.068, 0.022, 0.015, 0.021)], 0),
        ],
    }
    swatches = [(0.2, 0.15, 0.1), (0.04, 0.03, 0.03), (0.5, 0.4, 0.3), (0.62, 0.36, 0.33)]
    write_glb("r8-a1-lapin.glb", *animal(bounds, fur, swatches, 37, spec))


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
    rabbit()
    deer()
    boar()
    nest("r8-v13-nid.glb", True)
    nest("r8-v14-nid-vide.glb", False)
