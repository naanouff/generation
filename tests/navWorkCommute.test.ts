import { TransformComponent, World, type Engine } from '@naanouff/w3dts-core';
import { NavAgentComponent } from '@naanouff/w3dts-ai-agents';
import { TriangleNavMesh } from '@naanouff/w3dts-navmesh';
import { vec3 } from 'gl-matrix';
import { describe, expect, it } from 'vitest';
import { GAME_DAY_SECONDS, workDayHours } from '../src/game/clock';
import { createCampNavMesh, planCampRoute } from '../src/mocup/blockout/campNavPlanner';
import { stepInhabitantGait } from '../src/mocup/blockout/inhabitantGait';
import { AGENT_SEPARATION } from '../src/mocup/blockout/inhabitantSeparation';
import {
  bakeCampNavMesh,
  campWorkSpot,
  isOnCampNavMesh,
  nearestCampNavPoint,
} from '../src/mocup/blockout/valleyNavMesh';
import { bakeValley, sampleValleyHeight } from '../src/mocup/blockout/valleyHeight';
import type { CampNavPlanner, CampNavPlanReply } from '../src/mocup/campNavPlannerClient';
import {
  attachInhabitantAgents,
  createValleyNavRuntime,
  createValleyNavSystems,
  setValleyInhabitantDrives,
  setValleyPace,
  setValleyWalkSpeed,
  spawnCampNavSurface,
  type InhabitantDrive,
} from '../src/mocup/navRuntime';
import { SETTLED_SPOTS, createSettledColony } from './support/settledCamp';

const STEP = 1 / 30;
const WORK_SECONDS = (workDayHours() / 24) * GAME_DAY_SECONDS;

describe('walk to work', () => {
  it('bakes a nav mesh where every triangle can be reached from the camp', () => {
    const baked = bakeCampNavMesh(bakeValley(), createSettledColony(1));
    const mesh = new TriangleNavMesh(baked.vertices, baked.indices);
    const seen = new Uint8Array(mesh.triangleCount);
    const stack = [0];
    seen[0] = 1;
    let reached = 0;
    while (stack.length > 0) {
      const triangle = stack.pop()!;
      reached += 1;
      for (const next of mesh.neighbors[triangle]!) {
        if (seen[next]) continue;
        seen[next] = 1;
        stack.push(next);
      }
    }
    expect(reached).toBe(mesh.triangleCount);
    expect(isOnCampNavMesh(1.1, 1)).toBe(true);
  });

  it('covers the whole step distance across several close waypoints', () => {
    const path = Array.from({ length: 12 }, (_, index) => [0, 0, index * 0.2]);
    const gait = stepInhabitantGait({
      position: [0, 0, 0],
      yaw: 0,
      path,
      pathIndex: 1,
      speed: 10,
      arrivalRadius: 0.05,
      deltaTime: 0.1,
      turnRate: 10,
    });
    expect(gait.position[2]).toBeCloseTo(1, 5);
  });

  it.each([1, 4])('gives four far workers most of a workday at their post at speed %i', (speed) => {
    const targets = [
      { x: 17.5, z: 3.8 },
      { x: 17.5, z: 3.8 },
      { x: 12.1, z: 2.6 },
      { x: 12.1, z: 2.6 },
    ].map((hint, index) => campWorkSpot(hint.x, hint.z, index % 2));
    const { run, positions } = crew(speed, targets, 0.25);
    const frames = Math.round(WORK_SECONDS / speed / STEP);
    const present = targets.map(() => 0);
    for (let frame = 0; frame < frames; frame += 1) {
      run(frame);
      positions().forEach((pose, index) => {
        const target = targets[index]!;
        if (Math.hypot(pose.x - target.x, pose.z - target.z) < 0.6) present[index]! += 1;
      });
    }
    for (const count of present) expect(count / frames).toBeGreaterThan(0.5);
  });

  it.each([1, 4])('lets a worker leave a crowd of strollers at speed %i', (speed) => {
    const field = bakeValley();
    const runtime = createValleyNavRuntime(field);
    const world = new World();
    spawnCampNavSurface(world, field, runtime);
    const target = nearestCampNavPoint(10.4, 4.2);
    const place = (x: number, z: number): number => {
      const entity = world.createEntity();
      const transform = new TransformComponent();
      vec3.set(transform.position, x, sampleValleyHeight(field, x, z), z);
      world.addComponent(entity, transform);
      return entity;
    };
    const worker = place(1.5, -0.6);
    const crowd = [place(2.4, -0.4), place(1.6, -1.6), place(2.3, 0.6), place(1.4, 0.4)];
    attachInhabitantAgents(world, [worker, ...crowd]);
    const drives = new Map<number, InhabitantDrive>([
      [worker, { visible: true, wander: false, destination: [target.x, sampleValleyHeight(field, target.x, target.z), target.z] }],
    ]);
    setValleyInhabitantDrives(runtime, drives);
    setValleyPace(runtime, speed);
    setValleyWalkSpeed(world, speed, false, runtime);
    const systems = createValleyNavSystems(runtime, null as unknown as Engine);
    for (let frame = 0; frame < Math.round(8 / speed / STEP); frame += 1) {
      for (const system of systems) system(world, STEP, frame * STEP);
    }
    const pose = world.getComponent(worker, TransformComponent)!.position;
    expect(Math.hypot(pose[0]! - target.x, pose[2]! - target.z)).toBeLessThan(0.6);
  });

  it('stands workers of the same place apart, on walkable ground', () => {
    bakeCampNavMesh(bakeValley(), createSettledColony(1));
    for (const hint of [{ x: 17.5, z: 3.8 }, { x: 8.2, z: -4.6 }]) {
      const spots = [0, 1, 2, 3].map((slot) => campWorkSpot(hint.x, hint.z, slot));
      expect(spots[0]).toEqual(nearestCampNavPoint(hint.x, hint.z));
      spots.forEach((spot, index) => {
        expect(isOnCampNavMesh(spot.x, spot.z)).toBe(true);
        expect(Math.hypot(spot.x - hint.x, spot.z - hint.z)).toBeLessThan(3.2);
        for (const other of spots.slice(index + 1)) {
          expect(Math.hypot(spot.x - other.x, spot.z - other.z)).toBeGreaterThanOrEqual(AGENT_SEPARATION - 1e-6);
        }
      });
    }
  });
});

