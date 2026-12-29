import { TransformComponent, type System, type World } from '@naanouff/w3dts-core';
import { NavAgentComponent } from '@naanouff/w3dts-ai-agents';
import { quat } from 'gl-matrix';
import { brakingDistance, stepInhabitantGait, stepStride } from './blockout/inhabitantGait';
import { avoidInhabitantStep } from './blockout/inhabitantAvoidance';
import {
  refreshFacingYields,
  releaseFacingYield,
  stepFacingTurnBack,
  type FacingAgent,
} from './blockout/inhabitantFacing';
import { turnToward } from './blockout/inhabitantLook';
import { yawToward } from './blockout/inhabitantWander';
import { createStallWatch, stepStallWatch } from './blockout/inhabitantStall';
import { restoreInhabitantPlacements } from './blockout/inhabitantPlacementGuard';
import { AGENT_SEPARATION, separateInhabitantPositions } from './blockout/inhabitantSeparation';
import { findMeshTriangleAtXZ } from './blockout/navSpatialGrid';
import { CAMP_NAV_MESH_KEY } from './blockout/valleyNavMesh';
import { navTurnRate } from './navPace';
import type { ValleyNavRuntime } from './navRuntime';

export function createCampFollowSystem(runtime: ValleyNavRuntime): System {
  return (world, deltaTime) => {
    if (runtime.paused) return;
    const agents = world.query<[TransformComponent, NavAgentComponent]>([
      TransformComponent,
      NavAgentComponent,
    ]);
    const bodies: Array<{ entity: number; x: number; z: number }> = [];
    for (const [entity, [transform]] of agents.iter()) {
      if (isHiddenDrive(runtime, entity)) continue;
      bodies.push({
        entity,
        x: transform.position[0],
        z: transform.position[2],
      });
    }
    const commuting = new Set<number>();
    for (const [entity, [, agent]] of agents.iter()) {
      if (isDrivenWalk(runtime, entity) && agent.pathIndex < agent.path.length) commuting.add(entity);
    }
    const bodiesToAvoid = (self: number) =>
      isDrivenWalk(runtime, self)
        ? []
        : bodies.filter((body) => body.entity !== self && !commuting.has(body.entity));
    const mesh = runtime.registry.get(CAMP_NAV_MESH_KEY);
    const isWalkable = mesh
      ? (x: number, z: number) => findMeshTriangleAtXZ(mesh, x, z) >= 0
      : undefined;
    const walkableFor = (entity: number) => (runtime.drives.get(entity)?.crossing ? undefined : isWalkable);

    const movers: Array<{
      entity: number;
      transform: TransformComponent;
      from: { x: number; z: number };
      intended: { x: number; z: number };
      y: number;
      yaw: number;
    }> = [];

    const facing: FacingAgent[] = [];
    for (const [entity, [transform, agent]] of agents.iter()) {
      if (isHiddenDrive(runtime, entity) || isDrivenWalk(runtime, entity)) continue;
      facing.push({
        id: entity,
        x: transform.position[0],
        z: transform.position[2],
        yaw: yawFromRotation(transform.rotation),
        walking:
          Boolean(agent.destination) &&
          !runtime.pendingPlans.has(entity) &&
          agent.path.length > 0 &&
          agent.pathIndex < agent.path.length,
      });
    }
    refreshFacingYields(facing, runtime.facingYields, deltaTime * runtime.pace);

    for (const [entity, [transform, agent]] of agents.iter()) {
      const stopped =
        isHiddenDrive(runtime, entity) ||
        runtime.grounded.has(entity) ||
        !agent.destination ||
        runtime.pendingPlans.has(entity);
      const stride = stepStride({
        stride: runtime.strides.get(entity) ?? 0,
        distance: stopped ? 0 : brakingDistance(transform.position, agent.path, agent.pathIndex),
        deltaTime: deltaTime * runtime.pace,
      });
      runtime.strides.set(entity, stride);
      if (stopped) {
        runtime.stallWatches.delete(entity);
        continue;
      }

      const yielding = runtime.facingYields.get(entity);
      if (yielding) {
        const turned = stepFacingTurnBack({
          position: { x: transform.position[0], z: transform.position[2] },
          yaw: yawFromRotation(transform.rotation),
          reverseYaw: yielding.reverseYaw,
          speed: agent.speed,
          deltaTime,
          turnRate: navTurnRate(agent.speed),
        });
        const blocked = Boolean(
          turned.translating && isWalkable && !isWalkable(turned.position.x, turned.position.z)
        );
        if (blocked) releaseFacingYield(runtime.facingYields, entity);
        const next = blocked
          ? { x: transform.position[0], z: transform.position[2] }
          : turned.position;
        movers.push({
          entity,
          transform,
          from: { x: transform.position[0], z: transform.position[2] },
          intended: next,
          y: transform.position[1],
          yaw: turned.yaw,
        });
        continue;
      }

      const gait = stepInhabitantGait({
        position: [transform.position[0], transform.position[1], transform.position[2]],
        yaw: yawFromRotation(transform.rotation),
        path: agent.path,
        pathIndex: agent.pathIndex,
        speed: agent.speed * stride,
        arrivalRadius: agent.arrivalRadius,
        deltaTime,
        turnRate: navTurnRate(agent.speed),
      });
      const lookAt = runtime.drives.get(entity)?.lookAt;
      const arrived = gait.pathIndex >= agent.path.length;
      movers.push({
        entity,
        transform,
        from: { x: transform.position[0], z: transform.position[2] },
        intended: { x: gait.position[0], z: gait.position[2] },
        y: gait.position[1],
        yaw: arrived && lookAt ? turnTowardPoint(transform, gait.yaw, lookAt, navTurnRate(agent.speed) * deltaTime) : gait.yaw,
      });
      agent.pathIndex = gait.pathIndex;
    }

    for (const mover of movers) {
      const others = bodiesToAvoid(mover.entity);
      const avoided = avoidInhabitantStep(
        mover.from,
        mover.intended,
        others,
        AGENT_SEPARATION,
        walkableFor(mover.entity)
      );
      mover.transform.position[0] = avoided.x;
      mover.transform.position[1] = mover.y;
      mover.transform.position[2] = avoided.z;
      const body = bodies.find((entry) => entry.entity === mover.entity);
      if (body) {
        body.x = avoided.x;
        body.z = avoided.z;
      }
    }

    const jammedPairs = closeBodyPairCount(
      bodies.filter((body) => !isDrivenWalk(runtime, body.entity))
    );
    if (jammedPairs >= 1) {
      const crowd = jammedPairs >= 2;
      for (let pass = 0; pass < 2; pass += 1) {
        for (const [entity, [transform]] of agents.iter()) {
          const mover = movers.find((entry) => entry.entity === entity);
          const from = { x: transform.position[0], z: transform.position[2] };
          const target = crowd && mover ? mover.intended : from;
          const others = bodiesToAvoid(entity);
          const avoided = avoidInhabitantStep(from, target, others, AGENT_SEPARATION, walkableFor(entity));
          transform.position[0] = avoided.x;
          transform.position[2] = avoided.z;
          const body = bodies.find((entry) => entry.entity === entity);
          if (body) {
            body.x = avoided.x;
            body.z = avoided.z;
          }
        }
      }
    }

    for (const mover of movers) {
      quat.fromEuler(mover.transform.rotation, 0, (mover.yaw * 180) / Math.PI, 0);
      mover.transform.updateLocalTransform();
    }

    for (const [entity, [transform, agent]] of agents.iter()) {
      const walking =
        Boolean(agent.destination) &&
        !runtime.pendingPlans.has(entity) &&
        agent.path.length > 0 &&
        agent.pathIndex < agent.path.length;
      if (!walking) {
        runtime.stallWatches.delete(entity);
        continue;
      }
      const waypoint = agent.path[agent.pathIndex]!;
      const watched = stepStallWatch(runtime.stallWatches.get(entity) ?? createStallWatch(), {
        waypointIndex: agent.pathIndex,
        distance: Math.hypot(waypoint[0]! - transform.position[0], waypoint[2]! - transform.position[2]),
        deltaTime: deltaTime * runtime.pace,
      });
      runtime.stallWatches.set(entity, watched.state);
      if (watched.stalled) runtime.stalled.add(entity);
    }
  };
}

