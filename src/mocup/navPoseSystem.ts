import {
  GltfAnimationPlayerComponent,
  TransformComponent,
  type ResourceManager,
  type System,
} from '@naanouff/w3dts-core';
import { NavAgentComponent } from '@naanouff/w3dts-ai-agents';
import { ADULT_GROUND_SINK, characterScaleForModel } from './blockout/inhabitantModels';
import type { InhabitantBody } from './layout';
import { InhabitantIkComponent, armIkForTool } from './blockout/inhabitantIk';
import { isGrounded } from './blockout/inhabitantLocomotion';
import { applyInhabitantLocomotion } from './blockout/inhabitantPose';
import { emptyGrassTramplers, type GrassTrampler } from './blockout/grassTrample';
import { setValleyGrassTramplers } from './blockout/materials';
import { walkHeight } from './blockout/riverIce';
import { isHiddenDrive } from './navCrowdStep';
import { navAnimDelta } from './navPace';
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

const GRIP_SECONDS = 0.35;

export function createInhabitantPoseSystem(runtime: ValleyNavRuntime): System {
  return (world, deltaTime) => {
    if (runtime.paused) return;
    const field = runtime.field;
    const agents = world.query<[TransformComponent, GltfAnimationPlayerComponent, NavAgentComponent]>([
      TransformComponent,
      GltfAnimationPlayerComponent,
      NavAgentComponent,
    ]);
    for (const [entity, [transform, player]] of agents.iter()) {
      const groundY = walkHeight(field, transform.position[0], transform.position[2], runtime.riverFrozen);
      transform.position[1] = groundY - ADULT_GROUND_SINK;
      const animDelta = navAnimDelta(deltaTime, runtime.pace);
      const pose = applyInhabitantLocomotion({
        entity,
        transform,
        player,
        drive: runtime.drives.get(entity),
        deltaTime: animDelta,
        pace: runtime.pace,
        bodyScale: characterScaleForModel(
          (runtime.drives.get(entity)?.body ?? 'corps-h-adulte') as InhabitantBody
        ),
      });
      const ik = world.getComponent(entity, InhabitantIkComponent);
      if (ik) {
        const gripping = pose.state === 'Work' && armIkForTool(ik.tool).left;
        const step = animDelta / GRIP_SECONDS;
        ik.gripWeight = Math.min(1, Math.max(0, ik.gripWeight + (gripping ? step : -step)));
      }
      if (isGrounded(pose.state)) runtime.grounded.add(entity);
      else runtime.grounded.delete(entity);
      transform.updateLocalTransform();
    }
  };
}