function crew(speed: number, targets: Array<{ x: number; z: number }>, latency: number) {
  const field = bakeValley();
  const runtime = createValleyNavRuntime(field);
  const world = new World();
  spawnCampNavSurface(world, field, runtime);
  let clock = 0;
  runtime.planner = delayedPlanner(() => clock, latency);
  const entities = targets.map((_, index) => {
    const start = SETTLED_SPOTS[index % SETTLED_SPOTS.length]!;
    const entity = world.createEntity();
    const transform = new TransformComponent();
    vec3.set(transform.position, start.x + index * 0.3, sampleValleyHeight(field, start.x, start.z), start.z);
    world.addComponent(entity, transform);
    return entity;
  });
  attachInhabitantAgents(world, entities);
  const drives = new Map<number, InhabitantDrive>(
    entities.map((entity, index) => [
      entity,
      {
        visible: true,
        wander: false,
        destination: [
          targets[index]!.x,
          sampleValleyHeight(field, targets[index]!.x, targets[index]!.z),
          targets[index]!.z,
        ],
      },
    ])
  );
  setValleyInhabitantDrives(runtime, drives);
  setValleyPace(runtime, speed);
  setValleyWalkSpeed(world, speed, false, runtime);
  const systems = createValleyNavSystems(runtime, null as unknown as Engine);
  return {
    run(frame: number) {
      clock = frame * STEP;
      for (const system of systems) system(world, STEP, clock);
    },
    positions: () =>
      entities.map((entity) => {
        const transform = world.getComponent(entity, TransformComponent)!;
        expect(world.getComponent(entity, NavAgentComponent)).toBeDefined();
        return { x: transform.position[0]!, z: transform.position[2]! };
      }),
  };
}

function delayedPlanner(now: () => number, latency: number): CampNavPlanner {
  let mesh: TriangleNavMesh | null = null;
  let nextId = 1;
  let busyUntil = 0;
  const queue: Array<{ at: number; reply: CampNavPlanReply }> = [];
  return {
    start(bake) {
      mesh = createCampNavMesh(bake.vertices, bake.indices);
    },
    requestPlan(entity, start, reserved = [], destination = null) {
      const requestId = nextId++;
      busyUntil = Math.max(busyUntil, now()) + latency;
      queue.push({
        at: busyUntil,
        reply: { requestId, entity, ...planCampRoute(mesh!, start, destination, Math.random, reserved) },
      });
      return requestId;
    },
    drain() {
      const ready = queue.filter((entry) => entry.at <= now());
      for (const entry of ready) queue.splice(queue.indexOf(entry), 1);
      return ready.map((entry) => entry.reply);
    },
  };
}
