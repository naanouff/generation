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
from scipy.interpolate import PchipInterpolator
from scipy.ndimage import distance_transform_edt
from scipy.spatial import cKDTree

import closeup_face as face
import closeup_game
import outfitglb
from modelkit import ROOT, TARGETS

# Who gives each piece, and how many triangles it keeps.
PIECES = {
    "cheveux-queue": ("awa", "hair", 930),
    "cheveux-bataille": ("homme", "hair", 1700),
    "barbe-courte": ("homme", "beard", 800),
}
SEXES = {
    "f": {"skull": "awa", "bones": "corps-f-adulte", "pieces": ["cheveux-queue", "cheveux-bataille"]},
    "h": {"skull": "homme", "bones": "corps-h-adulte", "pieces": ["cheveux-queue", "cheveux-bataille", "barbe-courte"]},
}
# The picture holds a square for each piece.
CELL, CLOSE_CELL, COLUMNS = 512, 2048, 2
# How far the painter reaches around a close piece, in metres.
NEAR = 0.0006
CLOSE = ROOT / "public" / "models" / "gros-plan"
# One brown for all, on the skull too: the game dyes it, and any haircut goes with any head.
BROWN = np.array([112, 74, 54])
MANIFEST = ROOT / "src" / "mocup" / "blockout" / "headPieces.json"
# Where the skull is measured from, in metres, and how far each hair stands from the skin at least.
MIDDLE = np.array([0, 1.72, -0.01])
OVER = 0.004


def hairline(turn):
    """The height where the hair begins, on the head of the author, from the forehead (0) to the nape (180 degrees). It ends in a point before the ear, and goes around it behind."""
    return PchipInterpolator([0, 20, 38, 52, 62, 70, 78, 88, 112, 128, 155, 180], [0.72, 0.71, 0.64, 0.5, 0.33, 0.16, 0.04, -0.03, -0.06, -0.12, -0.25, -0.28])(turn)


def curved(y, z):
    return np.stack([y**i * z**j for i in range(5) for j in range(5 - i)], 1)


class Barber:
    """Paints very short hair on a skull, close or for the game, around the ears."""

    def __init__(self, points, drawn, pixels_over):
        """`points`, `drawn`: the same head, in metres and on the head of the author."""
        self.pixels_over = pixels_over
        # The head of the game is that of the author, moved and sized: x, then depth, then height.
        self.lines = [np.polyfit(points[:, axis], drawn[:, other], 1) for axis, other in ((0, 0), (2, 1), (1, 2))]
        # Without its ears, the side of the head is a smooth curve: how far it is from the middle, by depth and height.
        x, y, z = drawn.T
        ear = (y > -0.1) & (y < 0.34) & (z > -0.24) & (z < 0.33)
        side = (abs(x) > 0.3) & (y > -0.3) & (y < 0.55) & (z > -0.4) & (z < 0.6) & ~ear
        for _ in range(3):
            self.curve = np.linalg.lstsq(curved(y[side], z[side]), abs(x[side]), rcond=None)[0]
            # Nothing that lies inside the head counts.
            side &= abs(abs(x) - curved(y, z) @ self.curve) < 0.03
        print("side of the head", side.sum(), "points")

    def ears(self, spots):
        """What stands out of the side of the head, from 0 to 1."""
        x, y, z = spots.T
        around = face.smooth(abs(x), 0.35, 0.42) * face.smooth(y, -0.1, -0.05) * (1 - face.smooth(y, 0.32, 0.36)) * face.smooth(z, -0.28, -0.22) * (1 - face.smooth(z, 0.31, 0.35))
        return around * face.smooth(abs(x) - curved(y, z) @ self.curve, 0.014, 0.034)

    def drawn(self, points):
        return np.stack([np.polyval(line, points[:, axis]) for line, axis in zip(self.lines, (0, 2, 1))], 1)

    def clean(self, small, picture, skin, points, uvs, tris):
        """The ears of the game are so thin that they catch the colours behind them: they take back those of the close ears."""
        source, pixels = np.asarray(picture).astype(float), np.asarray(small).copy()
        places, spots = self.pixels_over(points, uvs, tris.reshape(-1, 3), len(pixels))
        share = self.ears(self.drawn(spots))
        places, spots, share = places[share > 0], spots[share > 0], share[share > 0][:, None]
        tones = source[tuple((skin["uv"][:, axis] * len(source)).astype(int).clip(0, len(source) - 1) for axis in (1, 0))]
        # The folds of the close ear are dark: here they would be stains.
        sound = (self.ears(self.drawn(skin["points"])) > 0.5) & (tones[:, 0] > 150)
        far, near = cKDTree(skin["points"][sound]).query(spots, 8)
        pull = 1 / (far + 0.002)[..., None]
        light = (tones[sound][near] * pull).sum(1) / pull.sum(1)
        pixels[places[:, 0], places[:, 1]] = pixels[places[:, 0], places[:, 1]] * (1 - share) + light * share
        return Image.fromarray(pixels)

    def bordered(self, picture, unfoldings):
        """Around each piece of the picture, its own colours go on: a tiny triangle also shows what lies beside it."""
        pixels = np.asarray(picture)
        clear = np.ones(pixels.shape[:2], bool)
        for uvs, tris in unfoldings:
            places, _ = self.pixels_over(np.c_[uvs, uvs[:, 0]], uvs, tris.reshape(-1, 3), len(pixels))
            clear[places[:, 0], places[:, 1]] = False
        return Image.fromarray(pixels[tuple(distance_transform_edt(clear, return_distances=False, return_indices=True))])

    def shaved(self, picture, points, uvs, tris, torn=2.5):
        """`torn`: how stretched a triangle is, against the others, when it only closes a gap of the picture."""
        pixels, faces = np.asarray(picture).copy(), tris.reshape(-1, 3)
        faces = faces[points[faces][:, :, 1].min(1) > 1.5]
        sides = lambda spots: np.linalg.norm(spots - np.roll(spots, 1, 1), axis=2)
        spread = (sides(uvs[faces]) / np.maximum(sides(points[faces]), 1e-6)).max(1)
        places, spots = self.pixels_over(points, uvs, faces[spread < torn * np.median(spread)], pixels.shape[0])
        spots = self.drawn(spots)
        turn = np.degrees(np.arctan2(abs(spots[:, 0]), -spots[:, 1]))
        low = hairline(turn)
        share = (face.smooth(spots[:, 2], low - 0.04, low + 0.06) * (1 - self.ears(spots)))[:, None]
        tones = pixels[places[:, 0], places[:, 1]]
        pixels[places[:, 0], places[:, 1]] = (tones * (1 - share) + BROWN * 0.85 * share).clip(0, 255)
        return Image.fromarray(pixels)


