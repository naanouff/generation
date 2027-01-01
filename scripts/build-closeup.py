"""Make the close-up version of an important character from the head, the body and the hair of the author.

Blender cuts the face and paints the atlas (closeup_blender.py). Then the eyes, the mouth and the shapes
of the face are added (closeup_face.py), and everything goes on the skeleton of the game.
The version for the game, much lighter, comes from this one (closeup_game.py).

Usage: python scripts/build-closeup.py awa|tor|ancienne|ancien <folder of the models of the author>
With `--heads <folder>`, it makes the same character without hair, close and for the game, and leaves the hair there for closeup_heads.py.
Awa comes first: the ponytail of the bald head of the men (`homme`, only with `--heads`) hangs on her bones.
"""
import importlib.util
import json
import os
import subprocess
import sys
import tempfile
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import binary_dilation, distance_transform_edt
from scipy.spatial import cKDTree

import closeup_beard
import closeup_face as face
import closeup_game
import closeup_hair
import closeup_hands
import closeup_heads
import outfitglb
from modelkit import ROOT

rig = importlib.util.module_from_spec(spec := importlib.util.spec_from_file_location("rig", ROOT / "scripts" / "rig-author-character.py"))
spec.loader.exec_module(rig)

BLENDER = os.environ.get("BLENDER", "C:/Program Files/Blender Foundation/Blender 5.2/blender.exe")
FOLDER = ROOT / "public" / "models" / "gros-plan"
# Read on the models of the author. The head is in its own units, the neck in those of the body.
CHARACTERS = {
    "awa": {
        # The body of the game that gives its bones, and the file of this one.
        "target": "corps-f-adulte",
        "file": "corps-awa",
        "head": "Awa-tete-quad",
        "body": "Awa-corps-quad",
        "hairModel": "Awa-cheveux-quad",
        # The hand serves both sides. Its size on this body, its wrist in its own units, and where the arm ends.
        "hand": {"model": "Main-droite-ouverte-v2", "size": 0.265, "wrist": -0.3, "arm": 0.638},
        "neck": 1.632,
        "eye": [0.25, 0.17],
        "mouth": [-0.238, 0.186],
        # The foot of the brows, the neck under the chin, and the ears: how far from the middle, up to which height.
        "face": {"brow": 0.338, "chin": -0.44, "ears": [0.54, 9]},
        "hair": [1.08, 0.05, 0.05],
        "earShift": 0.21,
        # Where the strap ties the ponytail: its middle, its half width and depth, how much it rises toward the back.
        "knot": {"centre": [0, 0.575, -0.135], "half": [0.15, 0.092], "tilt": 0.15},
        # The heights of the bones of the ponytail, from its knot to its tip.
        "tail": [-0.13, -0.45, -0.8, -1.15],
        "triangles": {"head": 10500, "body": 5500, "hand": 2000, "hair": 5450},
        "game": {"skin": 2950, "eyes": 120, "hair": 930},
        "bald": {"file": "corps-f-nu", "triangles": {"skin": 3000, "eyes": 120}},
        # From the author's body to the game: size, heights, depth, and how far the shoulders come down under the coats.
        # `widths`, `depths` and `arms`, when the bodies differ more: where a width goes, what is added to the depth at each height, how far the arms come down.
        "fit": {"size": 0.94, "heights": ([0, 0.365, 0.8, 2], [0, 0.345, 0.8, 2]), "back": -0.018, "shoulders": 0.018},
        "looks": {
            "white": (238, 224, 208), "iris": 0.45, "irisOut": 0.07, "irisDark": (62, 32, 20), "irisLight": (150, 86, 44),
            "lip": (176, 98, 84),
        },
    },
    "tor": {
        "target": "corps-h-adulte",
        "file": "corps-tor",
        "head": "Tor-v2-tete-quad",
        "body": "Tor-v2-corps-rigge",
        # The author gave the bones of this body: its skin follows them.
        "rigged": True,
        # This tunic has thin straps, and the shoulders stay under them.
        "tunic": "tenue-ete-h-adulte",
        "hairModel": "Tor-v2-cheveux-quad",
        "beardModel": "Tor-v2-barbe-quad",
        "hand": {"model": "Main-droite-ouverte-v2", "size": 0.285, "wrist": -0.3, "arm": 0.638},
        "neck": 1.605,
        "eye": [0.215, 0.26],
        # The eyes came out smaller than on the portrait.
        "eyesWider": 1.12,
        "mouth": [-0.245, 0.17],
        "face": {"brow": 0.35, "chin": -0.6, "ears": [0.52, 0.33]},
        "hair": [1.06, 0, 0.124],
        # The author's tool made this hair too long at the nape and too short from front to back: the height under which it shortens and by how much,
        # how far back the forehead, the sides and the back go, how much further on the left, whose locks hid the ear, and how close the nape comes to the neck.
        "reach": {"under": 0.15, "share": 0.75, "front": 0.14, "sides": 0.38, "back": 0.38, "left": 0.12, "nape": 0.85},
        # The same tool made the mouth of the beard too small and its sides too wide: where its landmarks go on the face, by width, depth and height.
        "marks": {
            "x": [[0, 0.32, 0.42, 1], [0, 0.245, 0.315, 0.53]],
            "y": [[-0.753, 0.75], [-0.72, 0.107]],
            "z": [[-0.735, -0.35, -0.13, -0.03, 0.73], [-0.665, -0.365, -0.172, -0.112, 0.21]],
        },
        # No skin is painted under this height: the cut is closed behind, and the neck would show a brown edge.
        "scalp": -0.05,
        "triangles": {"head": 8700, "body": 8200, "hand": 2000, "hair": 5600, "beard": 2000},
        # As many as a man of the camp with the same pieces.
        "game": {"skin": 3000, "eyes": 100, "hair": 1700, "beard": 800},
        "fit": {
            "size": 0.94, "heights": ([0, 2], [0, 2]), "widths": ([0, 0.12, 0.198, 0.412, 0.6, 0.82], [0, 0.125, 0.213, 0.455, 0.69, 0.91]), "back": -0.018,
            "depths": ([0, 0.13, 0.3, 0.45, 0.6, 0.85, 1, 1.15, 1.35, 1.42, 1.5, 1.6], [-0.03, -0.018, 0.002, 0, -0.008, 0, -0.002, 0.002, -0.008, -0.022, -0.015, 0]),
            "shoulders": 0.016, "arms": 0.018,
            # The author's arms go straight out, those of the game come forward: without this, each finger would lie on the bones of the next one.
            # Only from the elbow: higher, the arm would go through the sleeve.
            "wrists": 0.045, "elbows": (0.44, 0.74),
        },
        "looks": {
            "white": (238, 224, 208), "iris": 0.45, "irisOut": 0.1, "irisDark": (62, 32, 20), "irisLight": (150, 86, 44),
            "lip": (160, 88, 74),
        },
    },
    # The first Tor: no character any more, only the skull, the hair and the beard of the other men.
    "homme": {
        "target": "corps-h-adulte",
        "head": "Tor-tete-quad",
        "body": "Tor-corps-rigge",
        # The author gave the bones of this body: its skin follows them.
        "rigged": True,
        # This tunic has thin straps, and the shoulders stay under them.
        "tunic": "tenue-ete-h-adulte",
        "hairModel": "Tor-cheveux-quad",
        "beardModel": "Tor-barbe-quad",
        "hand": {"model": "Main-droite-ouverte-v2", "size": 0.285, "wrist": -0.3, "arm": 0.638},
        "neck": 1.602,
        "eye": [0.25, 0.17],
        "mouth": [-0.328, 0.18],
        "face": {"brow": 0.31, "chin": -0.64, "ears": [0.54, 0.33]},
        "hair": [1.4, 0.02, 0.56],
        "beard": [1.04, -0.2, -0.24],
        # The author's hair is open at the back. Rows of locks close it: height of the root, length, count, half turn covered.
        "back": [(-0.06, 0.34, 8, 52), (0.12, 0.42, 10, 74), (0.32, 0.5, 10, 76), (0.52, 0.55, 9, 70), (0.7, 0.55, 8, 62), (0.85, 0.5, 6, 58)],
        "triangles": {"head": 8700, "body": 8200, "hand": 2000, "hair": 3600, "beard": 1950},
        "bald": {"file": "corps-h-nu", "triangles": {"skin": 3100, "eyes": 100}},
        # The game's Tor holds his legs further back, his arms lower, and his shoulders and hands further out.
        "fit": {
            "size": 0.94, "heights": ([0, 2], [0, 2]), "widths": ([0, 0.12, 0.17, 0.4, 0.6, 0.82], [0, 0.125, 0.19, 0.45, 0.69, 0.91]), "back": -0.018,
            "depths": ([0, 0.3, 0.6, 0.85, 1.15, 1.35, 1.45, 1.6], [-0.06, -0.06, -0.04, -0.018, -0.01, -0.024, -0.018, 0]),
            "shoulders": 0.016, "arms": 0.022,
            # The author's arms go straight out, those of the game come forward: without this, each finger would lie on the bones of the next one.
            "wrists": 0.036,
        },
        "looks": {
            "white": (238, 224, 208), "iris": 0.45, "irisOut": 0.12, "irisDark": (62, 34, 20), "irisLight": (146, 90, 46),
            "lip": (160, 88, 74),
        },
    },
    # An elder takes the body and the hand of an adult (`like`). None: what is not taken.
    "ancienne": {
        "like": "awa",
        "file": "corps-f-ancienne",
        "head": "Ancienne-tete-quad",
        "hairModel": "Ancienne-cheveux-quad",
        "eye": [0.275, 0.17],
        "mouth": [-0.222, 0.178],
        "straight": 8,
        "face": {"brow": 0.338, "chin": -0.44, "ears": [0.5, 0.33]},
        "knot": None,
        # How the cut is laid: see `shaped` and `settled` in closeup_blender.py.
        "cut": {"size": [1.09, 1.25, 0.94], "place": [0, 0.05, 0.07], "hang": [[-0.85, -0.35, -0.05], [0.5, 0.27, 0]], "off": [[-0.3, -0.1, 0.2], [0.3, 0.05, 0.02]]},
        # A braid, held by the head down to the nape.
        "tail": [-0.3, -0.48, -0.66, -0.82],
        "behind": [0, 0.1],
        "scalp": -0.1,
        "crown": 0.9,
        "grey": (172, 156, 140),
        "triangles": {"head": 10500, "body": 5500, "hand": 2000, "hair": 6500},
        "game": {"skin": 2950, "eyes": 120, "hair": 1300},
    },
    "ancien": {
        "like": "tor",
        "file": "corps-h-ancien",
        "head": "Ancien-tete-quad",
        "hairModel": "Ancien-cheveux-quad",
        "beardModel": "Ancien-barbe-quad",
        "eye": [0.225, 0.27],
        "eyesWider": None,
        "mouth": [-0.214, 0.196],
        "straight": 8,
        "face": {"brow": 0.37, "chin": -0.56, "ears": [0.54, 0.33]},
        "reach": None,
        "cut": {
            "size": [1.06, 1.2, 0.843], "place": [0, 0.17, 0.25], "sides": [[-0.6, -0.42, -0.15, 0.29], [-0.34, -0.17, 0, 0.3]], "upto": [0.2, 0.9],
            "off": [[-0.5, -0.1, 0.3], [0.2, 0.07, 0.02]],
        },
        "marks": {
            "x": [[0, 0.34, 0.42, 0.865], [0, 0.225, 0.285, 0.56]],
            "y": [[-0.486, 0.492], [-0.76, 0.05]],
            "z": [[-1, -0.35, -0.243, -0.1, 0.09, 1], [-0.8, -0.33, -0.275, -0.175, -0.085, 0.15]],
            "off": [[-0.62, -0.5], [0.5, 0.004]],
        },
        "crown": 0.92,
        "grey": (168, 152, 136),
        "game": {"skin": 3000, "eyes": 160, "hair": 1700, "beard": 740},
    },
}


