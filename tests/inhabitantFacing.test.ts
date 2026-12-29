import { describe, expect, it } from 'vitest';
import { BODY_TURN_RATE } from '../src/mocup/blockout/inhabitantLook';
import { stepInhabitantGait } from '../src/mocup/blockout/inhabitantGait';
import {
  FACE_RANGE,
  agentsFaceEachOther,
  chooseFacingYielders,
  YIELD_MAX_SECONDS,
  refreshFacingYields,
  stepFacingTurnBack,
  type FacingAgent,
  type FacingYield,
} from '../src/mocup/blockout/inhabitantFacing';
import {
  AGENT_SEPARATION,
  separateInhabitantPositions,
  type InhabitantWalkable,
} from '../src/mocup/blockout/inhabitantSeparation';
import { avoidInhabitantStep } from '../src/mocup/blockout/inhabitantAvoidance';
import { wrapAngle } from '../src/mocup/blockout/navPath';
import { planCampRoute } from '../src/mocup/blockout/campNavPlanner';
import { bakeValley } from '../src/mocup/blockout/valleyHeight';
import { bakeCampNavMesh } from '../src/mocup/blockout/valleyNavMesh';
import { TriangleNavMesh } from '@naanouff/w3dts-navmesh';
import { createSettledColony } from './support/settledCamp';

const WALK_SPEED = 1.3;
const ARRIVAL_RADIUS = 0.18;
const STEP = 1 / 60;

type Walker = FacingAgent & {
  path: Array<[number, number, number]>;
  pathIndex: number;
};

describe('inhabitant facing', () => {
  it('sees two walking inhabitants heading toward each other', () => {
    const left = walker(1, -1.1, 0, Math.PI / 2, [[2, 0, 0]]);
    const right = walker(2, 1.1, 0, -Math.PI / 2, [[-2, 0, 0]]);

    expect(agentsFaceEachOther(left, right)).toBe(true);
    expect(FACE_RANGE).toBeGreaterThan(AGENT_SEPARATION);
  });

  it('does not treat a walker and a standing neighbour as a facing pair', () => {
    const moving = walker(1, -1.1, 0, Math.PI / 2, [[2, 0, 0]]);
    const standing = { ...walker(2, 1.1, 0, -Math.PI / 2, []), walking: false };

    expect(agentsFaceEachOther(moving, standing)).toBe(false);
  });

  it('asks the higher id of a facing pair to turn around', () => {
    const left = walker(1, -1.1, 0, Math.PI / 2, [[2, 0, 0]]);
    const right = walker(2, 1.1, 0, -Math.PI / 2, [[-2, 0, 0]]);

    expect([...chooseFacingYielders([left, right])]).toEqual([2]);
  });

  it('turns the yielding inhabitant around before walking back', () => {
    const startYaw = -Math.PI / 2;
    const turning = stepFacingTurnBack({
      position: { x: 1.1, z: 0 },
      yaw: startYaw,
      reverseYaw: startYaw + Math.PI,
      speed: WALK_SPEED,
      deltaTime: 0.1,
      turnRate: BODY_TURN_RATE,
    });

    expect(turning.translating).toBe(false);
    expect(turning.position.x).toBeCloseTo(1.1, 5);
    expect(Math.abs(wrapAngle(turning.yaw - startYaw))).toBeGreaterThan(0.1);

    const walking = stepFacingTurnBack({
      position: { x: 1.1, z: 0 },
      yaw: startYaw + Math.PI,
      reverseYaw: startYaw + Math.PI,
      speed: WALK_SPEED,
      deltaTime: 0.1,
      turnRate: BODY_TURN_RATE,
    });

    expect(walking.translating).toBe(true);
    expect(walking.position.x).toBeGreaterThan(1.1);
  });

  it('ends a yield after the maximum duration', () => {
    const left = walker(1, -1.1, 0, Math.PI / 2, [[2, 0, 0]]);
    const right = walker(2, 1.1, 0, -Math.PI / 2, [[-2, 0, 0]]);
    const yields = new Map<number, FacingYield>();

    refreshFacingYields([left, right], yields, 0);
    expect(yields.has(2)).toBe(true);

    refreshFacingYields([left, right], yields, YIELD_MAX_SECONDS);
    expect(yields.has(2)).toBe(false);

    refreshFacingYields([left, right], yields, STEP);
    expect(yields.has(2)).toBe(false);
  });

  it('ends a yield when the back step is blocked', () => {
    const left = walker(1, -1.1, 0, Math.PI / 2, [[2, 0, 0]]);
    const right = walker(2, 1.1, 0, -Math.PI / 2, [[-2, 0, 0]]);
    const yields = new Map<number, FacingYield>();

    refreshFacingYields([left, right], yields, 0);
    expect(yields.has(2)).toBe(true);

    refreshFacingYields([left, right], yields, STEP, new Set([2]));
    expect(yields.has(2)).toBe(false);
  });

  it('makes one of two facing inhabitants turn around in a corridor too narrow to pass', () => {
    const walkers = [
      walker(1, -2, 0, Math.PI / 2, [[2, 0, 0]]),
      walker(2, 2, 0, -Math.PI / 2, [[-2, 0, 0]]),
    ];
    const corridor: InhabitantWalkable = (_x, z) => Math.abs(z) <= 0.35;

    const report = simulate(walkers, 6, corridor);

    expect(report.turnedIds).toContain(2);
    expect(walkers[1]!.x).toBeGreaterThan(2.15);
    expect(walkers[0]!.x).toBeLessThan(walkers[1]!.x);
    expect(pairDistance(walkers[0]!, walkers[1]!)).toBeGreaterThanOrEqual(AGENT_SEPARATION - 1e-3);
  });

  it('makes one of three facing inhabitants turn around so the group does not stay locked', () => {
    const walkers = [
      walker(1, -2, 0, Math.PI / 2, [[2, 0, 0]]),
      walker(2, 2, 0, -Math.PI / 2, [[-2, 0, 0]]),
      walker(3, 0, -2, 0, [[0, 0, 2]]),
    ];

    const report = simulate(walkers, 6);

    expect(report.turnedIds.length).toBeGreaterThanOrEqual(1);
    const packed = walkers.filter((entry) => Math.hypot(entry.x, entry.z) < 1.1);
    expect(packed.length).toBeLessThan(3);
  });

  it('keeps two camp walkers from staying frozen after one turns around beside the wood stock', () => {
    const mesh = campMesh();
    const walkable: InhabitantWalkable = (x, z) => mesh.findTriangleContainingXZ(x, z) >= 0;
    const starts = [
      { id: 232, x: -1.13, z: 1.53, yaw: 1.6, dest: [11.67, 0, 6.92] as [number, number, number] },
      { id: 291, x: -0.26, z: 2.0, yaw: 0.96, dest: [-3.08, 0, 0.67] as [number, number, number] },
    ];
    const walkers = starts.map((start) => {
      const planned = planCampRoute(mesh, [start.x, 0, start.z], start.dest);
      return {
        id: start.id,
        x: start.x,
        z: start.z,
        yaw: start.yaw,
        walking: planned.path.length > 0,
        path: planned.path,
        pathIndex: 0,
      };
    });

    simulate(walkers, 5, walkable);

    expect(Math.hypot(walkers[0]!.x + 1.13, walkers[0]!.z - 1.53)).toBeGreaterThan(0.6);
    expect(Math.hypot(walkers[1]!.x + 0.26, walkers[1]!.z - 2.0)).toBeGreaterThan(0.6);
  });
});

