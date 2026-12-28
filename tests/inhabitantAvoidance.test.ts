import { TriangleNavMesh } from '@naanouff/w3dts-navmesh';
import { describe, expect, it } from 'vitest';
import { BODY_TURN_RATE } from '../src/mocup/blockout/inhabitantLook';
import { stepInhabitantGait } from '../src/mocup/blockout/inhabitantGait';
import {
  AGENT_SEPARATION,
  separateInhabitantPositions,
  type InhabitantWalkable,
} from '../src/mocup/blockout/inhabitantSeparation';
import { avoidInhabitantStep } from '../src/mocup/blockout/inhabitantAvoidance';
import { planCampRoute } from '../src/mocup/blockout/campNavPlanner';
import { bakeValley } from '../src/mocup/blockout/valleyHeight';
import { bakeCampNavMesh } from '../src/mocup/blockout/valleyNavMesh';
import { createSettledColony } from './support/settledCamp';

const WALK_SPEED = 1.3;
const ARRIVAL_RADIUS = 0.18;
const STEP = 1 / 60;

type Walker = {
  x: number;
  z: number;
  yaw: number;
  path: Array<[number, number, number]>;
  pathIndex: number;
};

describe('inhabitant avoidance', () => {
  it('lets two inhabitants walking toward each other avoid crossing through one another', () => {
    const walkers: Walker[] = [
      { x: -2, z: 0, yaw: Math.PI / 2, path: [[2, 0, 0]], pathIndex: 0 },
      { x: 2, z: 0, yaw: -Math.PI / 2, path: [[-2, 0, 0]], pathIndex: 0 },
    ];

    simulate(walkers, 8);

    expect(pairDistance(walkers[0]!, walkers[1]!)).toBeGreaterThanOrEqual(AGENT_SEPARATION - 1e-3);
  });

  it('lets a walker pass a standing neighbour and still reach the far side', () => {
    const walkers: Walker[] = [
      { x: -2, z: 0, yaw: Math.PI / 2, path: [[2, 0, 0]], pathIndex: 0 },
      { x: 0, z: 0, yaw: 0, path: [], pathIndex: 0 },
    ];

    simulate(walkers, 8);

    expect(walkers[0]!.x).toBeGreaterThan(1.2);
    expect(pairDistance(walkers[0]!, walkers[1]!)).toBeGreaterThanOrEqual(AGENT_SEPARATION - 1e-3);
  });

  it('spreads a jammed group so each walker can keep going toward its destination', () => {
    const walkers: Walker[] = [
      { x: 0.1, z: 0.1, yaw: 0, path: [[0, 0, 3]], pathIndex: 0 },
      { x: 0.3, z: -0.1, yaw: Math.PI, path: [[0, 0, -3]], pathIndex: 0 },
      { x: -0.2, z: 0.2, yaw: Math.PI / 2, path: [[3, 0, 0]], pathIndex: 0 },
      { x: 0.2, z: 0.25, yaw: -Math.PI / 2, path: [[-3, 0, 0]], pathIndex: 0 },
    ];

    simulate(walkers, 8);

    expect(walkers[0]!.z).toBeGreaterThan(1.2);
    expect(walkers[1]!.z).toBeLessThan(-1.2);
    expect(walkers[2]!.x).toBeGreaterThan(1.2);
    expect(walkers[3]!.x).toBeLessThan(-1.2);
    for (let i = 0; i < walkers.length; i += 1) {
      for (let j = i + 1; j < walkers.length; j += 1) {
        expect(pairDistance(walkers[i]!, walkers[j]!)).toBeGreaterThanOrEqual(AGENT_SEPARATION - 1e-3);
      }
    }
  });

  it('unjams inhabitants packed beside the hearth so they can resume their camp routes', () => {
    const mesh = campMesh();
    const walkable: InhabitantWalkable = (x, z) => mesh.findTriangleContainingXZ(x, z) >= 0;
    const starts: Array<{ x: number; z: number; dest: [number, number, number] }> = [
      { x: 2.64, z: 1.25, dest: [-0.17, 0, 10.58] },
      { x: 1.58, z: 1.5, dest: [8.5, 0, -3.1] },
      { x: 3.55, z: 1, dest: [5.83, 0, -7.17] },
      { x: 2.5, z: 0.4, dest: [4.83, 0, 4.58] },
      { x: 1.7, z: 0.52, dest: [-0.67, 0, 10.83] },
    ];
    const walkers: Walker[] = starts.map((start) => {
      const planned = planCampRoute(mesh, [start.x, 0, start.z], start.dest);
      return {
        x: start.x,
        z: start.z,
        yaw: 0,
        path: planned.path,
        pathIndex: 0,
      };
    });

    for (const walker of walkers) {
      expect(walkable(walker.x, walker.z)).toBe(true);
      expect(walker.path.length).toBeGreaterThan(1);
    }

    simulate(walkers, 8, walkable);

    const stillPacked = walkers.filter((walker) => Math.hypot(walker.x - 2.4, walker.z - 0.9) < 1.6);
    expect(stillPacked.length).toBeLessThan(3);
    for (const walker of walkers) {
      expect(walkable(walker.x, walker.z)).toBe(true);
    }
  }, 45_000);

  it('lets two inhabitants blocked beside the wood stock keep walking', () => {
    const mesh = campMesh();
    const walkable: InhabitantWalkable = (x, z) => mesh.findTriangleContainingXZ(x, z) >= 0;
    const starts: Array<{ x: number; z: number; dest: [number, number, number] }> = [
      { x: -1.13, z: 2.48, dest: [4.5, 0, -6.5] },
      { x: -1.27, z: 3.45, dest: [-6.5, 0, -4.5] },
    ];
    const walkers: Walker[] = starts.map((start) => {
      const planned = planCampRoute(mesh, [start.x, 0, start.z], start.dest);
      return { x: start.x, z: start.z, yaw: 0, path: planned.path, pathIndex: 0 };
    });

    simulate(walkers, 8, walkable);

    expect(Math.hypot(walkers[0]!.x + 1.13, walkers[0]!.z - 2.48)).toBeGreaterThan(1.5);
    expect(Math.hypot(walkers[1]!.x + 1.27, walkers[1]!.z - 3.45)).toBeGreaterThan(1.5);
  });
});

