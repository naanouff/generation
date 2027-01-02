"""What build-closeup.py adds to the hair of an important character: the leather strap of the ponytail and its bones,
or the locks at the back of the head.

Everything is in the space of the head of the author. The front is toward -y.
"""
import numpy as np
from scipy.spatial import cKDTree

import closeup_face as face


def ribbon(rows, across):
    """The triangles between rows of points."""
    count = len(rows) // across
    a = (np.arange(count - 1)[:, None] * across + np.arange(across - 1)[None]).ravel()
    return np.stack([a, a + 1, a + across, a + 1, a + across + 1, a + across], -1).reshape(-1, 3)


def outward(points, tris, core):
    """Each triangle turns its back to the nearest point of the core."""
    corners = points[tris]
    way = np.cross(corners[:, 1] - corners[:, 0], corners[:, 2] - corners[:, 0])
    middle = corners.mean(1)
    near = core[np.argmin(np.linalg.norm(middle[:, None] - core[None], axis=2), 1)]
    wrong = ((middle - near) * way).sum(1) < 0
    return np.where(wrong[:, None], tris[:, ::-1], tris)


def strap(locks, knot, atlas):
    """A leather strap: three turns around the hair, a knot at the back, and two ends that hang on the tail."""
    centre, half = np.array(knot["centre"]), knot["half"]
    points, uvs, tris = [], [], []

    def add(new, along, across, core, cols):
        tris.append((outward(new, ribbon(new, cols), core) + sum(len(p) for p in points)).ravel())
        points.append(new)
        uvs.append(face.spot(face.STRAP, along, across, (face.SWATCH, face.SWATCH), atlas))

    turn = np.linspace(0, 2 * np.pi, 21)
    # Across a turn of the strap: height, then thickness.
    profile = np.array([[-0.5, -0.4], [-0.38, 1], [0.38, 1], [0.5, -0.4]])
    for level, lean, wide in ((-0.042, 0.1, 0), (0.042, -0.05, 0.003), (0.0, 0.25, 0.009)):
        rows = []
        for angle in turn:
            for height, thick in profile:
                out = wide + 0.016 * thick
                x, y = np.cos(angle) * (half[0] + out), np.sin(angle) * (half[1] + out)
                rows.append(centre + (x, y, level + 0.05 * height + lean * x * 0.35 + knot["tilt"] * y))
        add(np.array(rows), np.repeat(np.linspace(0, 1, 21), 4), np.tile([0, 0.3, 0.7, 1], 21), centre[None] + np.linspace([0, 0, -0.05], [0, 0, 0.05], 3), 4)

    back = centre + (0.03, half[1] + 0.03, knot["tilt"] * half[1])
    rise, around = np.linspace(-np.pi / 2, np.pi / 2, 6), np.linspace(0, 2 * np.pi, 9)
    ball = np.array([[np.cos(a) * np.cos(b) * 0.042, np.cos(a) * np.sin(b) * 0.03, np.sin(a) * 0.036] for a in rise for b in around])
    add(back + ball, np.repeat(np.linspace(0, 1, 6), 9), np.tile(np.linspace(0, 1, 9), 6), back[None], 9)

    steps = np.linspace(0, 1, 9)
    for side, length in ((-1, 0.4), (1, 0.31)):
        x = back[0] + side * (0.012 + 0.075 * steps**0.8)
        z = back[2] - 0.01 - length * steps
        under = [locks[(abs(locks[:, 0] - a) < 0.07) & (abs(locks[:, 2] - b) < 0.05), 1].max(initial=0) for a, b in zip(x, z)]
        # A line that never goes into the hair, without its bumps.
        slope, start = np.polyfit(steps, under, 1)
        y = start + slope * steps
        y = np.maximum(y + max(0, (np.array(under) - y).max()) + 0.014, back[1] * (1 - steps * 4))
        width = 0.021 * (1 - 0.45 * np.maximum(0, steps - 0.85) / 0.15)
        rows = np.stack([np.c_[x - width, y - 0.008, z], np.c_[x, y + 0.007, z], np.c_[x + width, y - 0.008, z]], 1).reshape(-1, 3)
        add(rows, np.repeat(steps, 3), np.tile([0, 0.5, 1], 9), np.c_[x, y - 0.1, z], 3)
    return np.concatenate(points), np.concatenate(uvs), np.concatenate(tris)