def settings_of(name):
    """The settings of a character, over those of the one it looks like."""
    own = CHARACTERS[name]
    whole = {**CHARACTERS[own["like"]], **own} if "like" in own else own
    return {key: value for key, value in whole.items() if value is not None}


def cut(who, models, work):
    settings = {**who, "work": str(work), "models": str(models)}
    path = work / "settings.json"
    path.write_text(json.dumps(settings), encoding="utf8")
    in_blender("closeup_blender.py", path)


def in_blender(script, given):
    done = subprocess.run([BLENDER, "-b", "--factory-startup", "--python-exit-code", "1", "-P", str(ROOT / "scripts" / script), "--", str(given)], capture_output=True, text=True)
    if done.returncode:
        raise SystemExit(done.stdout[-3000:] + done.stderr[-3000:])


def face_parts(cut_, out, atlas):
    """What the head holds, each with its hold on the lips and its bone."""
    eyes = [{key: cut_[f"eye{i}_{key}"] for key in ("centre", "radius", "rim")} for i in (0, 1)]
    mouth = cut_["mouth"]
    parts = []
    for eye, corner, bone in zip(eyes, face.LIDS, ("LeftEye", "RightEye")):
        parts.append((*face.eyeball(eye["centre"], eye["radius"], out, atlas), 3, bone))
        parts.append((*face.eyelid(eye, corner, atlas), 0, "Head"))
    parts += [(*part, "Head") for part in face.inside(mouth, atlas)]
    parts.append((*face.teeth(mouth, 1, atlas), 2, "Head"))
    parts.append((*face.teeth(mouth, -1, atlas), -2, "Head"))
    parts.append((*face.tongue(mouth, atlas), -2, "Head"))
    return [parts[i] if i < 4 else (face.kept_in(parts[i][0], cut_["head_points"], mouth, i >= 6), *parts[i][1:]) for i in range(len(parts))], eyes, mouth


def without_void(picture):
    """Once lightened, some triangles go a little over the edge of their piece: the void around takes the nearest colour."""
    pixels = np.asarray(picture)
    beside = distance_transform_edt(pixels.max(2) < 3, return_distances=False, return_indices=True)
    return Image.fromarray(pixels[tuple(beside)])


def without_specks(picture, uvs, tris):
    """The picture of the hair is black between its pieces, and some triangles go over the edge. Brown hair is never that dark."""
    pixels = np.asarray(picture).copy()
    mask = Image.new("L", picture.size)
    draw = ImageDraw.Draw(mask)
    for corners in uvs[tris.reshape(-1, 3)] * picture.size[0]:
        draw.polygon([tuple(spot) for spot in corners], fill=255, outline=255, width=5)
    hair = np.asarray(mask) > 0
    bright = pixels.max(2)
    specks = hair & binary_dilation(hair & (bright < 0.6 * np.median(bright[hair])), iterations=3)
    beside = distance_transform_edt(specks | ~hair, return_distances=False, return_indices=True)
    pixels[specks] = pixels[tuple(beside)][specks]
    print("specks", specks.sum(), "of", hair.sum(), "darkest", np.percentile(bright[hair], [0.1, 1, 5, 50]))
    return Image.fromarray(pixels)