function simulate(walkers: Walker[], seconds: number, walkable?: InhabitantWalkable): void {
  const steps = Math.round(seconds / STEP);
  for (let step = 0; step < steps; step += 1) {
    const intended = walkers.map((walker) => ({ x: walker.x, z: walker.z }));
    for (const [index, walker] of walkers.entries()) {
      if (walker.path.length === 0) continue;
      const gait = stepInhabitantGait({
        position: [walker.x, walker.path[0]?.[1] ?? 0, walker.z],
        yaw: walker.yaw,
        path: walker.path,
        pathIndex: walker.pathIndex,
        speed: WALK_SPEED,
        arrivalRadius: ARRIVAL_RADIUS,
        deltaTime: STEP,
        turnRate: BODY_TURN_RATE,
      });
      intended[index] = { x: gait.position[0], z: gait.position[2] };
      walker.yaw = gait.yaw;
      walker.pathIndex = gait.pathIndex;
    }

    for (const [index, walker] of walkers.entries()) {
      const others = walkers.filter((_, other) => other !== index);
      const avoided = avoidInhabitantStep(
        { x: walker.x, z: walker.z },
        intended[index]!,
        others,
        AGENT_SEPARATION,
        walkable
      );
      walker.x = avoided.x;
      walker.z = avoided.z;
    }

    if (closePairCount(walkers) >= 1) {
      const crowd = closePairCount(walkers) >= 2;
      for (let pass = 0; pass < 2; pass += 1) {
        for (const [index, walker] of walkers.entries()) {
          const others = walkers.filter((_, other) => other !== index);
          const from = { x: walker.x, z: walker.z };
          const target = crowd && walker.path.length > 0 ? intended[index]! : from;
          const avoided = avoidInhabitantStep(from, target, others, AGENT_SEPARATION, walkable);
          walker.x = avoided.x;
          walker.z = avoided.z;
        }
      }
    }

    const separated = separateInhabitantPositions(walkers, AGENT_SEPARATION, walkable);
    for (const [index, walker] of walkers.entries()) {
      walker.x = separated[index]!.x;
      walker.z = separated[index]!.z;
    }
  }
}

function campMesh(): TriangleNavMesh {
  const baked = bakeCampNavMesh(bakeValley(), createSettledColony(1));
  return new TriangleNavMesh(baked.vertices, baked.indices);
}

function pairDistance(a: { x: number; z: number }, b: { x: number; z: number }): number {
  return Math.hypot(b.x - a.x, b.z - a.z);
}

function closePairCount(walkers: readonly { x: number; z: number }[]): number {
  let count = 0;
  for (let i = 0; i < walkers.length; i += 1) {
    for (let j = i + 1; j < walkers.length; j += 1) {
      if (pairDistance(walkers[i]!, walkers[j]!) < AGENT_SEPARATION + 0.05) count += 1;
    }
  }
  return count;
}
