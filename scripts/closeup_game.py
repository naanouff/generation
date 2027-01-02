"""The version for the game of a close-up character: about 4 000 triangles, a picture of 1024, no face that acts.

Everything comes from the close-up, so both look alike: closeup_game_blender.py lightens each piece and paints it.
"""
import json

import numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt
from scipy.spatial import cKDTree

import closeup_beard
import closeup_face as face
import outfitglb
from modelkit import TARGETS

PICTURE = 1024
# Where the face is on every adult of the game, in metres, and how many times more pixels it gets on each side.
FACE = {"low": 1.55, "front": 0.03, "pixels": 2.4}
PIXELS = {"skin": 1, "hair": 1.1, "beard": 1.6, "eyes": 3}


def freedom(name, pieces, bald):
    """What gives its triangles first, from 0 to 1: the skull under the hair, then the body, then the face."""
    points = pieces[name]["points"]
    if name != "skin":
        return np.ones(len(points))
    x, y, z = points.T
    head = face.smooth(y, 1.52, 1.56)
    front = head * face.smooth(z, 0.0, 0.06) * (1 - face.smooth(y, 1.72, 1.77))
    ears = face.smooth(abs(x), 0.1, 0.112) * face.smooth(y, 1.6, 1.62) * (1 - face.smooth(y, 1.735, 1.75))
    # The line around the eyes shows each point that goes. Under the beard, nothing shows.
    beside = lambda other: cKDTree(pieces[other]["points"]).query(points)[0]
    lids = 1 - face.smooth(beside("eyes"), 0.008, 0.016)
    if "beard" in pieces:
        front = front * (1 - 0.35 * (1 - face.smooth(beside("beard"), 0.007, 0.012)))
    hands = face.smooth(abs(x), 0.66, 0.7)
    # An open collar shows the root of the neck, and hides every triangle that goes on under the coat: they stay small.
    collar = face.smooth(y, 1.34, 1.38) * (1 - face.smooth(abs(x), 0.15, 0.18)) * face.smooth(z, -0.06, -0.03) * (1 - head)
    skull = (0.72 if bald else 0) * head * (1 - front)
    kept = np.maximum.reduce([skull, 0.93 * front, 0.98 * lids, (0.985 if bald else 0.94) * ears, 0.75 * hands, 0.35 * (1 - head), 0.7 * collar])
    return 1 - kept


def write(name, who, pieces, picture, work, blender, target, blob, bones, touch, ears=None):
    """`pieces`: for each one, its points, picture places, triangles, and the bones that hold it. `touch` finishes the picture by hand.

    `ears`: for a bald head, how much each point of the skin belongs to an ear. No hair hides that skull, which stays round."""
    bald = ears is not None
    print("GAME", name, {key: len(piece["tris"]) // 3 for key, piece in pieces.items()})
    np.savez(work / "high.npz", **{f"{key}_{part}": piece[part] for key, piece in pieces.items() for part in ("points", "uv", "tris")},
             **{f"{key}_free": freedom(key, pieces, bald) for key in pieces}, **({"skin_ears": ears} if bald else {}))
    picture.save(work / "high.png")
    (work / "game.json").write_text(json.dumps({"triangles": who["game"], "face": FACE, "pixels": PIXELS, **({"fold": 0.8} if bald else {})}), encoding="utf8")
    blender("closeup_game_blender.py", work)
    low = dict(np.load(work / "low.npz"))
    if "beard" in pieces:
        skin, count = low["skin_points"], len(low["skin_points"])
        both = np.concatenate([skin, low["beard_points"]])
        low["skin_points"] = closeup_beard.tucked(both, low["skin_tris"].reshape(-1, 3), low["beard_tris"].reshape(-1, 3) + count)[:count].astype(skin.dtype)
    points, uv, tris, weights, wet, normals, start = [], [], [], [], [], [], 0
    for key, piece in pieces.items():
        spots = low[f"{key}_points"]
        far, near = cKDTree(piece["points"]).query(spots, 4)
        share = 1 / np.maximum(far, 1e-5)
        held = (piece["weights"][near] * (share / share.sum(1, keepdims=True))[..., None]).sum(1)
        points.append(spots)
        uv.append(low[f"{key}_uv"])
        tris.append(low[f"{key}_tris"] + start)
        weights.append(held)
        wet.append(np.full(len(spots), key == "eyes"))
        normals.append(lit(spots, low[f"{key}_tris"]))
        start += len(spots)
    weights = np.concatenate(weights)
    joints = np.argsort(-weights, axis=1)[:, :4]
    weights = np.take_along_axis(weights, joints, axis=1)
    weights /= weights.sum(1, keepdims=True)
    inverse = outfitglb.accessor(target, blob, target["skins"][0]["inverseBindMatrices"])
    assert weights.shape[0] and joints.max() < len(bones)
    small = touch(filled(Image.open(work / "game.png").convert("RGBA")), low).resize((PICTURE, PICTURE), Image.LANCZOS)
    outfitglb.write(name, target, inverse, small, np.concatenate(points), np.concatenate(normals), np.concatenate(uv), joints, weights,
                    np.concatenate(tris), folders=TARGETS, clip=outfitglb.clip_of(target, blob, "Walking"), shine=np.concatenate(wet))


def filled(picture):
    """What the brush did not reach, or only touched, is clear: it takes the nearest colour."""
    pixels = np.asarray(picture)
    beside = distance_transform_edt(pixels[..., 3] < 255, return_distances=False, return_indices=True)
    return Image.fromarray(pixels[..., :3][tuple(beside)])


def lit(points, tris):
    """Smooth light, shared by the points that lie together."""
    _, spot = np.unique(points.round(5), axis=0, return_inverse=True)
    spot, corners = spot.ravel(), points[tris.reshape(-1, 3)]
    flat = np.cross(corners[:, 1] - corners[:, 0], corners[:, 2] - corners[:, 0])
    total = np.zeros((spot.max() + 1, 3))
    np.add.at(total, spot[tris], np.repeat(flat, 3, 0))
    return total[spot] / np.maximum(np.linalg.norm(total[spot], axis=1, keepdims=True), 1e-12)