def greyed(picture, pieces, tone):
    """The hair of an elder. The author paints it brown, like the others: it turns grey here, with its lights and its shadows.
    The tone is a little warm: the cold light of the day would turn a plain grey blue."""
    pixels, mask = np.asarray(picture).astype(float), Image.new("L", picture.size)
    draw = ImageDraw.Draw(mask)
    for uvs, tris in pieces:
        for corners in uvs[tris.reshape(-1, 3)] * picture.size[0]:
            draw.polygon([tuple(spot) for spot in corners], fill=255, outline=255, width=5)
    hair = binary_dilation(np.asarray(mask) > 0, iterations=6)
    light = pixels[hair].mean(1)
    light /= np.median(light)
    # On grey, the painted lights would look like metal.
    light = np.where(light > 1, 1 + (light - 1) * 0.35, 1 + (light - 1) * 0.8)
    pixels[hair] = light[:, None] * np.array(tone)
    return Image.fromarray(pixels.clip(0, 255).astype("u1"))


def hair_colour(picture, uvs):
    pixels = np.asarray(picture)
    places = (uvs * picture.size[0]).astype(int).clip(0, picture.size[0] - 1)
    return np.median(pixels[places[:, 1], places[:, 0]], 0)


def followed(points, skin, lip, moves):
    """The beard goes where the skin under it goes. The edges of the lips do not lead it: they part."""
    led = lip == 0
    far, near = cKDTree(skin[led]).query(points, 40)
    hold = np.exp(-((far / 0.05) ** 2) + (far[:, :1] / 0.05) ** 2)
    hold /= hold.sum(1, keepdims=True)
    return {key: (move[led][near] * hold[..., None]).sum(1) for key, move in moves.items()}


def recoloured(chunk, atlas, chosen):
    """The triangles whose colour is wrong take the most common one of the piece."""
    points, uvs, tris, lip = chunk
    faces = tris.reshape(-1, 3)
    size = atlas.shape[0]
    spots = np.stack([uvs[faces].mean(1), *(uvs[faces[:, i]] * 0.7 + uvs[faces].mean(1) * 0.3 for i in range(3))], 1)
    at = lambda uv: atlas[tuple((uv[..., axis] * size).astype(int).clip(0, size - 1) for axis in (1, 0))].astype(int)
    wrong = np.flatnonzero(chosen(at(spots)))
    uv = uvs[np.argmin(abs(at(uvs) - np.median(at(uvs), 0)).sum(1))]
    print("recoloured", len(wrong))
    corners = faces[wrong].ravel()
    faces = faces.copy()
    faces[wrong] = np.arange(len(corners)).reshape(-1, 3) + len(points)
    return np.concatenate([points, points[corners]]), np.concatenate([uvs, np.broadcast_to(uv, (len(corners), 2))]), faces.ravel(), np.concatenate([lip, lip[corners]])


def without_stains(skin, atlas, bare):
    """Once lightened, a few triangles stretch over the brown of other pieces: they take the colour of the nearest clean skin. `bare`: where no brown belongs."""
    points, uvs, tris, lip = skin
    faces, size = tris.reshape(-1, 3), atlas.shape[0]
    at = lambda uv: atlas[tuple((uv[..., axis] * size).astype(int).clip(0, size - 1) for axis in (1, 0))].astype(int).sum(-1)
    shares = np.array([(a, b, 12 - a - b) for a in range(13) for b in range(13 - a)]) / 12
    dark = (at(np.einsum("sc,fcx->fsx", shares, uvs[faces])) < 360).any(1)
    bare = bare(*points[faces].mean(1).T)
    wrong = np.flatnonzero(dark & bare)
    sound = np.unique(faces[bare & ~dark])
    beside = sound[cKDTree(points[sound]).query(points[faces[wrong]].mean(1))[1]]
    corners = faces[wrong].ravel()
    faces = faces.copy()
    faces[wrong] = np.arange(len(corners)).reshape(-1, 3) + len(points)
    print("stains", len(wrong), "triangles")
    return np.concatenate([points, points[corners]]), np.concatenate([uvs, np.repeat(uvs[beside], 3, 0)]), faces.ravel(), np.concatenate([lip, lip[corners]])


def pixels_over(points, uvs, faces, size):
    """The pixels of some triangles, and the point of the face each one shows."""
    places, spots, depths = [], [], []
    for face_ in faces:
        corners = uvs[face_] * size
        low, high = np.floor(corners.min(0) - 3).astype(int), np.ceil(corners.max(0) + 3).astype(int)
        x, y = [part.ravel() for part in np.meshgrid(np.arange(low[0], high[0]), np.arange(low[1], high[1]))]
        edges = np.stack([corners[1] - corners[0], corners[2] - corners[0]], 1)
        if abs(np.linalg.det(edges)) < 1e-6:
            continue
        share = np.linalg.solve(edges, np.stack([x + 0.5 - corners[0, 0], y + 0.5 - corners[0, 1]]))
        weight = np.stack([1 - share.sum(0), *share], 1)
        # A little beyond the sides too: the renderer reads the pixels next to the edge.
        kept = (weight > -3 / max(np.ptp(corners, 0).min(), 3)).all(1)
        places.append(np.stack([y[kept], x[kept]], 1))
        inside = weight[kept].clip(0, 1)
        spots.append(inside / inside.sum(1, keepdims=True) @ points[face_])
        depths.append(weight[kept].min(1))
    # A pixel between two triangles belongs to the one it lies deepest in.
    order = np.argsort(-np.concatenate(depths), kind="stable")
    places, spots = np.concatenate(places)[order], np.concatenate(spots)[order]
    _, first = np.unique(places, axis=0, return_index=True)
    return places[first], spots[first]


def scalp(picture, points, uvs, tris, colour, wide, foot, crown, others):
    """Under the locks at the back, the skin takes the colour of the hair, down to a height (`foot`), and in front over another one (`crown`). `others`: the corners of the triangles of the other pieces, which keep their colours."""
    pixels, faces = np.asarray(picture).copy(), tris.reshape(-1, 3)
    # Once lightened, a few triangles stretch over other pieces of the atlas: they do not paint.
    sides = lambda spots: np.linalg.norm(spots - np.roll(spots, 1, 1), axis=2)
    spread = (sides(uvs[faces]) / np.maximum(sides(points[faces]), 1e-6)).max(1)
    plain = spread < 1.8 * np.median(spread)
    places, spots = pixels_over(points, uvs, faces[plain], pixels.shape[0])
    taken = Image.new("L", picture.size)
    draw = ImageDraw.Draw(taken)
    for corners in np.concatenate([uvs[faces[~plain]].reshape(-1, 2), *(other.reshape(-1, 2) for other in others)]).reshape(-1, 3, 2) * picture.size[0]:
        draw.polygon([tuple(spot) for spot in corners], fill=255, outline=255, width=5)
    free = np.asarray(taken)[places[:, 0], places[:, 1]] == 0
    places, spots = places[free], spots[free]
    ear = (abs(spots[:, 0]) > wide) & (spots[:, 2] < 0.33)
    share = face.smooth(spots[:, 1], 0.2, 0.26) * face.smooth(spots[:, 2], foot, foot + 0.06)
    share = np.maximum(share, face.smooth(spots[:, 1], -0.2, -0.1) * face.smooth(spots[:, 2], 0.5, 0.6))
    # In front, only the parting shows the skull.
    share = (np.maximum(share, face.smooth(spots[:, 2], crown, crown + 0.05)) * ~ear)[:, None]
    tones = pixels[places[:, 0], places[:, 1]]
    pixels[places[:, 0], places[:, 1]] = tones * (1 - share) + np.array(colour) * 0.72 * share
    return Image.fromarray(pixels)


