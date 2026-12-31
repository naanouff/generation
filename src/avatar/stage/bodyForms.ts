import type { SkinnedGlbMesh } from '../../mocup/blockout/skinnedGlb';
import type { Form, FormDeltas } from '../shape';
import { bump, fade, faceMarks, pointOf, type Point } from './rehearsalFace';

const VERTEX_FLOATS = 20;
const NORMAL = 7;
const SKIN_BYTES = 32;

/** Ce que gonfle chaque forme à pleine force, en mètres, selon l’os qui tient la peau. */
const SWELLS: Partial<Record<Form, Readonly<Record<string, number>>>> = {
  build: {
    Hips: 0.022, Spine02: 0.022, Spine01: 0.02, Spine: 0.013, Shoulder: 0.006, neck: 0.004,
    UpLeg: 0.016, Leg: 0.008, Arm: 0.01, ForeArm: 0.006,
  },
  belly: { Hips: 0.018, Spine02: 0.04, Spine01: 0.026 },
  shoulders: { Spine: 0.008, Shoulder: 0.016, Arm: 0.014 },
  hips: { Hips: 0.026, UpLeg: 0.014 },
};

/** Où la forme agit, d’après la direction de la peau : le ventre pousse devant, les hanches sur les côtés. */
const FACING: Partial<Record<Form, (normal: Point) => number>> = {
  belly: ([, , z]) => Math.max(0, z),
  hips: ([x]) => Math.abs(x),
};

/** Les formes d’un corps, calculées sur le modèle : tous les corps du jeu en ont, les visages connus aussi. */
export function bodyForms(file: string, body: SkinnedGlbMesh): FormDeltas {
  const normals = sharedNormals(body);
  const forms = new Map<Form, Float32Array>();
  for (const [form, swells] of Object.entries(SWELLS) as [Form, Record<string, number>][]) {
    const swell = swellOf(body, swells);
    forms.set(
      form,
      draw(body, (_, vertex) => {
        const normal = normals[vertex]!;
        const amount = swell(vertex) * (FACING[form]?.(normal) ?? 1);
        return [normal[0] * amount, normal[1] * amount, normal[2] * amount];
      })
    );
  }
  return new Map([...forms, ...faceForms(file, body)]);
}

function faceForms(file: string, body: SkinnedGlbMesh): Map<Form, Float32Array> {
  const marks = faceMarks(file, body);
  if (!marks) return new Map();
  const { mouth, eyes } = marks;
  const eyeY = eyes[0]!.middle[1];
  const noseY = mouth.y + (eyeY - mouth.y) * 0.45;
  const onFace = (move: (point: Point) => Point): Float32Array =>
    draw(body, (point, vertex) => {
      const eye = eyes.some(({ vertices }) => vertices.has(vertex));
      // Ni les yeux, qui tournent sur leur os, ni les cheveux, plus au large.
      const near = eye ? 0 : fade(Math.abs(point[0]), 0.085, 0.105) * (1 - fade(point[2], 0, 0.04)) * (1 - fade(point[1], 1.46, 1.5));
      return move(point).map((value) => value * near) as unknown as Point;
    });
  return new Map<Form, Float32Array>([
    ['jaw', onFace(([x, y]) => [0.24 * x * bump(y - mouth.y + 0.012, 0.028), 0, 0])],
    [
      'cheeks',
      onFace(([x, y]) => {
        const near = bump(Math.abs(x) - 0.055, 0.022) * bump(y - (mouth.y + 0.028), 0.022);
        return [Math.sign(x) * 0.008 * near, 0, 0.007 * near];
      }),
    ],
    ['chin', onFace(([x, y]) => [0, -0.016 * (1 - fade(mouth.y - y, 0.012, 0.045)) * bump(x, 0.035), 0])],
    [
      'nose',
      onFace(([x, y]) => {
        const near = bump(x, 0.014) * bump(y - noseY, 0.014);
        return [0.45 * x * near, 0, 0.012 * near];
      }),
    ],
  ]);
}

function draw(body: SkinnedGlbMesh, move: (point: Point, vertex: number) => Point): Float32Array {
  const deltas = new Float32Array(body.vertexCount * 3);
  for (let vertex = 0; vertex < body.vertexCount; vertex += 1) deltas.set(move(pointOf(body, vertex), vertex), vertex * 3);
  return deltas;
}

function swellOf(body: SkinnedGlbMesh, swells: Readonly<Record<string, number>>): (vertex: number) => number {
  const joints = body.jointIndices.map((node) => swells[(body.nodes[node]?.name ?? '').replace(/^(Left|Right)/, '')] ?? 0);
  const skin = new DataView(body.skinVertexData);
  return (vertex) => {
    let swell = 0;
    for (let slot = 0; slot < 4; slot += 1) {
      const at = vertex * SKIN_BYTES + slot * 4;
      swell += (joints[skin.getUint32(at, true)] ?? 0) * skin.getFloat32(at + 16, true);
    }
    return swell;
  };
}

/** Les sommets posés au même endroit partagent une direction : sans cela, la peau s’ouvrirait aux coutures. */
function sharedNormals(body: SkinnedGlbMesh): Point[] {
  const key = (vertex: number): string => pointOf(body, vertex).map((value) => Math.round(value * 1e5)).join();
  const sums = new Map<string, [number, number, number]>();
  for (let vertex = 0; vertex < body.vertexCount; vertex += 1) {
    const sum = sums.get(key(vertex)) ?? [0, 0, 0];
    for (let axis = 0; axis < 3; axis += 1) sum[axis]! += body.vertices[vertex * VERTEX_FLOATS + NORMAL + axis]!;
    sums.set(key(vertex), sum);
  }
  return Array.from({ length: body.vertexCount }, (_, vertex) => {
    const sum = sums.get(key(vertex))!;
    const length = Math.hypot(...sum) || 1;
    return [sum[0] / length, sum[1] / length, sum[2] / length];
  });
}
