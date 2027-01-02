"""The eyes, the teeth, the tongue and the eight shapes of a close-up face.

Lengths are in the units of the head model. x goes to the left of the person, z up, the face looks to -y.
Each point carries `lip`: 1 on the upper lip, -1 on the lower one, 0 elsewhere. Behind the lips it goes
down to almost nothing at the back of the mouth, which stays halfway. 2 and -2: the teeth, held by the bone.
`traits` is what differs from one face to another: the height of the foot of the brows, that of the neck under the chin.
"""
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

SHAPES = ["blink", "squint", "browsUp", "browsDown", "browsSad", "smile", "frown", "mouthRound"]
# The jaw is a bone: it opens the mouth and carries the lower teeth, the tongue and the beard.
JAW_HINGE = np.array([0.0, 0.0, -0.08])
BALL = 0.985  # the eye is a little smaller than the hole, so the lids slide over it


def smooth(value, low, high):
    t = np.clip((np.asarray(value, float) - low) / (high - low), 0, 1)
    return t * t * (3 - 2 * t)


# --- The painted strip --------------------------------------------------------------

EYE, TOOTH, GUM, TONGUE, INSIDE = (0, 0), (560, 0), (760, 0), (960, 0), (1160, 0)  # corners, in pixels
STRAP, STRANDS = (2300, 0), (2500, 0)
LIDS = ((1360, 0), (1360, 200))
LID_SIZE = (900, 180)
EYE_SIZE = 540
SWATCH = 180


