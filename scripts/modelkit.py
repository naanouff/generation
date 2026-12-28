"""Shared shapes, painting and GLB writing for the scripted models.

Shapes are soft unions of capsules, meshed by surface nets, in metres.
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


def write_glb(name, parts, atlas, generator):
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
        "asset": {"version": "2.0", "generator": generator},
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