def clean_lids(picture, points, uvs, tris, eyes):
    """No white of the eye stays painted on the lids: each such pixel takes the colours that lie nearest on the face.

    Also gives each eye the colours around its line."""
    pixels = np.asarray(picture).copy()
    size = pixels.shape[0]
    faces = tris.reshape(-1, 3)
    for eye in eyes:
        near = np.linalg.norm(points[faces].mean(1) - eye["centre"], axis=1) < eye["radius"] * 1.4
        places, spots = pixels_over(points, uvs, faces[near & (points[faces][:, :, 1].mean(1) < -0.2)], size)
        tones = pixels[places[:, 0], places[:, 1]].astype(int)
        # The white touches the line of the eye. Higher up, what is pale is the light on the eyelid.
        ring = np.concatenate([eye["rim"] + (np.roll(eye["rim"], -1, 0) - eye["rim"]) * share for share in np.arange(0, 1, 0.1)])
        beside = cKDTree(ring).query(spots)[0] < 0.018
        pale = beside & (np.ptp(tones, 1) < 62) & (tones.min(1) > 75)
        # The soft limit between the white and the skin goes with the white.
        around = cKDTree(spots[pale]).query(spots, distance_upper_bound=0.0045)[0] < np.inf
        sound = cKDTree(spots[~around])
        colours = tones[~around]
        tones[around] = np.median(colours[sound.query(spots[around], 24)[1]], 1)
        # The line of the lashes thins out toward the nose, and ends before the corner.
        inward = -np.sign(eye["centre"][0]) * (spots[:, 0] - eye["centre"][0]) / eye["radius"]
        away = cKDTree(ring).query(spots)[0]
        plain = (tones[:, 0] > 150) & (tones.sum(1) > 330)
        area = np.flatnonzero((away < 0.07) & (inward > 0))
        skin = np.median(tones[plain][cKDTree(spots[plain]).query(spots[area], 60)[1]], 1)
        line = 0.036 * (1 - face.smooth(inward[area], 0, 0.7)) - 0.003
        darker = face.smooth(1 - tones[area].sum(1) / skin.sum(1), 0.04, 0.16)
        ended = face.smooth(away[area], line - 0.003, line + 0.003) * (1 - face.smooth(away[area], 0.055, 0.07)) * darker
        tones[area] = tones[area] + (skin - tones[area]) * ended[:, None]
        pixels[places[:, 0], places[:, 1]] = tones
        eye["tones"] = np.median(tones[cKDTree(spots).query(eye["rim"], 60)[1]], 1)
        print("lids", around.sum(), "pixels of", len(spots))
    return Image.fromarray(pixels)


def close_necks(head, body):
    """The two rims of the neck meet halfway, and the skin follows over a few centimetres."""
    low, high = head[:, 2].min(), body[:, 2].max()
    middle = body[body[:, 2] > high - 1e-4].mean(0)
    turn = lambda spots: np.arctan2(spots[:, 0] - middle[0], middle[1] - spots[:, 1])
    far = lambda spots: np.hypot(spots[:, 0] - middle[0], spots[:, 1] - middle[1])

    def radius(spots):
        order = np.argsort(turn(spots))
        return lambda at: np.interp(at, turn(spots)[order], far(spots)[order], period=2 * np.pi)

    of_head, of_body = radius(head[head[:, 2] < low + 1e-4]), radius(body[body[:, 2] > high - 1e-4])
    out = []
    for spots, mine, other, height in ((head, of_head, of_body, head[:, 2] - low), (body, of_body, of_head, high - body[:, 2])):
        near = (1 - face.smooth(height, 0, 0.05)) * (1 - face.smooth(far(spots), 0.085, 0.14))
        grow = (other(turn(spots)) - mine(turn(spots))) / 2 * near / np.maximum(far(spots), 1e-6)
        moved = spots.copy()
        moved[:, :2] += (spots[:, :2] - middle[:2]) * grow[:, None]
        out.append(moved)
    return out


# From the end of the right arm to a frame where the hand stands up, like a head on its neck.
UPRIGHT = np.array([[0, 1, 0], [0, 0, -1], [-1, 0, 0]])


def with_hands(body, body_uv, hand, hand_uv):
    """The arms and the hand meet at the wrist. The left side is the right one in a mirror."""
    rings = []
    for side in (1, -1):
        mirror = np.array([side, 1, 1])
        arm = body * mirror @ UPRIGHT.T
        held = hand @ UPRIGHT.T
        middle = np.append(held[held[:, 2] < held[:, 2].min() + 1e-4].mean(0)[:2], 0)
        top, arm = close_necks(held - middle, arm - middle)
        ring, uv, tris = seam([rim(top, hand_uv, top[:, 2].min()), rim(arm, body_uv, arm[:, 2].max())])
        back = lambda spots: (spots + middle) @ UPRIGHT * mirror
        body = back(arm)
        rings.append((back(top), back(ring), uv, tris.reshape(-1, 3)[:, ::side].ravel(), side))
    return body, rings


def seam(neck):
    """A thin ring of skin between the rim of the head and that of the body, coloured by the head."""
    (head, head_uv), (body, _) = neck
    turn = lambda spots: np.arctan2(spots[:, 0], -(spots[:, 1] - head[:, 1].mean()))
    head, head_uv, body = head[np.argsort(turn(head))], head_uv[np.argsort(turn(head))], body[np.argsort(turn(body))]
    a, b = turn(head), turn(body)
    ring, i, j = [], 0, 0
    n, m = len(head), len(body)
    while i < n or j < m:
        go_head = j == m or (i < n and (a[(i + 1) % n] + 2 * np.pi * (i + 1 >= n)) <= (b[(j + 1) % m] + 2 * np.pi * (j + 1 >= m)))
        if go_head:
            ring.append((i % n, n + j % m, (i + 1) % n))
            i += 1
        else:
            ring.append((i % n, n + j % m, n + (j + 1) % m))
            j += 1
    near = np.argmin(abs(a[:, None] - b[None]), 0)
    # One colour for each triangle: that of the head beside it.
    corners = np.array(ring).ravel()
    spots = np.concatenate([head, body])[corners]
    held = np.concatenate([np.arange(n), near])[corners].reshape(-1, 3)[:, 0]
    return spots, np.repeat(head_uv[held], 3, 0), np.arange(len(corners))


def rim(points, uv, height):
    chosen = np.flatnonzero(abs(points[:, 2] - height) < 1e-4)
    _, first = np.unique(points[chosen].round(5), axis=0, return_index=True)
    return points[chosen[first]], uv[chosen[first]]


def normals_of(points, tris, apart):
    """Smooth light, shared by the points that lie together, except between two lips."""
    _, spot = np.unique(np.c_[points.round(5), apart], axis=0, return_inverse=True)
    spot = spot.ravel()
    corners = points[tris.reshape(-1, 3)]
    flat = np.cross(corners[:, 1] - corners[:, 0], corners[:, 2] - corners[:, 0])
    total = np.zeros((spot.max() + 1, 3))
    np.add.at(total, spot[tris], np.repeat(flat, 3, 0))
    lit = total[spot]
    return lit / np.maximum(np.linalg.norm(lit, axis=1, keepdims=True), 1e-12)


