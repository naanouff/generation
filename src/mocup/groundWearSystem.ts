import {
  TransformComponent,
  type ResourceManager,
  type System,
} from '@naanouff/w3dts-core';
import { NavAgentComponent } from '@naanouff/w3dts-ai-agents';
import type { GrassLodHandle } from './blockout/grassField';
import {
  GROUND_WEAR_CHUNKS_PER_FRAME,
  consumeGroundWearUpload,
  stampGroundWearSegment,
  stepGroundWear,
  takeDirtyGrassChunks,
} from './blockout/groundWear';
import { uploadValleyPathMask } from './blockout/groundWearGpu';
import type { MeadowScatterHandle } from './blockout/meadowScatter';
import { isHiddenDrive } from './navCrowdStep';
import type { ValleyNavRuntime } from './navRuntime';

export function createGroundWearSystem(
  runtime: ValleyNavRuntime,
  resourceManager: ResourceManager | null,
  device: GPUDevice | null,
  grassLod: GrassLodHandle | null,
  meadowScatter: MeadowScatterHandle | null
): System {
  const last = new Map<number, { x: number; z: number }>();

  return (world, deltaTime) => {
    const clock = { deltaTime, paused: runtime.paused, pace: runtime.pace };
    const agents = world.query<[TransformComponent, NavAgentComponent]>([
      TransformComponent,
      NavAgentComponent,
    ]);

    for (const [entity, [transform]] of agents.iter()) {
      const x = transform.position[0];
      const z = transform.position[2];
      if (isHiddenDrive(runtime, entity) || runtime.paused) {
        last.delete(entity);
        continue;
      }
      const previous = last.get(entity);
      if (previous) stampGroundWearSegment(previous.x, previous.z, x, z, clock);
      last.set(entity, { x, z });
    }

    stepGroundWear(clock);
    const dirtyChunks = takeDirtyGrassChunks(GROUND_WEAR_CHUNKS_PER_FRAME);
    if (resourceManager && device && consumeGroundWearUpload(deltaTime)) {
      uploadValleyPathMask(resourceManager, device);
    }
    if (dirtyChunks.length === 0) return;
    grassLod?.syncWear(dirtyChunks);
    meadowScatter?.syncWear();
  };
}
