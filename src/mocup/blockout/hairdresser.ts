import type { Mesh } from '@naanouff/w3dts-core';
import type { Hairdo } from '../../avatar/hairdo';
import files from './headPieces.json';
import type { SkinnedGlbMesh } from './skinnedGlb';

const VERTEX_FLOATS = 20;
const SKIN_BYTES = 32;
/** Le rouge d’un sommet : 0 pour un œil mouillé, 1 pour la peau, jusqu’à 2 là où une barbe de trois jours peut pousser. */
const DULL = 16;

type SkinnedShape = Pick<SkinnedGlbMesh, 'vertices' | 'indices' | 'skinVertexData'> & Partial<Pick<SkinnedGlbMesh, 'morphs'>>;
/** Le début et la longueur d’une pièce dans son fichier. */
type Span = { readonly vertices: readonly number[]; readonly indices: readonly number[] };
export type PieceSpans = Readonly<Record<string, Span>>;

/** Donne le maillage d’une coiffure, ou rien pour un crâne rasé. `brim` : le bord du bonnet, en mètres. */
export type Hairdresser = (hairdo: Hairdo, brim: number | null) => Mesh | null;

/** Où est chaque pièce dans un fichier de coiffures. `scripts/closeup_heads.py` écrit cette table avec les modèles. */
export function pieceSpans(file: string, close = false): PieceSpans | null {
  return (files as Readonly<Record<string, PieceSpans>>)[close ? `${file}-gros-plan` : file] ?? null;
}

/**
 * Les cheveux et la barbe d’une personne tiennent en un seul maillage : une tête coiffée ne coûte qu’un dessin.
 * Ceux qui ont la même coiffure le partagent.
 */
export function createHairdresser(hair: SkinnedShape, spans: PieceSpans, sew: (shape: SkinnedShape) => Mesh): Hairdresser {
  const made = new Map<string, Mesh | null>();
  return ({ cut, beard }, brim) => {
    const key = [cut, beard, brim].join();
    const known = made.get(key);
    if (known !== undefined) return known;
    const chosen = [cut, beard].flatMap((piece) => (piece ? [spans[piece]!] : []));
    const shape = (hair.morphs?.size ? chosenIn : gathered)(hair, chosen, brim ?? Infinity);
    const mesh = shape.indices.length > 0 ? sew(shape) : null;
    made.set(key, mesh);
    return mesh;
  };
}

/** Une barbe qui joue garde tous les sommets de son fichier : le shader y retrouve les formes du visage par leur rang. */
function chosenIn(hair: SkinnedShape, spans: readonly Span[], brim: number): SkinnedShape {
  return { ...hair, indices: Uint32Array.from(spans.flatMap((span) => keptFaces(hair, span, brim))) };
}

/** Les triangles d’une pièce, sans ceux qui dépassent le bord du bonnet : ils le perceraient. */
function keptFaces(hair: SkinnedShape, span: Span, brim: number): number[] {
  const [corner, corners] = span.indices as [number, number];
  const kept: number[] = [];
  for (let at = corner; at < corner + corners; at += 3) {
    const face = hair.indices.subarray(at, at + 3);
    if (face.every((vertex) => hair.vertices[vertex * VERTEX_FLOATS + 1]! <= brim)) kept.push(...face);
  }
  return kept;
}

/** Les pièces choisies, mises bout à bout. */
function gathered(hair: SkinnedShape, spans: readonly Span[], brim: number): SkinnedShape {
  const total = spans.reduce((sum, { vertices }) => sum + vertices[1]!, 0);
  const vertices = new Float32Array(total * VERTEX_FLOATS);
  const skin = new Uint8Array(total * SKIN_BYTES);
  const indices: number[] = [];
  let start = 0;
  for (const span of spans) {
    const [first, count] = span.vertices as [number, number];
    vertices.set(hair.vertices.subarray(first * VERTEX_FLOATS, (first + count) * VERTEX_FLOATS), start * VERTEX_FLOATS);
    skin.set(new Uint8Array(hair.skinVertexData, first * SKIN_BYTES, count * SKIN_BYTES), start * SKIN_BYTES);
    for (const vertex of keptFaces(hair, span, brim)) indices.push(vertex - first + start);
    start += count;
  }
  return { vertices, indices: Uint32Array.from(indices), skinVertexData: skin.buffer };
}

/** Où pousse la barbe, relevé sur le corps au repos, en mètres. Du menton, la limite monte vers les oreilles. */
const JAWS: Readonly<Record<string, { mouth: number; lip: number; low: number; back: number }>> = {
  'corps-h-nu': { mouth: 1.589, lip: 0.028, low: 1.52, back: 0 },
};

/** Dit au shader où assombrir la peau pour une barbe de trois jours. */
export function markStubble(id: string, body: SkinnedGlbMesh): SkinnedGlbMesh {
  const jaw = JAWS[id.replace(/-gros-plan$/, '')];
  if (!jaw) return body;
  const vertices = body.vertices.slice();
  for (let at = 0; at < vertices.length; at += VERTEX_FLOATS) {
    const [x, y, z] = [Math.abs(vertices[at]!), vertices[at + 1]!, vertices[at + 2]!];
    const high = jaw.mouth + 0.02 + 0.6 * Math.max(0, x - 0.04);
    const lips = 1 - rise(Math.hypot(x / jaw.lip, (y - jaw.mouth) / 0.011), 0.8, 1.3);
    vertices[at + DULL]! += rise(y, jaw.low - 0.02, jaw.low + 0.02) * (1 - rise(y, high, high + 0.015)) * rise(z, jaw.back - 0.01, jaw.back + 0.03) * (1 - lips);
  }
  return { ...body, vertices };
}

function rise(value: number, from: number, to: number): number {
  const share = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return share * share * (3 - 2 * share);
}
