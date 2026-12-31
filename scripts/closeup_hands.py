"""The hold of the fingers of a close-up hand on the bones of the game.

The hand is another model than the body: the nearest point of the body of the game may lie on the finger next to it.
Here each point takes the bones of its own finger, and each finger folds at its joints.
"""
import numpy as np

import closeup_face as face

FINGERS = ("Thumb", "Index", "Middle", "Ring", "Pinky")
# Half of the skin that folds around a joint, and where the wrist lets go of the arm, in metres.
JOINT, WRIST = 0.009, 0.03


def held(points, weights, names, rest):
    """The weights, with those of the hands redone. `rest`: where each bone stands."""
    weights = weights.copy()
    for side, way in (("Left", 1), ("Right", -1)):
        wrist = rest[f"{side}Hand"][0] * way
        chosen = np.flatnonzero(points[:, 0] * way > wrist)
        spots = points[chosen]
        chains = []
        for finger in FINGERS:
            joints = [rest[f"{side}Hand{finger}{i}"] for i in (1, 2, 3)]
            chains.append(np.array([*joints, 2 * joints[2] - joints[1]]))
        near = np.argmin([np.min([away(spots, a, b) for a, b in zip(chain, chain[1:])], 0) for chain in chains], 0)
        new = np.zeros((len(chosen), len(names)))
        for index, (finger, chain) in enumerate(zip(FINGERS, chains)):
            mine = np.flatnonzero(near == index)
            left = np.ones(len(mine))
            bone = f"{side}Hand"
            for i, (joint, after) in enumerate(zip(chain, chain[1:])):
                along = (spots[mine] - joint) @ (after - joint) / np.linalg.norm(after - joint)
                further = left * face.smooth(along, -JOINT, JOINT)
                new[mine, names.index(bone)] = left - further
                left, bone = further, f"{side}Hand{finger}{i + 1}"
            new[mine, names.index(bone)] = left
        share = face.smooth(spots[:, 0] * way, wrist, wrist + WRIST)[:, None]
        weights[chosen] = weights[chosen] * (1 - share) + new * share
    return weights


def away(points, a, b):
    """How far each point is from a segment."""
    share = np.clip((points - a) @ (b - a) / ((b - a) @ (b - a)), 0, 1)
    return np.linalg.norm(points - (a + share[:, None] * (b - a)), axis=1)