def paint(atlas, looks, eyes, hair):
    """Eyes, teeth, tongue, mouth and strands of hair, at the top of the atlas."""
    big = EYE_SIZE * 2
    eye = Image.new("RGB", (big, big), looks["white"])
    draw = ImageDraw.Draw(eye)
    middle = big / 2
    disc = lambda r, colour, at=(0, 0): draw.ellipse([middle + at[0] - r, middle + at[1] - r, middle + at[0] + r, middle + at[1] + r], fill=colour)
    iris = looks["iris"] * middle
    dark, light = np.array(looks["irisDark"]), np.array(looks["irisLight"])
    disc(iris * 1.04, tuple((dark * 0.45).astype(int)))
    random = np.random.default_rng(3)
    for step in np.linspace(0, 1, 60):
        disc(iris * (0.97 - 0.5 * step), tuple((dark + (light - dark) * smooth(step, 0, 0.8)).astype(int)))
    for turn in random.uniform(0, 2 * np.pi, 260):
        way = np.array([np.cos(turn), np.sin(turn)])
        tone = tuple((dark + (light - dark) * random.uniform(0.1, 1.25)).clip(0, 255).astype(int))
        ends = [tuple(middle + way * iris * r) for r in (0.5, random.uniform(0.75, 0.95))]
        draw.line([*ends[0], *ends[1]], fill=tone, width=4)
    disc(iris * 0.52, (22, 15, 13))
    # The white darkens toward the edge, as a ball does under the lids. The glint is left to the light of the scene.
    away = np.hypot(*np.meshgrid(*[np.linspace(-1, 1, big)] * 2))[..., None]
    eye = Image.fromarray((np.asarray(eye) * (1 - 0.3 * smooth(away, 0.45, 1.0))).astype("u1"))
    eye = eye.filter(ImageFilter.GaussianBlur(1.6)).resize((EYE_SIZE, EYE_SIZE), Image.LANCZOS)
    atlas.paste(eye, EYE)

    fade = np.linspace(0, 1, SWATCH)[:, None, None]
    ramp = lambda a, b: Image.fromarray(np.broadcast_to(np.array(a) * (1 - fade) + np.array(b) * fade, (SWATCH, SWATCH, 3)).astype("u1"))
    # From the front teeth to the back ones, u darkens: little light goes that far. v goes from the gum to the edge.
    shade = 1 - 0.5 * smooth(np.linspace(0, 1, SWATCH), 0.25, 1)[None, :, None]
    for corner, near_gum, edge in ((TOOTH, (206, 180, 146), (232, 218, 196)), (GUM, (150, 66, 62), (184, 96, 90))):
        atlas.paste(Image.fromarray((np.asarray(ramp(near_gum, edge)) * shade).astype("u1")), corner)
    atlas.paste(ramp((186, 92, 88), (120, 48, 46)), TONGUE)
    atlas.paste(ramp(looks["lip"], (48, 16, 16)), INSIDE)
    # Leather: pale and yellow enough that neither the colour of the skin nor that of the hair of a person tints it.
    grain = np.random.default_rng(1).normal(0, 1, (SWATCH, SWATCH, 1))
    grain = grain + 1.5 * np.repeat(np.random.default_rng(2).normal(0, 1, (SWATCH, 1, 1)), SWATCH, 1)
    edge = abs(np.linspace(-1, 1, SWATCH))[:, None, None] ** 4
    leather = np.array([170, 126, 70]) * (1 - 0.22 * edge) + grain * 4
    atlas.paste(Image.fromarray(leather.clip(0, 255).astype("u1")).filter(ImageFilter.GaussianBlur(1)), STRAP)
    # A lock of hair: strands along it, darker on its sides and near its root.
    strands = np.random.default_rng(4).normal(0, 1, (1, SWATCH + 8, 1))
    strands = sum(np.roll(strands, k, 1) for k in range(4))[:, :SWATCH] / 2
    lock = np.array(hair) * (1 + 0.05 * strands) * (1 - 0.3 * edge.reshape(1, -1, 1)) * (0.7 + 0.35 * smooth(fade, 0, 0.5))
    atlas.paste(Image.fromarray(np.broadcast_to(lock, (SWATCH, SWATCH, 3)).clip(0, 255).astype("u1")), STRANDS)
    for eye, corner in zip(eyes, LIDS):
        # The colours found around the eye go on along the edge of the lids, then into the dark.
        tones = eye["tones"]
        tones = sum(np.roll(tones, k, 0) for k in (-1, 0, 1)) / 3
        across = np.linspace(0, len(tones), LID_SIZE[0])
        row = np.stack([np.interp(across, np.arange(len(tones) + 1), np.append(tones[:, k], tones[0, k])) for k in range(3)], -1)[None]
        down = np.linspace(0, 1, LID_SIZE[1])[:, None, None]
        wet = row * (0.86, 0.68, 0.66)
        strip = row + (wet - row) * smooth(down, 0.05, 0.45)
        atlas.paste(Image.fromarray((strip * (1 - 0.65 * smooth(down, 0.5, 0.95))).clip(0, 255).astype("u1")), corner)


def spot(corner, u, v, size, atlas):
    """Where u and v, from 0 to 1, fall in the atlas. v goes down the picture."""
    inset = 6
    return np.stack([(corner[0] + inset + np.asarray(u) * (size[0] - 2 * inset)) / atlas, (corner[1] + inset + np.asarray(v) * (size[1] - 2 * inset)) / atlas], -1)


# --- What the head holds ------------------------------------------------------------


def sheet(rows, cols, around=False):
    """The triangles of a grid of points."""
    grid = np.arange(rows * cols).reshape(rows, cols)
    a, b = grid[:-1, : None if around else -1], grid[1:, : None if around else -1]
    c, d = (np.roll(grid, -1, 1)[1:], np.roll(grid, -1, 1)[:-1]) if around else (grid[1:, 1:], grid[:-1, 1:])
    return np.stack([a, b, c, a, c, d], -1).reshape(-1)


