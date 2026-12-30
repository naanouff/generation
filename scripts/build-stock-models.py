"""Gather the stock pieces of the author into one model, and add the egg.

The game stacks these pieces one by one, so that a stock shows how much it holds.
Every piece is in metres and stands on y = 0.

Usage: python scripts/build-stock-models.py
"""
import numpy as np
from PIL import Image

from authormodel import read_model
from modelkit import capsule, surface_nets, write_glb

ATLAS = 1024
# Where each source texture lands in the atlas: left, top, size.
LOG, BASKET, FRUIT, MEAT = (0, 0, 384), (384, 0, 384), (768, 0, 256), (768, 256, 256)
HIDE, SCRAPED, PAINT, FISH = (0, 384, 128), (128, 384, 128), (256, 384, 128), (384, 384, 128)
STONE, FIREWOOD, CARROT, JAR = (0, 512, 256), (256, 512, 256), (512, 512, 256), (768, 512, 256)
BEAM, PLANK, DRIED, OUTFIT = (0, 768, 256), (256, 768, 256), (512, 768, 256), (768, 768, 256)
COLORS = {"egg": (0.93, 0.88, 0.76)}


def pieces(model):
    """Split a mesh into its loose pieces, the largest first."""
    points, normals, uvs, tris = model
    _, welded = np.unique(np.round(points, 4), axis=0, return_inverse=True)
    group = np.arange(welded.max() + 1)
    corners = welded.reshape(-1)[tris]
    while True:
        lowest = group[corners].min(1)
        before = group.copy()
        for corner in range(3):
            np.minimum.at(group, corners[:, corner], lowest)
        if np.array_equal(before, group):
            break
    owner = group[corners[:, 0]]
    names, counts = np.unique(owner, return_counts=True)
    return [take(model, tris[owner == name]) for name in names[np.argsort(-counts)]]


def take(model, tris):
    points, normals, uvs, _ = model
    used, local = np.unique(tris, return_inverse=True)
    return points[used], normals[used], uvs[used], local.reshape(-1, 3)


def join(parts):
    offsets = np.cumsum([0, *[len(p[0]) for p in parts[:-1]]])
    return tuple(np.concatenate([p[k] for p in parts]) for k in range(3)) + (
        np.concatenate([p[3] + o for p, o in zip(parts, offsets)]),
    )


def extent(piece):
    return piece[0].max(0) - piece[0].min(0)


def center(piece):
    return (piece[0].max(0) + piece[0].min(0)) / 2


class Piece:
    """What `write_glb` needs: a name, a pivot and arrays."""

    def __init__(self, name, piece, scale, slot):
        points, normals, uvs, tris = piece
        points = points * scale
        middle = (points.max(0) + points.min(0)) / 2
        left, top, size = slot or (0, 0, ATLAS)
        self.name, self.pivot = name, np.zeros(3)
        self.data = (
            points - [middle[0], points[:, 1].min(), middle[2]],
            normals,
            (np.mod(uvs, 1) if slot else uvs) * size / ATLAS + np.array([left, top]) / ATLAS,
            tris,
        )

    def arrays(self):
        points, normals, uvs, tris = self.data
        return points.astype("<f4"), normals.astype("<f4"), uvs.astype("<f4"), tris.astype("<u4").reshape(-1)


def laid(model, size):
    """Lay a piece along z and give it this width, height and length, in metres."""
    points, normals, uvs, tris = model
    if np.ptp(points[:, 0]) > np.ptp(points[:, 2]):
        turn = np.array([[0, 0, -1], [0, 1, 0], [1, 0, 0]])
        points, normals = points @ turn.T, normals @ turn.T
    scale = np.array(size) / np.ptp(points, axis=0)
    normals = normals / scale
    return points * scale, normals / np.linalg.norm(normals, axis=1, keepdims=True), uvs, tris


def matched(image, model, keep=0.35):
    """Bring a texture to the average colour of another, keeping its light and a share of its hues."""
    pixels = np.asarray(image).astype(float)
    grey = pixels.mean(2, keepdims=True)
    pixels = grey + (pixels - grey) * keep
    target = np.asarray(model).astype(float).reshape(-1, 3).mean(0)
    return Image.fromarray(np.clip(pixels * target / pixels.reshape(-1, 3).mean(0), 0, 255).astype("u1"))


def painted(color, shapes, cell=0.012, blend=0.004):
    points, normals, tris = surface_nets(shapes, blend, cell)
    left, top, size = PAINT
    row = (list(COLORS).index(color) + 0.5) / len(COLORS)
    uv = np.array([left + size / 2, top + size * row]) / ATLAS
    return points, normals, np.tile(uv, (len(points), 1)), tris


def turned(model):
    """Swap the two ends of a piece laid along z."""
    points, normals, uvs, tris = model
    half = np.array([-1, 1, -1])
    return points * half, normals * half, uvs, tris


