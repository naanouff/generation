"""Fit an outfit, or a whole body, modelled by the author on the bones of a body of the game.

The outfit comes with its own skeleton: same bone names, a few centimetres
apart. Each point follows its bones to their place in the body. The head and
hands that come with it are left out: the game shows those of the body.
The leather is smoothed, its sharp edges stay.

A hat comes with its own picture: it goes at the foot of the image of the coat.
Trousers are drawn in under the coat, or the thigh would pierce it at each step.

An outfit already fitted to an adult can be given again, to fit it to an adolescent.

A body named "corps-..." also takes the walk of the body whose bones it shares.

Usage: python scripts/fit-author-outfit.py <file.glb> <body> [<name of the result>]
for example: Ancien-v2.glb h-adulte corps-h-ancien. By default: tenue-peau-<body>
"""
import importlib
import io
import sys
from pathlib import Path

import numpy as np
from PIL import Image

import outfitglb as outfits
from modelkit import TARGETS

author = importlib.import_module("prepare-author-models")
RUNTIME_SIZE = 1024
CREASE = 60  # degrees: a sharper fold stays sharp
# A summer tunic leaves the arms and legs bare: they go through its openings.
SUMMER = "tenue-ete-"
CAP_FACES = 20
SKIN = "mains"  # in the name of the mesh that shows the head and hands
HAT_SHARE = 0.2  # of the height of the image
TUCK = 0.05  # metres: how far the thighs go in under the coat
TUCK_FROM, TUCK_FULL = 0.50, 0.62  # metres from the ground
SKIRT = 0.85  # metres from the ground: lower, the front of the coat follows the thigh
FOLLOW = 0.6  # how much
BARE_HEADED = {"h-adolescent"}  # hair too wild for the hat
HAT_ROOM = 1.07  # the hat goes over the hair of the game


def following(points, joints, weights, legs):
    """The front of the skirt, held in part by the bones of the thigh behind it."""
    leg_points, leg_joints, leg_weights = legs
    part = FOLLOW * author.ramp(-points[:, 1], -SKIRT, -TUCK_FROM) * author.ramp(points[:, 2], 0, 0.06)
    bones = int(max(joints.max(), leg_joints.max())) + 1
    whole = np.zeros((len(points), bones))
    np.add.at(whole, (np.arange(len(points))[:, None], joints), weights)
    behind = np.zeros_like(whole)
    near = np.argmin(np.linalg.norm(points[:, None] - leg_points[None], axis=2), axis=1)
    np.add.at(behind, (np.arange(len(points))[:, None], leg_joints[near]), leg_weights[near])
    whole = whole * (1 - part[:, None]) + behind * part[:, None]
    kept = np.argsort(-whole, axis=1)[:, :4]
    held = np.take_along_axis(whole, kept, axis=1)
    return kept, held / held.sum(1, keepdims=True)


def tucked(points, normals):
    """The thighs, slimmer where the coat hides them."""
    depth = author.ramp(points[:, 1], TUCK_FROM, TUCK_FULL) * TUCK
    flat = normals * [1, 0, 1]
    return points - flat / np.maximum(np.linalg.norm(flat, axis=1, keepdims=True), 1e-6) * depth[:, None]


def opened(points, index):
    """The faces without the hidden caps that close the hem, the collar and the armholes: fans around one point."""
    _, spot = np.unique(points.round(5), axis=0, return_inverse=True)
    faces = spot.ravel()[index.astype(int)].reshape(-1, 3)
    fans = np.bincount(faces.ravel()) > CAP_FACES
    return index.reshape(-1, 3)[~fans[faces].any(1)].ravel()


def image_of(doc, blob, material):
    texture = doc["materials"][material]["pbrMetallicRoughness"]["baseColorTexture"]["index"]
    entry = doc["textures"][texture]
    source = entry.get("extensions", {}).get("EXT_texture_webp", entry).get("source")
    view = doc["bufferViews"][doc["images"][source]["bufferView"]]
    start = view.get("byteOffset", 0)
    return Image.open(io.BytesIO(blob[start : start + view["byteLength"]])).convert("RGB")


