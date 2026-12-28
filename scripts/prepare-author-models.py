"""Allège les modèles reçus de l’auteur (python scripts/prepare-author-models.py <dossier des GLB reçus>).

Chaque GLB reçu pèse 12 à 33 Mo, presque tout en cartes PNG. Le jeu ne lit que la couleur : les cartes de
relief et de rugosité partent, la couleur passe en WebP. Les clips, échantillonnés à 60 ou 30 images par
seconde, tombent à 30 ; les échelles d’os, toujours à 1, sont retirées.

Deux sorties : la source de référence (couleur 2048) et la copie du jeu (512 pour une bête, 1024 pour un
bâtiment). Un fichier absent du dossier est passé.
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
    'Puits-rustique-v3.glb': ('r8-s9-puits.glb', 1024),
}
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
    attributes = {name: copy(index, name == 'POSITION') for name, index in primitive['attributes'].items()}
    mesh = {'name': gltf['meshes'][0]['name'],
            'primitives': [{'attributes': attributes, 'indices': copy(primitive['indices']), 'material': 0}]}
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
        'nodes': gltf['nodes'],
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
