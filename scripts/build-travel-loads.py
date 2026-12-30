"""Pose les charges des voyageurs, modelées par l’auteur, sur le corps au repos, et trace leurs lanières.

La hotte va dans le dos de l’homme, le sac sur la hanche de la femme. Chaque lanière suit la surface des
habits de voyage : des rayons partent du milieu du buste et s’arrêtent sur le vêtement. Le tout suit un seul os,
`Spine` pour la hotte et `Spine01` pour le sac. Le bâton est posé debout, pied à l’origine.

Usage : python scripts/build-travel-loads.py <dossier des GLB de l’auteur>
"""
import importlib
import io
import sys
from pathlib import Path

import numpy as np
from PIL import Image

import outfitglb as outfits
from modelkit import TARGETS

author = importlib.import_module('prepare-author-models')
BASKET_BONE, BAG_BONE = 'Spine', 'Spine01'
CLEARANCE = 0.012
MOMENTS = 6
SHOULDER = 0.30  # plus loin du milieu, c’est le bras
STRAP_WIDTH, STRAP_THICKNESS = 0.045, 0.012
LEATHER = np.array([104, 62, 34])


def read(path):
    gltf, blob = outfits.read_glb(path)
    shape = gltf['meshes'][0]['primitives'][0]
    values = {name: outfits.accessor(gltf, blob, index) for name, index in shape['attributes'].items()}
    return values, outfits.accessor(gltf, blob, shape['indices']).reshape(-1, 3), author.color_image(gltf, blob)


def matrix(turn, shift=(0, 0, 0), scale=(1, 1, 1)):
    x, y, z, w = np.asarray(turn, float) / np.linalg.norm(turn)
    result = np.eye(4)
    result[:3, :3] = np.array([
        [1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)],
        [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)],
        [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)],
    ]) * np.asarray(scale, float)
    result[:3, 3] = shift
    return result


def walking(body, share):
    """La place de chaque os à un moment de la marche."""
    gltf, blob = outfits.read_glb(TARGETS[0] / f'{body}.glb')
    moved = {}
    for target, _, times, values in outfits.clip_of(gltf, blob, 'Walking')['curves']:
        moment = np.abs(times[:, 0] - times[-1, 0] * share).argmin()
        moved[target['node'], target['path']] = values[moment]
    places = {}

    def place(index, above):
        node = gltf['nodes'][index]
        pose = [moved.get((index, key), node.get(key, still)) for key, still in
                (('rotation', (0, 0, 0, 1)), ('translation', (0, 0, 0)), ('scale', (1, 1, 1)))]
        here = above @ matrix(*pose)
        places[node.get('name')] = here
        for child in node.get('children', []):
            place(child, here)

    for root in gltf['scenes'][gltf.get('scene', 0)]['nodes']:
        place(root, np.eye(4))
    return places


def clothes(name, body, carrier):
    """Les triangles des habits de voyage, sans les bras, à plusieurs moments de la marche, vus depuis l’os porteur.

    Au repos les bras sont écartés et les épaules hautes : une lanière mesurée là flotterait en marche.
    """
    gltf, blob = outfits.read_glb(TARGETS[0] / f'{name}.glb')
    shape = gltf['meshes'][0]['primitives'][0]
    points, joints, weights = (outfits.accessor(gltf, blob, shape['attributes'][key]) for key in ('POSITION', 'JOINTS_0', 'WEIGHTS_0'))
    skin = gltf['skins'][0]
    bones = [gltf['nodes'][joint]['name'] for joint in skin['joints']]
    binds = outfits.accessor(gltf, blob, skin['inverseBindMatrices']).reshape(-1, 4, 4).transpose(0, 2, 1)
    sleeve = np.array(['ForeArm' in bone or 'Hand' in bone for bone in bones])
    faces = outfits.accessor(gltf, blob, shape['indices']).reshape(-1, 3)
    faces = faces[((sleeve[joints] * weights).sum(1)[faces] < 0.5).all(1)]
    rest = np.linalg.inv(binds[bones.index(carrier)])
    whole = np.hstack([points, np.ones((len(points), 1))])
    moments = []
    for share in np.arange(MOMENTS) / MOMENTS:
        places = walking(body, share)
        back = rest @ np.linalg.inv(places[carrier])
        moves = np.stack([back @ places[bone] @ bind for bone, bind in zip(bones, binds)])
        posed = np.einsum('vk,vkij,vj->vi', weights, moves[joints], whole)[:, :3]
        triangles = posed[faces]
        moments.append(triangles[abs(triangles[:, :, 0]).max(1) < SHOULDER])
    return moments


def surface(moments, origin, direction):
    """La plus grande distance du vêtement pendant la marche."""
    return max(crossing(cloth, origin, direction) for cloth in moments)