# How far back the ponytail begins: before, it is held by the head.
BEHIND = (0.36, 0.48)


def joints_of(locks, heights, behind=BEHIND):
    """The joints of the ponytail, along its middle."""
    behind = locks[locks[:, 1] > behind[1] - 0.03]
    middle = [behind[abs(behind[:, 2] - height) < 0.05][:, 1] for height in heights]
    return np.array([[0, (some.min() + some.max()) / 2, height] for some, height in zip(middle, heights)])


def hold_of(spots, joints, behind=BEHIND):
    """How much the head, then each bone of the ponytail, holds each point."""
    top, step = joints[0, 2], joints[0, 2] - joints[1, 2]
    along = np.where(spots[:, 2] > top, (top - spots[:, 2]) / step, np.interp(-spots[:, 2], -joints[:, 2], np.arange(len(joints))))
    steps = [face.smooth(along, 0, 0.4) * face.smooth(spots[:, 1], *behind)]
    steps += [face.smooth(along, i - 0.45, i + 0.45) * steps[0] for i in range(1, len(joints) - 1)]
    steps.append(np.zeros(len(spots)))
    return np.stack([1 - steps[0], *(a - b for a, b in zip(steps, steps[1:]))], 1)


def back_locks(skin, rows, atlas):
    """Locks that hang on the back of the skull, row over row, for hair the author left open there."""
    behind = skin[(skin[:, 1] > 0.1) & ((abs(skin[:, 0]) < 0.54) | (skin[:, 2] > 0.33)) & (skin[:, 2] > -0.66)]
    axis = np.array([0, 0.05])
    # The skull around a standing axis: a turn from the back and a height give a distance.
    turn_of = lambda spots: np.arctan2(spots[:, 0], spots[:, 1] - axis[1])
    tree, out_of = cKDTree(np.c_[turn_of(behind) * 0.55, behind[:, 2]]), np.linalg.norm(behind[:, :2] - axis, axis=1)

    def skull(turn, height):
        far, near = tree.query(np.c_[turn * 0.55, height], 12)
        share = 1 / (far + 0.02) ** 2
        return (out_of[near] * share).sum(1) / share.sum(1)

    random = np.random.default_rng(7)
    steps, across = np.linspace(0, 1, 7), np.linspace(-1, 1, 5)
    # Across a lock: a round back, and sides that go down to the skin.
    ridge = np.array([-0.4, 0.62, 1, 0.62, -0.4])
    points, uvs, tris = [], [], []
    for level, (root, length, count, reach) in enumerate(rows):
        for turn in np.radians(np.linspace(-reach, reach, count)):
            turn += random.uniform(-0.06, 0.06)
            tall, wide = length * random.uniform(0.8, 1.15), 0.1 * random.uniform(0.85, 1.2)
            # The locks lean toward the middle of the nape, and each tip curls its own way.
            lean, curl = -0.2 * turn, random.uniform(-0.16, 0.16)
            width = wide * (0.72 + 0.5 * np.sin(np.pi * np.minimum(steps * 1.15, 1))) * (1 - steps**2.6) + 0.002
            height = root + random.uniform(-0.05, 0.05) - tall * steps
            middle = turn + lean * steps + curl * steps**2
            around = middle[:, None] + across[None] * (width / np.maximum(skull(middle, height), 0.2))[:, None]
            # The root goes into the skull, the tip comes off it.
            lift = 0.05 * face.smooth(steps, 0, 0.3) - 0.03 + 0.06 * steps**2.2
            thick = 0.05 * np.sin(np.pi * np.clip(steps * 0.8 + 0.2, 0, 1)) ** 0.7 * (1 - steps**4) + 0.004
            far = skull(around.ravel(), np.repeat(height, 5)).reshape(7, 5) + lift[:, None] + thick[:, None] * ridge[None]
            new = np.stack([np.sin(around) * far, axis[1] + np.cos(around) * far, np.repeat(height[:, None], 5, 1)], -1).reshape(-1, 3)
            tris.append((outward(new, ribbon(new, 5), np.array([[0, axis[1], root], [0, axis[1], root - tall]])) + sum(len(p) for p in points)).ravel())
            points.append(new)
            uvs.append(face.spot(face.STRANDS, np.tile((across + 1) / 2, 7), np.repeat(steps, 5), (face.SWATCH, face.SWATCH), atlas))
    return np.concatenate(points), np.concatenate(uvs), np.concatenate(tris)