def borrowed_tail(work, points):
    """The joints of Awa's ponytail, behind another skull."""
    source = np.load(work / "awa.npz")
    return fitted(source["tail"], Skull(source["skin_points"]), Skull(points))


def keep(work, name, pieces, picture, tail, bones, shapes):
    """What the second step needs from one character."""
    parts = {f"{key}_{part}": piece[part] for key, piece in pieces.items() for part in ("points", "uv", "tris", "hold", "moves") if part in piece}
    np.savez(work / f"{name}.npz", tail=tail, bones=bones, shapes=shapes, **parts)
    picture.save(work / f"{name}.png")


def browned(picture):
    """The hair takes the common brown. The leather of a strap, yellower and lighter, keeps its colour."""
    pixels = np.asarray(picture).astype(float)
    warm = pixels[..., 0] - pixels[..., 2]
    leather = ((warm > 62) & (pixels[..., 1] - pixels[..., 2] > 0.5 * warm))[..., None]
    middle = np.median(pixels[~leather[..., 0]], 0)
    # Neither a black hole between two locks nor a white speck: the game could not dye them.
    light = (pixels.mean(2) / middle.mean()).clip(0.74, 1.25)[..., None]
    hair = BROWN * light * 0.7 + (pixels * BROWN / middle).clip(BROWN * 0.7, BROWN * 1.3) * 0.3
    return Image.fromarray(np.where(leather, pixels, hair).clip(0, 255).astype("u1"))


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