def eyeball(centre, radius, out, atlas):
    """`out`: how far the iris stands to the outside at rest, in part of the radius."""
    rings, cols = 12, 30
    turn = np.linspace(0, np.radians(118), rings)[:, None]
    around = np.linspace(0, 2 * np.pi, cols, endpoint=False)[None]
    way = np.stack([np.sin(turn) * np.cos(around), np.broadcast_to(-np.cos(turn), (rings, cols)), np.sin(turn) * np.sin(around)], -1).reshape(-1, 3)
    # Seen from the front. Behind the widest ring only the white remains.
    flat = way[:, [0, 2]] * np.where(way[:, 1] > 0, 0.98 / np.maximum(np.hypot(way[:, 0], way[:, 2]), 1e-6), 1)[:, None]
    # The iris stands a little outside the axis, as the author painted it.
    shift = np.sign(centre[0]) * out * np.maximum(-way[:, 1], 0)
    uv = spot(EYE, (flat[:, 0] - shift + 1) / 2, (1 - flat[:, 1]) / 2, (EYE_SIZE, EYE_SIZE), atlas)
    return centre + way * radius * BALL, uv, sheet(rings, cols, True)


def eyelid(eye, corner, atlas):
    """The wet edge of the lids: from the line around the eye to the ball, then behind it."""
    rim, centre, radius = eye["rim"], eye["centre"], eye["radius"]
    middle = rim.mean(0) - centre
    way = (rim - centre) / np.linalg.norm(rim - centre, axis=1, keepdims=True)
    toward = middle / np.linalg.norm(middle) - way
    touch = way + toward * 0.045
    touch = touch / np.linalg.norm(touch, axis=1, keepdims=True) * radius * 1.004
    behind = way - toward * 0.08
    behind = behind / np.linalg.norm(behind, axis=1, keepdims=True) * radius * 0.93
    # The first point comes back at the end, so the strip of colours closes.
    rows = [np.concatenate([row, row[:1]]) + centre for row in (rim - centre, touch, behind)]
    count = len(rim) + 1
    uv = spot(corner, np.tile(np.linspace(0, 1, count), 3), np.repeat([0.0, 0.5, 1.0], count), LID_SIZE, atlas)
    return np.concatenate(rows), uv, sheet(3, count)


def curve_of(mouth, x):
    """Depth and height of the line between the lips."""
    return np.interp(x, mouth[:, 0], mouth[:, 1]), np.interp(x, mouth[:, 0], mouth[:, 2])


def inside(mouth, atlas):
    """The bag behind the lips: an upper half and a lower one, joined at the back."""
    out = []
    # Depth behind the lips, distance from their line, width.
    loops = [(0, 0, 1), (0.016, 0.01, 1), (0.026, 0.075, 1), (0.1, 0.1, 0.94), (0.24, 0.07, 0.75), (0.3, 0.0, 0.6)]
    for side in (1, -1):
        rows = []
        # Both halves touch at the corners, so no gap opens on the sides.
        taper = np.sqrt(np.clip(1 - (mouth[:, 0] / abs(mouth[[0, -1], 0]).max()) ** 2, 0, 1)) * (np.arange(len(mouth)) % (len(mouth) - 1) > 0)
        for depth, height, width in loops:
            rows.append(np.stack([mouth[:, 0] * width, mouth[:, 1] + depth, mouth[:, 2] + side * height * taper], -1))
        uv = spot(INSIDE, np.tile(np.linspace(0, 1, len(mouth)), len(loops)), np.repeat([0, 0.12, 0.45, 0.75, 1, 1], len(mouth)), (SWATCH, SWATCH), atlas)
        held = np.repeat([1, 1, 1, 0.9, 0.5, 1e-3], len(mouth)) * np.maximum(np.tile(np.minimum(taper * 3, 1), len(loops)), 1e-3) * side
        out.append((np.concatenate(rows), uv, sheet(len(loops), len(mouth)), held))
    return out


