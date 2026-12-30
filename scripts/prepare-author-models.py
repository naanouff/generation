"""Allège les modèles reçus de l’auteur (python scripts/prepare-author-models.py <dossier des GLB reçus>).

Chaque GLB reçu pèse 12 à 33 Mo, presque tout en cartes PNG. Le jeu ne lit que la couleur : les cartes de
relief et de rugosité partent, la couleur passe en WebP. Les clips, échantillonnés à 60 ou 30 images par
seconde, tombent à 30 ; les échelles d’os, toujours à 1, sont retirées.

Deux sorties : la source de référence (couleur 2048) et la copie du jeu (512 pour une bête, 1024 pour un
bâtiment). Un fichier absent du dossier est passé.

Certaines bêtes arrivent en facettes, chaque triangle avec ses propres sommets : leurs normales sont
lissées et leurs sommets ressoudés. Le jeu veut une bête tournée vers +Z : celles qui regardent vers -X
reçoivent un quart de tour sur leur racine.

L’arrière-train de certaines bêtes arrive mal lié au squelette : le pis suit les pattes, une part des pattes
suit le bassin ou la queue, une pointe sort du jarret plié. `rebind_hindquarters` rend chaque zone à ses os.
"""

import io
import json
import struct
import sys
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SOURCES = ROOT / 'documentation' / 'mocup' / 'models'
RUNTIME = ROOT / 'public' / 'models'
RECEIVED = {
    'Lievre-anime.glb': ('animal-lievre.glb', 512),
    'Biche-anime.glb': ('animal-biche.glb', 512),
    'Sanglier-anime.glb': ('animal-sanglier.glb', 512),
    'Canard-anime-v2.glb': ('animal-canard.glb', 512),
    'Mouton-anime.glb': ('animal-mouton.glb', 512),
    'Loup-anime.glb': ('animal-loup.glb', 512),
    'Poisson-anime.glb': ('animal-poisson.glb', 512),
    'Poule-anime.glb': ('animal-poule.glb', 512),
    'Taureau-anime.glb': ('animal-aurochs.glb', 512),
    'Vache-anime.glb': ('animal-vache.glb', 512),
    'Chien-anime.glb': ('animal-chien.glb', 512),
    'Chat-anime.glb': ('animal-chat.glb', 512),
    'Cheval-anime.glb': ('animal-cheval.glb', 512),
    'Chevre-anime.glb': ('animal-chevre.glb', 512),
    'Puits-rustique-v3.glb': ('r8-s9-puits.glb', 1024),
}
FACETED = {'Mouton-anime.glb', 'Loup-anime.glb', 'Poisson-anime.glb', 'Poule-anime.glb', 'Taureau-anime.glb',
           'Vache-anime.glb', 'Chien-anime.glb', 'Chat-anime.glb', 'Cheval-anime.glb', 'Chevre-anime.glb'}
FACING_SIDE = {'Poisson-anime.glb', 'Poule-anime.glb'}
# Mesures prises sur le modèle : milieu du corps en x, demi-écart entre les pattes, zone arrière en z et en y,
# puis hauteurs entre lesquelles la patte se détache du bassin.
HINDQUARTERS = {
    'Vache-anime.glb': {'middle': -0.022, 'gap': 0.065, 'z': (-0.345, -0.16), 'top': -0.03, 'free': (-0.13, -0.05)},
    'Taureau-anime.glb': {'middle': -0.003, 'gap': 0.04, 'z': (-0.345, -0.18), 'top': -0.03, 'free': (-0.14, -0.05)},
    'Chevre-anime.glb': {'middle': 0.01, 'gap': 0.045, 'z': (-0.43, -0.17), 'top': -0.04, 'free': (-0.17, -0.07)},
    'Cheval-anime.glb': {'middle': 0, 'gap': 0.045, 'z': (-0.3, -0.12), 'top': 0, 'free': (-0.1, 0)},
    'Chat-anime.glb': {'middle': -0.035, 'gap': 0.05, 'z': (-0.335, -0.12), 'top': -0.1, 'free': (-0.24, -0.13)},
}
QUARTER_TURN = [0, 0.5 ** 0.5, 0, 0.5 ** 0.5]
WIDTHS = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}
TYPES = {5121: 'u1', 5123: '<u2', 5125: '<u4', 5126: '<f4'}
FRAME = 1 / 30