function walker(
  id: number,
  x: number,
  z: number,
  yaw: number,
  path: Array<[number, number, number]>
): Walker {
  return { id, x, z, yaw, walking: path.length > 0, path, pathIndex: 0 };
}

function simulate(
  walkers: Walker[],
  seconds: number,
  walkable?: InhabitantWalkable
): { turnedIds: number[] } {
  const yields = new Map<number, FacingYield>();
  const turnedIds = new Set<number>();
  const steps = Math.round(seconds / STEP);
  for (let step = 0; step < steps; step += 1) {
    refreshFacingYields(walkers, yields);
    for (const id of yields.keys()) turnedIds.add(id);
    const intended = walkers.map((entry) => ({ x: entry.x, z: entry.z }));

    for (const [index, entry] of walkers.entries()) {
      const yielding = yields.get(entry.id);
      if (yielding) {
        const turned = stepFacingTurnBack({
          position: { x: entry.x, z: entry.z },
          yaw: entry.yaw,
          reverseYaw: yielding.reverseYaw,
          speed: WALK_SPEED,
          deltaTime: STEP,
          turnRate: BODY_TURN_RATE,
        });
        intended[index] = turned.position;
        entry.yaw = turned.yaw;
        continue;
      }
      if (entry.path.length === 0) continue;
      const gait = stepInhabitantGait({
        position: [entry.x, entry.path[0]?.[1] ?? 0, entry.z],
        yaw: entry.yaw,
        path: entry.path,
        pathIndex: entry.pathIndex,
        speed: WALK_SPEED,
        arrivalRadius: ARRIVAL_RADIUS,
        deltaTime: STEP,
        turnRate: BODY_TURN_RATE,
      });
      intended[index] = { x: gait.position[0], z: gait.position[2] };
      entry.yaw = gait.yaw;
      entry.pathIndex = gait.pathIndex;
    }

    for (const [index, entry] of walkers.entries()) {
      const others = walkers.filter((_, other) => other !== index);
      const avoided = avoidInhabitantStep(
        { x: entry.x, z: entry.z },
        intended[index]!,
        others,
        AGENT_SEPARATION,
        walkable
      );
      entry.x = avoided.x;
      entry.z = avoided.z;
    }

    if (closePairCount(walkers) >= 1) {
      const crowd = closePairCount(walkers) >= 2;
      for (let pass = 0; pass < 2; pass += 1) {
        for (const [index, entry] of walkers.entries()) {
          const others = walkers.filter((_, other) => other !== index);
          const from = { x: entry.x, z: entry.z };
          const target = crowd && entry.path.length > 0 ? intended[index]! : from;
          const avoided = avoidInhabitantStep(from, target, others, AGENT_SEPARATION, walkable);
          entry.x = avoided.x;
          entry.z = avoided.z;
        }
      }
    }

    const separated = separateInhabitantPositions(walkers, AGENT_SEPARATION, walkable);
    for (const [index, entry] of walkers.entries()) {
      entry.x = separated[index]!.x;
      entry.z = separated[index]!.z;
    }
  }
  return { turnedIds: [...turnedIds] };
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

function campMesh(): TriangleNavMesh {
  const baked = bakeCampNavMesh(bakeValley(), createSettledColony(1));
  return new TriangleNavMesh(baked.vertices, baked.indices);
}