def light(work, place, giver, part, count, blender, near=None):
    """One piece with its own unfolding and picture, and at most `count` triangles."""
    source = np.load(work / f"{giver}.npz")
    high = {key: source[f"{part}_{key}"] for key in ("points", "uv", "tris")}
    np.savez(place / "high.npz", **{f"{part}_{key}": value for key, value in high.items()}, **{f"{part}_free": np.ones(len(high["points"]))})
    Image.open(work / f"{giver}.png").save(place / "high.png")
    settings = {"triangles": {part: count or len(high["tris"]) // 3}, "face": closeup_game.FACE, "pixels": {part: 1}, **({"near": near} if near else {})}
    (place / "game.json").write_text(json.dumps(settings), encoding="utf8")
    blender("closeup_game_blender.py", place)
    made = dict(np.load(place / "low.npz"))
    spots = made[f"{part}_points"]
    near = cKDTree(high["points"]).query(spots)[1]
    return {"points": spots, "uv": made[f"{part}_uv"], "tris": made[f"{part}_tris"], "hold": source[f"{part}_hold"][near], "moves": source[f"{part}_moves"][near], "from": giver, "part": part}


def sheet_of(work, cell, close, blender):
    """Every piece, and the picture that holds them all."""
    low, sheet = {}, Image.new("RGB", (cell * COLUMNS, cell * -(-len(PIECES) // COLUMNS)))
    for index, (piece, (giver, part, count)) in enumerate(PIECES.items()):
        with tempfile.TemporaryDirectory() as folder:
            place = Path(folder)
            # A close piece only lies on itself: the painter must not reach the lock beside.
            low[piece] = light(work, place, giver, part, None if close else count, blender, NEAR if close else None)
            corner = np.array([index % COLUMNS, index // COLUMNS])
            small = closeup_game.filled(Image.open(place / "game.png").convert("RGBA")).resize((cell, cell), Image.LANCZOS)
        sheet.paste(browned(small), tuple(int(c) * cell for c in corner))
        low[piece]["uv"] = (low[piece]["uv"] + corner) * cell / np.array(sheet.size)
    return low, sheet


def main(work, blender):
    source = {name: dict(np.load(work / f"{name}.npz")) for name in ("awa", "homme")}
    skulls = {name: Skull(source[name]["skin_points"]) for name in source}
    manifest = {}
    for close, cell in ((False, CELL), (True, CLOSE_CELL)):
        low, sheet = sheet_of(work, cell, close, blender)
        for sex, who in SEXES.items():
            body = CLOSE / f"corps-{sex}-nu.glb" if close else TARGETS[0] / f"{who['bones']}.glb"
            target, blob = outfitglb.read_glb(body)
            skin = target["skins"][0]
            bones = [target["nodes"][joint].get("name") for joint in skin["joints"]]
            points, uvs, tris, normals, holds, moves, ranges, start, corners = [], [], [], [], [], [], {}, 0, 0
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
                moves.append(made["moves"] if made["part"] == "beard" else 0 * made["moves"])
                holds.append(held_by(bones, made, list(source[made["from"]]["bones"])))
                ranges[piece] = {"vertices": [start, len(spots)], "indices": [corners, len(made["tris"])]}
                start, corners = start + len(spots), corners + len(made["tris"])
            weights = np.concatenate(holds)
            joints = np.argsort(-weights, axis=1)[:, :4]
            weights = np.take_along_axis(weights, joints, axis=1)
            weights /= weights.sum(1, keepdims=True)
            # Close, the beard smiles with the lips.
            acts = close and "barbe-courte" in who["pieces"]
            shapes = {str(key): np.concatenate(moves)[:, index].astype(np.float32) for index, key in enumerate(source["homme"]["shapes"])} if acts else None
            name = f"coiffures-{sex}-adulte"
            outfitglb.write(name, target, outfitglb.accessor(target, blob, skin["inverseBindMatrices"]), sheet, np.concatenate(points), np.concatenate(normals),
                            np.concatenate(uvs), joints, weights, np.concatenate(tris), folders=[CLOSE] if close else TARGETS, shapes=shapes, shine=np.zeros(start))
            manifest[f"{name}-gros-plan" if close else name] = ranges
    MANIFEST.write_text(rows(manifest), encoding="utf8", newline="\n")


def held_by(bones, made, names):
    """The ponytail and the beard keep their bones where the body has them. The head holds the rest."""
    weights = np.zeros((len(made["points"]), len(bones)))
    for index, name in enumerate(names):
        weights[:, bones.index(name) if name in bones else bones.index("Head")] += made["hold"][:, index]
    return weights


def rows(manifest):
    """One line for each piece."""
    files = (f'  "{name}": {{\n' + ",\n".join(f'    "{piece}": {json.dumps(spans)}' for piece, spans in ranges.items()) + "\n  }" for name, ranges in manifest.items())
    return "{\n" + ",\n".join(files) + "\n}\n"


if __name__ == "__main__":
    import importlib.util

    closeup = importlib.util.module_from_spec(spec := importlib.util.spec_from_file_location("closeup", ROOT / "scripts" / "build-closeup.py"))
    spec.loader.exec_module(closeup)
    main(Path(sys.argv[1]), closeup.in_blender)
