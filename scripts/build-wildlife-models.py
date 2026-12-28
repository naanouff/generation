"""Model the game animals and the nests, then write them as GLB files.

Each animal is a soft union of capsules, meshed by surface nets, and split in
parts (body, head, four legs) so the game can swing legs and lower the head.
Animals face +Z, in metres, with their feet at y = 0.

Usage: python scripts/build-wildlife-models.py
"""
from functools import partial

import numpy as np

import modelkit
from modelkit import SIZE, STRIP, Part, blend, capsule, mirror, noise, paint_atlas, side_uv, swatch_uv

write_glb = partial(modelkit.write_glb, generator="scripts/build-wildlife-models.py")

HOOF, EYE, HORN, NOSE, SHELL, STRAW_DARK, EAR, TUSK = range(8)


def animal(bounds, fur, swatches, seed, spec):
    side = lambda points: side_uv(points, bounds)
    flat = lambda index: lambda points: swatch_uv(len(points), index)
    body = Part("body", (0, 0, 0)).add(spec["body"], side, spec["blend"], spec["cell"])
    head = Part("head", spec["neck"]).add(spec["head"], side, spec["blend"] * 0.6, spec["cell"] * 0.8)
    for shapes, swatch, cell in spec["details"]:
        head.add(shapes, flat(swatch), 0.004, cell)
    parts = [body, head]
    for name, hip, joints, hoof in spec["legs"]:
        for prefix, points in (("L", joints), ("R", mirror(joints))):
            pivot = hip if prefix == "L" else mirror([hip])[0]
            shapes = [
                capsule(p[:3], q[:3], p[3], q[3]) for p, q in zip(points, points[1:])
            ]
            leg = Part(f"{name}{prefix}", pivot).add(shapes, side, 0.02, spec["cell"] * 0.6)
            if hoof:
                x, y, z, r = points[-1]
                leg.add([capsule((x, hoof, z), (x, hoof * 0.7, z + r * 0.9), r * 1.25, r * 1.1)], flat(HOOF), 0.004, r * 0.55)
            parts.append(leg)
    return parts, paint_atlas(bounds, fur, swatches, seed)


# --- Species ----------------------------------------------------------------


