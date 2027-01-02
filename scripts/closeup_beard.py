"""Keep the skin under the beard: where the cheek came through the hairs, it goes back in, where nobody sees it."""
import numpy as np

# How far under the hairs the skin stays, how far it may move, and how far around it the hairs are looked for, in metres.
UNDER, MOST, AROUND = 0.002, 0.007, 0.012
SHARES = np.array([(a, b, 4 - a - b) for a in range(5) for b in range(5 - a)]) / 4


def outermost(spots, ways, corners):
    """How far each spot is under the outer side of the hairs, along its own way out. NaN where there are none."""
    a, ab, ac = corners[:, 0], corners[:, 1] - corners[:, 0], corners[:, 2] - corners[:, 0]
    found = []
    for spot, way in zip(np.array_split(spots, len(spots) // 200 + 1), np.array_split(ways, len(spots) // 200 + 1)):
        across = np.cross(way[:, None], ac[None])
        area = (across * ab).sum(2)
        area = np.where(abs(area) < 1e-12, np.nan, area)
        off = spot[:, None] - a[None]
        u = (off * across).sum(2) / area
        turned = np.cross(off, ab[None])
        v = (way[:, None] * turned).sum(2) / area
        far = (ac * turned).sum(2) / area
        with np.errstate(invalid="ignore"):
            hit = (u >= 0) & (v >= 0) & (u + v <= 1) & (abs(far) < AROUND)
        best = np.where(hit, far, -np.inf).max(1)
        found.append(np.where(np.isfinite(best), best, np.nan))
    return np.concatenate(found)


def tucked(points, skin, beard):
    """`skin`, `beard`: triangles, three corners each. Gives all the points back, those of the skin moved."""
    moved = points.copy()
    corners = points[beard]
    low, high = corners.min((0, 1)) - AROUND, corners.max((0, 1)) + AROUND
    near = skin[((points[skin] > low) & (points[skin] < high)).all(2).any(1)]
    # The points doubled along the seams of the picture move together.
    used, spot = np.unique(near, return_inverse=True)
    _, first, same = np.unique(points[used].round(6), axis=0, return_index=True, return_inverse=True)
    faces = same.ravel()[spot.reshape(-1, 3)]
    for _ in range(4):
        at = moved[used][first]
        sides = at[faces]
        flat = np.cross(sides[:, 1] - sides[:, 0], sides[:, 2] - sides[:, 0])
        out = np.zeros_like(at)
        for corner in range(3):
            np.add.at(out, faces[:, corner], flat)
        out /= np.linalg.norm(out, axis=1, keepdims=True).clip(1e-12)
        spots = np.einsum("sc,fcx->fsx", SHARES, sides).reshape(-1, 3)
        ways = np.repeat(flat / np.linalg.norm(flat, axis=1, keepdims=True).clip(1e-12), len(SHARES), axis=0)
        short = np.nan_to_num(UNDER - outermost(spots, ways, corners), nan=0).clip(0).reshape(len(faces), -1).max(1)
        sink = np.zeros(len(at))
        for corner in range(3):
            np.maximum.at(sink, faces[:, corner], short)
        moved[used] = (at - out * sink[:, None])[same.ravel()]
        way = moved[used] - points[used]
        far = np.linalg.norm(way, axis=1, keepdims=True)
        moved[used] = points[used] + way * np.minimum(1, MOST / far.clip(1e-9))
    return moved
