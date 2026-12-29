"""Prépare l’arbre d’hiver à se montrer nu, sans sa neige (python scripts/fix-winter-tree.py).

- le pied du tronc revient à l’origine, comme sur `r8-v1-arbre.glb` ;
- les brindilles que seule la neige reliait au tronc prennent la couleur de la neige :
  le jeu les efface avec elle, et rien ne flotte autour de l’arbre nu.

Relancer le script sur un modèle déjà préparé ne change rien.
"""

import io
import json
import struct

import numpy as np
from PIL import Image

PATH = 'public/models/r8-v12-arbre-hiver.glb'
TYPES = {5126: '<f4', 5123: '<u2', 5125: '<u4'}
WIDTHS = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3}
# La neige de la texture tire vers le bleu, le bois vers le rouge.
SNOW_BLUE = 0.02


def read_glb(path):
    data = open(path, 'rb').read()
    length = struct.unpack('<I', data[12:16])[0]
    return json.loads(data[20:20 + length]), data[28 + length:]


def view_bytes(gltf, blob, index):
    view = gltf['bufferViews'][index]
    start = view.get('byteOffset', 0)
    return blob[start:start + view['byteLength']]


def accessor(gltf, blob, index):
    entry = gltf['accessors'][index]
    width = WIDTHS[entry['type']]
    raw = view_bytes(gltf, blob, entry['bufferView'])
    return np.frombuffer(raw, TYPES[entry['componentType']], entry['count'] * width).reshape(-1, width).copy()


def snow_at(texture, uv):
    height, width = texture.shape[:2]
    rows = np.clip((uv[:, 1] % 1 * height).astype(int), 0, height - 1)
    columns = np.clip((uv[:, 0] % 1 * width).astype(int), 0, width - 1)
    linear = (texture[rows, columns] / 255) ** 2.2
    return linear[:, 2] - linear[:, 0]


def loose_twigs(positions, uvs, triangles, texture):
    """Triangles de bois qui ne rejoignent pas le tronc par du bois."""
    samples = [(1 / 3, 1 / 3, 1 / 3), (0.6, 0.2, 0.2), (0.2, 0.6, 0.2), (0.2, 0.2, 0.6)]
    votes = sum(
        snow_at(texture, sum(uvs[triangles[:, k]] * weight[k] for k in range(3))) > SNOW_BLUE for weight in samples
    )
    wood = votes < 2
    welded = np.unique(np.round(positions, 5), axis=0, return_inverse=True)[1].ravel()[triangles]
    parent = list(range(welded.max() + 1))

    def root(node):
        while parent[node] != node:
            parent[node] = parent[parent[node]]
            node = parent[node]
        return node

    for a, b, c in welded[wood]:
        parent[root(b)] = root(a)
        parent[root(c)] = root(a)
    roots = np.array([root(triangle[0]) for triangle in welded])
    names, sizes = np.unique(roots[wood], return_counts=True)
    return wood & (roots != names[np.argmax(sizes)])


def write_glb(path, gltf, chunks):
    blob = b''
    for view, chunk in zip(gltf['bufferViews'], chunks):
        blob += b'\0' * (-len(blob) % 4)
        view['byteOffset'] = len(blob)
        view['byteLength'] = len(chunk)
        blob += chunk
    blob += b'\0' * (-len(blob) % 4)
    gltf['buffers'][0]['byteLength'] = len(blob)
    header = json.dumps(gltf, separators=(',', ':')).encode()
    header += b' ' * (-len(header) % 4)
    with open(path, 'wb') as out:
        out.write(struct.pack('<III', 0x46546C67, 2, 28 + len(header) + len(blob)))
        out.write(struct.pack('<II', len(header), 0x4E4F534A) + header)
        out.write(struct.pack('<II', len(blob), 0x004E4942) + blob)


def main():
    gltf, blob = read_glb(PATH)
    primitive = gltf['meshes'][0]['primitives'][0]
    ids = primitive['attributes']
    positions, normals, uvs = (accessor(gltf, blob, ids[name]) for name in ('POSITION', 'NORMAL', 'TEXCOORD_0'))
    triangles = accessor(gltf, blob, primitive['indices']).reshape(-1, 3).astype(np.uint32)
    texture = np.asarray(Image.open(io.BytesIO(view_bytes(gltf, blob, gltf['images'][0]['bufferView']))).convert('RGB'))

    # Le nœud redresse le modèle : la hauteur est -z, la profondeur est y.
    height = -positions[:, 2]
    share = (height - height.min()) / np.ptp(height)
    trunk = positions[(share > 0.05) & (share < 0.25)]
    positions[:, :2] -= (trunk[:, :2].max(axis=0) + trunk[:, :2].min(axis=0)) / 2

    loose = loose_twigs(positions, uvs, triangles, texture)
    corners = triangles[loose].ravel()
    snowiest = uvs[np.argmax(snow_at(texture, uvs))]
    first = len(positions)
    positions = np.vstack([positions, positions[corners]])
    normals = np.vstack([normals, normals[corners]])
    uvs = np.vstack([uvs, np.tile(snowiest, (len(corners), 1))])
    triangles[loose] = np.arange(first, first + len(corners), dtype=np.uint32).reshape(-1, 3)

    chunks = [view_bytes(gltf, blob, index) for index in range(len(gltf['bufferViews']))]
    for index, values in (
        (ids['POSITION'], positions.astype('<f4')),
        (ids['NORMAL'], normals.astype('<f4')),
        (ids['TEXCOORD_0'], uvs.astype('<f4')),
        (primitive['indices'], triangles.reshape(-1, 1).astype('<u2')),
    ):
        entry = gltf['accessors'][index]
        chunks[entry['bufferView']] = values.tobytes()
        entry['count'] = len(values)
        if 'min' in entry:
            entry['min'] = values.min(axis=0).tolist()
            entry['max'] = values.max(axis=0).tolist()
    gltf['accessors'][primitive['indices']]['componentType'] = 5123
    write_glb(PATH, gltf, chunks)
    print(f'{int(loose.sum())} triangles de brindilles rattachés à la neige')


main()