def read_glb(path):
    data = path.read_bytes()
    length = struct.unpack('<I', data[12:16])[0]
    return json.loads(data[20:20 + length]), data[28 + length:]


class Packer:
    """Réécrit les données l’une après l’autre, sans rien garder d’inutile."""

    def __init__(self):
        self.blob = b''
        self.views = []
        self.accessors = []

    def view(self, raw):
        self.blob += b'\0' * (-len(self.blob) % 4)
        self.views.append({'buffer': 0, 'byteOffset': len(self.blob), 'byteLength': len(raw)})
        self.blob += raw
        return len(self.views) - 1

    def accessor(self, values, component, kind, bounds=False):
        entry = {'bufferView': self.view(values.astype(TYPES[component]).tobytes()), 'componentType': component,
                 'count': len(values), 'type': kind}
        if bounds:
            entry['min'] = [float(v) for v in values.min(axis=0)]
            entry['max'] = [float(v) for v in values.max(axis=0)]
        self.accessors.append(entry)
        return len(self.accessors) - 1


def smooth(attributes, indices):
    """Normales moyennées par position, pondérées par l’angle, puis sommets identiques réunis."""
    positions = attributes['POSITION'].astype('f8')
    _, places = np.unique(positions.round(5), axis=0, return_inverse=True)
    places = places.reshape(-1)
    triangles = indices.reshape(-1, 3)
    corners = positions[triangles]
    faces = np.cross(corners[:, 1] - corners[:, 0], corners[:, 2] - corners[:, 0])
    faces /= np.maximum(np.linalg.norm(faces, axis=1, keepdims=True), 1e-12)
    sums = np.zeros((places.max() + 1, 3))
    for corner in range(3):
        a = corners[:, (corner + 1) % 3] - corners[:, corner]
        b = corners[:, (corner + 2) % 3] - corners[:, corner]
        lengths = np.maximum(np.linalg.norm(a, axis=1) * np.linalg.norm(b, axis=1), 1e-12)
        angles = np.arccos(np.clip((a * b).sum(axis=1) / lengths, -1, 1))
        np.add.at(sums, places[triangles[:, corner]], faces * angles[:, None])
    lengths = np.linalg.norm(sums, axis=1, keepdims=True)
    normals = np.where(lengths[places] > 1e-9, sums[places] / np.maximum(lengths[places], 1e-9), attributes['NORMAL'])
    attributes = {**attributes, 'NORMAL': normals.astype('<f4')}
    keys = np.hstack([places[:, None], attributes['TEXCOORD_0'].astype('f8').round(5)])
    _, kept, welded = np.unique(keys, axis=0, return_index=True, return_inverse=True)
    return {name: data[kept] for name, data in attributes.items()}, welded.reshape(-1)[indices]


def ramp(value, low, high):
    t = np.clip((value - low) / (high - low), 0, 1)
    return t * t * (3 - 2 * t)