def deer():
    bounds = (-0.75, 0.95, 0.0, 1.45)

    def fur(z, y):
        back, flank, belly = (0.50, 0.27, 0.12), (0.68, 0.40, 0.19), (0.86, 0.70, 0.50)
        rgb = blend(flank, back, (y - 0.80) / 0.14)
        rgb = blend(rgb, belly, (0.62 - y) / 0.07 * (np.abs(z) < 0.42))
        rgb = blend(rgb, (0.36, 0.21, 0.11), (0.34 - y) / 0.22)
        rump = np.exp(-(((z + 0.55) / 0.10) ** 2 + ((y - 0.76) / 0.12) ** 2) * 1.4)
        rgb = blend(rgb, (0.97, 0.93, 0.84), rump * 1.5 - 0.25)
        muzzle = np.clip((z - 0.70) / 0.10, 0, 1) * (y > 0.9)
        rgb = blend(rgb, (0.40, 0.25, 0.16), muzzle * 0.75)
        throat = np.exp(-(((z - 0.50) / 0.07) ** 2 + ((y - 0.92) / 0.10) ** 2))
        return blend(rgb, (0.93, 0.82, 0.65), throat * 0.8)

    ear = lambda s: capsule((s * 0.07, 1.22, 0.50), (s * 0.19, 1.34, 0.46), 0.045, 0.022, (1, 1, 0.55))
    antler = lambda s: [
        capsule((s * 0.04, 1.24, 0.53), (s * 0.07, 1.38, 0.50), 0.016, 0.013),
        capsule((s * 0.07, 1.38, 0.50), (s * 0.10, 1.47, 0.44), 0.013, 0.007),
        capsule((s * 0.065, 1.35, 0.50), (s * 0.075, 1.42, 0.58), 0.011, 0.006),
    ]
    spec = {
        "blend": 0.09,
        "cell": 0.032,
        "body": [
            capsule((0, 0.75, -0.32), (0, 0.76, 0.02), 0.175, 0.165),
            capsule((0, 0.76, 0.02), (0, 0.77, 0.30), 0.165, 0.18, (0.9, 1, 1)),
            capsule((0, 0.72, -0.40), (0, 0.80, -0.40), 0.15, 0.13),
            capsule((0, 0.82, 0.34), (0, 0.96, 0.44), 0.13, 0.095),
            capsule((0, 0.86, -0.54), (0, 0.80, -0.60), 0.045, 0.03),
            *[capsule((s * 0.09, 0.70, -0.38), (s * 0.10, 0.56, -0.36), 0.12, 0.075) for s in (1, -1)],
            *[capsule((s * 0.09, 0.70, 0.28), (s * 0.095, 0.56, 0.28), 0.10, 0.06) for s in (1, -1)],
        ],
        "neck": (0, 0.88, 0.38),
        "head": [
            capsule((0, 0.86, 0.38), (0, 1.12, 0.51), 0.105, 0.075),
            capsule((0, 1.16, 0.53), (0, 1.13, 0.64), 0.088, 0.066),
            capsule((0, 1.12, 0.64), (0, 1.07, 0.77), 0.058, 0.040),
            ear(1),
            ear(-1),
        ],
        "details": [
            ([capsule((s * 0.068, 1.17, 0.615), (s * 0.070, 1.17, 0.622), 0.021, 0.021)], EYE, 0.009) for s in (1, -1)
        ]
        + [([capsule((-0.012, 1.075, 0.805), (0.012, 1.075, 0.805), 0.022, 0.022)], NOSE, 0.010)]
        + [(antler(s), HORN, 0.0085) for s in (1, -1)],
        "legs": [
            ("front", (0.095, 0.66, 0.28), [(0.095, 0.62, 0.28, 0.062), (0.092, 0.36, 0.29, 0.034), (0.090, 0.08, 0.28, 0.024)], 0.035),
            ("hind", (0.10, 0.68, -0.37), [(0.10, 0.62, -0.36, 0.085), (0.098, 0.42, -0.42, 0.045), (0.095, 0.24, -0.46, 0.029), (0.095, 0.08, -0.42, 0.025)], 0.035),
        ],
    }
    swatches = [(0.13, 0.09, 0.07), (0.04, 0.03, 0.03), (0.62, 0.48, 0.32), (0.09, 0.07, 0.07)]
    write_glb("r8-a2-chevreuil.glb", *animal(bounds, fur, swatches, 11, spec))


