"""Allège les modèles reçus de l’auteur (python scripts/prepare-author-models.py <dossier des GLB reçus>).

Chaque GLB reçu pèse 12 à 33 Mo, presque tout en cartes PNG. Le jeu ne lit que la couleur : les cartes de
relief et de rugosité partent, la couleur passe en WebP. Les clips, échantillonnés à 60 ou 30 images par
seconde, tombent à 30 ; les échelles d’os, toujours à 1, sont retirées.

Deux sorties : la source de référence (couleur 2048) et la copie du jeu (512 pour une bête, 1024 pour un
bâtiment). Un fichier absent du dossier est passé. Un USDZ s’ouvre d’abord
dans Blender, puis s’exporte en GLB.

Certaines bêtes arrivent en facettes, chaque triangle avec ses propres sommets : leurs normales sont
lissées et leurs sommets ressoudés. Le jeu veut une bête tournée vers +Z : celles qui regardent vers -X
reçoivent un quart de tour sur leur racine.

Un ouvrage en facettes garde ses arêtes : seules les faces qui se plient de moins de `CREASED` degrés se lissent.

L’arrière-train de certaines bêtes arrive mal lié au squelette : le pis suit les pattes, une part des pattes
suit le bassin ou la queue, une pointe sort du jarret plié. `rebind_hindquarters` rend chaque zone à ses os.

Chaque outil est tourné et mis à l’échelle de la main : poing à l’origine, manche selon +Y, tranchant vers +Z.

Dix-sept modèles reçoivent une retouche : le dessus troué du polissoir est refermé, des
facettes brunes du jeune arbre reprennent la couleur des feuilles, la hache est redressée et son manche allongé,
le grattoir est redressé et mis à sa taille,
la canne est affinée et sa ligne descend jusqu’à la rivière, des cordes parasites quittent le cadre vide,
la jarre d’eau reçoit une corde pour la porter, la grappe de baies perd un bout de feuille détaché,
le nid ses éclats de brindilles, le puits du camp, livré sans fond, montre de l’eau,
l’aiguille est redressée, la nasse retrouve le pan de paroi qui lui manquait, la pousse perd ses racines étalées,
et ce qui s’étend au sol est aplati : la tunique d’homme et les trois peaux.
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
    # Reçu comme biche : c’est un faon, à côté de l’adulte.
    'Biche-anime.glb': ('animal-faon.glb', 512),
    'Biche-adulte-anime.glb': ('animal-biche.glb', 512),
    'Cane-anime.glb': ('animal-cane.glb', 512),
    'Chiot-anime.glb': ('animal-chiot.glb', 512),
    'Truite-anime.glb': ('animal-truite.glb', 512),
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
    # Sans taille de jeu : gardé pour une ère plus tardive, à cause de sa manivelle.
    'Puits-rustique-v3.glb': ('r8-s9-puits.glb', None),
    'Puits-de-camp.glb': ('r8-s34-puits-camp.glb', 1024),
    # Le nid plein s’en déduit : `build-nest-models.py` y pose les œufs.
    'Nid-vide.glb': ('r8-v14-nid-vide.glb', 512),
    'Grenier-sur-poteaux.glb': ('r8-s13-grenier.glb', 1024),
    'Sac-de-graines.glb': ('r8-s14-sac-graines.glb', 512),
    'Jarre-de-graines.glb': ('r8-s15-jarre-graines.glb', 512),
    'Atelier-de-couture-v2.glb': ('r8-s12-atelier-couture.glb', 1024),
    'Poste-de-peche-v2.glb': ('r8-s16-poste-peche.glb', 1024),
    'Tas-de-peaux-v2.glb': ('r8-s17-tas-peaux.glb', 512),
    'Tas-d-os-v2.glb': ('r8-s18-tas-os.glb', 512),
    'Souche-v2.glb': ('r8-v15-souche.glb', 512),
    'Grande-hutte.glb': ('r8-h4-grande-hutte.glb', 1024),
    'Jeune-arbre.glb': ('r8-v16-jeune-arbre.glb', 512),
    'Polissoir.glb': ('r8-s19-polissoir.glb', 512),
    'Hache-en-pierre-polie.glb': ('r8-o2-hache-polie.glb', 512),
    'Tombe-isolee.glb': ('r8-s20-tombe.glb', 512),
    'Couche-pour-chien.glb': ('r8-s21-couche-chien.glb', 512),
    'Grattoir-en-pierre.glb': ('r8-o3-grattoir.glb', 512),
    'Canne-a-peche.glb': ('r8-o4-canne-peche.glb', 512),
    # Sans taille de jeu : ces pièces passent dans l’image commune des réserves, `build-stock-models.py`.
    'Buche.glb': ('r8-s23-buche.glb', None),
    'Pierre-taillee.glb': ('r8-s24-pierre-taillee.glb', None),
    'Bois-de-chauffage-v2.glb': ('r8-s25-bois-chauffage.glb', None),
    'Poutre-brute.glb': ('r8-s26-poutre.glb', None),
    'Planche-brute-v2.glb': ('r8-s27-planche.glb', None),
    'Grappe-de-baies-v2.glb': ('r8-s28-baies.glb', None),
    'Morceau-de-viande.glb': ('r8-s29-viande.glb', None),
    'Viande-sechee-v2.glb': ('r8-s30-viande-sechee.glb', None),
    'Peau-brute-v2.glb': ('r8-s31-peau-brute.glb', None),
    'Peau-grattee.glb': ('r8-s32-peau-grattee.glb', None),
    'Tenue-pliee.glb': ('r8-s33-tenue-pliee.glb', None),
    'Hache-en-pierre-taillee.glb': ('r8-o5-hache-pierre.glb', 512),
    'Pic.glb': ('r8-o6-pic.glb', 512),
    'Maillet-en-bois.glb': ('r8-o7-maillet.glb', 512),
    'Arc-en-bois.glb': ('r8-o8-arc.glb', 512),
    'Panier-en-osier.glb': ('r8-o9-panier.glb', 512),
    'Jarre-a-eau.glb': ('r8-o10-jarre-eau.glb', 512),
    'Aiguille-en-os.glb': ('r8-o11-aiguille-os.glb', 512),
    'Nasse-en-osier.glb': ('r8-s35-nasse.glb', 512),
    'Bobine-de-fil.glb': ('r8-s36-bobine.glb', 512),
    'Pousse.glb': ('r8-v17-pousse.glb', 512),
    'Cadre-de-sechage-des-peaux.glb': ('r8-s11-cadre-peaux.glb', 1024),
    'Cadre-de-sechage-vide.glb': ('r8-s22-cadre-peaux-vide.glb', 1024),
    # L’intro, vue de près.
    'Panier-a-tisons.glb': ('r8-o15-panier-tison.glb', 1024),
    'Fagot.glb': ('r8-o16-fagot.glb', 1024),
    'Tunique-sol-femme.glb': ('r8-o17-tunique-sol-femme.glb', 1024),
    'Tunique-sol-homme.glb': ('r8-o18-tunique-sol-homme.glb', 1024),
    'Peau-brune-etalee.glb': ('r8-o19-peau-aurochs.glb', 1024),
    'Peau-fauve-cousue.glb': ('r8-o20-peau-cerf.glb', 1024),
    'Peau-creme-etalee.glb': ('r8-o21-peau-mouton.glb', 1024),
    'Hutte-effondree.glb': ('r8-h5-hutte-effondree.glb', 1024),
    'Interieur-de-hutte.glb': ('r8-h6-interieur-hutte.glb', 1024),
    'Falaise.glb': ('r8-r3-falaise.glb', 1024),
}
FACETED = {'Mouton-anime.glb', 'Loup-anime.glb', 'Poisson-anime.glb', 'Poule-anime.glb', 'Taureau-anime.glb',
           'Vache-anime.glb', 'Chien-anime.glb', 'Chat-anime.glb', 'Cheval-anime.glb', 'Chevre-anime.glb',
           'Biche-adulte-anime.glb', 'Cane-anime.glb', 'Chiot-anime.glb'}
CREASED = {'Grenier-sur-poteaux.glb': 50, 'Sac-de-graines.glb': 75, 'Jarre-de-graines.glb': 50,
           'Atelier-de-couture-v2.glb': 50, 'Poste-de-peche-v2.glb': 50, 'Tas-de-peaux-v2.glb': 60,
           'Tas-d-os-v2.glb': 60, 'Souche-v2.glb': 45, 'Grande-hutte.glb': 50, 'Jeune-arbre.glb': 60,
           'Polissoir.glb': 45, 'Hache-en-pierre-polie.glb': 40,
           'Tombe-isolee.glb': 50, 'Couche-pour-chien.glb': 60, 'Grattoir-en-pierre.glb': 40,
           'Hache-en-pierre-taillee.glb': 35, 'Pic.glb': 50, 'Maillet-en-bois.glb': 45, 'Arc-en-bois.glb': 60,
           'Grappe-de-baies-v2.glb': 60, 'Morceau-de-viande.glb': 60, 'Viande-sechee-v2.glb': 50,
           'Peau-brute-v2.glb': 60, 'Peau-grattee.glb': 60, 'Tenue-pliee.glb': 60, 'Nid-vide.glb': 60,
           'Puits-de-camp.glb': 50, 'Buche.glb': 50, 'Pierre-taillee.glb': 35, 'Bois-de-chauffage-v2.glb': 50, 'Poutre-brute.glb': 40,
           'Planche-brute-v2.glb': 40, 'Panier-en-osier.glb': 60, 'Jarre-a-eau.glb': 45,
           'Canne-a-peche.glb': 60, 'Cadre-de-sechage-des-peaux.glb': 50, 'Cadre-de-sechage-vide.glb': 50,
           'Aiguille-en-os.glb': 50, 'Nasse-en-osier.glb': 60, 'Bobine-de-fil.glb': 60, 'Pousse.glb': 60,
           'Panier-a-tisons.glb': 60, 'Fagot.glb': 50, 'Tunique-sol-femme.glb': 60, 'Tunique-sol-homme.glb': 60,
           'Peau-brune-etalee.glb': 60, 'Peau-fauve-cousue.glb': 60, 'Peau-creme-etalee.glb': 60,
           'Hutte-effondree.glb': 60, 'Interieur-de-hutte.glb': 50, 'Falaise.glb': 40}
FACING_SIDE = {'Poisson-anime.glb', 'Poule-anime.glb', 'Biche-adulte-anime.glb', 'Truite-anime.glb'}
# Mesures prises sur le modèle : milieu du corps en x, demi-écart entre les pattes, zone arrière en z et en y,
# puis hauteurs entre lesquelles la patte se détache du bassin.
HINDQUARTERS = {
    'Vache-anime.glb': {'middle': -0.022, 'gap': 0.065, 'z': (-0.345, -0.16), 'top': -0.03, 'free': (-0.13, -0.05)},
    'Taureau-anime.glb': {'middle': -0.003, 'gap': 0.04, 'z': (-0.345, -0.18), 'top': -0.03, 'free': (-0.14, -0.05)},
    'Chevre-anime.glb': {'middle': 0.01, 'gap': 0.045, 'z': (-0.43, -0.17), 'top': -0.04, 'free': (-0.17, -0.07)},
    'Cheval-anime.glb': {'middle': 0, 'gap': 0.045, 'z': (-0.3, -0.12), 'top': 0, 'free': (-0.1, 0)},
    'Chat-anime.glb': {'middle': -0.035, 'gap': 0.05, 'z': (-0.335, -0.12), 'top': -0.1, 'free': (-0.24, -0.13)},
}
# Outil : hauteurs du bas et du haut depuis la main, en mètres. `side` : le tranchant ou l’anse passe de l’axe X à l’axe Z.
HELD = {
    'Hache-en-pierre-taillee.glb': {'y': (-0.40, 0.36), 'side': True},
    'Pic.glb': {'y': (-0.60, 0.35), 'side': True},
    'Maillet-en-bois.glb': {'y': (-0.36, 0.35), 'side': False},
    'Arc-en-bois.glb': {'y': (-0.60, 0.60), 'side': False},
    'Panier-en-osier.glb': {'y': (-0.38, 0.012), 'side': True},
    'Jarre-a-eau.glb': {'y': (-0.43, -0.09), 'side': True},
}
# Angle de la canne au repos, en radians : la ligne tombe droit. Le même que `ROD_LIFT_DEGREES` de `fishClip.ts`.
ROD_LIFT = np.radians(32)
# Ce qui se pose à plat arrive trop épais : la part de sa hauteur que chacun garde.
# La tunique d’homme prend l’épaisseur de celle d’Awa ; une peau ne dépasse pas une main.
LAID = {'Tunique-sol-homme.glb': 0.42, 'Peau-brune-etalee.glb': 0.45, 'Peau-fauve-cousue.glb': 0.65,
        'Peau-creme-etalee.glb': 0.6}
WELL_WATER = (44, 74, 88)
QUARTER_TURN = [0, 0.5 ** 0.5, 0, 0.5 ** 0.5]
WIDTHS = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}
TYPES = {5121: 'u1', 5123: '<u2', 5125: '<u4', 5126: '<f4'}
FRAME = 1 / 30


def read_glb(path):
    data = path.read_bytes()
    length = struct.unpack('<I', data[12:16])[0]
    return json.loads(data[20:20 + length]), data[28 + length:]


def color_image(gltf, blob):
    color = gltf['materials'][0]['pbrMetallicRoughness']['baseColorTexture']['index']
    view = gltf['bufferViews'][gltf['images'][gltf['textures'][color]['source']]['bufferView']]
    start = view.get('byteOffset', 0)
    return Image.open(io.BytesIO(blob[start:start + view['byteLength']])).convert('RGB')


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


def smooth_creased(attributes, indices, degrees):
    """Comme `smooth`, mais une arête plus vive que `degrees` reste nette."""
    positions = attributes['POSITION'].astype('f8')
    _, places = np.unique(positions.round(5), axis=0, return_inverse=True)
    order = indices.reshape(-1)
    corners = positions[order].reshape(-1, 3, 3)
    faces = np.cross(corners[:, 1] - corners[:, 0], corners[:, 2] - corners[:, 0])
    areas = np.linalg.norm(faces, axis=1, keepdims=True)
    units = faces / np.maximum(areas, 1e-12)
    owners = np.arange(len(order)) // 3
    around = [[] for _ in range(places.max() + 1)]
    corner_places = places.reshape(-1)[order]
    for face, place in zip(owners, corner_places):
        around[place].append(face)
    limit = np.cos(np.radians(degrees))
    normals = attributes['NORMAL'][order].astype('f8')
    for corner, (face, place) in enumerate(zip(owners, corner_places)):
        near = np.array(around[place])
        total = faces[near[units[near] @ units[face] >= limit]].sum(axis=0)
        length = np.linalg.norm(total)
        if length > 1e-12:
            normals[corner] = total / length
    split = {name: data[order] for name, data in attributes.items()} | {'NORMAL': normals.astype('<f4')}
    keys = np.hstack([corner_places[:, None], split['TEXCOORD_0'].astype('f8').round(5), normals.round(3)])
    _, kept, welded = np.unique(keys, axis=0, return_index=True, return_inverse=True)
    return {name: data[kept] for name, data in split.items()}, welded.reshape(-1)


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


def close_polisher(attributes, indices):
    """Referme le dessus : la pièce reprend le dessin de la rainure entière, plus bas sur la pierre."""
    rim = np.array([(-0.378, 0.088, -0.011), (0.376, 0.086, -0.075), (0.389, 0.086, -0.110), (0.402, 0.086, -0.147),
                    (-0.392, 0.082, -0.190), (-0.399, 0.084, -0.148), (-0.395, 0.085, -0.116), (-0.385, 0.086, -0.086)])
    to_texture = np.array([[0.20344659, -0.39037079], [0.57750156, 0.08415825], [0.36325557, 0.45725767]])
    next_groove = 0.244
    texture = np.column_stack([rim[:, 0], rim[:, 2] + next_groove, np.ones(len(rim))]) @ to_texture
    start = len(attributes['POSITION'])
    # Un millimètre plus bas que le bord, pour ne pas scintiller avec la bande qui traverse le trou.
    patch = {'POSITION': rim - [0, 0.001, 0], 'NORMAL': np.tile([0.0, 1.0, 0.0], (len(rim), 1)), 'TEXCOORD_0': texture}
    fan = [(start, start + i, start + i + 1) for i in range(1, len(rim) - 1)]
    merged = {name: np.vstack([data, patch[name]]).astype('<f4') for name, data in attributes.items()}
    return merged, np.concatenate([indices.reshape(-1), np.ravel(fan)]).reshape(-1, 1)


def green_crown(attributes, indices, color):
    """Dans le feuillage, une facette couleur de bois prend la couleur de la feuille la plus proche."""
    crown = 0.2
    triangles = indices.reshape(-1, 3)
    centers = attributes['POSITION'][triangles].mean(axis=1)
    texture = attributes['TEXCOORD_0'].copy()
    spots = (texture[triangles].mean(axis=1) % 1 * (np.array(color.size) - 1)).astype(int)
    tints = np.asarray(color).astype(int)[spots[:, 1], spots[:, 0]]
    brown = tints[:, 0] > tints[:, 1] + 5
    leaves = np.flatnonzero(~brown & (centers[:, 1] > crown))
    for face in np.flatnonzero(brown & (centers[:, 1] > crown)):
        nearest = leaves[np.argmin(np.linalg.norm(centers[leaves] - centers[face], axis=1))]
        texture[triangles[face]] = texture[triangles[nearest]]
    return {**attributes, 'TEXCOORD_0': texture}, indices


def straighten_axe(attributes, indices):
    """Manche selon +Y, tranchant vers +Z, poing à l’origine, comme tous les outils tenus."""
    handle = np.array([-0.6146, 0.7889, 0.0])
    edge = np.array([-0.7889, -0.6146, 0.0])
    turn = np.stack([[0.0, 0.0, 1.0], handle, edge])
    size, binding, top, bottom = 0.5, -0.055, 0.36, -0.40
    points = attributes['POSITION'].astype('f8') @ turn.T
    along = points[:, 1]
    low, high = along.min(), along.max()
    joint = top - (high - binding) * size
    points[:, 1] = np.where(along >= binding, joint + (along - binding) * size,
                            joint + (along - binding) * (joint - bottom) / (binding - low))
    points[:, [0, 2]] *= size
    held = points[abs(points[:, 1]) < 0.08]
    points[:, [0, 2]] -= (held.min(axis=0) + held.max(axis=0))[[0, 2]] / 2
    return {**attributes, 'POSITION': points.astype('<f4'),
            'NORMAL': (attributes['NORMAL'] @ turn.T).astype('<f4')}, indices


def straighten_scraper(attributes, indices):
    """Vingt-huit centimètres, pierre vers +Y, poing au milieu du manche."""
    handle = np.array([-0.8489, -0.5286, 0.0])
    side = np.array([-0.5286, 0.8489, 0.0])
    turn = np.stack([[0.0, 0.0, -1.0], handle, side])
    size, grip = 0.27, -0.3
    points = (attributes['POSITION'].astype('f8') @ turn.T - [0, grip, 0]) * size
    return {**attributes, 'POSITION': points.astype('<f4'),
            'NORMAL': (attributes['NORMAL'] @ turn.T).astype('<f4')}, indices


def hold(attributes, indices, y, side):
    """Un outil debout, posé dans la main : mis à sa hauteur, son manche ou son anse centré sur le poing."""
    turn = np.array([[0.0, 0.0, 1.0], [0.0, 1.0, 0.0], [-1.0, 0.0, 0.0]]) if side else np.eye(3)
    points = attributes['POSITION'].astype('f8') @ turn.T
    low, high = points[:, 1].min(), points[:, 1].max()
    points = (points - [0, high, 0]) * (y[1] - y[0]) / (high - low) + [0, y[1], 0]
    fist = points[np.unique(pieces(attributes, indices)[0])]
    fist = fist[abs(fist[:, 1]) < 0.1]
    if len(fist):
        points[:, [0, 2]] -= (fist.min(axis=0) + fist.max(axis=0))[[0, 2]] / 2
    return {**attributes, 'POSITION': points.astype('<f4'),
            'NORMAL': (attributes['NORMAL'] @ turn.T).astype('<f4')}, indices


def drop_stray_ropes(attributes, indices):
    """Trois rubans traversent le vide du cadre d’un poteau à l’autre : aucune corde n’y est tendue."""
    triangles = indices.reshape(-1, 3)
    corners = attributes['POSITION'][triangles]
    longest = np.linalg.norm(corners - np.roll(corners, 1, axis=1), axis=2).max(axis=1)
    stray = (longest > 0.55) & (abs(corners.mean(axis=1)[:, 1]) < 0.2)
    return attributes, triangles[~stray].reshape(-1, 1)


def pieces(attributes, indices):
    """Les morceaux d’un seul tenant, du plus gros au plus petit : une liste de triangles pour chacun."""
    _, places = np.unique(attributes['POSITION'].round(5), axis=0, return_inverse=True)
    triangles = indices.reshape(-1, 3)
    welded = places.reshape(-1)[triangles]
    owner = np.arange(welded.max() + 1)
    while True:
        lowest = owner[welded].min(axis=1)
        nexts = owner.copy()
        np.minimum.at(nexts, welded.reshape(-1), np.repeat(lowest, 3))
        if (nexts == owner).all():
            break
        owner = nexts
    names, sizes = np.unique(owner[welded[:, 0]], return_counts=True)
    return [triangles[owner[welded[:, 0]] == name] for name in names[np.argsort(-sizes)]]


def tube(rings, axis, texture, sides=6):
    """Une tige fine : des anneaux `(centre, rayon)` le long de `axis`, peints avec un seul triangle de la texture."""
    across = np.array([1.0, 0.0, 0.0])
    other = np.cross(axis, across)
    turns = np.arange(sides) / sides * 2 * np.pi
    around = np.outer(np.cos(turns), across) + np.outer(np.sin(turns), other)
    points = np.concatenate([center + around * radius for center, radius in rings])
    faces = [face for start in range(0, (len(rings) - 1) * sides, sides) for i in range(sides)
             for a, b in [(start + i, start + (i + 1) % sides)] for face in ((a, b, a + sides), (b, b + sides, a + sides))]
    return {'POSITION': points, 'NORMAL': np.tile(around, (len(rings), 1)),
            'TEXCOORD_0': texture[np.arange(len(points)) % 3]}, np.array(faces)


def join(parts):
    """Réunit des morceaux `(attributs, triangles)` en une seule pièce, sans leurs sommets inutiles."""
    merged, order, count = {name: [] for name in ('POSITION', 'NORMAL', 'TEXCOORD_0')}, [], 0
    for shape, faces in parts:
        used, renamed = np.unique(faces, return_inverse=True)
        for name in merged:
            merged[name].append(shape[name][used])
        order.append(renamed.reshape(-1) + count)
        count += len(used)
    return {name: np.vstack(data).astype('<f4') for name, data in merged.items()}, np.concatenate(order).reshape(-1, 1)


def add_carrying_cord(attributes, indices, color):
    """Une corde va de chaque anse à la main, peinte comme celle du col."""
    neck_rope = pieces(attributes, indices)[1]
    texture = attributes['TEXCOORD_0'][neck_rope]
    spots = (texture.mean(axis=1) % 1 * (np.array(color.size) - 1)).astype(int)
    light = np.asarray(color).astype(int)[spots[:, 1], spots[:, 0]].sum(axis=1)
    texture = np.repeat(texture[light.argmax()].mean(axis=0)[None], 3, axis=0)
    cords = []
    for side in (-1, 1):
        ear = np.array([0.0, -0.165, 0.094 * side])
        axis = -ear / np.linalg.norm(ear)
        cords.append(tube([(ear, 0.007), (axis * 0.012, 0.007)], axis, texture))
    return join([(attributes, indices.reshape(-1, 3)), *cords])


def lengthen_rod(attributes, indices):
    """La branche de l’auteur, affinée à 2,20 m ; sa ligne tombe jusqu’à l’eau, son hameçon dessous."""
    pole, hook, rope = pieces(attributes, indices)[:3]
    along = np.array([0.76, 0.65, 0.0]) / np.hypot(0.76, 0.65)
    side = np.array([along[1], -along[0], 0.0])
    turn = np.stack([[0.0, 0.0, -1.0], along, side])
    butt, tip, thinness = -0.2, 2.0, 0.36
    points = attributes['POSITION'].astype('f8') @ turn.T
    held = points[np.unique(pole)]
    low, high = held[:, 1].min(), held[:, 1].max()
    points[:, 1] = butt + (points[:, 1] - low) * (tip - butt) / (high - low)
    points[:, [0, 2]] *= thinness
    fist = points[np.unique(pole)]
    fist = fist[abs(fist[:, 1]) < 0.15]
    points[:, [0, 2]] -= (fist.min(axis=0) + fist.max(axis=0))[[0, 2]] / 2
    ends = points[np.unique(pole)]
    knot = ends[ends[:, 1] > tip - 0.12].mean(axis=0)

    down = np.array([0.0, -np.sin(ROD_LIFT), np.cos(ROD_LIFT)])
    drop = 2.72  # jusqu’à la rivière, depuis une berge 0,43 m plus haut
    river = knot + down * drop
    hook_size = 0.45
    shape = attributes['POSITION'][np.unique(hook)].astype('f8')
    eye = np.array([shape[shape[:, 1] > shape[:, 1].max() - 0.03][:, 0].mean(), shape[:, 1].max(), shape[:, 2].mean()])
    hang = np.stack([np.cross(-down, [1.0, 0.0, 0.0]), -down, [1.0, 0.0, 0.0]], axis=1)
    hooked = river + (attributes['POSITION'].astype('f8') - eye) * hook_size @ hang.T

    painted = lambda faces: attributes['TEXCOORD_0'][faces[len(faces) // 2]]
    line = tube([(knot, 0.0045), (river, 0.0045)], down, painted(rope), 4)
    float_at = river - down * 0.06
    bobber = tube([(float_at + down * step, radius) for step, radius in
                   ((-0.08, 0.004), (-0.055, 0.015), (0.0, 0.02), (0.04, 0.014), (0.06, 0.004))], down, painted(pole))
    normals = attributes['NORMAL'].astype('f8')
    parts = [
        ({'POSITION': points, 'NORMAL': normals @ turn.T, 'TEXCOORD_0': attributes['TEXCOORD_0']}, pole),
        ({'POSITION': hooked, 'NORMAL': normals @ hang.T, 'TEXCOORD_0': attributes['TEXCOORD_0']}, hook),
        line, bobber,
    ]
    return join(parts)


def fill_well(received, faces):
    """Une nappe d’eau entre les rondins, peinte dans le coin de texture que rien n’emploie."""
    corners = np.array([(-0.23, -0.33, -0.25), (-0.23, -0.33, 0.25), (0.23, -0.33, 0.25), (0.23, -0.33, -0.25)])
    water = {'POSITION': corners, 'NORMAL': np.tile([0.0, 1.0, 0.0], (4, 1)), 'TEXCOORD_0': np.full((4, 2), 1 / 128)}
    start = len(received['POSITION'])
    merged = {name: np.vstack([data, water[name]]).astype('<f4') for name, data in received.items()}
    sheet = start + np.array([0, 1, 2, 0, 2, 3])
    return merged, np.concatenate([faces.reshape(-1), sheet]).reshape(-1, 1)


def drop_torn_leaf(received, faces, image):
    """La feuille de gauche arrive déchirée : sa pointe, sans rien qui la tienne, s’en va."""
    triangles = faces.reshape(-1, 3)
    middles = received['POSITION'][triangles].mean(axis=1)
    places = received['TEXCOORD_0'][triangles].mean(axis=1) % 1 * (np.array(image.size) - 1)
    colors = np.asarray(image).astype(int)[places[:, 1].astype(int), places[:, 0].astype(int)]
    torn = (colors[:, 1] > colors[:, 0]) & (middles[:, 0] < -0.3)
    assert 2 <= torn.sum() <= 6, f'{torn.sum()} faces de feuille à retirer'
    return triangles[~torn].reshape(-1)


def drop_crumbs(received, faces, least=5):
    """Retire les éclats de moins de `least` triangles, détachés du nid."""
    triangles = faces.reshape(-1, 3)
    _, places = np.unique(received['POSITION'].round(4), axis=0, return_inverse=True)
    corners = places.reshape(-1)[triangles]
    group = np.arange(corners.max() + 1)
    while True:
        before, lowest = group.copy(), group[corners].min(axis=1)
        for corner in range(3):
            np.minimum.at(group, corners[:, corner], lowest)
        if np.array_equal(before, group):
            break
    owner = group[corners[:, 0]]
    return triangles[np.bincount(owner)[owner] >= least].reshape(-1)


def straighten_needle(attributes, indices):
    """Seize centimètres, pointe vers +Y, tenue près du chas."""
    points = attributes['POSITION'].astype('f8')
    tip = points[points[:, 1].argmin()]
    eye = points[points[:, 1] > 0.45].mean(axis=0)
    along = (tip - eye) * [1, 1, 0] / np.linalg.norm((tip - eye)[:2])
    side = np.array([along[1], -along[0], 0.0])
    turn = np.stack([side, along, [0.0, 0.0, -1.0]])
    points = points @ turn.T
    low, high = points[:, 1].min(), points[:, 1].max()
    size = 0.16 / (high - low)
    middle = (points.min(axis=0) + points.max(axis=0)) / 2
    points = (points - [middle[0], low, middle[2]]) * size - [0, 0.045, 0]
    return {**attributes, 'POSITION': points.astype('<f4'),
            'NORMAL': (attributes['NORMAL'] @ turn.T).astype('<f4')}, indices


def close_trap(attributes, indices):
    """La paroi arrive trouée sur un flanc : elle y reprend les pans de l’autre, en miroir."""
    triangles = indices.reshape(-1, 3)
    corners = attributes['POSITION'][triangles].astype('f8')
    depth = corners[:, :, 2]
    panels = (np.ptp(depth, axis=1) > 0.2) & (depth.min(axis=1) < -0.19) & (depth.max(axis=1) < 0.06)
    # Deux pans déchirés s’arrêtent en chemin, au bord du trou.
    torn = panels & ((depth > -0.15) & (depth < 0)).any(axis=1)
    turn = np.degrees(np.arctan2(corners[:, :, 1] + 0.03, corners[:, :, 0]))
    edge = (abs(turn - 55) < 3).sum(axis=1) == 2
    whole = panels & ((abs(turn).max(axis=1) < 57) | (edge & (abs(turn.max(axis=1) - 72) < 3)))
    assert (torn.sum(), whole.sum()) == (2, 17), f'{torn.sum()} pans déchirés, {whole.sum()} à copier'
    mirror = np.array([-1, 1, 1])
    twins = {**attributes, 'POSITION': attributes['POSITION'] * mirror, 'NORMAL': attributes['NORMAL'] * mirror}
    return join([(attributes, triangles[~torn]), (twins, triangles[whole][:, ::-1])])


def close_back(attributes, indices, middle=(0.0, 0.25, -0.182)):
    """La falaise arrive ouverte derrière : le soleil la traverserait. Un éventail ferme son bord."""
    triangles = indices.reshape(-1, 3)
    _, spots = np.unique(attributes['POSITION'].round(4), axis=0, return_inverse=True)
    corners = [(triangle[k], triangle[(k + 1) % 3]) for triangle in triangles for k in range(3)]
    spots = spots.reshape(-1)
    held = {(spots[a], spots[b]) for a, b in corners}
    rim = [(b, a) for a, b in corners if spots[a] != spots[b] and (spots[b], spots[a]) not in held]
    points = np.array([(attributes['POSITION'][a], attributes['POSITION'][b], middle) for a, b in rim])
    normals = np.cross(points[:, 1] - points[:, 0], points[:, 2] - points[:, 0])
    normals /= np.maximum(np.linalg.norm(normals, axis=1, keepdims=True), 1e-9)
    # Une seule teinte, prise sur le plus grand pan de roche : ce dos ne se filme pas de près.
    sides = attributes['POSITION'][triangles]
    widest = np.linalg.norm(np.cross(sides[:, 1] - sides[:, 0], sides[:, 2] - sides[:, 0]), axis=1).argmax()
    back = {'POSITION': points.reshape(-1, 3), 'NORMAL': np.repeat(normals, 3, axis=0),
            'TEXCOORD_0': np.tile(attributes['TEXCOORD_0'][triangles[widest]].mean(axis=0), (len(rim) * 3, 1))}
    return join([(attributes, triangles), (back, np.arange(len(rim) * 3).reshape(-1, 3))])


def bury_roots(attributes, indices, soil=-0.44):
    """Les racines, étalées sous la tige, resteraient posées sur l’herbe."""
    triangles = indices.reshape(-1, 3)
    return attributes, triangles[attributes['POSITION'][triangles][:, :, 1].max(axis=1) > soil].reshape(-1, 1)


def stand(attributes, indices, length, upright):
    """Un objet long selon Z, mis à sa taille et posé au sol, debout ou couché."""
    turn = np.array([[1.0, 0.0, 0.0], [0.0, 0.0, 1.0], [0.0, -1.0, 0.0]]) if upright else np.eye(3)
    points = attributes['POSITION'].astype('f8')
    points = points @ turn.T * length / np.ptp(points[:, 2])
    middle = (points.min(axis=0) + points.max(axis=0)) / 2
    points -= [middle[0], points[:, 1].min(), middle[2]]
    return {**attributes, 'POSITION': points.astype('<f4'),
            'NORMAL': (attributes['NORMAL'] @ turn.T).astype('<f4')}, indices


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
    if path.name in FACETED or path.name in CREASED:
        received = {name: values(index) for name, index in primitive['attributes'].items()}
        if path.name in HINDQUARTERS:
            skin = gltf['skins'][0]
            bones = [gltf['nodes'][joint]['name'] for joint in skin['joints']]
            binds = values(skin['inverseBindMatrices']).reshape(-1, 4, 4).transpose(0, 2, 1)
            heights = np.linalg.inv(binds)[:, 1, 3]
            received = rebind_hindquarters(received, values(primitive['indices']), bones, heights,
                                           HINDQUARTERS[path.name])
        faces = values(primitive['indices'])
        if path.name == 'Polissoir.glb':
            received, faces = close_polisher(received, faces)
        elif path.name == 'Jeune-arbre.glb':
            received, faces = green_crown(received, faces, color_image(gltf, blob))
        elif path.name == 'Hache-en-pierre-polie.glb':
            received, faces = straighten_axe(received, faces)
        elif path.name == 'Grattoir-en-pierre.glb':
            received, faces = straighten_scraper(received, faces)
        elif path.name in HELD:
            received, faces = hold(received, faces, **HELD[path.name])
            if path.name == 'Jarre-a-eau.glb':
                received, faces = add_carrying_cord(received, faces, color_image(gltf, blob))
        elif path.name == 'Canne-a-peche.glb':
            received, faces = lengthen_rod(received, faces)
        elif path.name == 'Grappe-de-baies-v2.glb':
            faces = drop_torn_leaf(received, faces, color_image(gltf, blob))
        elif path.name == 'Puits-de-camp.glb':
            received, faces = fill_well(received, faces)
        elif path.name == 'Nid-vide.glb':
            faces = drop_crumbs(received, faces)
        elif path.name == 'Aiguille-en-os.glb':
            received, faces = straighten_needle(received, faces)
        elif path.name == 'Nasse-en-osier.glb':
            received, faces = stand(*close_trap(received, faces), length=0.85, upright=False)
        elif path.name == 'Bobine-de-fil.glb':
            received, faces = stand(received, faces, length=0.2, upright=True)
        elif path.name == 'Pousse.glb':
            received, faces = bury_roots(received, faces)
        elif path.name == 'Falaise.glb':
            received, faces = close_back(received, faces)
        elif path.name in LAID:
            received = received | {'POSITION': received['POSITION'] * np.array([1, LAID[path.name], 1], '<f4')}
        elif path.name == 'Cadre-de-sechage-vide.glb':
            received, faces = drop_stray_ropes(received, faces)
        smoothed, order = (smooth_creased(received, faces, CREASED[path.name]) if path.name in CREASED
                           else smooth(received, faces))
        attributes = {name: pack.accessor(smoothed[name], gltf['accessors'][index]['componentType'],
                                          gltf['accessors'][index]['type'], name == 'POSITION')
                      for name, index in primitive['attributes'].items()}
        indices = pack.accessor(order, 5123, 'SCALAR')
    else:
        attributes = {name: copy(index, name == 'POSITION') for name, index in primitive['attributes'].items()}
        indices = copy(primitive['indices'])
    mesh = {'name': gltf['meshes'][0].get('name', path.stem),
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

    image = color_image(gltf, blob)
    if path.name == 'Puits-de-camp.glb':
        image.paste(WELL_WATER, (0, 0, image.width // 64, image.height // 64))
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
            if size is None:
                continue
            write_glb(target, *lighten(folder / received, size))
            print(f'{target.relative_to(ROOT)} : {target.stat().st_size // 1024} Ko')


if __name__ == '__main__':
    main()
