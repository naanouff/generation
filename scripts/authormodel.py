"""Read one mesh and its colour out of an author model."""
import io
import json
import struct

import numpy as np
from PIL import Image

from modelkit import ROOT

SOURCE = ROOT / "documentation" / "mocup" / "models"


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
