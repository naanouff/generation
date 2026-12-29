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
  type GroundTrail,
} from './blockout/groundWear';
import { ANIMAL_BODIES } from './blockout/animalMotion';
import { uploadValleyPathMask } from './blockout/groundWearGpu';
import type { MeadowScatterHandle } from './blockout/meadowScatter';
import { isHiddenDrive } from './navCrowdStep';
import type { ValleyNavRuntime } from './navRuntime';

/** Au-delà, le marcheur n’a pas marché : il a été replacé, ou une autre bête a pris sa place. */
const LONGEST_STEP_METERS = 2;

export function createGroundWearSystem(
  runtime: ValleyNavRuntime,
  resourceManager: ResourceManager | null,
  device: GPUDevice | null,
  grassLod: GrassLodHandle | null,
  meadowScatter: MeadowScatterHandle | null
): System {
  const last = new Map<number | string, { x: number; z: number }>();

  return (world, deltaTime) => {
    const clock = { deltaTime, paused: runtime.paused, pace: runtime.pace };
    const agents = world.query<[TransformComponent, NavAgentComponent]>([
      TransformComponent,
      NavAgentComponent,
    ]);

    const tread = (walker: number | string, x: number, z: number, touching: boolean, trail?: GroundTrail): void => {
      const previous = last.get(walker);
      last.delete(walker);
      if (!touching || runtime.paused) return;
      const leapt = previous && Math.hypot(x - previous.x, z - previous.z) > LONGEST_STEP_METERS;
      if (previous && !leapt) stampGroundWearSegment(previous.x, previous.z, x, z, clock, trail);
      last.set(walker, { x, z });
    };

    for (const [entity, [transform]] of agents.iter()) {
      tread(entity, transform.position[0], transform.position[2], !isHiddenDrive(runtime, entity));
    }
    for (const { id, kind, x, z, afloat } of runtime.wildlife) {
      tread(id, x, z, !afloat, ANIMAL_BODIES[kind].tread.trail);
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
