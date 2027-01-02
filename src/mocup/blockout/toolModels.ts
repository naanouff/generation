import { Mesh, type ResourceManager } from '@naanouff/w3dts-core';
import { quat } from 'gl-matrix';
import { parsePropGlb } from './hutGlb';
import { propMaterial } from './materials';
import { fetchModelBuffer, releaseModelBuffer } from './modelPrefetch';
import { uploadGlbTexture } from './uploadGlbTexture';

export const TOOL_NAMES = ['axe', 'pick', 'mallet', 'basket', 'jar', 'bow', 'rod', 'polishedAxe', 'scraper', 'needle'] as const;

export type ToolName = (typeof TOOL_NAMES)[number];

export type ToolModels = {
  meshes: Record<ToolName, Mesh>;
  materials: Record<ToolName, ReturnType<typeof propMaterial>>;
};

type Vec3 = readonly [number, number, number];

export type ToolGrip = {
  hand: 'left' | 'right';
  position: Vec3;
  rotation: quat;
  /** Où l’autre main tient le manche, depuis la main droite. */
  secondHand?: Vec3;
};

/** Les outils modelés par l’auteur, chacun avec sa texture. */
const TOOL_URLS: Record<ToolName, string> = {
  axe: '/models/r8-o5-hache-pierre.glb',
  pick: '/models/r8-o6-pic.glb',
  mallet: '/models/r8-o7-maillet.glb',
  bow: '/models/r8-o8-arc.glb',
  basket: '/models/r8-o9-panier.glb',
  jar: '/models/r8-o10-jarre-eau.glb',
  polishedAxe: '/models/r8-o2-hache-polie.glb',
  scraper: '/models/r8-o3-grattoir.glb',
  rod: '/models/r8-o4-canne-peche.glb',
  needle: '/models/r8-o11-aiguille-os.glb',
};

/** Creux du poing fermé, et axe d’un manche serré dedans, dans le repère de la main droite. */
export const FIST: Vec3 = [-0.012, 0.09, 0.016];
const HANDLE_AXIS: Vec3 = [0.796, 0.1, 0.597];
/** Dans les clips de frappe, l’outil avance du côté des doigts. */
const STRIKE_AXIS: Vec3 = [0, 1, 0];
/** Bras le long du corps, les doigts pointent vers le sol : panier et jarre pendent. */
const SKY_AXIS: Vec3 = [0, -1, 0];

const HANDLED = basisRotation(HANDLE_AXIS, STRIKE_AXIS);
const HUNG = basisRotation(SKY_AXIS, HANDLE_AXIS);
/** Inverse de la main gauche au moment de viser dans `Archery_Shot` : l’arc y est vertical. */
const AIMED = quat.normalize(quat.create(), quat.fromValues(0.14, 0.28, 0.7, 0.65));

export const TOOL_GRIPS: Record<ToolName, ToolGrip> = {
  axe: { hand: 'right', position: FIST, rotation: HANDLED, secondHand: alongHandle(-0.28) },
  polishedAxe: { hand: 'right', position: FIST, rotation: HANDLED, secondHand: alongHandle(-0.28) },
  pick: { hand: 'right', position: FIST, rotation: HANDLED, secondHand: alongHandle(-0.45) },
  mallet: { hand: 'right', position: FIST, rotation: HANDLED, secondHand: alongHandle(-0.22) },
  basket: { hand: 'right', position: FIST, rotation: HUNG },
  jar: { hand: 'right', position: FIST, rotation: HUNG },
  rod: { hand: 'right', position: FIST, rotation: HANDLED },
  scraper: { hand: 'right', position: FIST, rotation: HANDLED },
  needle: { hand: 'right', position: FIST, rotation: HANDLED },
  bow: { hand: 'left', position: [0, 0.07, 0], rotation: AIMED },
};

export async function loadToolModels(resourceManager: ResourceManager, device: GPUDevice): Promise<ToolModels> {
  const tools = await Promise.all(
    TOOL_NAMES.map(async (tool) => {
      const model = await loadPropModel(resourceManager, device, `tool-${tool}`, TOOL_URLS[tool]);
      return { tool, ...model };
    })
  );
  return {
    meshes: Object.fromEntries(tools.map(({ tool, mesh }) => [tool, mesh])) as ToolModels['meshes'],
    materials: Object.fromEntries(tools.map(({ tool, material }) => [tool, material])) as ToolModels['materials'],
  };
}

/** Un objet porté, avec sa texture. */
export async function loadPropModel(
  resourceManager: ResourceManager,
  device: GPUDevice,
  name: string,
  url: string
): Promise<{ mesh: Mesh; material: ReturnType<typeof propMaterial> }> {
  const shape = parsePropGlb(await fetchModelBuffer(url));
  const mesh = new Mesh(shape.vertices, shape.indices, name);
  resourceManager.uploadMesh(mesh);
  const texture = await uploadGlbTexture(device, shape.textureImage);
  releaseModelBuffer(url);
  return { mesh, material: propMaterial(resourceManager, name, texture, false) };
}

function alongHandle(distance: number): Vec3 {
  return [
    FIST[0] + HANDLE_AXIS[0] * distance,
    FIST[1] + HANDLE_AXIS[1] * distance,
    FIST[2] + HANDLE_AXIS[2] * distance,
  ];
}

/** Rotation qui amène +Y sur `up`, et +Z au plus près de `forward`. */
function basisRotation(up: Vec3, forward: Vec3): quat {
  const lift = up[0] * forward[0] + up[1] * forward[1] + up[2] * forward[2];
  const z = [forward[0] - up[0] * lift, forward[1] - up[1] * lift, forward[2] - up[2] * lift];
  const length = Math.hypot(z[0]!, z[1]!, z[2]!);
  const [zx, zy, zz] = [z[0]! / length, z[1]! / length, z[2]! / length];
  const x = [up[1] * zz - up[2] * zy, up[2] * zx - up[0] * zz, up[0] * zy - up[1] * zx];
  const rotation = quat.create();
  quat.fromMat3(rotation, [x[0]!, x[1]!, x[2]!, up[0], up[1], up[2], zx, zy, zz]);
  return quat.normalize(rotation, rotation);
}