def crossing(cloth, origin, direction):
    """La distance du dernier triangle traversé."""
    a, b, c = cloth[:, 0], cloth[:, 1] - cloth[:, 0], cloth[:, 2] - cloth[:, 0]
    p = np.cross(direction, c)
    det = (b * p).sum(1)
    safe = np.where(abs(det) < 1e-12, np.inf, det)
    s = origin - a
    u = (s * p).sum(1) / safe
    q = np.cross(s, b)
    v = (q @ direction) / safe
    t = (c * q).sum(1) / safe
    hits = t[(u >= 0) & (v >= 0) & (u + v <= 1) & (t > 0) & (abs(det) >= 1e-12)]
    return hits.max() if len(hits) else 0


def around(cloth, origin, across, up, start, end, steps):
    """Un arc posé sur le vêtement, d’un angle à l’autre, en degrés. Rend les points et leur dehors."""
    origin = np.array(origin, float)
    turns = np.radians(np.linspace(start, end, steps))
    outward = np.cos(turns)[:, None] * np.array(across, float) + np.sin(turns)[:, None] * np.array(up, float)
    reach = np.array([surface(cloth, origin, direction) for direction in outward])
    for blend in (np.max, np.mean):
        padded = np.pad(reach, 1, mode='edge')
        reach = blend([padded[k : k + steps] for k in range(3)], axis=0)
    return origin + outward * (reach + CLEARANCE)[:, None], outward


def strap(points, outward, texel):
    """Une lanière plate le long des points."""
    along = np.gradient(points, axis=0)
    side = np.cross(along, outward)
    side /= np.linalg.norm(side, axis=1, keepdims=True)
    out = np.cross(side, along)
    out /= np.linalg.norm(out, axis=1, keepdims=True)
    half, high = side * STRAP_WIDTH / 2, out * STRAP_THICKNESS
    corners = np.stack([points - half, points - half + high, points + half + high, points + half], axis=1)
    faces = []
    for k in range(len(points) - 1):
        for i in range(4):
            a, b = k * 4 + i, k * 4 + (i + 1) % 4
            faces += [(a, a + 4, b), (b, a + 4, b + 4)]
    flat = corners.reshape(-1, 3)
    first = np.array(faces[2])
    normal = np.cross(flat[first[1]] - flat[first[0]], flat[first[2]] - flat[first[0]])
    faces = np.array(faces) if normal @ out[0] > 0 else np.array(faces)[:, ::-1]
    return {'POSITION': flat, 'NORMAL': np.repeat(out, 4, axis=0), 'TEXCOORD_0': np.tile(texel, (len(flat), 1))}, faces


def leather_spot(values, faces, image):
    """Un endroit uni de la texture, couleur de cuir."""
    middles = values['TEXCOORD_0'][faces].mean(1) % 1
    picture = np.asarray(image.resize((128, 128), Image.BOX)).astype(int)
    spots = (middles * 127).astype(int)
    return middles[abs(picture[spots[:, 1], spots[:, 0]] - LEATHER).sum(1).argmin()]


def turned(points, axis, degrees):
    c, s = np.cos(np.radians(degrees)), np.sin(np.radians(degrees))
    matrix = {'x': [[1, 0, 0], [0, c, -s], [0, s, c]], 'y': [[c, 0, s], [0, 1, 0], [-s, 0, c]]}[axis]
    return points @ np.array(matrix).T


def sized(values, size):
    points = values['POSITION']
    low, high = points.min(0), points.max(0)
    middle = (low + high) / 2 * [1, 0, 1] + low * [0, 1, 0]
    return (points - middle) / (high - low) * size


def basket(folder):
    values, faces, image = read(folder / 'Hotte.glb')
    cloth = clothes('tenue-voyage-h-adulte', 'corps-h-adulte', BASKET_BONE)
    points = turned(sized(values, [0.42, 0.56, 0.34]), 'x', -7)
    back = min(-surface(cloth, np.array([x, y, 0.0]), np.array([0, 0, -1.0])) for x in (-0.08, 0, 0.08) for y in (1.0, 1.15, 1.3))
    rim = points[(points[:, 1] > 0.2) & (points[:, 1] < 0.45)][:, 2].max()
    points = points + [0, 0.88, back - rim + 0.01]
    values = values | {'POSITION': points}
    texel = leather_spot(values, faces, image)
    parts = [(values, faces)]
    for side in (-1, 1):
        over, out = around(cloth, [0.135 * side, 1.2, -0.02], [0, 0, 1], [0, 1, 0], 150, -8, 70)
        under, out_under = around(cloth, [0, 1.06, -0.02], [side, 0, 0], [0, 0, 1], 52, -58, 40)
        under[:, 1] = np.linspace(1.1, 0.98, len(under))
        path, normals = np.concatenate([over, under]), np.concatenate([out, out_under])
        parts.append(strap(*even(path, normals), texel))
    return parts, image


