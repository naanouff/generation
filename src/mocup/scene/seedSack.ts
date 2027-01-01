import type { ResourceManager, Scene, SceneNode, World } from '@naanouff/w3dts-core';
import type { Colony } from '../../game/colony';
import { VALLEY } from '../../game/model/valley';
import { hasSeeds } from '../../game/systems/seeds';
import { applyMeshVisibility } from '../blockout/meshVisibility';
import { loadUploadedProp, propPlacement } from '../blockout/propModels';
import { spawnMesh } from '../blockout/spawn';
import { sampleValleyHeight, type ValleyHeightfield } from '../blockout/valleyHeight';

const SACK = { id: 'r8-s14', url: '/models/r8-s14-sac-graines.glb' };
const HEIGHT = 0.5;

export type SeedSackHandle = { node: SceneNode; shown: boolean };

export async function spawnSeedSack(
  scene: Scene,
  world: World,
  resourceManager: ResourceManager,
  device: GPUDevice,
  field: ValleyHeightfield
): Promise<SeedSackHandle> {
  const { parsed, mesh, material } = await loadUploadedProp(resourceManager, device, SACK);
  const { x, z } = VALLEY.camp.seedSack;
  const pose = propPlacement({
    groundY: sampleValleyHeight(field, x, z),
    minY: parsed.min[1],
    maxY: parsed.max[1],
    targetHeight: HEIGHT,
    x,
    z,
    yaw: 0.6,
  });
  const node = spawnMesh(scene, world, resourceManager, 'SeedSack', mesh, material, { ...pose, scale: [pose.scale, pose.scale, pose.scale] });
  applyMeshVisibility(world, node, false);
  return { node, shown: false };
}

/** Le sac attend près des vivres, jusqu’au jour où l’on sème. */
export function syncSeedSack(handle: SeedSackHandle, world: World, colony: Colony): void {
  const shown = hasSeeds(colony);
  if (shown === handle.shown) return;
  handle.shown = shown;
  applyMeshVisibility(world, handle.node, shown);
}