def rebind_hindquarters(attributes, indices, bones, heights, zone):
    """Le pis et le ventre suivent le bassin, chaque patte arrière suit ses os, puis les raccords s’adoucissent."""
    positions = attributes['POSITION'].astype('f8')
    _, first, places = np.unique(positions.round(5), axis=0, return_index=True, return_inverse=True)
    places = places.reshape(-1)
    points = positions[first]
    weights = np.zeros((len(points), len(bones)))
    np.add.at(weights, (np.arange(len(points))[:, None], attributes['JOINTS_0'][first].astype(int)),
              attributes['WEIGHTS_0'][first])
    side = points[:, 0] - zone['middle']
    y = points[:, 1]
    rear = (points[:, 2] > zone['z'][0]) & (points[:, 2] < zone['z'][1]) & (y < zone['top'])
    pelvis = bones.index('Bassin')
    trunk = [i for i, name in enumerate(bones) if name in ('Bassin', 'Tronc')]
    tail = [i for i, name in enumerate(bones) if name.startswith('Queue')]

    weights[rear, pelvis] += weights[np.ix_(rear, tail)].sum(axis=1)
    weights[np.ix_(rear, tail)] = 0
    between = rear & (abs(side) <= zone['gap'])
    # Chaque patte va de la cuisse au pied. Côté -X : D, ou R sur la chèvre. Côté +X : G, ou L.
    right, left = ([i for i, name in enumerate(bones) if name.startswith('Arriere.') and name[-1] in suffixes]
                   for suffixes in ('DR', 'GL'))
    for chain, other, sign in ((right, left, -1), (left, right, 1)):
        weights[between, pelvis] += weights[np.ix_(between, chain)].sum(axis=1)
        weights[np.ix_(between, chain)] = 0
        leg = rear & (side * sign > zone['gap'])
        weights[np.ix_(leg, other)] = 0
        # Répartition le long de la patte, entre les articulations.
        thigh, knee, hock, hoof = (heights[i] for i in chain)
        soft = (knee - hock) * 0.6
        below_knee = ramp(-y, -knee - soft, -knee + soft)
        below_hock = ramp(-y, -hock - soft, -hock + soft)
        below_hoof = ramp(-y, -hoof - soft / 2, -hoof + soft / 2)
        along = np.stack([1 - below_knee, below_knee * (1 - below_hock),
                          below_knee * below_hock * (1 - below_hoof), below_knee * below_hock * below_hoof], axis=1)
        held = ramp(y, *zone['free'])
        body = weights[:, trunk].sum(axis=1) * held
        weights[np.ix_(leg, trunk)] *= held[leg, None]
        weights[np.ix_(leg, chain)] = along[leg] * (1 - body[leg, None])

    triangles = places[indices.reshape(-1, 3)]
    edges = np.concatenate([triangles[:, [0, 1]], triangles[:, [1, 2]], triangles[:, [2, 0]]])
    edges = np.unique(np.sort(edges, axis=1), axis=0)
    edges = np.concatenate([edges, edges[:, ::-1]])
    degree = np.maximum(np.bincount(edges[:, 0], minlength=len(points)), 1)
    for _ in range(4):
        around = np.zeros_like(weights)
        np.add.at(around, edges[:, 0], weights[edges[:, 1]])
        weights[rear] = (weights[rear] + around[rear] / degree[rear, None]) / 2

    kept = np.argsort(-weights, axis=1)[:, :4]
    values = np.take_along_axis(weights, kept, axis=1)
    values /= values.sum(axis=1, keepdims=True)
    joints = attributes['JOINTS_0'].copy()
    bound = attributes['WEIGHTS_0'].copy()
    moved = rear[places]
    joints[moved] = kept[places][moved]
    bound[moved] = values[places][moved]
    return {**attributes, 'JOINTS_0': joints, 'WEIGHTS_0': bound}


