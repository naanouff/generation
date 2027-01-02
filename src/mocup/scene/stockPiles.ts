import {
  InstancedMeshComponent,
  Mesh,
  SceneNode,
  type ResourceManager,
  type Scene,
  type World,
} from '@naanouff/w3dts-core';
import type { Colony } from '../../game/colony';
import { structureDef } from '../../game/model/structures';
import { parsePartsGlb } from '../blockout/hutGlb';
import { outdoorMaterial } from '../blockout/materials';
import { MEADOW_SCATTER_STRIDE, packMeadowScatterInstances, type PackedInstancePose } from '../blockout/meadowScatter';
import { fetchModelBuffer, releaseModelBuffer } from '../blockout/modelPrefetch';
import {
  FIREWOOD_DISTANCE,
  FIREWOOD_RADIUS,
  firewoodLayout,
  isStockPile,
  SITE_WOOD_RADIUS,
  siteLayout,
  STOCK_PIECES,
  stockLayout,
  warehouseLayout,
  type StockPiece,
  type StockPlace,
} from '../blockout/stockLayout';
import { uploadGlbTexture } from '../blockout/uploadGlbTexture';
import { sampleValleyHeight, type ValleyHeightfield } from '../blockout/valleyHeight';

export const STOCK_MODEL_URL = '/models/r8-s10-reserves.glb';

/** Assez pour les réserves du camp ; un entrepôt plein agrandit la mémoire de la pièce. */
const PIECE_CAPACITY = 64;

export type StockPileHandle = {
  pieces: Map<StockPiece, { instanced: InstancedMeshComponent; buffer: GPUBuffer; capacity: number; poses: PackedInstancePose[] }>;
  signature: string;
  /** Les ouvrages à l’écran : même référence, rien à relire. */
  structures?: Colony['structures'];
};

export async function spawnStockPiles(
  scene: Scene,
  world: World,
  resourceManager: ResourceManager,
  device: GPUDevice
): Promise<StockPileHandle> {
  const parts = parsePartsGlb(await fetchModelBuffer(STOCK_MODEL_URL));
  const texture = await uploadGlbTexture(device, parts[0]!.mesh.textureImage);
  releaseModelBuffer(STOCK_MODEL_URL);
  const material = outdoorMaterial(resourceManager, 'r8-s10', texture, false);
  const pieces: StockPileHandle['pieces'] = new Map();
  for (const piece of STOCK_PIECES) {
    const part = parts.find(({ name }) => name === piece);
    if (!part) throw new Error(`Le modèle des réserves n’a pas de pièce ${piece}.`);
    const mesh = new Mesh(part.mesh.vertices, part.mesh.indices, `stock-${piece}`);
    resourceManager.uploadMesh(mesh);
    const buffer = createPieceBuffer(device, piece, PIECE_CAPACITY);
    const node = new SceneNode(`Stock-${piece}`, world);
    scene.add(node);
    const instanced = new InstancedMeshComponent(mesh, material, buffer, 0, Number.POSITIVE_INFINITY, 0, undefined, undefined, true);
    instanced.castShadow = true;
    world.addComponent(node.entityId, instanced);
    pieces.set(piece, { instanced, buffer, capacity: PIECE_CAPACITY, poses: [] });
  }
  return { pieces, signature: '' };
}

function createPieceBuffer(device: GPUDevice, piece: StockPiece, capacity: number): GPUBuffer {
  return device.createBuffer({
    label: `Stock-${piece}`,
    size: capacity * MEADOW_SCATTER_STRIDE * 4,
    usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST,
  });
}

/** Ce qu’on voit au sol est ce qu’il reste : chaque pièce apparaît et disparaît avec la réserve. */
export function syncStockPiles(
  handle: StockPileHandle,
  device: GPUDevice,
  field: ValleyHeightfield,
  structures: Colony['structures']
): void {
  if (structures === handle.structures) return;
  handle.structures = structures;
  const signature = stockSignature(structures);
  if (signature === handle.signature) return;
  handle.signature = signature;
  const poses = stockPoses(field, structures);
  for (const [piece, entry] of handle.pieces) {
    const shown = poses.get(piece) ?? [];
    if (shown.length > entry.capacity) {
      entry.capacity = Math.max(shown.length, entry.capacity * 2);
      entry.buffer.destroy();
      entry.buffer = createPieceBuffer(device, piece, entry.capacity);
      entry.instanced.instanceBuffer = entry.buffer;
    }
    const packed = packMeadowScatterInstances(shown);
    if (packed.byteLength > 0) {
      device.queue.writeBuffer(entry.buffer, 0, packed.buffer as ArrayBuffer, packed.byteOffset, packed.byteLength);
    }
    entry.instanced.instanceCount = shown.length;
    entry.poses = shown;
  }
}