export function createInhabitantSeparationSystem(runtime: ValleyNavRuntime): System {
  return (world) => {
    if (runtime.paused) return;
    const mesh = runtime.registry.get(CAMP_NAV_MESH_KEY);
    if (!mesh) return;

    const agents = world.query<[TransformComponent, NavAgentComponent]>([
      TransformComponent,
      NavAgentComponent,
    ]);
    const entries: Array<{ entity: number; transform: TransformComponent; x: number; z: number }> = [];
    for (const [entity, [transform]] of agents.iter()) {
      if (isHiddenDrive(runtime, entity)) continue;
      entries.push({
        entity,
        transform,
        x: transform.position[0],
        z: transform.position[2],
      });
    }
    if (entries.length < 2) return;

    const separated = separateDrivenAware(runtime, entries, (x, z) => findMeshTriangleAtXZ(mesh, x, z) >= 0);
    for (const [index, entry] of entries.entries()) {
      const next = separated[index]!;
      if (findMeshTriangleAtXZ(mesh, next.x, next.z) < 0) continue;
      entry.transform.position[0] = next.x;
      entry.transform.position[2] = next.z;
      entry.transform.updateLocalTransform();
    }
  };
}

export function createInhabitantPlacementGuardSystem(runtime: ValleyNavRuntime): System {
  return (world) => {
    if (runtime.paused) return;
    const mesh = runtime.registry.get(CAMP_NAV_MESH_KEY);
    if (!mesh) return;

    const agents = world.query<[TransformComponent, NavAgentComponent]>([
      TransformComponent,
      NavAgentComponent,
    ]);
    const entries: Array<{ transform: TransformComponent; x: number; z: number }> = [];
    for (const [entity, [transform]] of agents.iter()) {
      if (isHiddenDrive(runtime, entity) || runtime.drives.get(entity)?.crossing) continue;
      entries.push({
        transform,
        x: transform.position[0],
        z: transform.position[2],
      });
    }

    const restored = restoreInhabitantPlacements(mesh, entries);
    for (const [index, entry] of entries.entries()) {
      const next = restored[index]!;
      if (next.x === entry.x && next.z === entry.z) continue;
      entry.transform.position[0] = next.x;
      entry.transform.position[2] = next.z;
      entry.transform.updateLocalTransform();
    }
  };
}