def boar():
    bounds = (-0.80, 0.95, 0.0, 1.10)

    def fur(z, y):
        back, flank, belly = (0.17, 0.11, 0.08), (0.33, 0.23, 0.16), (0.24, 0.17, 0.12)
        rgb = blend(flank, back, (y - 0.70) / 0.16)
        rgb = blend(rgb, belly, (0.46 - y) / 0.10)
        rgb = blend(rgb, (0.12, 0.08, 0.06), (0.30 - y) / 0.10)
        cheek = np.exp(-(((z - 0.52) / 0.10) ** 2 + ((y - 0.56) / 0.09) ** 2))
        rgb = blend(rgb, (0.52, 0.41, 0.30), cheek * 0.7)
        return blend(rgb, (0.30, 0.20, 0.17), np.clip((z - 0.74) / 0.10, 0, 1))

    ear = lambda s: capsule((s * 0.10, 0.83, 0.42), (s * 0.15, 0.95, 0.40), 0.05, 0.018, (1, 1, 0.5))
    tusk = lambda s: [capsule((s * 0.062, 0.475, 0.74), (s * 0.095, 0.535, 0.765), 0.014, 0.005)]
    spec = {
        "blend": 0.10,
        "cell": 0.036,
        "body": [
            capsule((0, 0.60, -0.34), (0, 0.62, 0.02), 0.21, 0.235, (0.86, 1, 1)),
            capsule((0, 0.64, 0.02), (0, 0.67, 0.24), 0.235, 0.235, (0.84, 1, 1)),
            capsule((0, 0.86, 0.22), (0, 0.80, -0.20), 0.055, 0.05, (0.55, 1, 1)),
            capsule((0, 0.70, -0.55), (0, 0.50, -0.62), 0.022, 0.014),
            *[capsule((s * 0.11, 0.56, -0.38), (s * 0.115, 0.42, -0.36), 0.13, 0.085) for s in (1, -1)],
            *[capsule((s * 0.11, 0.56, 0.22), (s * 0.115, 0.42, 0.23), 0.12, 0.078) for s in (1, -1)],
        ],
        "neck": (0, 0.66, 0.30),
        "head": [
            capsule((0, 0.68, 0.28), (0, 0.68, 0.46), 0.20, 0.155, (0.86, 1, 1)),
            capsule((0, 0.66, 0.48), (0, 0.53, 0.72), 0.135, 0.072, (0.9, 1, 1)),
            capsule((0, 0.53, 0.72), (0, 0.50, 0.81), 0.070, 0.062),
            ear(1),
            ear(-1),
        ],
        "details": [
            ([capsule((s * 0.098, 0.715, 0.575), (s * 0.100, 0.715, 0.580), 0.019, 0.019)], EYE, 0.009) for s in (1, -1)
        ]
        + [([capsule((0, 0.497, 0.855), (0, 0.495, 0.872), 0.054, 0.050, (1, 0.85, 1))], NOSE, 0.016)]
        + [(tusk(s), TUSK, 0.007) for s in (1, -1)],
        "legs": [
            ("front", (0.115, 0.46, 0.23), [(0.115, 0.44, 0.23, 0.080), (0.112, 0.24, 0.24, 0.045), (0.11, 0.08, 0.23, 0.034)], 0.040),
            ("hind", (0.115, 0.46, -0.37), [(0.115, 0.44, -0.36, 0.090), (0.112, 0.28, -0.42, 0.050), (0.11, 0.08, -0.39, 0.035)], 0.040),
        ],
    }
    swatches = [(0.10, 0.07, 0.06), (0.03, 0.02, 0.02), (0.5, 0.4, 0.3), (0.34, 0.20, 0.18), (0.9, 0.85, 0.75), (0.3, 0.2, 0.1), (0.3, 0.2, 0.2), (0.90, 0.85, 0.72)]
    write_glb("r8-a3-sanglier.glb", *animal(bounds, fur, swatches, 23, spec))


def rabbit():
    bounds = (-0.32, 0.34, 0.0, 0.56)

    def fur(z, y):
        back, flank, belly = (0.45, 0.33, 0.22), (0.60, 0.47, 0.33), (0.90, 0.84, 0.74)
        rgb = blend(flank, back, (y - 0.20) / 0.08)
        rgb = blend(rgb, belly, (0.10 - y) / 0.04)
        tail = np.exp(-(((z + 0.245) / 0.035) ** 2 + ((y - 0.15) / 0.045) ** 2))
        rgb = blend(rgb, (0.97, 0.94, 0.88), tail * 1.6)
        nape = np.exp(-(((z - 0.07) / 0.04) ** 2 + ((y - 0.25) / 0.04) ** 2))
        rgb = blend(rgb, (0.72, 0.48, 0.27), nape * 0.7)
        return blend(rgb, (0.32, 0.22, 0.15), (y - 0.47) / 0.05)

    ear = lambda s: capsule((s * 0.026, 0.325, 0.125), (s * 0.050, 0.485, 0.065), 0.024, 0.019, (1, 1, 0.6))
    spec = {
        "blend": 0.05,
        "cell": 0.016,
        "body": [
            capsule((0, 0.140, -0.13), (0, 0.150, -0.05), 0.108, 0.105, (0.88, 1, 1)),
            capsule((0, 0.145, -0.05), (0, 0.165, 0.07), 0.098, 0.074, (0.88, 1, 1)),
            capsule((0, 0.150, -0.235), (0, 0.158, -0.243), 0.036, 0.034),
            *[capsule((s * 0.062, 0.105, -0.12), (s * 0.066, 0.075, -0.09), 0.070, 0.055) for s in (1, -1)],
        ],
        "neck": (0, 0.20, 0.08),
        "head": [
            capsule((0, 0.19, 0.07), (0, 0.26, 0.13), 0.055, 0.056),
            capsule((0, 0.272, 0.135), (0, 0.255, 0.195), 0.062, 0.040, (0.92, 1, 1)),
            ear(1),
            ear(-1),
        ],
        "details": [
            ([capsule((s * 0.050, 0.288, 0.165), (s * 0.051, 0.288, 0.168), 0.0135, 0.0135)], EYE, 0.006) for s in (1, -1)
        ]
        + [([capsule((-0.004, 0.262, 0.234), (0.004, 0.262, 0.234), 0.009, 0.009)], NOSE, 0.0045)],
        "legs": [
            ("front", (0.038, 0.12, 0.07), [(0.038, 0.12, 0.07, 0.030), (0.038, 0.025, 0.085, 0.019), (0.038, 0.018, 0.105, 0.017)], 0),
            ("hind", (0.066, 0.09, -0.10), [(0.066, 0.08, -0.10, 0.045), (0.068, 0.028, -0.10, 0.025), (0.068, 0.022, 0.015, 0.021)], 0),
        ],
    }
    swatches = [(0.2, 0.15, 0.1), (0.04, 0.03, 0.03), (0.5, 0.4, 0.3), (0.62, 0.36, 0.33)]
    write_glb("r8-a1-lapin.glb", *animal(bounds, fur, swatches, 37, spec))


