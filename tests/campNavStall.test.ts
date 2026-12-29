import { TransformComponent, World, type Engine } from '@naanouff/w3dts-core';
import { NavAgentComponent } from '@naanouff/w3dts-ai-agents';
import { vec3 } from 'gl-matrix';
import { describe, expect, it } from 'vitest';
import { bakeValley, sampleValleyHeight } from '../src/mocup/blockout/valleyHeight';
import { isCampWalkable } from '../src/mocup/blockout/valleyNavMesh';
import {
  attachInhabitantAgents,
  createValleyNavRuntime,
  createValleyNavSystems,
  spawnCampNavSurface,
} from '../src/mocup/navRuntime';

const STEP = 1 / 60;

describe('camp nav stall', () => {
  it('replans a walker blocked by an idle inhabitant on its path', () => {
    const field = bakeValley();
    const lane = openLane();
    const runtime = createValleyNavRuntime(field);
    const world = new World();
    spawnCampNavSurface(world, field, runtime);

    const walker = spawnAgent(world, field, lane.start.x, lane.start.z);
    const idle = spawnAgent(world, field, lane.block.x, lane.block.z);
    attachInhabitantAgents(world, [walker, idle]);

    const walkerAgent = world.getComponent(walker, NavAgentComponent)!;
    const idleAgent = world.getComponent(idle, NavAgentComponent)!;
    walkerAgent.destination = vec3.fromValues(lane.goal.x, sampleValleyHeight(field, lane.goal.x, lane.goal.z), lane.goal.z);
    walkerAgent.path = [
      vec3.fromValues(lane.start.x, sampleValleyHeight(field, lane.start.x, lane.start.z), lane.start.z),
      vec3.fromValues(lane.block.x, sampleValleyHeight(field, lane.block.x, lane.block.z), lane.block.z),
      vec3.fromValues(lane.goal.x, sampleValleyHeight(field, lane.goal.x, lane.goal.z), lane.goal.z),
    ];
    walkerAgent.pathIndex = 1;
    idleAgent.destination = vec3.fromValues(lane.block.x, sampleValleyHeight(field, lane.block.x, lane.block.z), lane.block.z);
    idleAgent.path = [idleAgent.destination];
    idleAgent.pathIndex = 1;

    const systems = createValleyNavSystems(runtime, null as unknown as Engine);
    const start = positionOf(world, walker);
    const idlePose = positionOf(world, idle);
    let replanned = false;
    let moved = 0;

    for (let frame = 0; frame < Math.round(4 / STEP); frame += 1) {
      for (const system of systems) system(world, STEP, frame * STEP);
      holdIdle(world, idle, idlePose);
      if (runtime.pendingPlans.has(walker) || walkerAgent.path.length !== 3) replanned = true;
      moved = Math.max(moved, Math.hypot(positionOf(world, walker).x - start.x, positionOf(world, walker).z - start.z));
    }

    expect(replanned).toBe(true);
    expect(moved).toBeGreaterThan(0.3);
  }, 40000);
});

function spawnAgent(world: World, field: ReturnType<typeof bakeValley>, x: number, z: number): number {
  const entity = world.createEntity();
  const transform = new TransformComponent();
  transform.position[0] = x;
  transform.position[1] = sampleValleyHeight(field, x, z);
  transform.position[2] = z;
  transform.updateLocalTransform();
  world.addComponent(entity, transform);
  return entity;
}

function positionOf(world: World, entity: number): { x: number; z: number } {
  const transform = world.getComponent(entity, TransformComponent)!;
  return { x: transform.position[0], z: transform.position[2] };
}

function holdIdle(world: World, entity: number, pose: { x: number; z: number }): void {
  const transform = world.getComponent(entity, TransformComponent)!;
  const agent = world.getComponent(entity, NavAgentComponent)!;
  transform.position[0] = pose.x;
  transform.position[2] = pose.z;
  transform.updateLocalTransform();
  agent.pathIndex = agent.path.length;
}

function openLane(): {
  start: { x: number; z: number };
  block: { x: number; z: number };
  goal: { x: number; z: number };
} {
  for (let z = -8; z <= 8; z += 0.5) {
    for (let x = -8; x <= 6; x += 0.5) {
      const start = { x, z };
      const block = { x: x + 1.2, z };
      const goal = { x: x + 3.4, z };
      if (isCampWalkable(start.x, start.z) && isCampWalkable(block.x, block.z) && isCampWalkable(goal.x, goal.z)) {
        return { start, block, goal };
      }
    }
  }
  throw new Error('no open camp lane');
}
