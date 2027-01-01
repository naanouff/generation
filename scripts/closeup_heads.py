"""The bare heads of the game, and the haircuts and beards that go on them.

Each adult body of the game loses its hair: a short stubble is painted on its skull, which is also what shows on a shaved head.
The haircuts and the beards of the author are lightened, fitted to the skull of the women and of the men, and put side by side
in one file for each: one picture and one skeleton, so a person wears a whole head of hair as a single mesh.

Usage, after `build-closeup.py awa <models> --heads <work>` and the same for tor: python scripts/closeup_heads.py <work>
"""
import json
import sys
import tempfile
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.spatial import cKDTree

import closeup_face as face
import closeup_game
import outfitglb
from modelkit import ROOT, TARGETS

# Who gives each piece, and how many triangles it keeps.
PIECES = {
    "cheveux-queue": ("awa", "hair", 930),
    "cheveux-bataille": ("tor", "hair", 1100),
    "barbe-courte": ("tor", "beard", 420),
}
SEXES = {
    "f": {"skull": "awa", "bones": "corps-f-adulte", "pieces": ["cheveux-queue", "cheveux-bataille"]},
    "h": {"skull": "tor", "bones": "corps-h-adulte", "pieces": ["cheveux-queue", "cheveux-bataille", "barbe-courte"]},
}
# The picture holds a square for each piece.
CELL, COLUMNS = 512, 2
# One brown for all, on the skull too: the game dyes it, and any haircut goes with any head.
BROWN = np.array([112, 74, 54])
MANIFEST = ROOT / "src" / "mocup" / "blockout" / "headPieces.json"
# Where the skull is measured from, in metres, and how far each hair stands from the skin at least.
MIDDLE = np.array([0, 1.72, -0.01])
OVER = 0.004


def hairline(turn):
    """The height where the hair begins, on the head of the author, from the forehead (0) to the nape (180 degrees)."""
    return np.interp(turn, [0, 25, 42, 56, 66, 76, 84, 125, 150, 180], [0.74, 0.72, 0.62, 0.5, 0.3, 0.04, -0.06, -0.1, -0.24, -0.3])


def shaved(picture, points, uvs, tris, wide, pixels_over):
    """Very short hair painted on the skull."""
    pixels, faces = np.asarray(picture).copy(), tris.reshape(-1, 3)
    sides = lambda spots: np.linalg.norm(spots - np.roll(spots, 1, 1), axis=2)
    spread = (sides(uvs[faces]) / np.maximum(sides(points[faces]), 1e-6)).max(1)
    places, spots = pixels_over(points, uvs, faces[spread < 1.8 * np.median(spread)], pixels.shape[0])
    turn = np.degrees(np.arctan2(abs(spots[:, 0]), -spots[:, 1]))
    low = hairline(turn)
    ear = (abs(spots[:, 0]) > wide) & (spots[:, 2] < 0.24) & (spots[:, 1] < 0.3)
    share = (face.smooth(spots[:, 2], low - 0.025, low + 0.045) * ~ear)[:, None]
    grain = 1 + np.random.default_rng(5).normal(0, 0.05, len(spots))[:, None]
    tones = pixels[places[:, 0], places[:, 1]]
    pixels[places[:, 0], places[:, 1]] = (tones * (1 - share) + BROWN * 0.85 * grain * share).clip(0, 255)
    return Image.fromarray(pixels)


def keep(work, name, pieces, picture):
    """What the second step needs from one character."""
    np.savez(work / f"{name}.npz", **{f"{key}_{part}": piece[part] for key, piece in pieces.items() for part in ("points", "uv", "tris")})
    picture.save(work / f"{name}.png")


def browned(picture):
    """The hair takes the common brown. The leather of a strap, yellower and lighter, keeps its colour."""
    pixels = np.asarray(picture).astype(float)
    warm = pixels[..., 0] - pixels[..., 2]
    leather = ((warm > 62) & (pixels[..., 1] - pixels[..., 2] > 0.5 * warm))[..., None]
    middle = np.median(pixels[~leather[..., 0]], 0)
    return Image.fromarray(np.where(leather, pixels, pixels * BROWN / middle).clip(0, 255).astype("u1"))


class Skull:
    """How far the skin is from the middle of the head, in each direction. The ears do not count."""

    def __init__(self, points):
        up = points[(points[:, 1] > 1.5) & ~((abs(points[:, 0]) > 0.125) & (points[:, 1] < 1.77))] - MIDDLE
        self.far = np.linalg.norm(up, axis=1)
        self.tree = cKDTree(up / self.far[:, None])

    def reach(self, ways):
        gap, near = self.tree.query(ways, 12)
        share = 1 / (gap + 0.02) ** 2
        return (self.far[near] * share).sum(1) / share.sum(1)


