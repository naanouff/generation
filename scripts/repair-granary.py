"""Close the granary: lay the deck planks the model lacks, and board up the open half of one gable.

Rays from above find the gaps along both sides of the deck. Each gap gets planks cut like their
neighbours, with their wood. Running it twice changes nothing: the file is signed.

Usage: python scripts/repair-granary.py
"""
import numpy as np

from glbmesh import mesh_of, read, write_mesh
from modelkit import TARGETS

NAME = "r8-s13-grenier.glb"
MARK = "scripts/repair-granary.py"
DECK, THICK = -0.117, 0.03
INNER, OUTER, PROBES = 0.24, 0.345, (0.262, 0.285, 0.33)
PLANK, SEAM = 0.045, 0.0015
CORNERS = (-0.345, 0.225)
DOWN, INWARD = np.array([0, -1.0, 0]), np.array([-1.0, 0, 0])
# The open half of the gable, and the board next to it that lends its wood.
GABLE_X, GABLE_LOW, GABLE_BOARDS = 0.2805, 0.183, (-0.25, -0.209, -0.168, -0.127, -0.078)
LENT = ((0.2, 0.28), (-0.06, -0.025))


def caster(points, uvs, tris):
    a, b, c = (points[tris[:, k]] for k in range(3))
    e1, e2 = b - a, c - a

    def cast(origin, way):
        """Distance and UV of the first face seen from the front, or None."""
        h = np.cross(way, e2)
        det = (e1 * h).sum(1)
        front = det > 1e-12
        f = 1 / np.where(front, det, 1)
        s = np.asarray(origin) - a
        u = f * (s * h).sum(1)
        q = np.cross(s, e1)
        v = f * (q @ way)
        t = f * (e2 * q).sum(1)
        hit = np.where(front & (u >= 0) & (v >= 0) & (u + v <= 1) & (t > 1e-6))[0]
        if not len(hit):
            return None
        i = hit[t[hit].argmin()]
        return t[i], uvs[tris[i, 0]] * (1 - u[i] - v[i]) + uvs[tris[i, 1]] * u[i] + uvs[tris[i, 2]] * v[i]

    return cast


def deck_gaps(cast, side):
    """Stretches of the deck edge where a plank is missing or has sunk."""

    def whole(z):
        hits = [cast((side * x, DECK + 0.017, z), DOWN) for x in PROBES]
        return all(hit and hit[0] < 0.019 for hit in hits)

    gaps, start = [], None
    for z in np.arange(CORNERS[0], CORNERS[1], 0.001):
        if not whole(z):
            start = z if start is None else start
        elif start is not None:
            gaps.append((start, z))
            start = None
    return [(low, high) for low, high in gaps if high - low > 0.008]


def lent_wood(cast, side):
    """UV of the four corners of a sound plank."""
    for z in np.arange(-0.1, 0.2, 0.002):
        ends = [(x, at) for x in (0.26, 0.335) for at in (z, z + 0.034)]
        hits = [cast((side * x, DECK + 0.017, at), DOWN) for x, at in ends]
        if any(hit is None or hit[0] > 0.019 for hit in hits):
            continue
        a, b, c, d = (hit[1] for hit in hits)
        if np.abs(a + d - b - c).max() < 5e-4 and np.linalg.norm(c - a) > 0.01:
            return a, b, c, d
    raise ValueError("no sound plank to copy")


def quad(corners, wood, normal):
    facing = np.dot(np.cross(corners[1] - corners[0], corners[3] - corners[0]), normal) > 0
    return corners, [normal] * 4, wood, [(0, 1, 2), (0, 2, 3)] if facing else [(0, 2, 1), (0, 3, 2)]


def plank(side, low, high, wood):
    """A box, without the inner end the wall hides."""
    a, b, c, d = wood
    x0, x1 = side * INNER, side * OUTER
    top, bottom = DECK - 0.0005, DECK - THICK
    at = lambda x, y, z: np.array([x, y, z])
    face, edge = [a, c, d, b], [a, c, c + (d - c) * 0.3, a + (b - a) * 0.3]
    return [
        quad([at(x0, top, low), at(x1, top, low), at(x1, top, high), at(x0, top, high)], face, (0, 1, 0)),
        quad([at(x0, bottom, low), at(x1, bottom, low), at(x1, bottom, high), at(x0, bottom, high)], face, (0, -1, 0)),
        quad([at(x1, top, low), at(x1, bottom, low), at(x1, bottom, high), at(x1, top, high)], [c, c + (a - c) * 0.3, d + (b - d) * 0.3, d], (side, 0, 0)),
        quad([at(x0, top, low), at(x1, top, low), at(x1, bottom, low), at(x0, bottom, low)], edge, (0, 0, -1)),
        quad([at(x0, top, high), at(x1, top, high), at(x1, bottom, high), at(x0, bottom, high)], edge, (0, 0, 1)),
    ]


def gable(cast):
    (y0, y1), (z0, z1) = LENT
    a, b, c, d = (cast((0.6, y, z), INWARD)[1] for y in (y0, y1) for z in (z0, z1))
    boards = []
    for index, (low, high) in enumerate(zip(GABLE_BOARDS, GABLE_BOARDS[1:])):
        x = GABLE_X - (index % 2) * 0.002
        # The top follows the thatch, and ends inside it.
        rise = [z + 0.49 for z in (low, high)]
        corners = [(x, GABLE_LOW, low), (x, GABLE_LOW, high + SEAM), (x, rise[1], high + SEAM), (x, rise[0], low)]
        boards.append(quad([np.array(p) for p in corners], [a, b, d, c], (1, 0, 0)))
    return boards


def repair(path):
    doc, blob = read(path)
    if MARK in doc["asset"].get("generator", ""):
        print(path, "already repaired")
        return
    points, normals, uvs, tris = mesh_of(doc, blob)
    cast = caster(points, uvs, tris)
    quads = gable(cast)
    for side in (-1, 1):
        wood = lent_wood(cast, side)
        for low, high in deck_gaps(cast, side):
            print(f"  deck gap, side {side}: {low:.3f} to {high:.3f}")
            cuts = np.linspace(low, high, max(1, round((high - low) / PLANK)) + 1)
            for near, far in zip(cuts, cuts[1:]):
                quads += plank(side, near + SEAM / 2, far - SEAM / 2, wood)
    added = [np.array([v for q in quads for v in q[k]], "<f4") for k in range(3)]
    more = np.array([[len(points) + 4 * n + i for i in face] for n, q in enumerate(quads) for face in q[3]])
    arrays = [np.concatenate(pair).astype("<f4") for pair in zip((points, normals, uvs), added)]
    write_mesh(path, doc, blob, arrays, np.concatenate([tris, more]), MARK)
    print(path, len(more), "triangles added,", len(tris) + len(more), "in all")


if __name__ == "__main__":
    for folder in TARGETS:
        repair(folder / NAME)
