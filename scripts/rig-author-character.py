"""Put a dressed character modelled by the author, in one piece and without bones, on the skeleton of the game.

The character is brought to the size of the body, its joints over those of the body.
Each point then follows the bones of the nearest point of the body, or of the winter
outfit where clothes are loose. The result is smoothed along the cloth.

Usage: python scripts/rig-author-character.py <file.glb> <body> <name of the result>
for example: Personnage-femme-tenue-usee-pose-T.glb f-adulte tenue-usee-f-adulte
"""
import io
import sys
from pathlib import Path

import numpy as np
from PIL import Image

import outfitglb as outfits
from modelkit import TARGETS

SIZE = 2048  # the cut scenes film these clothes very close
SPREAD = 12  # passes of smoothing
# Heights and lengths along the arm, read on the author's model, then where they go on the body.
HEIGHTS = {
    "f-adulte": ([0, 0.11, 0.54, 1.15, 1.41, 1.54, 1.62, 2.0], [0, 0.10, 0.50, 1.10, 1.385, 1.49, 1.555, 1.92]),
    "h-adulte": ([0, 0.11, 0.52, 1.07, 1.43, 1.55, 1.62, 1.99], [0, 0.11, 0.465, 1.02, 1.385, 1.485, 1.545, 1.90]),
}
ARMS = {
    "f-adulte": ([0, 0.20, 0.50, 0.71, 0.923], [0, 0.18, 0.40, 0.594, 0.803]),
    "h-adulte": ([0, 0.22, 0.50, 0.75, 0.963], [0, 0.21, 0.46, 0.69, 0.92]),
}
CROTCH = 0.72  # metres on the body: lower, a point belongs to the leg of its side
KNEE = 0.52  # between the two, what stands away from the leg is the skirt
COAT_HEM = (0.75, 0.95)  # metres: the foot of the winter coat, shorter than the undertunic
LEG_AXIS, LEG_ROUND = 0.12, 0.135  # metres


def shape_of(path):
    doc, blob = outfits.read_glb(path)
    primitive = doc["meshes"][0]["primitives"][0]
    read = lambda key: outfits.accessor(doc, blob, primitive["attributes"][key])
    return doc, blob, read, outfits.accessor(doc, blob, primitive["indices"]).ravel()


def bones_of(doc):
    return [doc["nodes"][joint]["name"] for joint in doc["skins"][0]["joints"]]


def dense(doc, read, names):
    """One column of weight per bone, in the order of the body."""
    joints, weights = read("JOINTS_0"), read("WEIGHTS_0")
    match = np.array([names.index(bone) for bone in bones_of(doc)])
    whole = np.zeros((len(joints), len(names)))
    np.add.at(whole, (np.arange(len(joints))[:, None], match[joints]), weights)
    return whole / whole.sum(1, keepdims=True)


def nearest(points, others):
    return np.concatenate([np.argmin(((part[:, None] - others[None]) ** 2).sum(2), axis=1) for part in np.array_split(points, len(points) // 400 + 1)])


def fitted(points, body):
    """The character at the size of the body."""
    x, y, z = points.T
    side = np.abs(x)
    return np.stack([np.sign(x) * np.interp(side, *ARMS[body]), np.interp(y, *HEIGHTS[body]), z * 0.95], axis=1)


def hanging(points, low, high):
    """The skirt between two heights: what goes around both legs."""
    away = np.hypot(np.abs(points[:, 0]) - LEG_AXIS, points[:, 2]) > LEG_ROUND
    return away & (points[:, 1] > low) & (points[:, 1] < high)


def smoothed(weights, spots, faces):
    """Each point takes a part of its neighbours, so the cloth folds without steps."""
    edges = np.unique(np.sort(np.concatenate([faces[:, [0, 1]], faces[:, [1, 2]], faces[:, [2, 0]]]), axis=1), axis=0)
    edges = edges[edges[:, 0] != edges[:, 1]]
    count = np.maximum(np.bincount(edges.ravel(), minlength=len(weights)), 1)[:, None]
    for _ in range(SPREAD):
        around = np.zeros_like(weights)
        np.add.at(around, edges[:, 0], weights[edges[:, 1]])
        np.add.at(around, edges[:, 1], weights[edges[:, 0]])
        weights = (weights + around / count) / 2
    return weights


def main(path, body, name):
    target, target_blob, read_body, _ = shape_of(TARGETS[0] / f"corps-{body}.glb")
    names = bones_of(target)
    coat, _, read_coat, _ = shape_of(TARGETS[0] / f"tenue-peau-{body}.glb")
    body_points, body_weights = read_body("POSITION"), dense(target, read_body, names)
    hand = np.array([("Hand" in bone) for bone in names])
    bare = (body_weights[:, hand].sum(1) > 0.5) | (body_points[:, 1] > 1.47)
    sources = np.concatenate([body_points[bare], read_coat("POSITION")])
    held = np.concatenate([body_weights[bare], dense(coat, read_coat, names)])

    doc, blob, read, index = shape_of(path)
    points = fitted(read("POSITION"), body)
    faces = index.reshape(-1, 3)
    _, first, spot = np.unique(points.round(5), axis=0, return_index=True, return_inverse=True)
    spot = spot.ravel()
    spots = points[first]
    weights = np.zeros((len(spots), len(names)))
    # A leg never takes the bones of the other one. The skirt hangs like that of the winter coat.
    skirt = hanging(spots, KNEE, CROTCH)
    legs = (spots[:, 1] < CROTCH) & ~skirt
    for zone, choice in ((~legs & ~skirt, np.ones(len(sources), bool)), (skirt, hanging(sources, *COAT_HEM)), (legs & (spots[:, 0] >= 0), sources[:, 0] >= 0), (legs & (spots[:, 0] < 0), sources[:, 0] < 0)):
        weights[zone] = held[choice][nearest(spots[zone], sources[choice])]
    weights = smoothed(weights, spots, spot[faces])[spot]
    joints = np.argsort(-weights, axis=1)[:, :4]
    weights = np.take_along_axis(weights, joints, axis=1)
    weights /= weights.sum(1, keepdims=True)

    material = doc["materials"][doc["meshes"][0]["primitives"][0]["material"]]
    view = doc["bufferViews"][doc["images"][doc["textures"][material["pbrMetallicRoughness"]["baseColorTexture"]["index"]]["source"]]["bufferView"]]
    start = view.get("byteOffset", 0)
    picture = Image.open(io.BytesIO(blob[start : start + view["byteLength"]])).convert("RGB")
    inverse = outfits.accessor(target, target_blob, target["skins"][0]["inverseBindMatrices"])
    small = picture.resize((SIZE, SIZE), Image.LANCZOS)
    outfits.write(name, target, inverse, small, points, read("NORMAL"), read("TEXCOORD_0"), joints, weights, index, folders=TARGETS)


if __name__ == "__main__":
    main(Path(sys.argv[1]), sys.argv[2], sys.argv[3])