def gather(pictures):
    """One square image for all, and the place of each: first height, then share."""
    if len(pictures) == 1:
        return pictures[0], [(0, 1)]
    coat, hat = pictures
    side = coat.width
    foot = round(side * HAT_SHARE)
    whole = Image.new("RGB", (side, side))
    whole.paste(coat.resize((side, side - foot), Image.LANCZOS), (0, 0))
    whole.paste(hat.resize((side, foot), Image.LANCZOS), (0, side - foot))
    return whole, [(0, 1 - foot / side), (1 - foot / side, foot / side)]


def skeleton(doc, blob):
    """The names of the bones, and the matrices that bring the mesh to each."""
    skin = doc["skins"][0]
    inverse = outfits.accessor(doc, blob, skin["inverseBindMatrices"])
    names = [doc["nodes"][joint]["name"] for joint in skin["joints"]]
    return names, inverse, np.linalg.inv(inverse.reshape(-1, 4, 4).transpose(0, 2, 1))[:, :3, 3]


def main(path, body, name):
    doc, blob = outfits.read_glb(path)
    target, target_blob = outfits.read_glb(TARGETS[0] / f"corps-{body}.glb")
    names, _, places = skeleton(doc, blob)
    body_names, inverse, body_places = skeleton(target, target_blob)
    match = np.array([body_names.index(name) for name in names])
    shift = body_places[match] - places

    names_of = {node["mesh"]: node.get("name", "") for node in doc["nodes"] if "mesh" in node}
    worn = [(names_of[k], mesh["primitives"][0]) for k, mesh in enumerate(doc["meshes"]) if SKIN not in names_of[k]]
    if body in BARE_HEADED:
        worn = [(part, shape) for part, shape in worn if "Bonnet" not in part]
    # The coat first: its picture is the largest part of the image.
    materials = sorted({shape["material"] for _, shape in worn}, key=lambda m: any(s["material"] == m and "Bonnet" in n for n, s in worn))
    picture, places_in = gather([image_of(doc, blob, material) for material in materials])

    legs = None
    long_coat = any("Manteau" in part for part, _ in worn)
    for part, shape in worn:
        if "Pantalon" in part:
            legs = [outfits.accessor(doc, blob, shape["attributes"][key]) for key in ("POSITION", "JOINTS_0", "WEIGHTS_0")]
    parts, count = [], 0
    for part, shape in worn:
        read = lambda key: outfits.accessor(doc, blob, shape["attributes"][key])
        points, joints, weights = read("POSITION"), read("JOINTS_0"), read("WEIGHTS_0")
        weights = weights / weights.sum(1, keepdims=True)
        if "Manteau" in part and legs:
            joints, weights = following(points, joints, weights, legs)
        if "Bonnet" in part:
            middle = (points.min(0) + points.max(0)) / 2
            points = middle + (points - middle) * [HAT_ROOM, 1, HAT_ROOM]
        index = outfits.accessor(doc, blob, shape["indices"]).ravel()
        if "Tunique" in part and name.startswith(SUMMER):
            index = opened(points, index)
        points = points + (shift[joints] * weights[..., None]).sum(1)
        low, share = places_in[materials.index(shape["material"])]
        cloth = {"POSITION": points, "NORMAL": read("NORMAL"), "TEXCOORD_0": read("TEXCOORD_0") * [1, share] + [0, low], "JOINTS_0": match[joints], "WEIGHTS_0": weights}
        cloth, index = author.smooth_creased(cloth, index, CREASE)
        if "Pantalon" in part and long_coat:
            around, _ = author.smooth(cloth, index)
            _, where = np.unique(around["POSITION"].round(5), axis=0, return_index=True)
            spots = {tuple(p): n for p, n in zip(around["POSITION"][where].round(5), around["NORMAL"][where])}
            cloth["POSITION"] = tucked(cloth["POSITION"], np.array([spots[tuple(p)] for p in cloth["POSITION"].round(5)]))
        parts.append((*cloth.values(), index + count))
        count += len(cloth["POSITION"])

    shape = [np.concatenate(arrays) for arrays in zip(*parts)]
    small = picture.resize((RUNTIME_SIZE, RUNTIME_SIZE), Image.LANCZOS)
    clip = outfits.clip_of(target, target_blob, "Walking") if name.startswith("corps-") else None
    for folder, atlas in zip(TARGETS, (small, picture)):
        outfits.write(name, target, inverse, atlas, *shape, folders=[folder], clip=clip)


if __name__ == "__main__":
    main(Path(sys.argv[1]), sys.argv[2], sys.argv[3] if len(sys.argv) > 3 else f"tenue-peau-{sys.argv[2]}")