def author_weights(points, path, names):
    """The bones that the author gave to the nearest points of the model. The names are those of the game."""
    doc, _, read, _ = rig.shape_of(path)
    x, y, z = read("POSITION").T
    far, near = cKDTree(np.stack([x, -z, y], 1)).query(points, 6)
    pull = 1 / np.maximum(far, 1e-4) ** 2
    pull /= pull.sum(1, keepdims=True)
    return (rig.dense(doc, read, names)[near] * pull[..., None]).sum(1)


def skinned(points, tris, target, blob, read, names, led=None):
    """Each point follows the bones of the nearest point of the body of the game, or those of the author (`led`), but for the hands: they are another model. The head holds in one piece."""
    source, held = read("POSITION"), rig.dense(target, read, names)
    skin = source[:, 1] < 1.56  # neither the hair of the game nor its face
    source, held = source[skin], held[skin]
    _, first, spot = np.unique(points.round(5), axis=0, return_index=True, return_inverse=True)
    spots = points[first]
    weights = np.zeros((len(spots), len(names)))
    legs = spots[:, 1] < rig.CROTCH
    for zone, choice in ((~legs, np.ones(len(source), bool)), (legs & (spots[:, 0] >= 0), source[:, 0] >= 0), (legs & (spots[:, 0] < 0), source[:, 0] < 0)):
        weights[zone] = held[choice][rig.nearest(spots[zone], source[choice])]
    if led is not None:
        hands = face.smooth(abs(spots[:, 0]), 0.62, 0.69)[:, None]
        weights = weights * hands + led[first] * (1 - hands)
    weights = bent_softly(rig.smoothed(weights, spots, spot.ravel()[tris.reshape(-1, 3)]), spots)
    high = spots[:, 1] + 0.35 * np.maximum(spots[:, 2] - 0.02, 0)
    share = face.smooth(high, 1.525, 1.565)[:, None]
    head = np.eye(len(names))[names.index("Head")]
    return (weights * (1 - share) + head * share)[spot.ravel()]


def with_cloth(weights, points, tunic, names):
    """The skin under a strap moves with it, or it would come through as soon as the arm goes down."""
    doc, _, read, _ = rig.shape_of(ROOT / "public" / "models" / f"{tunic}.glb")
    cloth = read("POSITION")
    far, near = cKDTree(cloth).query(points, 8)
    pull = np.exp(-((far / 0.02) ** 2) + (far[:, :1] / 0.02) ** 2)
    pull /= pull.sum(1, keepdims=True)
    theirs = (rig.dense(doc, read, names)[near] * pull[..., None]).sum(1)
    share = (1 - face.smooth(far[:, 0], 0.025, 0.06)) * face.smooth(points[:, 1], 1.3, 1.38) * (1 - face.smooth(points[:, 1], 1.48, 1.52))
    # The round of the shoulder keeps the bones of the author, and the change is spread.
    share = share * (1 - face.smooth(abs(points[:, 0]), 0.15, 0.25))
    return bent_softly(weights + (theirs - weights) * share[:, None], points)


def bent_softly(weights, spots):
    """The body of the game has few points: taken as they are, its weights fold a finer skin in steps. Around the shoulders and the elbows, they spread."""
    x, y = abs(spots[:, 0]), spots[:, 1]
    share = (face.smooth(x, 0.12, 0.17) * (1 - face.smooth(x, 0.56, 0.62)) * face.smooth(y, 1.12, 1.2))[:, None]
    near = np.flatnonzero((x > 0.02) & (x < 0.72) & (y > 1.0) & (y < 1.55))
    far, others = cKDTree(spots[near]).query(spots, 160, distance_upper_bound=0.09)
    pull = np.where(np.isfinite(far), np.exp(-((np.minimum(far, 1) / 0.035) ** 2)), 0)
    others = near[np.minimum(others, len(near) - 1)]
    total = np.maximum(pull.sum(1, keepdims=True), 1e-9)
    spread = np.stack([(weights[:, bone][others] * pull).sum(1) for bone in range(weights.shape[1])], 1) / total
    share = share * (total > 1e-6)
    return weights * (1 - share) + spread * share


def with_face(doc, inverse, centres, tail, hinge, root):
    """The two bones of the eyes, after all those of the game, those of the ponytail, one under the other, then the jaw (`hinge`) and its tongue (`root`)."""
    doc = json.loads(json.dumps(doc))
    joints = doc["skins"][0]["joints"]
    head = next(i for i, node in enumerate(doc["nodes"]) if node.get("name") == "Head")
    stand = inverse[joints.index(head)].reshape(4, 4).T
    turn = np.linalg.inv(stand)[:3, :3]
    size = np.linalg.norm(turn, axis=0)
    turn = turn / size
    # The eyes look ahead whatever the rest pose of the head: their own rotation cancels it.
    back = quaternion(turn.T)
    added = []
    for name, centre in centres.items():
        doc["nodes"].append({"name": name, "translation": (stand @ [*centre, 1])[:3].tolist(), "rotation": back, "scale": (1 / size).tolist()})
        doc["nodes"][head].setdefault("children", []).append(len(doc["nodes"]) - 1)
        joints.append(len(doc["nodes"]) - 1)
        place = np.eye(4)
        place[:3, 3] = -np.asarray(centre)
        added.append(place.T.ravel())
    for i, spot in enumerate(tail):
        above = {"translation": (stand @ [*spot, 1])[:3].tolist(), "rotation": back, "scale": (1 / size).tolist()}
        doc["nodes"].append({"name": f"Tail{i + 1}", **(above if i == 0 else {"translation": (spot - tail[i - 1]).tolist()})})
        doc["nodes"][head if i == 0 else -2].setdefault("children", []).append(len(doc["nodes"]) - 1)
        joints.append(len(doc["nodes"]) - 1)
        place = np.eye(4)
        place[:3, 3] = -spot
        added.append(place.T.ravel())
    for name, spot, above in (("Jaw", hinge, None), ("Tongue", root, hinge)):
        whole = {"translation": (stand @ [*spot, 1])[:3].tolist(), "rotation": back, "scale": (1 / size).tolist()}
        doc["nodes"].append({"name": name, **(whole if above is None else {"translation": (spot - above).tolist()})})
        doc["nodes"][head if above is None else -2].setdefault("children", []).append(len(doc["nodes"]) - 1)
        joints.append(len(doc["nodes"]) - 1)
        place = np.eye(4)
        place[:3, 3] = -spot
        added.append(place.T.ravel())
    return doc, np.concatenate([inverse, added])


def quaternion(m):
    w = np.sqrt(max(0, 1 + m[0, 0] + m[1, 1] + m[2, 2])) / 2
    if w < 1e-3:
        raise SystemExit("The head is turned back to front.")
    return [(m[2, 1] - m[1, 2]) / 4 / w, (m[0, 2] - m[2, 0]) / 4 / w, (m[1, 0] - m[0, 1]) / 4 / w, w]


