import { mat4, quat, vec3 } from 'gl-matrix';
import type { SkinnedGlbMesh } from '../../mocup/blockout/skinnedGlb';
import type { FaceShape } from '../face';

/**
 * Un visage d’essai, calculé sur les têtes d’aujourd’hui : il sert à régler les émotions en attendant les têtes
 * détaillées de l’auteur. Leurs yeux sont des pièces séparées, donc deux os suffisent à les tourner.
 * La bouche est peinte : elle s’étire, elle ne s’ouvre pas.
 */
export type Mouth = { y: number; half: number };
const MOUTHS: Readonly<Record<string, Mouth>> = {
  'corps-f-adulte': { y: 1.593, half: 0.036 },
  'corps-h-adulte': { y: 1.58, half: 0.044 },
  'corps-awa': { y: 1.597, half: 0.04 },
  'corps-tor': { y: 1.589, half: 0.036 },
};

const VERTEX_FLOATS = 20;
/** Le rouge du sommet : 1 pour ce qui est mat, moins pour un œil. */
const DULL = 16;
const SKIN_BYTES = 32;

export type Point = readonly [number, number, number];
export type Eye = { bone: 'LeftEye' | 'RightEye'; vertices: Set<number>; middle: Point; half: Point; pivot: Point };

export function canRehearse(file: string): boolean {
  return file in MOUTHS;
}

/** La bouche et les yeux d’une tête connue, ou rien. */
export function faceMarks(file: string, body: SkinnedGlbMesh): { mouth: Mouth; eyes: Eye[] } | null {
  const mouth = MOUTHS[file];
  return mouth ? { mouth, eyes: findEyes(body) } : null;
}

/** Un modèle qui a déjà ses formes, ou une tête sans repères, reste comme il est. */
export function rehearsalFace(file: string, body: SkinnedGlbMesh): SkinnedGlbMesh {
  const mouth = MOUTHS[file];
  if (!mouth || body.morphs.size > 0) return body;
  const eyes = findEyes(body);
  return { ...withEyeBones(body, eyes), morphs: drawShapes(body, eyes, mouth) };
}

export function pointOf({ vertices }: Pick<SkinnedGlbMesh, 'vertices'>, vertex: number): Point {
  const at = vertex * VERTEX_FLOATS;
  return [vertices[at]!, vertices[at + 1]!, vertices[at + 2]!];
}

/** Les deux pièces séparées, rondes et de même taille, au milieu du visage. Awa et Tor les font briller. */
function findEyes(body: SkinnedGlbMesh): Eye[] {
  const eyes = shellsOf(body).filter(maybeEye(body)).flatMap((vertices): Eye[] => {
    const points = vertices.map((vertex) => pointOf(body, vertex));
    const low = [0, 1, 2].map((axis) => Math.min(...points.map((point) => point[axis]!)));
    const high = [0, 1, 2].map((axis) => Math.max(...points.map((point) => point[axis]!)));
    const half = low.map((value, axis) => (high[axis]! - value) / 2) as unknown as Point;
    const middle = low.map((value, axis) => (high[axis]! + value) / 2) as unknown as Point;
    const round = half[0] / half[1];
    const atFace = middle[2] > 0.08 && middle[1] > 1.6 && middle[1] < 1.75 && Math.abs(middle[0]) < 0.08;
    if (!atFace || round < 0.7 || round > 1.4) return [];
    // Une calotte de rayon r et de profondeur d : le centre de l’œil est derrière elle.
    const rim = (half[0] + half[1]) / 2;
    const depth = half[2] * 2;
    const radius = (rim * rim + depth * depth) / (2 * depth);
    const pivot: Point = [middle[0], middle[1], high[2]! - radius];
    return [{ bone: middle[0] > 0 ? 'LeftEye' : 'RightEye', vertices: new Set(vertices), middle, half, pivot }];
  });
  if (eyes.length !== 2) throw new Error(`Deux yeux attendus sur cette tête, ${eyes.length} trouvés.`);
  return eyes;
}

