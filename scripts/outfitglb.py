"""Read a rigged GLB, and write a mesh bound to the bones of a body of the game."""
import io
import json
import struct

import numpy as np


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


def clip_of(doc, blob, name):
    """The curves of a clip: node, path, times and values."""
    clip = next(entry for entry in doc["animations"] if entry["name"] == name)
    curves = []
    for channel in clip["channels"]:
        sampler = clip["samplers"][channel["sampler"]]
        curves.append((channel["target"], sampler.get("interpolation", "LINEAR"), accessor(doc, blob, sampler["input"]), accessor(doc, blob, sampler["output"])))
    return {"name": name, "curves": curves}


def write(name, source, inverse, atlas, points, normals, uvs, joints, weights, index, folders, clip=None, shapes=None, shine=None):
    """`shapes`: the shapes of a face, by name. `shine`: how much each point shines, from 0 to 1. Such a model shows both sides of its skin, for the hair and the mouth."""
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
    if shine is not None:
        attributes["_SHINE"] = attribute(shine, "<f4", 5126)
    shape = {"attributes": attributes, "indices": attribute(index, *(("<u4", 5125) if len(points) > 65535 else ("<u2", 5123))), "material": 0}
    if shapes:
        shape["targets"] = [{"POSITION": attribute(move, "<f4", 5126, min=move.min(0).tolist(), max=move.max(0).tolist())} for move in shapes.values()]
    skin = {**source["skins"][0], "inverseBindMatrices": attribute(inverse, "<f4", 5126)}
    animations = []
    if clip:
        samplers = [
            {"input": attribute(times, "<f4", 5126, min=times.min(0).tolist(), max=times.max(0).tolist()), "output": attribute(values, "<f4", 5126), "interpolation": how}
            for _, how, times, values in clip["curves"]
        ]
        channels = [{"sampler": k, "target": curve[0]} for k, curve in enumerate(clip["curves"])]
        animations = [{"name": clip["name"], "samplers": samplers, "channels": channels}]
    doc = {
        "asset": {"version": "2.0", "generator": "Tison"},
        "extensionsUsed": ["EXT_texture_webp"],
        "extensionsRequired": ["EXT_texture_webp"],
        "scene": source.get("scene", 0),
        "scenes": source["scenes"],
        "nodes": source["nodes"],
        "skins": [skin],
        "meshes": [{"name": name, "primitives": [shape], **({"extras": {"targetNames": list(shapes)}, "weights": [0] * len(shapes)} if shapes else {})}],
        **({"animations": animations} if animations else {}),
        "materials": [{"pbrMetallicRoughness": {"baseColorTexture": {"index": 0}, "metallicFactor": 0, "roughnessFactor": 1}, **({"doubleSided": True} if shine is not None else {})}],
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
        (folder / f"{name}.glb").write_bytes(glb)
    print(f"{name}.glb", len(index) // 3, "triangles", len(glb), "bytes")
