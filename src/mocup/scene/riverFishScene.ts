import { TransformComponent, type ResourceManager, type Scene, type World } from '@naanouff/w3dts-core';
import { quat, vec3 } from 'gl-matrix';
import { applyMeshVisibility } from '../blockout/meshVisibility';
import { PoseMixer } from '../blockout/poseMixer';
import { FISH_DEPTH, FISH_LENGTH, fishSwim, RIVER_FISH_COUNT } from '../blockout/riverFish';
import { loadSkinnedModel, spawnSkinnedModel, type SkinnedBody } from '../blockout/skinnedModel';
import { sampleRiverWaterHeight } from '../blockout/valleyElevation';

const FISH_URL = '/models/animal-poisson.glb';
const MAX_FRAME_SECONDS = 0.1;
/** Mètres parcourus pendant un battement complet du clip `Nage`. */
const STROKE_METERS = 0.55;

export type RiverFishHandle = {
  fish: Array<{ body: SkinnedBody; mixer: PoseMixer; size: number }>;
  seconds: number;
  lastMs: number;
  shown: boolean;
};

/** Des poissons pour l’œil : ils disent où l’eau est vivante, la pêche compte à part. */
export async function spawnRiverFish(
  scene: Scene,
  world: World,
  resourceManager: ResourceManager,
  device: GPUDevice
): Promise<RiverFishHandle> {
  const model = await loadSkinnedModel(resourceManager, device, { id: 'animal-fish', url: FISH_URL });
  const fish = Array.from({ length: RIVER_FISH_COUNT }, (_, index) => {
    const body = spawnSkinnedModel({ scene, world, resourceManager, device }, `fish-${index}`, model, model.parsed.clips);
    const mixer = new PoseMixer(body.player.clips, () => null);
    body.player.source = mixer;
    applyMeshVisibility(world, body.meshNode, false);
    return { body, mixer, size: 0.85 + 0.3 * ((index * 0.618) % 1) };
  });
  return { fish, seconds: 0, lastMs: 0, shown: false };
}

/** `pace` vaut 0 en pause. Sous la glace, on ne les voit plus. */
export function syncRiverFish(
  handle: RiverFishHandle,
  world: World,
  { pace, riverFrozen }: { pace: number; riverFrozen: boolean },
  nowMs: number
): void {
  handle.seconds += Math.min(MAX_FRAME_SECONDS, Math.max(0, (nowMs - handle.lastMs) / 1000)) * pace;
  handle.lastMs = nowMs;
  if (handle.shown === riverFrozen) {
    handle.shown = !riverFrozen;
    for (const { body } of handle.fish) applyMeshVisibility(world, body.meshNode, handle.shown, false);
  }
  if (!handle.shown) return;
  handle.fish.forEach(({ body, mixer, size }, index) => {
    const { x, z, yaw, speed, rise, pitch } = fishSwim(index, handle.seconds);
    mixer.setPose({ poseId: 0, transition: 0, layers: [{ clip: 'Nage', weight: 1 }], rate: 0.5 + speed / STROKE_METERS + rise * 3, strideRate: 0 });
    const transform = world.getComponent(body.root.entityId, TransformComponent);
    if (!transform) return;
    const scale = FISH_LENGTH * size;
    vec3.set(transform.position, x, sampleRiverWaterHeight(x, z) - FISH_DEPTH + rise, z);
    quat.setAxisAngle(transform.rotation, [0, 1, 0], yaw);
    quat.rotateX(transform.rotation, transform.rotation, -pitch);
    vec3.set(transform.scale, scale, scale, scale);
    transform.updateLocalTransform();
  });
}