function holdsStock({ kind, state, stored }: Colony['structures'][number]): boolean {
  return state === 'standing' && Boolean(stored) && (isStockPile(kind) || kind === 'warehouse');
}

/** Le bois du feu et celui des chantiers : la même ressource, montrée là où elle sert. */
function woodAtWork(structure: Colony['structures'][number], wood: number): StockPlace[] {
  const { kind, state, buildPoints = 0 } = structure;
  const def = structureDef(kind);
  if (state === 'standing') return def?.heatSource?.fuelResource === 'wood' ? firewoodLayout(wood) : [];
  // Le cercle de pierres n’a ni poutre ni planche.
  if (state !== 'site' || !def?.constructible?.cost.wood || def.heatSource) return [];
  return siteLayout(buildPoints / def.constructible.buildPoints);
}

/** Là où ce bois se pose, l’herbe ne pousse pas au travers. */
export function woodAtWorkSpots(structures: Colony['structures']): Array<{ x: number; z: number; radius: number }> {
  return structures.flatMap((structure) => {
    if (woodAtWork(structure, 1).length === 0) return [];
    const { position, state, yaw = 0 } = structure;
    if (state === 'site') return [{ ...position, radius: SITE_WOOD_RADIUS }];
    return [
      {
        x: position.x - FIREWOOD_DISTANCE * Math.sin(yaw),
        z: position.z - FIREWOOD_DISTANCE * Math.cos(yaw),
        radius: FIREWOOD_RADIUS,
      },
    ];
  });
}

function woodKept(structures: Colony['structures']): number {
  return structures.reduce((sum, { state, stored }) => sum + (state === 'standing' ? (stored?.wood ?? 0) : 0), 0);
}

function stockSignature(structures: Colony['structures']): string {
  const wood = woodKept(structures);
  return structures
    .flatMap((structure) => {
      const { id, position, yaw, stored } = structure;
      const kept = holdsStock(structure)
        ? Object.entries(stored!).map(([resource, amount]) => `${resource}${Math.ceil(amount - 1e-6)}`)
        : [];
      const used = woodAtWork(structure, wood).length;
      if (kept.length === 0 && used === 0) return [];
      return `${id}@${position.x},${position.z},${yaw ?? 0}:${kept.join()}/${used}`;
    })
    .join(';');
}

export function stockPoses(
  field: ValleyHeightfield,
  structures: Colony['structures']
): Map<StockPiece, PackedInstancePose[]> {
  const poses = new Map<StockPiece, PackedInstancePose[]>();
  const put = ({ piece, y, yaw }: StockPlace, x: number, z: number, ground: number, turn = 0): void => {
    const list = poses.get(piece) ?? [];
    list.push({ x, y: ground - 0.02 + y, z, yaw: yaw + turn, scale: 1 });
    poses.set(piece, list);
  };
  /** Des pièces rangées autour d’un ouvrage, qui tournent avec lui. */
  const putAround = ({ position, yaw: turn = 0 }: Colony['structures'][number], places: readonly StockPlace[]): void => {
    const [sin, cos] = [Math.sin(turn), Math.cos(turn)];
    for (const place of places) {
      const x = position.x + place.x * cos + place.z * sin;
      const z = position.z - place.x * sin + place.z * cos;
      put(place, x, z, sampleValleyHeight(field, x, z), turn);
    }
  };
  const wood = woodKept(structures);
  for (const structure of structures) putAround(structure, woodAtWork(structure, wood));
  for (const structure of structures.filter(holdsStock)) {
    const { kind, position, stored } = structure;
    if (isStockPile(kind)) {
      const ground = sampleValleyHeight(field, position.x, position.z);
      for (const place of stockLayout(kind, stored!)) put(place, position.x + place.x, position.z + place.z, ground);
      continue;
    }
    putAround(structure, warehouseLayout(stored!));
  }
  return poses;
}
