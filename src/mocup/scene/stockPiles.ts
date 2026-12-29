import {
  InstancedMeshComponent,
  Mesh,
  SceneNode,
  type ResourceManager,
  type Scene,
  type World,
} from '@naanouff/w3dts-core';
import type { Colony } from '../../game/colony';
import { parsePartsGlb } from '../blockout/hutGlb';
import { outdoorMaterial } from '../blockout/materials';
import { MEADOW_SCATTER_STRIDE, packMeadowScatterInstances, type PackedInstancePose } from '../blockout/meadowScatter';
import { fetchModelBuffer } from '../blockout/modelPrefetch';
import { isStockPile, STOCK_PIECES, stockLayout, type StockPiece } from '../blockout/stockLayout';
import { uploadGlbTexture } from '../blockout/uploadGlbTexture';
import { sampleValleyHeight, type ValleyHeightfield } from '../blockout/valleyHeight';

export const STOCK_MODEL_URL = '/models/r8-s10-reserves.glb';

/** Plus qu’aucune réserve pleine ne demande d’une même pièce. */
const PIECE_CAPACITY = 64;

export type StockPileHandle = {
  pieces: Map<StockPiece, { instanced: InstancedMeshComponent; buffer: GPUBuffer; poses: PackedInstancePose[] }>;
  signature: string;
};

export async function spawnStockPiles(
  scene: Scene,
  world: World,
  resourceManager: ResourceManager,
  device: GPUDevice
): Promise<StockPileHandle> {
  const parts = parsePartsGlb(await fetchModelBuffer(STOCK_MODEL_URL));
  const texture = await uploadGlbTexture(device, parts[0]!.mesh.textureImage);
  const material = outdoorMaterial(resourceManager, 'r8-s10', texture, false);
  const pieces: StockPileHandle['pieces'] = new Map();
  for (const piece of STOCK_PIECES) {
    const part = parts.find(({ name }) => name === piece);
    if (!part) throw new Error(`Le modèle des réserves n’a pas de pièce ${piece}.`);
    const mesh = new Mesh(part.mesh.vertices, part.mesh.indices, `stock-${piece}`);
    resourceManager.uploadMesh(mesh);
    const buffer = device.createBuffer({
      label: `Stock-${piece}`,
      size: PIECE_CAPACITY * MEADOW_SCATTER_STRIDE * 4,
      usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST,
    });
    const node = new SceneNode(`Stock-${piece}`, world);
    scene.add(node);
    const instanced = new InstancedMeshComponent(mesh, material, buffer, 0, Number.POSITIVE_INFINITY, 0, undefined, undefined, true);
    instanced.castShadow = true;
    world.addComponent(node.entityId, instanced);
    pieces.set(piece, { instanced, buffer, poses: [] });
  }
  return { pieces, signature: '' };
}

/** Ce qu’on voit au sol est ce qu’il reste : chaque pièce apparaît et disparaît avec la réserve. */
export function syncStockPiles(
  handle: StockPileHandle,
  device: GPUDevice,
  field: ValleyHeightfield,
  structures: Colony['structures']
): void {
  const poses = stockPoses(field, structures);
  const signature = [...poses].map(([piece, { length }]) => `${piece}:${length}`).join();
  if (signature === handle.signature) return;
  handle.signature = signature;
  for (const [piece, entry] of handle.pieces) {
    const shown = (poses.get(piece) ?? []).slice(0, PIECE_CAPACITY);
    const packed = packMeadowScatterInstances(shown);
    if (packed.byteLength > 0) {
      device.queue.writeBuffer(entry.buffer, 0, packed.buffer as ArrayBuffer, packed.byteOffset, packed.byteLength);
    }
    entry.instanced.instanceCount = shown.length;
    entry.poses = shown;
  }
}

export function stockPoses(
  field: ValleyHeightfield,
  structures: Colony['structures']
): Map<StockPiece, PackedInstancePose[]> {
  const poses = new Map<StockPiece, PackedInstancePose[]>();
  for (const { kind, state, stored, position } of structures) {
    if (state !== 'standing' || !stored || !isStockPile(kind)) continue;
    const ground = sampleValleyHeight(field, position.x, position.z) - 0.02;
    for (const { piece, x, y, z, yaw } of stockLayout(kind, stored)) {
      const list = poses.get(piece) ?? [];
      list.push({ x: position.x + x, y: ground + y, z: position.z + z, yaw, scale: 1 });
      poses.set(piece, list);
    }
  }
  return poses;
}