def bag(folder):
    values, faces, image = read(folder / 'Sac-de-voyage.glb')
    cloth = clothes('tenue-voyage-f-adulte', 'corps-f-adulte', BAG_BONE)
    turn = np.radians(25)
    outward = np.array([np.cos(turn), 0, np.sin(turn)])
    points = turned(sized(values, [0.27, 0.25, 0.2]), 'y', 90 - 25)
    reach = max(surface(cloth, np.array([0, y, 0.0]), outward) for y in (0.78, 0.85, 0.92))
    points = points + outward * (reach + 0.055) + [0, 0.7, 0]
    values = values | {'POSITION': points}
    texel = leather_spot(values, faces, image)
    shoulder = np.array([-0.12, 1.44, 0.0])
    hip = outward * (reach + 0.045) + [0, 0.925, 0]
    middle = (shoulder + hip * [0.4, 1, 0]) / 2
    up = shoulder - middle
    up /= np.linalg.norm(up)
    path, normals = around(cloth, middle, [0, 0, 1], up, -28, 214, 96)
    ends = [hip + turned(np.array([[0.11 * k, 0, 0]]), 'y', 65)[0] for k in (-1, 1)]
    # Le bout de devant va au bord avant du sac, celui de derrière à l’autre bord.
    front, rear = sorted(ends, key=lambda end: -end[2])
    path = np.vstack([front, path, rear])
    normals = np.vstack([outward, normals, outward])
    return [(values, faces), strap(*even(path, normals), texel)], image


def even(points, normals, step=0.035):
    """Des points à intervalles égaux, coins adoucis."""
    for _ in range(3):
        points = np.vstack([points[:1], (points[:-2] + points[1:-1] * 2 + points[2:]) / 4, points[-1:]])
    lengths = np.insert(np.linalg.norm(np.diff(points, axis=0), axis=1).cumsum(), 0, 0)
    marks = np.linspace(0, lengths[-1], max(2, round(lengths[-1] / step)))
    take = lambda data: np.stack([np.interp(marks, lengths, data[:, axis]) for axis in range(3)], axis=1)
    normals = take(normals)
    return take(points), normals / np.linalg.norm(normals, axis=1, keepdims=True)


def staff(folder):
    values, faces, image = read(folder / 'Baton-de-marche.glb')
    return [(values | {'POSITION': sized(values, [0.075, 1.5, 0.045])}, faces)], image


def save(name, parts, image, crease):
    smoothed = []
    for values, faces in parts:
        shape = {key: np.asarray(values[key], '<f4') for key in ('POSITION', 'NORMAL', 'TEXCOORD_0')}
        shape, order = author.smooth_creased(shape, faces.reshape(-1, 1), crease)
        smoothed.append((shape, order.reshape(-1, 3)))
    shape, order = author.join(smoothed)
    for folder, size in zip(TARGETS, (512, 2048)):
        pack = author.Packer()
        attributes = {key: pack.accessor(data, 5126, 'VEC2' if key == 'TEXCOORD_0' else 'VEC3', key == 'POSITION') for key, data in shape.items()}
        indices = pack.accessor(order, 5123, 'SCALAR')
        picture = image.copy()
        picture.thumbnail((size, size), Image.LANCZOS)
        webp = io.BytesIO()
        picture.save(webp, 'WEBP', quality=90, method=6)
        gltf = {
            'asset': {'version': '2.0', 'generator': 'scripts/build-travel-loads.py'},
            'extensionsUsed': ['EXT_texture_webp'], 'extensionsRequired': ['EXT_texture_webp'],
            'scene': 0, 'scenes': [{'nodes': [0]}], 'nodes': [{'name': name, 'mesh': 0}],
            'meshes': [{'name': name, 'primitives': [{'attributes': attributes, 'indices': indices, 'material': 0}]}],
            'materials': [{'name': 'Couleur', 'doubleSided': True, 'pbrMetallicRoughness': {'baseColorTexture': {'index': 0}, 'metallicFactor': 0}}],
            'textures': [{'extensions': {'EXT_texture_webp': {'source': 0}}}],
            'images': [{'mimeType': 'image/webp', 'bufferView': pack.view(webp.getvalue())}],
        }
        pack.blob += b'\0' * (-len(pack.blob) % 4)
        gltf |= {'accessors': pack.accessors, 'bufferViews': pack.views, 'buffers': [{'byteLength': len(pack.blob)}]}
        author.write_glb(folder / f'{name}.glb', gltf, pack.blob)
        print(f'{name} : {len(order) // 3} triangles, {(folder / f"{name}.glb").stat().st_size // 1024} Ko')


def main():
    folder = Path(sys.argv[1])
    save('r8-o12-hotte', *basket(folder), 60)
    save('r8-o13-baton', *staff(folder), 60)
    save('r8-o14-sac-voyage', *bag(folder), 60)


if __name__ == '__main__':
    main()
