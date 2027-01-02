import {
  GltfAnimationPlayerComponent,
  TransformComponent,
  type ResourceManager,
  type System,
} from '@naanouff/w3dts-core';
import { NavAgentComponent } from '@naanouff/w3dts-ai-agents';
import { ADULT_GROUND_SINK, characterSize } from './blockout/inhabitantModels';
import type { InhabitantBody } from './layout';
import { InhabitantIkComponent, armIkForTool } from './blockout/inhabitantIk';
import { PoseMixer } from './blockout/poseMixer';
import { isGrounded } from './blockout/inhabitantLocomotion';
import { applyInhabitantLocomotion } from './blockout/inhabitantPose';
import { grassTramplers } from './blockout/grassTrample';
import { setValleyGrassTramplers } from './blockout/materials';
import { walkHeight } from './blockout/riverIce';
import { createChangeGate } from '../changeGate';
import { isHiddenDrive } from './navCrowdStep';
import { navAnimDelta } from './navPace';
import type { ValleyNavRuntime } from './navRuntime';

export function createGrassTrampleSystem(
  runtime: ValleyNavRuntime,
  resourceManager: ResourceManager | null
): System {
  const gate = createChangeGate();
  return (world) => {
    if (!resourceManager) return;
    const people: Array<{ x: number; z: number }> = [];
    const agents = world.query<[TransformComponent, NavAgentComponent]>([
      TransformComponent,
      NavAgentComponent,
    ]);
    for (const [entity, [transform]] of agents.iter()) {
      if (isHiddenDrive(runtime, entity)) continue;
      people.push({ x: transform.position[0], z: transform.position[2] });
    }
    const tramplers = grassTramplers(people, runtime.wildlife, runtime.cameraPlace);
    if (gate.changed(...tramplers.flat())) setValleyGrassTramplers(resourceManager, tramplers);
  };
}

const GRIP_SECONDS = 0.35;

export function createInhabitantPoseSystem(runtime: ValleyNavRuntime): System {
  return (world, deltaTime) => {
    const field = runtime.field;
    const agents = world.query<[TransformComponent, GltfAnimationPlayerComponent, NavAgentComponent]>([
      TransformComponent,
      GltfAnimationPlayerComponent,
      NavAgentComponent,
    ]);
    for (const [entity, [transform, player]] of agents.iter()) {
      // En pause, seul celui qui n’a encore aucune pose en reçoit une.
      if (runtime.paused && (player.source instanceof PoseMixer || !runtime.drives.has(entity))) continue;
      const groundY = walkHeight(field, transform.position[0], transform.position[2], runtime.riverFrozen);
      transform.position[1] = groundY - ADULT_GROUND_SINK;
      const animDelta = runtime.paused ? 0 : navAnimDelta(deltaTime, runtime.pace);
      const pose = applyInhabitantLocomotion({
        entity,
        transform,
        player,
        drive: runtime.drives.get(entity),
        deltaTime: animDelta,
        pace: runtime.pace,
        bodyScale: characterSize(world, entity, (runtime.drives.get(entity)?.body ?? 'corps-h-adulte') as InhabitantBody),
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
