import { RenderableComponent, TransformComponent, type SceneNode, type World } from '@naanouff/w3dts-core';
import type { PackedInstancePose } from '../blockout/meadowScatter';
import type { RainSurface } from '../blockout/rainSplashes';
import type { DynamicStructureHandle } from './dynamicStructures';
import type { ResourceNodeSceneHandle } from './resourceNodeScene';
import type { StockPileHandle } from './stockPiles';

type RainedOn = {
  world: World;
  resourceNodes: ResourceNodeSceneHandle;
  dynamicStructures: DynamicStructureHandle;
  stockPiles: StockPileHandle;
};

/** Un tas qui varie de moins de pièces garde les mêmes éclaboussures. */
const STOCK_STEP = 6;

/** Change dès qu’un arbre pousse ou tombe, qu’une construction se dresse ou qu’un tas grossit. */
export function rainSurfaceSignature(on: RainedOn): string {
  const built = [...on.dynamicStructures.applied].map(([id, scale]) => `${id}:${scale}`).join(',');
  const stocks = piledUp(on.stockPiles).map(({ poses }) => Math.ceil(poses.length / STOCK_STEP)).join(',');
  return `${plantsUnderRain(on.resourceNodes)}#${built}#${stocks}`;
}

const plantSignatures = new WeakMap<ResourceNodeSceneHandle, { applied: string; plants: string }>();

/** Une feuille de moins ne déplace aucun impact : seuls comptent la place, la taille et l’arbre devenu nu. */
function plantsUnderRain(nodes: ResourceNodeSceneHandle): string {
  const known = plantSignatures.get(nodes);
  if (known?.applied === nodes.appliedSignature) return known.plants;
  const plants = [...nodes.batches]
    .map(([url, { poses }]) => `${url}[${rainedPlants(poses).map(({ x, z, scale }) => `${x},${z},${scale}`).join(';')}]`)
    .join('|');
  plantSignatures.set(nodes, { applied: nodes.appliedSignature, plants });
  return plants;
}

/** Une goutte ne s’écrase pas sur des feuilles déjà tombées. */
function rainedPlants(poses: readonly PackedInstancePose[]): PackedInstancePose[] {
  return poses.filter(({ color }) => (color?.[1] ?? 1) > 0.6);
}

export function collectRainSurfaces(on: RainedOn): RainSurface[] {
  const plants = [...on.resourceNodes.batches.values()].map(({ loaded, poses }) => ({
    mesh: loaded.mesh,
    poses: rainedPlants(poses),
    shelters: false,
  }));
  const objects = [...on.dynamicStructures.nodes.values()].flatMap(({ node }) => {
    const mesh = on.world.getComponent(node.entityId, RenderableComponent)?.mesh;
    const transform = on.world.getComponent(node.entityId, TransformComponent);
    const scale = sizeOf(on.world, node);
    if (!mesh || !transform || scale <= 0) return [];
    const [x, y, z] = transform.position as [number, number, number];
    const yaw = 2 * Math.atan2(transform.rotation[1]!, transform.rotation[3]!);
    return [{ mesh, poses: [{ x, y, z, yaw, scale }], shelters: true }];
  });
  const stocks = piledUp(on.stockPiles).map(({ instanced, poses }) => ({ mesh: instanced.mesh, poses, shelters: false }));
  return [...plants, ...objects, ...stocks];
}

/** La pluie s’écrase sur les bûches, les pierres et les jarres ; les aliments sont trop petits pour compter. */
function piledUp({ pieces }: StockPileHandle) {
  return (['log', 'stone', 'jar'] as const).flatMap((piece) => pieces.get(piece) ?? []);
}

function sizeOf(world: World, node: SceneNode): number {
  return world.getComponent(node.entityId, TransformComponent)?.scale[0] ?? 0;
}