# Width, height and roundness of each tooth, from the middle to the back.
UPPER = [(0.037, 0.064, 0.012), (0.029, 0.058, 0.011), (0.031, 0.062, 0.014), (0.029, 0.053, 0.016), (0.031, 0.048, 0.018)]
LOWER = [(0.024, 0.05, 0.01), (0.026, 0.05, 0.01), (0.028, 0.054, 0.013), (0.029, 0.048, 0.016), (0.031, 0.045, 0.018)]


def arch(mouth, back):
    """The curve of a jaw: where a length along it falls, and which way it goes."""
    depth, _ = curve_of(mouth, np.zeros(1))
    x = np.linspace(0, 0.14, 200)
    y = 6.5 * x**2 + 60 * x**4
    along = np.concatenate([[0], np.cumsum(np.hypot(np.diff(x), np.diff(y)))])

    def at(length):
        here = np.interp(abs(length), along, x)
        slope = 13 * here + 240 * here**3
        way = np.array([1, slope]) / np.hypot(1, slope)
        side = 1 if length >= 0 else -1
        return np.array([side * here, depth[0] + back + np.interp(abs(length), along, y)]), np.array([way[0], side * way[1]])

    return at


def teeth(mouth, side, atlas):
    """Rounded teeth, one by one, in their gum. `side`: 1 above, -1 below."""
    sizes, back, edge = (UPPER, 0.036, -0.03) if side > 0 else (LOWER, 0.05, -0.026)
    at = arch(mouth, back)
    line = mouth[len(mouth) // 2, 2]
    points, uvs, tris = [], [], []

    def add(new, uv, faces):
        tris.append(faces + sum(len(p) for p in points))
        points.append(new)
        uvs.append(uv)

    # Around a tooth, seen from its edge. Then its rings: share of the height, of the width, of the thickness.
    turn = np.linspace(0, 2 * np.pi, 10, endpoint=False)
    round_ = lambda c: np.sign(c) * abs(c) ** 0.62
    rings = [(0, 0.8, 0.85), (0.35, 0.96, 1), (0.75, 1, 0.8), (0.94, 0.93, 0.5), (1, 0.72, 0.25)]
    total = sum(size[0] for size in sizes)
    for hand in (1, -1):
        start = 0
        for width, tall, thick in sizes:
            (x, y), way = at(hand * (start + width / 2))
            start += width
            out = np.array([way[1], -way[0]])
            shape = []
            for down, wide, deep in rings:
                flat = np.array([x, y])[None] + np.outer(round_(np.cos(turn)) * width / 2 * wide * 0.97, way) + np.outer(round_(np.sin(turn)) * thick * deep, out)
                shape.append(np.c_[flat, np.full(len(turn), line + edge + side * tall * (1 - down))])
            shape.append(np.append([x, y], line + edge)[None])
            place = np.clip((start - width / 2) / total, 0, 1)
            uv = spot(TOOTH, np.full(len(turn) * len(rings) + 1, place), np.append(np.repeat([r[0] for r in rings], len(turn)), 1), (SWATCH, SWATCH), atlas)
            last = (len(rings) - 1) * len(turn) + np.arange(len(turn))
            cap = np.stack([last, np.roll(last, -1), np.full(len(turn), len(rings) * len(turn))], -1).ravel()
            faces = np.concatenate([sheet(len(rings), len(turn), True), cap])
            add(np.concatenate(shape), uv, faces if side < 0 else faces.reshape(-1, 3)[:, ::-1].ravel())

    # The gum swells over the root of each tooth.
    lengths, swell = [], []
    for hand in (-1, 1):
        start, some = 0, []
        for width, _, _ in sizes:
            some += [(hand * start, 0.0), (hand * (start + width / 2), 1.0)]
            start += width
        some.append((hand * start, 0.0))
        some = some[::-1] if hand < 0 else some[1:]
        lengths += [s[0] for s in some]
        swell += [s[1] for s in some]
    rows = []
    for out_, rise in ((0.003, 0.7), (0.016, 0.86), (0.018, 1.15), (0.0, 1.5)):
        for length, big in zip(lengths, swell):
            (x, y), way = at(length)
            far = out_ + 0.004 * big
            rows.append([x + way[1] * far, y - way[0] * far, line + edge + side * 0.055 * (rise + 0.1 * big * (rise < 1))])
    count = len(lengths)
    uv = spot(GUM, np.tile(abs(np.array(lengths)) / total, 4), np.repeat([1, 0.8, 0.5, 0], count), (SWATCH, SWATCH), atlas)
    add(np.array(rows), uv, sheet(4, count))
    return np.concatenate(points), np.concatenate(uvs), np.concatenate(tris)


def tongue(mouth, atlas):
    half = abs(mouth[[0, -1], 0]).max() * 0.56
    rows, cols = 8, 9
    u, v = np.meshgrid(np.linspace(-1, 1, cols), np.linspace(0, 1, rows))
    depth, height = curve_of(mouth, np.zeros(1))
    wide = half * np.sqrt(1 - (1 - np.minimum(v * 2.2 + 0.12, 1)) ** 2)
    y = depth + 0.085 + 0.2 * v + 0.03 * u**2
    z = height - 0.055 + 0.02 * np.sin(np.pi * np.minimum(v + 0.15, 1)) - 0.03 * u**2 + 0.008 * np.minimum(abs(u) * 4, 1) - 0.02 * (v < 0.01)
    uv = spot(TONGUE, ((u + 1) / 2).ravel(), v.ravel(), (SWATCH, SWATCH), atlas)
    return np.stack([u * wide, y, z], -1).reshape(-1, 3), uv, sheet(rows, cols)


def kept_in(points, skin, mouth, whole):
    """Under thin lips, the chin goes in: what the mouth holds stays behind the skin. `whole`: the piece moves in one block."""
    front = skin[(skin[:, 1] < -0.3) & (abs(skin[:, 2] - mouth[:, 2].mean()) < 0.25)]
    far = np.linalg.norm(points[:, None, [0, 2]] - front[None, :, [0, 2]], axis=2)
    near = np.argpartition(far, 4, 1)[:, :4]
    covered = np.take_along_axis(far, near, 1).max(1) < 0.04
    depth = front[:, 1][near].max(1)
    # The lips and the bag share their line.
    away = smooth(abs(points[:, 2] - curve_of(mouth, points[:, 0])[1]), 0.002, 0.03)
    short = np.maximum(depth + 0.014 - points[:, 1], 0) * away * covered
    print("KEPT IN", short.max().round(4))
    return points + np.c_[np.zeros(len(points)), np.full(len(points), short.max()) if whole else short, np.zeros(len(points))]


def tongue_hold(points):
    """Where the tongue turns, and how far each of its points goes: the tip whole, the root not at all."""
    front, back = points[:, 1].min(), points[:, 1].max()
    root = points[points[:, 1] > back - 0.04].mean(0)
    return root, 1 - smooth(points[:, 1], front + 0.05, back)


# --- The shapes -----------------------------------------------------------------------


def lids(points, eye, close, raise_, foot):
    """The lids slide around the eye: `close` for the upper one, `raise_` for the lower one, in part of the opening. `foot`: that of the brows."""
    centre, radius = eye["centre"], eye["radius"]
    way = points - centre
    far = np.linalg.norm(way, axis=1)
    yaw, pitch = np.arctan2(way[:, 0], -way[:, 1]), np.arcsin(np.clip(way[:, 2] / far, -1, 1))
    rim = eye["rim"] - centre
    rim_yaw, rim_pitch = np.arctan2(rim[:, 0], -rim[:, 1]), np.arcsin(rim[:, 2] / np.linalg.norm(rim, axis=1))
    first, last = np.argmin(rim_yaw), np.argmax(rim_yaw)
    cut = np.interp(rim_yaw, sorted((rim_yaw[first], rim_yaw[last])), (rim_pitch[first], rim_pitch[last]))
    line = lambda chosen: (lambda order: np.interp(yaw, rim_yaw[chosen][order], rim_pitch[chosen][order]))(np.argsort(rim_yaw[chosen]))
    up, low = line(rim_pitch >= cut), line(rim_pitch <= cut)
    inside_ = (yaw > rim_yaw[first]) & (yaw < rim_yaw[last])
    opening = np.where(inside_, up - low, 0)
    # The lashes and the edge follow whole, the skin above stretches up to the brow, which stays.
    crest = np.minimum(centre[2] + radius * np.sin(up) + 0.028, foot - 0.05)
    slope = np.clip((foot - points[:, 2]) / (foot - crest), 0, 1)
    upper = 0.6 * slope + 0.4 * smooth(slope, 0, 1)
    lower = smooth(pitch, low - np.radians(24), low - np.radians(1))
    is_upper = pitch > (up + low) / 2
    front = (points[:, 1] < centre[1] + 0.05) * (1 - smooth(far, radius * 1.5, radius * 2))
    share = np.where(is_upper, -close * upper, raise_ * lower) * front
    turned = pitch + share * opening
    # Halfway, a point goes straight and not around: the closed lid stands out a little, so the eye never cuts it.
    held = np.where(is_upper, upper, lower) * front * np.minimum(abs(share), 1) * smooth(opening, 0, 0.35)
    reach = far + held * np.where(far > radius * 0.97, np.clip(far, radius * 1.05, radius * 1.13) - far, 0)
    new = centre + np.stack([np.sin(yaw) * np.cos(turned), -np.cos(yaw) * np.cos(turned), np.sin(turned)], -1) * reach[:, None]
    # Near the poles yaw keeps the width only if the width is given back.
    new[:, 0] = np.where(abs(share) > 0, points[:, 0] * 0.55 + new[:, 0] * 0.45, points[:, 0])
    return np.where((abs(share) * opening > 1e-6)[:, None], new - points, 0)


def jaw(points, lip, mouth, chin):
    """How far each point follows the lower jaw, from 0 to 1."""
    half = abs(mouth[[0, -1], 0]).max()
    x = abs(points[:, 0])
    _, line = curve_of(mouth, points[:, 0])
    down = line - points[:, 2]
    open_ = 0.5 + 0.5 * np.sqrt(np.clip(1 - (x / half) ** 2, 0, 1))
    away = smooth(abs(down), 0, 0.12)
    low, high = open_ + (1 - open_) * away, (1 - open_) * (1 - away)
    lower = np.where(lip != 0, lip < 0, down > 0)
    within = np.where(lower, low, high)
    within = np.where(lip != 0, 0.5 + (within - 0.5) * np.minimum(abs(lip), 1), within)
    width = 0.12 + 0.6 * np.maximum(x - half, 0)
    held = np.where(x < half, within, smooth(down, -width, width))
    # The neck and what is behind the jaw stay with the skull.
    under = smooth(points[:, 2], chin, chin + 0.04)
    return held * np.where(lip != 0, 1, 1 - smooth(points[:, 1], -0.42, -0.12) * (1 - under)) * np.where(lip != 0, 1, 1 - smooth(points[:, 1], -0.2, 0.05))


def jaw_hold(points, lip, mouth, chin):
    """The share of the jaw bone. The teeth and the tongue follow it whole or not at all, unlike the skin."""
    return np.where(abs(lip) < 2, jaw(points, lip, mouth, chin), lip < 0)


def rounded(points, lip, mouth):
    """The lips draw together and forward, as for "o" and "u". The upper one comes down over the teeth."""
    half = abs(mouth[[0, -1], 0]).max()
    x, z = points[:, 0], points[:, 2] - mouth[:, 2].mean()
    front = 1 - smooth(points[:, 1], -0.3, -0.1)
    around = np.exp(-((z / 0.12) ** 2)) * (1 - smooth(abs(x), half * 0.9, half * 2.2)) * front
    lips = np.exp(-((x / (half * 0.85)) ** 2)) * np.exp(-((z / 0.085) ** 2)) * front
    upper = np.where(lip != 0, lip > 0, points[:, 2] > curve_of(mouth, x)[1])
    return -0.42 * x * around, -0.06 * lips, -0.024 * lips * upper * np.minimum(np.where(lip != 0, abs(lip), 1), 1)


def mouth_corners(points, mouth):
    """1 at the corners of the mouth, fading over the cheeks. The sign is the side."""
    half = abs(mouth[[0, -1], 0]).max()
    x, side = abs(points[:, 0]), np.sign(points[:, 0])
    height = mouth[[0, -1], 2].mean()
    along = np.where(x < half, np.minimum(x / half, 1) ** 2.2, 1 - smooth(x, half * 1.05, half * 2.3))
    across = np.exp(-(((points[:, 2] - height) / 0.13) ** 2))
    front = 1 - smooth(points[:, 1], -0.3, -0.1)
    return along * across * front, side


def brow(points, foot):
    """1 on the brow, fading to the lid below and to the top of the forehead."""
    x, z = abs(points[:, 0]), points[:, 2]
    # Between the eyes the skin follows down the nose. Above them, the move stops at the fold of the lid.
    fold = foot - 0.076 - 0.17 * (1 - smooth(x, 0.07, 0.17))
    height = smooth(z, fold, foot + 0.007) * (1 - smooth(z, foot + 0.062, foot + 0.382))
    front = 1 - smooth(points[:, 1], -0.25, -0.05)
    return height * front * (1 - smooth(x, 0.46, 0.62)), 1 - smooth(x, 0.12, 0.42)


def shapes_of(points, lip, eyes, mouth, traits):
    """The move of each point for each shape. The teeth and the tongue, where `lip` is 2 or -2, only follow the bones."""
    skin = abs(lip) < 2
    vector = lambda x, y, z: np.stack(np.broadcast_arrays(x, y, z), -1) * skin[:, None]
    corner, side = mouth_corners(points, mouth)
    half = abs(mouth[[0, -1], 0]).max()
    middle = np.exp(-((points[:, 0] / (half * 0.6)) ** 2)) * np.exp(-(((points[:, 2] - mouth[:, 2].mean()) / 0.06) ** 2)) * (points[:, 1] < -0.3)
    cheek = np.exp(-(((abs(points[:, 0]) - 0.29) / 0.12) ** 2) - (((points[:, 2] + 0.1) / 0.11) ** 2)) * (points[:, 1] < -0.15)
    on_brow, inner = brow(points, traits["brow"])
    lid = lambda close, raise_: sum(lids(points, eye, close, raise_, traits["brow"]) for eye in eyes) * skin[:, None]
    side_of_brow = np.sign(points[:, 0]) * smooth(abs(points[:, 0]), 0, 0.12)
    narrow, forward, lowered = rounded(points, lip, mouth)
    return {
        "blink": lid(0.9, 0.12),
        "squint": lid(0.3, 0.3) + vector(0, -0.01 * cheek, 0.022 * cheek),
        "browsUp": vector(0, 0, 0.055 * on_brow),
        "browsDown": vector(-0.022 * side_of_brow * on_brow * inner, -0.012 * on_brow * inner, -(0.012 + 0.034 * inner) * on_brow),
        "browsSad": vector(-0.012 * side_of_brow * on_brow * inner, 0, (0.055 * inner - 0.02 * (1 - inner)) * on_brow),
        "smile": vector(0.045 * side * corner, 0.028 * corner - 0.014 * cheek, 0.058 * corner + 0.024 * cheek - 0.008 * middle),
        "frown": vector(-0.008 * side * corner, 0, -0.05 * corner + 0.014 * middle),
        "mouthRound": vector(narrow, forward, lowered),
    }