def lighten(path, size):
    gltf, blob = read_glb(path)
    pack = Packer()

    def values(index):
        entry = gltf['accessors'][index]
        view = gltf['bufferViews'][entry['bufferView']]
        width = WIDTHS[entry['type']]
        start = view.get('byteOffset', 0) + entry.get('byteOffset', 0)
        return np.frombuffer(blob, TYPES[entry['componentType']], entry['count'] * width, start).reshape(-1, width)

    def copy(index, bounds=False):
        entry = gltf['accessors'][index]
        return pack.accessor(values(index), entry['componentType'], entry['type'], bounds)

    primitive = gltf['meshes'][0]['primitives'][0]
    if path.name in FACETED:
        received = {name: values(index) for name, index in primitive['attributes'].items()}
        if path.name in HINDQUARTERS:
            skin = gltf['skins'][0]
            bones = [gltf['nodes'][joint]['name'] for joint in skin['joints']]
            binds = values(skin['inverseBindMatrices']).reshape(-1, 4, 4).transpose(0, 2, 1)
            heights = np.linalg.inv(binds)[:, 1, 3]
            received = rebind_hindquarters(received, values(primitive['indices']), bones, heights,
                                           HINDQUARTERS[path.name])
        smoothed, order = smooth(received, values(primitive['indices']))
        attributes = {name: pack.accessor(smoothed[name], gltf['accessors'][index]['componentType'],
                                          gltf['accessors'][index]['type'], name == 'POSITION')
                      for name, index in primitive['attributes'].items()}
        indices = pack.accessor(order, 5123, 'SCALAR')
    else:
        attributes = {name: copy(index, name == 'POSITION') for name, index in primitive['attributes'].items()}
        indices = copy(primitive['indices'])
    mesh = {'name': gltf['meshes'][0]['name'],
            'primitives': [{'attributes': attributes, 'indices': indices, 'material': 0}]}
    nodes = [dict(node) for node in gltf['nodes']]
    if path.name in FACING_SIDE:
        for root in gltf['scenes'][gltf.get('scene', 0)]['nodes']:
            assert 'rotation' not in nodes[root], f'{path.name} : racine déjà tournée'
            nodes[root]['rotation'] = QUARTER_TURN
    skins = [{'joints': skin['joints'], 'inverseBindMatrices': copy(skin['inverseBindMatrices'])}
             for skin in gltf.get('skins', [])]

    animations = []
    for clip in gltf.get('animations', []):
        samplers, channels = [], []
        for channel in clip['channels']:
            if channel['target']['path'] == 'scale':
                continue
            sampler = clip['samplers'][channel['sampler']]
            times, poses = values(sampler['input']), values(sampler['output'])
            kept = np.unique(np.append(np.arange(0, len(times), max(1, round(FRAME / (times[1, 0] - times[0, 0])))), len(times) - 1))
            times, poses = times[kept], poses[kept]
            if np.ptp(poses, axis=0).max() < 1e-5:
                times, poses = times[[0, -1]], poses[[0, -1]]
            samplers.append({'input': pack.accessor(times, 5126, 'SCALAR', True),
                             'output': pack.accessor(poses, 5126, gltf['accessors'][sampler['output']]['type']),
                             'interpolation': 'LINEAR'})
            channels.append({'sampler': len(samplers) - 1, 'target': channel['target']})
        animations.append({'name': clip['name'], 'samplers': samplers, 'channels': channels})

    color = gltf['materials'][0]['pbrMetallicRoughness']['baseColorTexture']['index']
    view = gltf['bufferViews'][gltf['images'][gltf['textures'][color]['source']]['bufferView']]
    start = view.get('byteOffset', 0)
    image = Image.open(io.BytesIO(blob[start:start + view['byteLength']])).convert('RGB')
    image.thumbnail((size, size), Image.LANCZOS)
    webp = io.BytesIO()
    image.save(webp, 'WEBP', quality=90, method=6)

    light = {
        'asset': {'version': '2.0', 'generator': 'scripts/prepare-author-models.py'},
        'extensionsUsed': ['EXT_texture_webp'],
        'extensionsRequired': ['EXT_texture_webp'],
        'scene': 0,
        'scenes': gltf['scenes'],
        'nodes': nodes,
        'meshes': [mesh],
        **({'skins': skins} if skins else {}),
        **({'animations': animations} if animations else {}),
        'materials': [{'name': 'Couleur', 'doubleSided': True,
                       'pbrMetallicRoughness': {'baseColorTexture': {'index': 0}, 'metallicFactor': 0}}],
        'textures': [{'extensions': {'EXT_texture_webp': {'source': 0}}}],
        'images': [{'mimeType': 'image/webp', 'bufferView': pack.view(webp.getvalue())}],
    }
    pack.blob += b'\0' * (-len(pack.blob) % 4)
    light |= {'accessors': pack.accessors, 'bufferViews': pack.views, 'buffers': [{'byteLength': len(pack.blob)}]}
    return light, pack.blob


def write_glb(path, gltf, blob):
    header = json.dumps(gltf, separators=(',', ':')).encode()
    header += b' ' * (-len(header) % 4)
    path.write_bytes(struct.pack('<III', 0x46546C67, 2, 28 + len(header) + len(blob))
                     + struct.pack('<II', len(header), 0x4E4F534A) + header
                     + struct.pack('<II', len(blob), 0x004E4942) + blob)


def main():
    folder = Path(sys.argv[1])
    for received, (name, runtime_size) in RECEIVED.items():
        if not (folder / received).exists():
            continue
        for target, size in ((SOURCES / name, 2048), (RUNTIME / name, runtime_size)):
            write_glb(target, *lighten(folder / received, size))
            print(f'{target.relative_to(ROOT)} : {target.stat().st_size // 1024} Ko')


if __name__ == '__main__':
    main()