def main(name, models, heads=None):
    who = settings_of(name)
    if not heads and "file" not in who:
        raise SystemExit(f"{name} only gives a bald head: add --heads <folder>.")
    with tempfile.TemporaryDirectory() as folder:
        work = Path(os.environ.get("CLOSEUP_WORK", folder))
        if not (work / "parts.npz").exists():
            cut({**who, "triangles": {**who["triangles"], "head": 17000}, "bare": True} if heads else who, models, work)
        cut_ = dict(np.load(work / "parts.npz"))
        picture = without_void(Image.open(work / "atlas.png").convert("RGB"))
    atlas = picture.size[0]
    size, place = float(cut_["size"]), cut_["place"]
    parts, eyes, mouth = face_parts(cut_, who["looks"]["irisOut"], atlas)
    inner = len(parts)
    down = lambda uv: np.c_[uv[:, 0], 1 - uv[:, 1]]

    picture = clean_lids(picture, cut_["head_points"], down(cut_["head_uv"]), cut_["head_tris"], eyes)
    for piece in ("hair", "beard"):
        if f"{piece}_uv" in cut_:
            picture = without_specks(picture, down(cut_[f"{piece}_uv"]), cut_[f"{piece}_tris"])
    colour = hair_colour(picture, down(cut_["hair_uv"]))
    if "knot" not in who and not heads:
        picture = scalp(picture, cut_["head_points"], down(cut_["head_uv"]), cut_["head_tris"], tuple(tone / 0.8 for tone in who["grey"]) if "grey" in who else colour, who["face"]["ears"][0], who.get("scalp", -0.3), who.get("crown", 0.74),
                        [down(cut_[f"{piece}_uv"])[cut_[f"{piece}_tris"]] for piece in ("body", "hand", "hair", "beard") if f"{piece}_uv" in cut_])
    face.paint(picture, who["looks"], eyes, colour)
    pixels = np.asarray(picture)
    skin = (cut_["head_points"], down(cut_["head_uv"]), cut_["head_tris"], cut_["head_lip"])
    if "scalp" in who and not heads:
        # The neck and the temples.
        skin = without_stains(skin, pixels, lambda x, y, z: ((z < -0.1) & (y > -0.35)) | ((abs(x) > 0.43) & (y < 0.15) & (z < 0.75)))
    hair = (cut_["hair_points"], down(cut_["hair_uv"]), cut_["hair_tris"], np.zeros(len(cut_["hair_points"])))
    # The author's pictures have a few holes, black or white: between the locks, on a sideburn, and on the thumb.
    hole = lambda tones: ((tones[..., 0] < tones[..., 2] + 12) | (tones.sum(2) > 480)).any(1)
    hair = recoloured(hair, pixels, hole)
    behind = who.get("behind", closeup_hair.BEHIND)
    joints = closeup_hair.joints_of(hair[0], who["tail"], behind) if "tail" in who else np.zeros((0, 3))
    if "knot" in who or "back" in who:
        added = closeup_hair.strap(hair[0], who["knot"], atlas) if "knot" in who else closeup_hair.back_locks(skin[0], who["back"], atlas)
        hair = (np.concatenate([hair[0], added[0]]), np.concatenate([hair[1], added[1]]), np.concatenate([hair[2], added[2] + len(hair[0])]),
                np.zeros(len(hair[0]) + len(added[0])))
    hand = (cut_["hand_points"], down(cut_["hand_uv"]), cut_["hand_tris"], np.zeros(len(cut_["hand_points"])))
    hand_points, hand_uv, hand_tris, _ = recoloured(hand, pixels, lambda tones: (tones.sum(2) < 200).any(1))

    chunks = []  # points on the body of the author, uv, triangles, lip, bone, shapes
    jaws = []  # the share of the jaw, for the first chunks: the skin and the parts of the face
    for points, uv, tris, lip, bone in [(*skin, None), *parts]:
        lip = np.broadcast_to(lip, len(points))
        moves = face.shapes_of(points, lip, eyes, mouth, who["face"])
        jaws.append(face.jaw_hold(points, lip, mouth, who["face"]["chin"]))
        chunks.append((points * size + place, uv, tris, lip, bone, {key: move * size for key, move in moves.items()}))
    still = lambda points: {key: np.zeros((len(points), 3)) for key in face.SHAPES}
    if "beard_points" in cut_:
        hairs = recoloured((cut_["beard_points"], down(cut_["beard_uv"]), cut_["beard_tris"], np.zeros(len(cut_["beard_points"]))), pixels, hole)
        parts.append((*hairs, "Head"))
        chunks.append((hairs[0] * size + place, *hairs[1:], "Head", followed(hairs[0], skin[0], skin[3], chunks[0][5])))
        jaws.append(followed(hairs[0], skin[0], skin[3], {"jaw": jaws[0][:, None]})["jaw"][:, 0])
    if "grey" in who:
        picture = greyed(picture, [(down(cut_[f"{piece}_uv"]), cut_[f"{piece}_tris"]) for piece in ("hair", "beard") if f"{piece}_uv" in cut_], who["grey"])
    head_points, body_points = close_necks(chunks[0][0], cut_["body_points"])
    chunks[0] = (head_points, *chunks[0][1:])
    body_points, hands = with_hands(body_points, down(cut_["body_uv"]), hand_points, hand_uv)
    chunks.append((body_points, down(cut_["body_uv"]), cut_["body_tris"], np.zeros(len(body_points)), None, still(body_points)))
    chunks.append((hair[0] * size + place, *hair[1:], "Head", still(hair[0])))
    neck = [rim(head_points, chunks[0][1], head_points[:, 2].min()), rim(body_points, down(cut_["body_uv"]), body_points[:, 2].max())]
    points, uv, tris = seam(neck)
    if "scalp" in who and not heads:
        points, uv, tris, _ = without_stains((points, uv, tris, np.zeros(len(points))), pixels, lambda x, y, z: z < np.inf)
    chunks.append((points, uv, tris, np.zeros(len(points)), None, still(points)))
    for held, ring, ring_uv, ring_tris, side in hands:
        chunks.append((held, hand_uv, hand_tris.reshape(-1, 3)[:, ::side].ravel(), np.zeros(len(held)), None, still(held)))
        chunks.append((ring, ring_uv, ring_tris, np.zeros(len(ring)), None, still(ring)))

    fit = who["fit"]
    def fitted(points):
        """The game looks to +z and stands along y."""
        x, y, z = points.T * fit["size"]
        if "widths" in fit:
            # The arms and the chest take the size of the game. The head and the neck keep theirs.
            x = x + (np.sign(x) * np.interp(abs(x), *fit["widths"]) - x) * (1 - face.smooth(z, 1.47, 1.52))
        top = face.smooth(abs(x), 0.07, 0.12) * (1 - face.smooth(abs(x), 0.33, 0.5)) * face.smooth(z, 1.4, 1.47) * (1 - face.smooth(z, 1.53, 1.56))
        drop = top * fit["shoulders"] + fit.get("arms", 0) * face.smooth(abs(x), 0.12, 0.24) * face.smooth(z, 1.2, 1.35) * (1 - face.smooth(z, 1.52, 1.55))
        deep = np.interp(z, *fit["depths"]) if "depths" in fit else 0
        ahead = fit.get("wrists", 0) * face.smooth(abs(x), *fit.get("elbows", (0.4, 0.66))) * face.smooth(z, 1.2, 1.3)
        placed = np.stack([x, np.interp(z, *fit["heights"]) - drop, deep - y - fit["back"] + ahead], 1)
        return placed

    starts = np.cumsum([0] + [len(chunk[0]) for chunk in chunks])
    drawn = np.concatenate([chunk[0] for chunk in chunks])
    points = fitted(drawn)
    if "tunic" in who:
        # The body alone: the beard and the hair fall over the shoulders, and the ring that sews the neck stays.
        torso, ring = (slice(starts[len(parts) + part], starts[len(parts) + part + 1]) for part in (1, 3))
        points[torso] = under(points[torso], who["tunic"], points[ring])
    uv = np.concatenate([chunk[1] for chunk in chunks])
    tris = np.concatenate([chunk[2] + start for chunk, start in zip(chunks, starts)])
    if "beard_points" in cut_ and not heads:
        # The skin is the first chunk, the beard the last of the parts.
        of = lambda chunk: (chunks[chunk][2] + starts[chunk]).reshape(-1, 3)
        points = closeup_beard.tucked(points, of(0), of(len(parts)))
    if heads:
        barber = closeup_heads.Barber(points[starts[0]:starts[1]], skin[0], pixels_over)
        plain, picture = picture, barber.shaved(picture, points[starts[0]:starts[1]], skin[1], skin[2])
    lip = np.concatenate([chunk[3] for chunk in chunks])
    turn = lambda move: np.stack([move[:, 0], move[:, 2], -move[:, 1]], 1) * fit["size"]
    moves = {key: turn(np.concatenate([chunk[5][key] for chunk in chunks])) for key in face.SHAPES}

    target, blob, read, _ = rig.shape_of(ROOT / "public" / "models" / f"{who['target']}.glb")
    names = rig.bones_of(target)
    inverse = outfitglb.accessor(target, blob, target["skins"][0]["inverseBindMatrices"])
    held = skinned(points, tris, target, blob, read, names, author_weights(drawn, models / f"{who['body']}.glb", names) if who.get("rigged") else None)
    if "tunic" in who:
        held[torso] = with_cloth(held[torso], points[torso], who["tunic"], names)
    if who.get("rigged"):
        # The author's heel partly follows the shin: under the ankle, all goes to the foot.
        for side in ("Left", "Right"):
            leg, foot = names.index(f"{side}Leg"), names.index(f"{side}Foot")
            given = held[:, leg] * (1 - face.smooth(points[:, 1], 0.05, 0.1))
            held[:, leg] -= given
            held[:, foot] += given
    if "wrists" in fit:
        held = closeup_hands.held(points, held, names, {name: np.linalg.inv(stand.reshape(4, 4).T)[:3, 3] for name, stand in zip(names, inverse)})
    weights = np.c_[held, np.zeros((len(points), 2))]
    centres = {bone: fitted((eye["centre"] * size + place)[None])[0] for bone, eye in zip(("LeftEye", "RightEye"), eyes)}
    tongue, tongue_share = face.tongue_hold(parts[inner - 1][0])
    hinge, root = fitted(np.array([face.JAW_HINGE, tongue]) * size + place)
    tail = fitted(joints * size + place)
    if heads and not len(tail):
        tail = closeup_heads.borrowed_tail(heads, points[starts[0]:starts[1]])
    doc, inverse = with_face(target, inverse, centres, tail, hinge, root)
    names = names + list(centres) + [f"Tail{i + 1}" for i in range(len(tail))] + ["Jaw", "Tongue"]
    weights = np.c_[weights, np.zeros((len(points), len(tail) + 2))]
    for chunk, start, end in zip(chunks, starts, starts[1:]):
        if chunk[4]:
            weights[start:end] = np.eye(len(names))[names.index(chunk[4])]
    if len(joints):
        locks = range(starts[len(parts) + 2], starts[len(parts) + 3])
        bones = ["Head", *(f"Tail{i + 1}" for i in range(len(joints) - 1))]
        weights[locks] = 0
        weights[np.ix_(locks, [names.index(bone) for bone in bones])] = closeup_hair.hold_of(hair[0], joints, behind)
    bone = {name: names.index(name) for name in ("Head", "Jaw", "Tongue")}
    for share, start, end in zip(jaws, starts, starts[1:]):
        weights[start:end, bone["Jaw"]] = weights[start:end, bone["Head"]] * share
        weights[start:end, bone["Head"]] *= 1 - share
    tip = slice(starts[inner], starts[inner + 1])
    weights[tip, bone["Tongue"]] = weights[tip, bone["Jaw"]] * tongue_share
    weights[tip, bone["Jaw"]] *= 1 - tongue_share
    joints = np.argsort(-weights, axis=1)[:, :4]
    weights = np.take_along_axis(weights, joints, axis=1)
    weights /= weights.sum(1, keepdims=True)
    piece = np.repeat(np.arange(len(chunks)), np.diff(starts))
    # The lids and the lips go on without a crease into what they hide. The eyes, the teeth, the beard and the hair stand apart.
    own = np.array([chunk[4] is not None and (chunk[4] != "Head" or i > inner or abs(chunk[3]).max() == 2) for i, chunk in enumerate(chunks)])
    loose = own[piece] * (piece + 1)
    # Only the eyes shine. Everything else keeps the dull look of the game.
    wet = np.array([chunk[4] in centres for chunk in chunks])
    normals = normals_of(points, tris, np.c_[np.sign(lip), loose])
    beard = len(parts) if "beard_points" in cut_ else None
    FOLDER.mkdir(exist_ok=True)
    if heads:
        picture = barber.bordered(picture, [(uv, tris)])
        faces = tris.reshape(-1, 3)
        shown, kept = np.unique(faces[~np.isin(piece[faces[:, 0]], [len(parts) + 2, beard or -1])], return_inverse=True)
        outfitglb.write(who["bald"]["file"], doc, inverse, picture, points[shown], normals[shown], uv[shown], joints[shown], weights[shown], kept.ravel(),
                        folders=[FOLDER], shapes={key: move[shown] for key, move in moves.items()}, shine=wet[piece][shown])
    else:
        outfitglb.write(who["file"], doc, inverse, picture, points, normals, uv, joints, weights, tris, folders=[FOLDER], shapes=moves, shine=wet[piece])

    # The game has neither the inside of the mouth nor the bones of the eyes, of the mouth and of the ponytail: the head holds them.
    held = weights_on(joints, weights, len(names))
    hold = held
    game = len(rig.bones_of(target))
    held[:, names.index("Head")] += held[:, game:].sum(1)
    held = held[:, :game]
    lids = [i for i in range(1, inner + 1) if chunks[i][4] == "Head" and i in (2, 4)]
    roles = {"skin": [0, *lids, *(i for i in range(len(parts) + 1, len(chunks)) if i != len(parts) + 2)], "eyes": [1, 3], "hair": [len(parts) + 2]}
    if beard:
        roles["beard"] = [beard]
    pieces = {}
    for role, chosen in roles.items():
        faces = tris.reshape(-1, 3)
        used, spots = np.unique(faces[np.isin(piece[faces[:, 0]], chosen)], return_inverse=True)
        pieces[role] = {"points": points[used], "uv": uv[used], "tris": spots.ravel(), "weights": held[used], "hold": hold[used],
                        "moves": np.stack([moves[key][used] for key in moves], 1)}
    pieces["eyes"] = front_of(pieces["eyes"])
    with tempfile.TemporaryDirectory() as folder:
        work = Path(os.environ.get("CLOSEUP_WORK", folder))
        line = fitted(mouth * size + place)
        # The edges of the triangles go up and down along the lips: painted, this would look like a saw.
        line[1:-1, 1] = np.convolve(np.pad(line[:, 1], 2, "edge"), np.ones(5) / 5, "valid")[1:-1]

        def finished(small, low):
            """By hand: the ears, then the dark line between the lips, which is a fold of the close-up."""
            faces = low["skin_tris"].reshape(-1, 3)
            # On a bare head, the short hair goes on last: painted before, the lighter ears would take some of it.
            if heads:
                small = barber.clean(small, plain, pieces["skin"], low["skin_points"], low["skin_uv"], low["skin_tris"])
                small = barber.shaved(small, low["skin_points"], low["skin_uv"], low["skin_tris"], torn=np.inf)
                small = barber.bordered(small, [(low[f"{role}_uv"], low[f"{role}_tris"]) for role in ("skin", "eyes")])
            else:
                small = clean_ears(small, picture, pieces["skin"], low["skin_points"], low["skin_uv"], faces)
                small = without_hollows(small, [(low[f"{role}_uv"], low[f"{role}_tris"]) for role in ("hair", "beard") if role in pieces])
            near = np.linalg.norm(low["skin_points"][faces].mean(1) - line.mean(0), axis=1) < 0.07
            pixels = np.asarray(small).copy()
            places, spots = pixels_over(low["skin_points"], low["skin_uv"], faces[near], len(pixels))
            fine = np.concatenate([line[:-1] + (line[1:] - line[:-1]) * share for share in np.arange(0, 1, 0.1)])
            far, spot = cKDTree(fine[:, :2]).query(spots[:, :2])
            edge = 1 - 0.6 * face.smooth(abs(fine[spot, 0]) / abs(line[:, 0]).max(), 0.6, 1)
            dark = (1 - face.smooth(far, 0.0007, 0.0024)) * edge * 0.7
            tones = pixels[places[:, 0], places[:, 1]]
            pixels[places[:, 0], places[:, 1]] = tones * (1 - dark[:, None]) + np.array((70, 28, 24)) * dark[:, None]
            return Image.fromarray(pixels)

        if heads:
            closeup_heads.keep(heads, name, pieces, plain, tail, names, list(moves))
            bare = {role: pieces[role] for role in ("skin", "eyes")}
            return closeup_game.write(who["bald"]["file"], {"game": who["bald"]["triangles"]}, bare, plain, work, in_blender, target, blob, names[:game], finished,
                                      ears=barber.ears(barber.drawn(pieces["skin"]["points"])))
        closeup_game.write(who["file"], who, pieces, picture, work, in_blender, target, blob, names[:game], finished)