/** Une mèche ronde peut ressembler à un œil : quand des pièces brillent, ce sont les yeux. */
function maybeEye(body: SkinnedGlbMesh): (shell: readonly number[]) => boolean {
  const shines = (vertex: number): boolean => body.vertices[vertex * VERTEX_FLOATS + DULL]! < 1;
  if (!Array.from({ length: body.vertexCount }, (_, vertex) => vertex).some(shines)) return () => true;
  return ([first]) => shines(first!);
}

/** Les sommets de chaque pièce d’un seul tenant. Deux sommets au même endroit n’en font qu’un. */
function shellsOf(body: SkinnedGlbMesh): number[][] {
  const parent = Array.from({ length: body.vertexCount }, (_, vertex) => vertex);
  const top = (vertex: number): number => {
    let at = vertex;
    while (parent[at] !== at) at = parent[at] = parent[parent[at]!]!;
    return at;
  };
  const seen = new Map<string, number>();
  for (let vertex = 0; vertex < body.vertexCount; vertex += 1) {
    const key = pointOf(body, vertex).map((value) => Math.round(value * 1e5)).join();
    const same = seen.get(key);
    if (same === undefined) seen.set(key, vertex);
    else parent[top(vertex)] = top(same);
  }
  for (let corner = 0; corner < body.indices.length; corner += 3) {
    const first = top(body.indices[corner]!);
    parent[top(body.indices[corner + 1]!)] = first;
    parent[top(body.indices[corner + 2]!)] = top(first);
  }
  const shells = new Map<number, number[]>();
  for (let vertex = 0; vertex < body.vertexCount; vertex += 1) {
    const shell = shells.get(top(vertex)) ?? [];
    shell.push(vertex);
    shells.set(top(vertex), shell);
  }
  return [...shells.values()];
}

/** Ajoute un os par œil, sous la tête, et lui confie sa pièce. */
function withEyeBones(body: SkinnedGlbMesh, eyes: readonly Eye[]): SkinnedGlbMesh {
  const nodes = body.nodes.map((node) => ({ ...node, children: [...node.children] }));
  const head = nodes.findIndex((node) => node.name === 'Head');
  const headJoint = body.jointIndices.indexOf(head);
  if (headJoint < 0) throw new Error('Le squelette du personnage n’a pas de tête.');
  const jointIndices = [...body.jointIndices];
  const binds = [...body.inverseBindMatrices];
  const skinVertexData = body.skinVertexData.slice(0);
  const skin = new DataView(skinVertexData);
  const toHead = body.inverseBindMatrices.slice(headJoint * 16, headJoint * 16 + 16);
  for (const eye of eyes) {
    const local = mat4.translate(mat4.create(), toHead, eye.pivot);
    const scale = mat4.getScaling(vec3.create(), local);
    nodes[head]!.children.push(nodes.length);
    jointIndices.push(nodes.length);
    nodes.push({
      name: eye.bone,
      children: [],
      translation: [...mat4.getTranslation(vec3.create(), local)] as [number, number, number],
      rotation: [...mat4.getRotation(quat.create(), local)] as [number, number, number, number],
      scale: [...scale] as [number, number, number],
    });
    binds.push(...mat4.fromTranslation(mat4.create(), vec3.negate(vec3.create(), eye.pivot)));
    for (const vertex of eye.vertices) {
      for (let slot = 0; slot < 4; slot += 1) {
        skin.setUint32(vertex * SKIN_BYTES + slot * 4, slot === 0 ? jointIndices.length - 1 : 0, true);
        skin.setFloat32(vertex * SKIN_BYTES + 16 + slot * 4, slot === 0 ? 1 : 0, true);
      }
    }
  }
  return { ...body, nodes, jointIndices, inverseBindMatrices: Float32Array.from(binds), skinVertexData };
}

/** Part de la pièce de l’œil qu’on voit entre les paupières. */
const OPENING = { width: 0.78, height: 0.52, lift: 0.004 };
const BROW_LIFT = 0.04;

