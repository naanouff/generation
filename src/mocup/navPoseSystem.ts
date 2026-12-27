import {
  GltfAnimationPlayerComponent,
  TransformComponent,
  type ResourceManager,
  type System,
} from '@naanouff/w3dts-core';
import { NavAgentComponent } from '@naanouff/w3dts-ai-agents';
import { AnimationMixer, Blend1DMixer } from '@naanouff/w3dts-animation';
import {
  ADULT_GROUND_SINK,
  MALE_IDLE_CLIP,
  WALK_CLIP,
} from './blockout/inhabitantModels';
import { WALK_BLEND_SECONDS, stepWalkBlendSpeed } from './blockout/inhabitantGait';
import { emptyGrassTramplers, type GrassTrampler } from './blockout/grassTrample';
import { setValleyGrassTramplers } from './blockout/materials';
import { sampleValleyHeight } from './blockout/valleyHeight';
import { isHiddenDrive } from './navCrowdStep';
import { NAV_WALK_SPEED, navAnimDelta } from './navPace';
import type { ValleyNavRuntime } from './navRuntime';

export function createGrassTrampleSystem(
  runtime: ValleyNavRuntime,
  resourceManager: ResourceManager | null
): System {
  return (world) => {
    if (!resourceManager) return;
    const tramplers = emptyGrassTramplers();
    const agents = world.query<[TransformComponent, NavAgentComponent]>([
      TransformComponent,
      NavAgentComponent,
    ]);
    let index = 0;
    for (const [entity, [transform]] of agents.iter()) {
      if (index >= tramplers.length) break;
      if (isHiddenDrive(runtime, entity)) continue;
      tramplers[index] = [
        transform.position[0],
        transform.position[1],
        transform.position[2],
        1,
      ] as GrassTrampler;
      index += 1;
    }
    setValleyGrassTramplers(resourceManager, tramplers);
  };
}

export function createInhabitantPoseSystem(
  runtime: ValleyNavRuntime,
  translating: Map<number, boolean>
): System {
  return (world, deltaTime) => {
    if (runtime.paused) return;
    const field = runtime.field;
    const agents = world.query<[TransformComponent, GltfAnimationPlayerComponent]>([
      TransformComponent,
      GltfAnimationPlayerComponent,
    ]);
    for (const [entity, [transform, player]] of agents.iter()) {
      const groundY = sampleValleyHeight(field, transform.position[0], transform.position[2]);
      transform.position[1] = groundY - ADULT_GROUND_SINK;
      applyWalkBlend(player, translating.get(entity) === true, navAnimDelta(deltaTime, runtime.pace));
      transform.updateLocalTransform();
    }
  };
}

function applyWalkBlend(
  player: GltfAnimationPlayerComponent,
  translating: boolean,
  deltaTime: number
): void {
  const mixer = walkBlendMixer(player);
  if (!mixer) return;
  mixer.speed = stepWalkBlendSpeed({
    speed: mixer.speed,
    translating,
    deltaTime,
    blendSeconds: WALK_BLEND_SECONDS,
    walkSpeed: NAV_WALK_SPEED,
  });
}

function walkBlendMixer(player: GltfAnimationPlayerComponent): Blend1DMixer | null {
  if (player.mixer instanceof Blend1DMixer) return player.mixer;
  const idle = player.clips.find((clip) => clip.name === MALE_IDLE_CLIP);
  const walk = player.clips.find((clip) => clip.name === WALK_CLIP);
  if (!idle || !walk) return null;
  const mixer = new Blend1DMixer(idle, walk, NAV_WALK_SPEED);
  player.mixer = mixer as unknown as AnimationMixer;
  return mixer;
}
