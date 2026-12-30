"""Read and write the one-mesh, one-picture GLB files of the camp."""
import json
import struct

import numpy as np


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


def mesh_of(doc, blob):
    """Points, normals, UVs and triangles of the only primitive."""
    primitive = doc["meshes"][0]["primitives"][0]
    names = primitive["attributes"]
    arrays = [values(doc, blob, names[k], "<f4", w) for k, w in (("POSITION", 3), ("NORMAL", 3), ("TEXCOORD_0", 2))]
    kind = {5123: "<u2", 5125: "<u4"}[doc["accessors"][primitive["indices"]]["componentType"]]
    return arrays + [values(doc, blob, primitive["indices"], kind, 1).reshape(-1, 3).astype(int)]


def write_mesh(path, doc, blob, arrays, tris, mark):
    """Replace the mesh, keep the picture, and sign the file."""
    primitive = doc["meshes"][0]["primitives"][0]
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
    doc["asset"]["generator"] = f"{doc['asset'].get('generator', '')} + {mark}"
    text = json.dumps(doc, separators=(",", ":")).encode()
    text += b" " * (-len(text) % 4)
    glb = struct.pack("<III", 0x46546C67, 2, 28 + len(text) + len(out)) + struct.pack("<II", len(text), 0x4E4F534A) + text
    path.write_bytes(glb + struct.pack("<II", len(out), 0x004E4942) + out)