export function isHiddenDrive(runtime: ValleyNavRuntime, entity: number): boolean {
  const drive = runtime.drives.get(entity);
  return Boolean(drive && !drive.visible);
}

export function isDrivenWalk(runtime: ValleyNavRuntime, entity: number): boolean {
  const drive = runtime.drives.get(entity);
  return Boolean(drive && drive.visible && drive.destination && !drive.wander);
}

function separateDrivenAware(
  runtime: ValleyNavRuntime,
  entries: Array<{ entity: number; x: number; z: number }>,
  isWalkable: (x: number, z: number) => boolean
): Array<{ x: number; z: number }> {
  const rest = entries.filter((entry) => !isDrivenWalk(runtime, entry.entity));
  const separatedRest = separateInhabitantPositions(rest, AGENT_SEPARATION, isWalkable);
  const restByEntity = new Map(rest.map((entry, index) => [entry.entity, separatedRest[index]!]));
  return entries.map((entry) => restByEntity.get(entry.entity) ?? { x: entry.x, z: entry.z });
}

function closeBodyPairCount(bodies: ReadonlyArray<{ x: number; z: number }>): number {
  let count = 0;
  for (let i = 0; i < bodies.length; i += 1) {
    for (let j = i + 1; j < bodies.length; j += 1) {
      if (Math.hypot(bodies[j]!.x - bodies[i]!.x, bodies[j]!.z - bodies[i]!.z) < AGENT_SEPARATION + 0.05) {
        count += 1;
      }
    }
  }
  return count;
}

function turnTowardPoint(
  transform: TransformComponent,
  yaw: number,
  point: { x: number; z: number },
  maxTurn: number
): number {
  const dx = point.x - transform.position[0];
  const dz = point.z - transform.position[2];
  return Math.hypot(dx, dz) < 0.3 ? yaw : turnToward(yaw, yawToward(dx, dz), maxTurn);
}

function yawFromRotation(rotation: ArrayLike<number>): number {
  const sine = 2 * (rotation[3]! * rotation[1]! + rotation[0]! * rotation[2]!);
  const cosine = 1 - 2 * (rotation[1]! * rotation[1]! + rotation[2]! * rotation[2]!);
  return Math.atan2(sine, cosine);
}

export function reservedPathsFor(
  runtime: ValleyNavRuntime,
  agents: ReturnType<World['query']>,
  self: number
): Array<Array<[number, number, number]>> {
  const reserved: Array<Array<[number, number, number]>> = [];
  for (const [entity, pair] of agents.iter()) {
    if (entity === self) continue;
    const drive = runtime.drives.get(entity);
    if (drive && !drive.visible) continue;
    const transform = pair[0] as TransformComponent;
    const agent = pair[1] as NavAgentComponent;
    if (agent.path.length > agent.pathIndex) {
      reserved.push(
        agent.path.slice(agent.pathIndex).map((point) => [point[0], point[1], point[2]] as [number, number, number])
      );
      continue;
    }
    reserved.push([[transform.position[0], transform.position[1], transform.position[2]]]);
  }
  return reserved;
}