def fitted(points, mine, other):
    """A piece made on one skull, on another. What hangs under the head goes with the nape and stays as long."""
    away = points - MIDDLE
    far = np.linalg.norm(away, axis=1, keepdims=True)
    ways = away / far
    high = np.maximum(points[:, 1], 1.6) - MIDDLE[1]
    level = np.c_[away[:, 0], high, away[:, 2]]
    level /= np.linalg.norm(level, axis=1, keepdims=True)
    return points + ways * (other.reach(level) - mine.reach(level))[:, None]


def lifted(points, normals, skull):
    """The outer side of the beard never goes under the skin of the face. What it hides stays where it was."""
    away = points - MIDDLE
    far = np.linalg.norm(away, axis=1)
    ways = away / far[:, None]
    outer = face.smooth((normals * ways).sum(1), 0.1, 0.5)
    short = np.maximum(skull.reach(ways) + OVER - far, 0) * outer
    return points + ways * np.minimum(short, 0.012)[:, None]


def main(work, blender):
    source = {name: dict(np.load(work / f"{name}.npz")) for name in ("awa", "tor")}
    skulls = {name: Skull(source[name]["skin_points"]) for name in source}
    low, sheet = {}, Image.new("RGB", (CELL * COLUMNS, CELL * -(-len(PIECES) // COLUMNS)))
    for index, (piece, (giver, part, count)) in enumerate(PIECES.items()):
        with tempfile.TemporaryDirectory() as folder:
            place = Path(folder)
            high = {key: source[giver][f"{part}_{key}"] for key in ("points", "uv", "tris")}
            np.savez(place / "high.npz", **{f"{part}_{key}": value for key, value in high.items()}, **{f"{part}_free": np.ones(len(high["points"]))})
            Image.open(work / f"{giver}.png").save(place / "high.png")
            settings = {"triangles": {part: count}, "face": closeup_game.FACE, "pixels": {part: 1}}
            (place / "game.json").write_text(json.dumps(settings), encoding="utf8")
            blender("closeup_game_blender.py", place)
            made = dict(np.load(place / "low.npz"))
            corner = np.array([index % COLUMNS, index // COLUMNS])
            small = closeup_game.filled(Image.open(place / "game.png").convert("RGBA")).resize((CELL, CELL), Image.LANCZOS)
            sheet.paste(browned(small), tuple(int(c) * CELL for c in corner))
            low[piece] = {"points": made[f"{part}_points"], "uv": (made[f"{part}_uv"] + corner) * CELL / np.array(sheet.size), "tris": made[f"{part}_tris"], "from": giver, "part": part}
    manifest = {}
    for sex, who in SEXES.items():
        target, blob = outfitglb.read_glb(TARGETS[0] / f"{who['bones']}.glb")
        skin = target["skins"][0]
        head = [target["nodes"][joint].get("name") for joint in skin["joints"]].index("Head")
        points, uvs, tris, normals, ranges, start, corners = [], [], [], [], {}, 0, 0
        for piece in who["pieces"]:
            made = low[piece]
            spots = made["points"]
            if made["from"] != who["skull"]:
                spots = fitted(spots, skulls[made["from"]], skulls[who["skull"]])
            if made["part"] == "beard":
                spots = lifted(spots, closeup_game.lit(spots, made["tris"]), skulls[who["skull"]])
            points.append(spots)
            uvs.append(made["uv"])
            tris.append(made["tris"] + start)
            normals.append(closeup_game.lit(spots, made["tris"]))
            ranges[piece] = {"vertices": [start, len(spots)], "indices": [corners, len(made["tris"])]}
            start, corners = start + len(spots), corners + len(made["tris"])
        joints, weights = np.zeros((start, 4), int), np.zeros((start, 4))
        joints[:, 0], weights[:, 0] = head, 1
        name = f"coiffures-{sex}-adulte"
        outfitglb.write(name, target, outfitglb.accessor(target, blob, skin["inverseBindMatrices"]), sheet, np.concatenate(points), np.concatenate(normals),
                        np.concatenate(uvs), joints, weights, np.concatenate(tris), folders=TARGETS, shine=np.zeros(start))
        manifest[name] = ranges
    MANIFEST.write_text(rows(manifest), encoding="utf8", newline="\n")


def rows(manifest):
    """One line for each piece."""
    files = (f'  "{name}": {{\n' + ",\n".join(f'    "{piece}": {json.dumps(spans)}' for piece, spans in ranges.items()) + "\n  }" for name, ranges in manifest.items())
    return "{\n" + ",\n".join(files) + "\n}\n"


if __name__ == "__main__":
    import importlib.util

    closeup = importlib.util.module_from_spec(spec := importlib.util.spec_from_file_location("closeup", ROOT / "scripts" / "build-closeup.py"))
    spec.loader.exec_module(closeup)
    main(Path(sys.argv[1]), closeup.in_blender)
