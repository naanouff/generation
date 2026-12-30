"""Fit an outfit modelled by the author on the bones of a body of the game.

The outfit comes with its own skeleton: same bone names, a few centimetres
apart. Each point follows its bones to their place in the body. The head and
hands that come with it are left out: the game shows those of the body.
The leather is smoothed, its sharp edges stay.

Usage: python scripts/fit-author-outfit.py <file.glb> <body>, for example f-adulte
"""
import importlib
import io
import sys
from pathlib import Path

import numpy as np
from PIL import Image

from modelkit import TARGETS

outfits = importlib.import_module("build-hide-outfits")
author = importlib.import_module("prepare-author-models")
RUNTIME_SIZE = 1024
CREASE = 60  # degrees: a sharper fold stays sharp


def skeleton(doc, blob):
    """The names of the bones, and the matrices that bring the mesh to each."""
    skin = doc["skins"][0]
    inverse = outfits.accessor(doc, blob, skin["inverseBindMatrices"])
    names = [doc["nodes"][joint]["name"] for joint in skin["joints"]]
    return names, inverse, np.linalg.inv(inverse.reshape(-1, 4, 4).transpose(0, 2, 1))[:, :3, 3]


def main(path, body):
    doc, blob = outfits.read_glb(path)
    target, target_blob = outfits.read_glb(TARGETS[0] / f"corps-{body}.glb")
    names, _, places = skeleton(doc, blob)
    body_names, inverse, body_places = skeleton(target, target_blob)
    match = np.array([body_names.index(name) for name in names])
    shift = body_places[match] - places

    parts, count, picture = [], 0, None
    for mesh in doc["meshes"]:
        shape = mesh["primitives"][0]
        if "normalTexture" not in doc["materials"][shape["material"]]:
            continue  # the head and hands
        read = lambda name: outfits.accessor(doc, blob, shape["attributes"][name])
        points, joints, weights = read("POSITION"), read("JOINTS_0"), read("WEIGHTS_0")
        weights = weights / weights.sum(1, keepdims=True)
        points = points + (shift[joints] * weights[..., None]).sum(1)
        cloth = {"POSITION": points, "NORMAL": read("NORMAL"), "TEXCOORD_0": read("TEXCOORD_0"), "JOINTS_0": match[joints], "WEIGHTS_0": weights}
        cloth, index = author.smooth_creased(cloth, outfits.accessor(doc, blob, shape["indices"]), CREASE)
        parts.append((*cloth.values(), index + count))
        count += len(cloth["POSITION"])
        texture = doc["materials"][shape["material"]]["pbrMetallicRoughness"]["baseColorTexture"]["index"]
        view = doc["bufferViews"][doc["images"][doc["textures"][texture]["source"]]["bufferView"]]
        start = view.get("byteOffset", 0)
        picture = Image.open(io.BytesIO(blob[start : start + view["byteLength"]])).convert("RGB")

    shape = [np.concatenate(arrays) for arrays in zip(*parts)]
    small = picture.resize((RUNTIME_SIZE, RUNTIME_SIZE), Image.LANCZOS)
    for folder, atlas in zip(TARGETS, (small, picture)):
        outfits.write(body, target, inverse, atlas, *shape, folders=[folder])


if __name__ == "__main__":
    main(Path(sys.argv[1]), sys.argv[2])