def clean_ears(small, picture, skin, points, uvs, faces):
    """Seen from a lighter ear, the skull behind shows through, with the colour of the hair: the ear takes back its own skin."""
    ear = lambda spots: (abs(spots[..., 0]) > 0.105) & (spots[..., 1] > 1.615) & (spots[..., 1] < 1.745)
    pixels, source = np.asarray(small).copy(), np.asarray(picture)
    places, spots = pixels_over(points, uvs, faces[ear(points[faces]).any(1)], len(pixels))
    tones = source[tuple((skin["uv"][:, axis] * len(source)).astype(int).clip(0, len(source) - 1) for axis in (1, 0))].astype(float)
    # The skin is far lighter than the hair painted on the skull.
    sound = ear(skin["points"]) & (tones[:, 0] > 150)
    # A place close to the head and far from the light skin of the ear belongs to the skull: it keeps the colour of the hair.
    far = cKDTree(skin["points"][sound]).query(spots)[0]
    wrong = (pixels[places[:, 0], places[:, 1], 0] < 190) & ((far < 0.014) | (abs(spots[:, 0]) > 0.108) & ear(spots) & (spots[:, 2] > -0.045))
    beside = cKDTree(skin["points"][sound]).query(spots[wrong], 12)[1]
    pixels[places[wrong, 0], places[wrong, 1]] = tones[sound][beside].mean(1)
    print("ears", wrong.sum(), "pixels of", len(wrong))
    return Image.fromarray(pixels)