def raised(model, lean=0.0):
    """Stand a piece on the end that looks towards +z, leaning by this many radians."""
    sin, cos = np.sin(lean), np.cos(lean)
    turn = np.array([[1, 0, 0], [0, cos, -sin], [0, sin, cos]]) @ np.array([[1, 0, 0], [0, 0, -1], [0, 1, 0]])
    points, normals, uvs, tris = model
    return points @ turn.T, normals @ turn.T, uvs, tris


def egg():
    return painted("egg", [capsule((0, 0.055, 0), (0, 0.078, 0), 0.052, 0.04)], 0.014)


def main():
    atlas = Image.new("RGB", (ATLAS, ATLAS))
    log, log_skin = read_model("r8-s23-buche.glb")
    stone, stone_skin = read_model("r8-s24-pierre-taillee.glb")
    firewood, firewood_skin = read_model("r8-s25-bois-chauffage.glb")
    beam, beam_skin = read_model("r8-s26-poutre.glb")
    plank, plank_skin = read_model("r8-s27-planche.glb")
    paniers, basket_skin = read_model("r8-s4-paniers.glb")
    # The rocks of the valley are grey: so is the stone cut from them.
    stone_skin = matched(stone_skin, read_model("r8-r1-gros-bloc.glb")[1])
    bunch, carrot_skin = read_model("r8-v11-carotte-sauvage.glb")
    carried, jar_skin = read_model("r8-o10-jarre-eau.glb")
    berries, berries_skin = read_model("r8-s28-baies.glb")
    meat, meat_skin = read_model("r8-s29-viande.glb")
    dried, dried_skin = read_model("r8-s30-viande-sechee.glb")
    hide, hide_skin = read_model("r8-s31-peau-brute.glb")
    scraped, scraped_skin = read_model("r8-s32-peau-grattee.glb")
    outfit, outfit_skin = read_model("r8-s33-tenue-pliee.glb")
    trout, trout_skin = read_model("animal-truite.glb")
    skins = (
        (log_skin, LOG),
        (basket_skin, BASKET),
        (stone_skin, STONE),
        (firewood_skin, FIREWOOD),
        (beam_skin, BEAM),
        (plank_skin, PLANK),
        (carrot_skin, CARROT),
        (jar_skin, JAR),
        (berries_skin, FRUIT),
        (meat_skin, MEAT),
        (dried_skin, DRIED),
        (hide_skin, HIDE),
        (scraped_skin, SCRAPED),
        (outfit_skin, OUTFIT),
        (trout_skin, FISH),
    )
    for image, (left, top, size) in skins:
        atlas.paste(image.resize((size, size), Image.Resampling.LANCZOS), (left, top))
    left, top, size = PAINT
    for index, color in enumerate(COLORS.values()):
        swatch = tuple(int(c * 255) for c in color)
        atlas.paste(swatch, (left, top + round(index * size / len(COLORS)), left + size, top + round((index + 1) * size / len(COLORS))))

    # The pot and the rope of its neck: the carrying cord stays in the hand.
    pot = join(pieces(carried)[:2])
    basket = max(pieces(paniers), key=lambda p: extent(p)[0])
    roots = pieces(bunch)
    # Four roots, then their leaves.
    carrot = roots[0]
    leaves = sorted(roots[4:], key=lambda p: np.linalg.norm((center(p) - center(carrot))[[0, 2]]))[:3]

    write_glb(
        "r8-s10-reserves.glb",
        [
            Piece("log", laid(log, (0.2, 0.19, 0.7)), 1, LOG),
            Piece("stone", laid(stone, (0.275, 0.2, 0.34)), 1, STONE),
            Piece("firewood", laid(firewood, (0.19, 0.11, 0.38)), 1, FIREWOOD),
            Piece("beam", laid(beam, (0.24, 0.22, 1.15)), 1, BEAM),
            Piece("plank", laid(plank, (0.42, 0.1, 1.1)), 1, PLANK),
            Piece("basket", basket, 0.56 / extent(basket)[0], BASKET),
            Piece("jar", pot, 0.48 / extent(pot)[1], JAR),
            Piece("vegetable", join([carrot, *leaves]), 0.45, CARROT),
            Piece("fruit", berries, 0.18 / extent(berries)[0], FRUIT),
            Piece("egg", egg(), 1, None),
            Piece("meat", raised(laid(meat, (0.21, 0.15, 0.34)), 0.16), 1, MEAT),
            # Head in the basket, tail up.
            Piece("fish", raised(turned(laid(trout, (0.07, 0.125, 0.29))), 0.12), 1, FISH),
            Piece("dried", raised(laid(dried, (0.17, 0.09, 0.3)), 0.12), 1, DRIED),
            # Folded flat, eight centimetres thick: the pile grows hide by hide.
            Piece("hide", laid(hide, (0.45, 0.08, 0.41)), 1, HIDE),
            Piece("scrapedHide", laid(scraped, (0.45, 0.08, 0.41)), 1, SCRAPED),
            # As thick as a hide: only its fur collar stands out.
            Piece("outfit", laid(outfit, (0.44, 0.105, 0.42)), 1, OUTFIT),
        ],
        atlas,
        "scripts/build-stock-models.py",
    )


if __name__ == "__main__":
    main()