/** Chaque forme, dessinée en mètres autour des yeux et de la bouche. */
function drawShapes(body: SkinnedGlbMesh, eyes: readonly Eye[], mouth: Mouth): Map<FaceShape, Float32Array> {
  const draw = (move: (point: Point, vertex: number) => Point): Float32Array => {
    const deltas = new Float32Array(body.vertexCount * 3);
    for (let vertex = 0; vertex < body.vertexCount; vertex += 1) {
      const point = pointOf(body, vertex);
      if (point[1] > 1.45 && point[2] > 0.03) deltas.set(move(point, vertex), vertex * 3);
    }
    return deltas;
  };
  const sideEye = (x: number): Eye => eyes.find((eye) => eye.middle[0] > 0 === x > 0)!;

  /** `close` : de 0, ouvert, à 1, fermé. `rise` : ce que monte la paupière du bas. */
  const lids = (close: number, rise: number) =>
    draw((point, vertex) => {
      const eye = sideEye(point[0]);
      if (eye.vertices.has(vertex)) return [0, 0, -0.022 * close];
      const width = eye.half[0] * OPENING.width;
      const height = eye.half[1] * OPENING.height;
      const across = (point[0] - eye.middle[0]) / width;
      const up = (point[1] - eye.middle[1] - OPENING.lift) / height;
      // Au-dessus, le sourcil est tout près : il ne doit pas descendre avec la paupière.
      const near = fade(Math.hypot(across, up), 1.1, up > 0 ? 1.65 : 2.1);
      const arch = Math.sqrt(Math.max(0, 1 - across * across));
      const down = up > 0 ? -2 * height * arch * close : 2 * height * arch * rise;
      return [0, near * down, near * arch * 0.006 * Math.max(close, rise)];
    });

  /** `inner` et `outer` : ce que monte le sourcil, près du nez et vers la tempe. */
  const brows = (inner: number, outer: number, pinch: number) =>
    draw((point, vertex) => {
      const eye = sideEye(point[0]);
      if (eye.vertices.has(vertex)) return [0, 0, 0];
      const side = Math.sign(eye.middle[0]);
      const toTemple = Math.min(1, Math.max(0, (Math.abs(point[0]) - 0.02) / 0.07));
      const near = bump(point[1] - eye.middle[1] - BROW_LIFT, 0.016) * fade(Math.abs(point[0]), 0.1, 0.12);
      return [-side * pinch * near * (1 - toTemple), near * (inner + (outer - inner) * toTemple), 0];
    });

  const corners = (out: number, up: number) =>
    draw((point) => {
      const near = bump(Math.abs(point[0]) - mouth.half, 0.02) * bump(point[1] - mouth.y, 0.016);
      return [Math.sign(point[0]) * out * near, up * near, -0.25 * Math.abs(out) * near];
    });

  return new Map<FaceShape, Float32Array>([
    ['blink', lids(1, 0)],
    ['squint', lids(0.3, 0.35)],
    ['browsUp', brows(0.013, 0.013, 0)],
    ['browsDown', brows(-0.013, -0.003, 0.006)],
    ['browsSad', brows(0.014, -0.006, 0.003)],
    ['smile', corners(0.009, 0.014)],
    ['frown', corners(0.002, -0.013)],
    [
      'mouthOpen',
      draw((point) => {
        const below = mouth.y - point[1];
        if (below <= 0.002) return [0, 0, 0];
        return [0, -0.018 * fade(below, 0.05, 0.09) * bump(point[0], mouth.half * 1.6), 0];
      }),
    ],
  ]);
}

export function bump(distance: number, width: number): number {
  return Math.exp(-((distance / width) ** 2) / 2);
}

/** 1 jusqu’à `from`, 0 à partir de `to`. */
export function fade(value: number, from: number, to: number): number {
  const share = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return 1 - share * share * (3 - 2 * share);
}