def without_hollows(small, parts):
    """Between two locks, the lighter hair shows the black that the close-up hides. It never goes under a dark brown."""
    mask = Image.new("L", small.size)
    draw = ImageDraw.Draw(mask)
    for uvs, tris in parts:
        for corners in uvs[tris.reshape(-1, 3)] * small.size[0]:
            draw.polygon([tuple(spot) for spot in corners], fill=255, outline=255, width=3)
    pixels, hair = np.asarray(small).astype(float), np.asarray(mask) > 0
    common = np.median(pixels[hair], 0)
    light = pixels[hair].mean(1) / common.mean()
    dark = light < 0.72
    tones = pixels[hair]
    tones[dark] = common * 0.72
    pixels[hair] = tones
    print("hollows", dark.sum(), "pixels of", len(dark))
    return Image.fromarray(pixels.astype("u1"))


def under(points, tunic, seam):
    """The shoulders stay under the straps of the summer tunic, and swell again beside them."""
    doc, blob, _, _ = rig.shape_of(ROOT / "public" / "models" / f"{tunic}.glb")
    part = doc["meshes"][0]["primitives"][0]
    corners = outfitglb.accessor(doc, blob, part["attributes"]["POSITION"])[outfitglb.accessor(doc, blob, part["indices"]).reshape(-1, 3).astype(int)]
    way = np.cross(corners[:, 1] - corners[:, 0], corners[:, 2] - corners[:, 0])
    way /= np.maximum(np.linalg.norm(way, axis=1, keepdims=True), 1e-12)
    # Every triangle by a few of its points, and only the side that looks away from the body.
    shares = np.array([(1, 1, 1), (4, 1, 1), (1, 4, 1), (1, 1, 4)]) / np.array([[3], [6], [6], [6]])
    cloth, way = np.concatenate([(corners * share[:, None]).sum(1) for share in shares]), np.tile(way, (4, 1))
    outside = (way * (cloth - (0, 1.3, -0.01))).sum(1) > 0
    cloth, way = cloth[outside], way[outside]
    moved = points.copy()
    shoulder = face.smooth(cKDTree(seam).query(points)[0], 0.001, 0.03)
    chosen = np.flatnonzero((shoulder > 0) & (points[:, 1] > 1.32) & (points[:, 1] < 1.56) & (abs(points[:, 0]) < 0.4))
    for _ in range(3):
        far, near = cKDTree(cloth).query(moved[chosen])
        over = ((moved[chosen] - cloth[near]) * way[near]).sum(1)
        beside = np.sqrt(np.maximum(far**2 - over**2, 0))
        push = way[near] * (np.clip(over + 0.014, 0, 0.04) * (beside < 0.012))[:, None]
        # The whole shoulder goes down with what stood out: a dent under the strap would show as soon as the arm moves.
        gap = np.linalg.norm(moved[chosen][:, None] - moved[chosen][None], axis=2)
        pull = np.exp(-((gap / 0.06) ** 2)) * np.linalg.norm(push, axis=1)
        led = pull.argmax(1)
        moved[chosen] -= push[led] * np.exp(-((gap[np.arange(len(led)), led] / 0.06) ** 2))[:, None] * shoulder[chosen][:, None]
    return moved


def weights_on(joints, weights, count):
    full = np.zeros((len(joints), count))
    np.put_along_axis(full, joints, weights, axis=1)
    return full


def front_of(eyes):
    """In the game the eyes do not turn: only the side that shows stays."""
    faces = eyes["tris"].reshape(-1, 3)
    middle = eyes["points"][faces][:, :, 2].mean(1)
    kept = np.zeros(len(faces), bool)
    for side in (1, -1):
        mine = np.sign(eyes["points"][faces][:, :, 0].mean(1)) == side
        kept |= mine & (middle > np.quantile(eyes["points"][faces[mine].ravel(), 2], 0.02) + 0.45 * np.ptp(eyes["points"][faces[mine].ravel(), 2]))
    used, spots = np.unique(faces[kept], return_inverse=True)
    return {**{key: eyes[key][used] for key in ("points", "uv", "weights")}, "tris": spots.ravel()}


if __name__ == "__main__":
    main(sys.argv[1], Path(sys.argv[2]), Path(sys.argv[4]) if "--heads" in sys.argv else None)
