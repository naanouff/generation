import { TransformComponent, World, type Engine } from '@naanouff/w3dts-core';
import { NavAgentComponent } from '@naanouff/w3dts-ai-agents';
import { vec3 } from 'gl-matrix';
import { describe, expect, it } from 'vitest';
import { nightSeconds } from '../src/game/clock';
import { hutDoorPoint } from '../src/gameView/hutStay';
import { jobPostPoint } from '../src/gameView/jobPosts';
import { BODY_TURN_RATE } from '../src/mocup/blockout/inhabitantLook';
import { bakeValley, sampleValleyHeight } from '../src/mocup/blockout/valleyHeight';
import { CAMP } from '../src/mocup/layout';
import {
  attachInhabitantAgents,
  createValleyNavRuntime,
  createValleyNavSystems,
  NAV_WALK_SPEED,
  navAnimDelta,
  navTurnRate,
  navWalkSpeed,
  setValleyInhabitantDrives,
  setValleyPace,
  setValleyPaused,
  setValleyWalkSpeed,
  spawnCampNavSurface,
} from '../src/mocup/navRuntime';

const STEP = 1 / 60;

describe('camp nav drive', () => {
  it('sends a wandering inhabitant to their hut door when night work ends', () => {
    const field = bakeValley();
    const runtime = createValleyNavRuntime(field);
    const world = new World();
    spawnCampNavSurface(world, field, runtime);

    const start = CAMP.inhabitants[0]!;
    const walker = spawnAgent(world, field, start.x, start.z);
    attachInhabitantAgents(world, [walker]);

    const wanderGoal = { x: 8.2, z: -6.4 };
    const agent = world.getComponent(walker, NavAgentComponent)!;
    agent.destination = vec3.fromValues(
      wanderGoal.x,
      sampleValleyHeight(field, wanderGoal.x, wanderGoal.z),
      wanderGoal.z
    );
    agent.path = [
      vec3.fromValues(start.x, sampleValleyHeight(field, start.x, start.z), start.z),
      vec3.fromValues(wanderGoal.x, sampleValleyHeight(field, wanderGoal.x, wanderGoal.z), wanderGoal.z),
    ];
    agent.pathIndex = 1;

    const systems = createValleyNavSystems(runtime, null as unknown as Engine);
    for (let frame = 0; frame < 8; frame += 1) {
      for (const system of systems) system(world, STEP, frame * STEP);
    }

    const door = hutDoorPoint(0);
    setValleyInhabitantDrives(
      runtime,
      new Map([
        [
          walker,
          {
            visible: true,
            destination: [door.x, sampleValleyHeight(field, door.x, door.z), door.z],
            wander: false,
          },
        ],
      ])
    );

    for (let frame = 0; frame < Math.round(6 / STEP); frame += 1) {
      for (const system of systems) system(world, STEP, frame * STEP);
    }

    const pose = positionOf(world, walker);
    expect(agent.destination).not.toBeNull();
    expect(Math.hypot(agent.destination![0] - door.x, agent.destination![2] - door.z)).toBeLessThan(0.2);
    expect(Math.hypot(pose.x - door.x, pose.z - door.z)).toBeLessThan(0.9);
  });

  it('redirects every inhabitant to a hut door when several wander plans are in flight', () => {
    const field = bakeValley();
    const runtime = createValleyNavRuntime(field);
    const world = new World();
    spawnCampNavSurface(world, field, runtime);

    const walkers = CAMP.inhabitants.slice(0, 3).map((person) => spawnAgent(world, field, person.x, person.z));
    attachInhabitantAgents(world, walkers);

    for (const [index, walker] of walkers.entries()) {
      const start = CAMP.inhabitants[index]!;
      const wanderGoal = { x: 7.4 - index, z: -5.8 - index * 0.4 };
      const agent = world.getComponent(walker, NavAgentComponent)!;
      agent.destination = vec3.fromValues(
        wanderGoal.x,
        sampleValleyHeight(field, wanderGoal.x, wanderGoal.z),
        wanderGoal.z
      );
      agent.path = [
        vec3.fromValues(start.x, sampleValleyHeight(field, start.x, start.z), start.z),
        vec3.fromValues(
          wanderGoal.x,
          sampleValleyHeight(field, wanderGoal.x, wanderGoal.z),
          wanderGoal.z
        ),
      ];
      agent.pathIndex = 1;
    }

    const systems = createValleyNavSystems(runtime, null as unknown as Engine);
    const drives = new Map(
      walkers.map((walker, slot) => {
        const door = hutDoorPoint(0, slot);
        return [
          walker,
          {
            visible: true,
            destination: [door.x, sampleValleyHeight(field, door.x, door.z), door.z] as [number, number, number],
            wander: false,
          },
        ] as const;
      })
    );
    setValleyInhabitantDrives(runtime, drives);

    for (let frame = 0; frame < Math.round(5 / STEP); frame += 1) {
      for (const system of systems) system(world, STEP, frame * STEP);
    }

    for (const [slot, walker] of walkers.entries()) {
      const door = hutDoorPoint(0, slot);
      const agent = world.getComponent(walker, NavAgentComponent)!;
      expect(agent.destination).not.toBeNull();
      expect(Math.hypot(agent.destination![0] - door.x, agent.destination![2] - door.z)).toBeLessThan(0.35);
    }
  });

  it('still paths to a hut door when a housed inhabitant is already hidden there', () => {
    const field = bakeValley();
    const runtime = createValleyNavRuntime(field);
    const world = new World();
    spawnCampNavSurface(world, field, runtime);

    const door = hutDoorPoint(0);
    const sleeper = spawnAgent(world, field, door.x, door.z);
    const walkerStart = CAMP.inhabitants[3]!;
    const walker = spawnAgent(world, field, walkerStart.x, walkerStart.z);
    attachInhabitantAgents(world, [sleeper, walker]);

    setValleyInhabitantDrives(
      runtime,
      new Map([
        [sleeper, { visible: false, destination: null, wander: false }],
        [
          walker,
          {
            visible: true,
            destination: [door.x, sampleValleyHeight(field, door.x, door.z), door.z],
            wander: false,
          },
        ],
      ])
    );

    const systems = createValleyNavSystems(runtime, null as unknown as Engine);
    for (let frame = 0; frame < Math.round(6 / STEP); frame += 1) {
      for (const system of systems) system(world, STEP, frame * STEP);
    }

    const pose = positionOf(world, walker);
    expect(Math.hypot(pose.x - door.x, pose.z - door.z)).toBeLessThan(1.2);
  });

  it('leaves a hidden sleeper in place when a walker overlaps the hut door', () => {
    const field = bakeValley();
    const runtime = createValleyNavRuntime(field);
    const world = new World();
    spawnCampNavSurface(world, field, runtime);

    const door = hutDoorPoint(0);
    const sleeper = spawnAgent(world, field, door.x, door.z);
    const walker = spawnAgent(world, field, door.x + 0.2, door.z);
    attachInhabitantAgents(world, [sleeper, walker]);

    setValleyInhabitantDrives(
      runtime,
      new Map([
        [sleeper, { visible: false, destination: null, wander: false }],
        [
          walker,
          {
            visible: true,
            destination: [door.x, sampleValleyHeight(field, door.x, door.z), door.z],
            wander: false,
          },
        ],
      ])
    );

    const systems = createValleyNavSystems(runtime, null as unknown as Engine);
    for (let frame = 0; frame < 12; frame += 1) {
      for (const system of systems) system(world, STEP, frame * STEP);
    }

    const hidden = positionOf(world, sleeper);
    expect(Math.hypot(hidden.x - door.x, hidden.z - door.z)).toBeLessThan(0.05);
  });

  it('walks faster when the colony clock runs at speed 4', () => {
    expect(navWalkSpeed(1)).toBe(NAV_WALK_SPEED);
    expect(navWalkSpeed(4)).toBe(NAV_WALK_SPEED * 4);
    expect(navWalkSpeed(4, true)).toBe(0);
    expect(navTurnRate(NAV_WALK_SPEED * 4)).toBe(BODY_TURN_RATE * 4);
    expect(navAnimDelta(STEP, 4)).toBeCloseTo(STEP * 4);
    expect(navAnimDelta(STEP, 1)).toBeCloseTo(STEP);
    expect(navAnimDelta(STEP, 4, true)).toBe(0);
  });

  it('holds a walker in place while the colony is paused', () => {
    const field = bakeValley();
    const runtime = createValleyNavRuntime(field);
    const world = new World();
    spawnCampNavSurface(world, field, runtime);

    const start = CAMP.inhabitants[0]!;
    const walker = spawnAgent(world, field, start.x, start.z);
    attachInhabitantAgents(world, [walker]);
    const door = hutDoorPoint(0);
    setValleyInhabitantDrives(
      runtime,
      new Map([
        [
          walker,
          {
            visible: true,
            destination: [door.x, sampleValleyHeight(field, door.x, door.z), door.z],
            wander: false,
          },
        ],
      ])
    );

    const systems = createValleyNavSystems(runtime, null as unknown as Engine);
    for (let frame = 0; frame < 30; frame += 1) {
      for (const system of systems) system(world, STEP, frame * STEP);
    }
    const moving = positionOf(world, walker);
    setValleyPaused(runtime, true);
    const held = positionOf(world, walker);
    for (let frame = 0; frame < 60; frame += 1) {
      for (const system of systems) system(world, STEP, frame * STEP);
    }
    const after = positionOf(world, walker);
    expect(Math.hypot(moving.x - start.x, moving.z - start.z)).toBeGreaterThan(0.05);
    expect(after.x).toBeCloseTo(held.x, 5);
    expect(after.z).toBeCloseTo(held.z, 5);
  });

  it('lets a housed inhabitant reach the hut door before a speed-4 night ends', () => {
    const field = bakeValley();
    const runtime = createValleyNavRuntime(field);
    const world = new World();
    spawnCampNavSurface(world, field, runtime);

    const start = jobPostPoint('gathering');
    const walker = spawnAgent(world, field, start.x, start.z);
    attachInhabitantAgents(world, [walker]);
    setValleyWalkSpeed(world, 4);
    setValleyPace(runtime, 4);
    const door = hutDoorPoint(0);
    setValleyInhabitantDrives(
      runtime,
      new Map([
        [
          walker,
          {
            visible: true,
            destination: [door.x, sampleValleyHeight(field, door.x, door.z), door.z],
            wander: false,
          },
        ],
      ])
    );

    const systems = createValleyNavSystems(runtime, null as unknown as Engine);
    const frames = Math.round(nightSeconds(4) / STEP);
    for (let frame = 0; frame < frames; frame += 1) {
      for (const system of systems) system(world, STEP, frame * STEP);
    }

    const pose = positionOf(world, walker);
    expect(Math.hypot(pose.x - door.x, pose.z - door.z)).toBeLessThan(1.5);
  });

  it('lets every housed inhabitant reach their hut door before a speed-4 night ends', () => {
    const field = bakeValley();
    const runtime = createValleyNavRuntime(field);
    const world = new World();
    spawnCampNavSurface(world, field, runtime);

    const starts = [
      jobPostPoint('gathering'),
      jobPostPoint('wood'),
      jobPostPoint('hunting'),
      jobPostPoint('building'),
      { x: CAMP.inhabitants[4]!.x, z: CAMP.inhabitants[4]!.z },
      { x: CAMP.inhabitants[5]!.x, z: CAMP.inhabitants[5]!.z },
    ];
    const walkers = starts.map((start) => spawnAgent(world, field, start.x, start.z));
    attachInhabitantAgents(world, walkers);
    setValleyWalkSpeed(world, 4);
    setValleyPace(runtime, 4);

    const doors = walkers.map((_, index) => hutDoorPoint(Math.floor(index / 3), index % 3));
    setValleyInhabitantDrives(
      runtime,
      new Map(
        walkers.map((walker, index) => {
          const door = doors[index]!;
          return [
            walker,
            {
              visible: true,
              destination: [door.x, sampleValleyHeight(field, door.x, door.z), door.z] as [
                number,
                number,
                number,
              ],
              wander: false,
            },
          ] as const;
        })
      )
    );

    const systems = createValleyNavSystems(runtime, null as unknown as Engine);
    const frames = Math.round(nightSeconds(4) / STEP);
    for (let frame = 0; frame < frames; frame += 1) {
      for (const system of systems) system(world, STEP, frame * STEP);
    }

    for (const [index, walker] of walkers.entries()) {
      const door = doors[index]!;
      const pose = positionOf(world, walker);
      expect(Math.hypot(pose.x - door.x, pose.z - door.z)).toBeLessThan(1.5);
    }
  }, 20000);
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