def nest(name, eggs):
    bounds = (-0.36, 0.36, -0.36, 0.36)
    rng = np.random.default_rng(5)
    twigs = []
    for index in range(46):
        angle = index / 46 * np.pi * 2 + rng.normal(0, 0.06)
        ring = 0.215 + rng.normal(0, 0.022)
        height = 0.045 + rng.random() * 0.085
        sweep = 0.42 + rng.random() * 0.25
        a = (np.cos(angle) * ring, height + rng.normal(0, 0.012), np.sin(angle) * ring)
        b = (np.cos(angle + sweep) * ring * 1.05, height + rng.normal(0, 0.018), np.sin(angle + sweep) * ring * 1.05)
        twigs.append(capsule(a, b, 0.021, 0.014))
    top = lambda points: np.stack(
        [(points[:, 0] + 0.36) / 0.72, (points[:, 2] + 0.36) / 0.72 * (SIZE - STRIP) / SIZE], -1
    )

    def straw(x, z):
        radius = np.hypot(x, z)
        rgb = blend((0.80, 0.63, 0.36), (0.55, 0.38, 0.19), noise(x.shape, (60, 60), 9) * 1.3 - 0.2)
        return blend(rgb, (0.36, 0.24, 0.13), (0.17 - radius) / 0.08)

    part = Part("body", (0, 0, 0)).add(
        [capsule((0, 0.030, 0), (0.001, 0.030, 0), 0.215, 0.215, (1, 0.2, 1)), *twigs], top, 0.012, 0.0165
    )
    if eggs:
        for x, z, turn in ((-0.055, 0.035, 0.4), (0.060, 0.045, 1.6), (0.005, -0.062, 2.7)):
            dx, dz = np.cos(turn) * 0.018, np.sin(turn) * 0.018
            shape = capsule((x - dx, 0.105, z - dz), (x + dx, 0.112, z + dz), 0.050, 0.041)
            part.add([shape], lambda points: swatch_uv(len(points), SHELL), 0.004, 0.017)
    swatches = [(0.2, 0.15, 0.1), (0, 0, 0), (0.5, 0.4, 0.3), (0.5, 0.3, 0.3), (0.93, 0.88, 0.76)]
    write_glb(name, [part], paint_atlas(bounds, straw, swatches, 3))


if __name__ == "__main__":
    rabbit()
    deer()
    boar()
    nest("r8-v13-nid.glb", True)
    nest("r8-v14-nid-vide.glb", False)
