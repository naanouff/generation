import {
  GltfAnimationPlayerComponent,
  TransformComponent,
  type Engine,
  type ResourceManager,
  type System,
  type World,
} from '@naanouff/w3dts-core';
import { NavAgentComponent } from '@naanouff/w3dts-ai-agents';
import { AnimationMixer, Blend1DMixer } from '@naanouff/w3dts-animation';
import {
  NavMeshRegistry,
  NavMeshSurfaceComponent,
  createNavMeshSystem,
} from '@naanouff/w3dts-navmesh';
import { quat, vec3 } from 'gl-matrix';
import {
  ADULT_GROUND_SINK,
  MALE_IDLE_CLIP,
  WALK_CLIP,
} from './blockout/inhabitantModels';
import { BODY_TURN_RATE } from './blockout/inhabitantLook';
import {
  WALK_BLEND_SECONDS,
  stepInhabitantGait,
  stepWalkBlendSpeed,
} from './blockout/inhabitantGait';
import {
  acceptCampNavPlan,
  createCampNavPlanner,
  type CampNavPlanner,
} from './campNavPlannerClient';
import { avoidInhabitantStep } from './blockout/inhabitantAvoidance';
import {
  refreshFacingYields,
  releaseFacingYield,
  stepFacingTurnBack,
  type FacingAgent,
  type FacingYield,
} from './blockout/inhabitantFacing';
import {
  createStallWatch,
  stepStallWatch,
  type StallWatchState,
} from './blockout/inhabitantStall';
import { restoreInhabitantPlacements } from './blockout/inhabitantPlacementGuard';
import {
  AGENT_SEPARATION,
  separateInhabitantPositions,
} from './blockout/inhabitantSeparation';
import { emptyGrassTramplers, type GrassTrampler } from './blockout/grassTrample';
import { setValleyGrassTramplers } from './blockout/materials';
import {
  WANDER_PAUSE_SECONDS,
  agentNeedsNewDestination,
  stepWanderPause,
} from './blockout/inhabitantWander';
import { CAMP_NAV_MESH_KEY, bakeCampNavMesh, type CampNavMeshBake } from './blockout/valleyNavMesh';
import { sampleValleyHeight, type ValleyHeightfield } from './blockout/valleyHeight';
import {
  applyNavDebugFlags,
  createNavDebugDrawSystem,
  type NavDebugFlags,
} from './navDebug';

export const NAV_WALK_SPEED = 1.3;
export const NAV_ARRIVAL_RADIUS = 0.18;

export function navWalkSpeed(gameSpeed: number, paused = false): number {
  if (paused) return 0;
  return NAV_WALK_SPEED * Math.max(1, gameSpeed);
}

export function navTurnRate(walkSpeed: number): number {
  if (walkSpeed <= 0) return 0;
  return BODY_TURN_RATE * (walkSpeed / NAV_WALK_SPEED);
}

export function navAnimDelta(deltaTime: number, pace: number, paused = false): number {
  if (paused) return 0;
  return deltaTime * Math.max(1, pace);
}

export type InhabitantDrive = {
  visible: boolean;
  destination: [number, number, number] | null;
  wander: boolean;
};

export type ValleyNavRuntime = {
  registry: NavMeshRegistry;
  field: ValleyHeightfield;
  debug: NavDebugFlags;
  mesh: CampNavMeshBake | null;
  planner: CampNavPlanner | null;
  pendingPlans: Map<number, number>;
  pendingSince: Map<number, number>;
  planClock: number;
  facingYields: Map<number, FacingYield>;
  stallWatches: Map<number, StallWatchState>;
  stalled: Set<number>;
  drives: Map<number, InhabitantDrive>;
  driveKeys: Map<number, string>;
  paused: boolean;
  pace: number;
};

export function createValleyNavRuntime(field: ValleyHeightfield): ValleyNavRuntime {
  return {
    registry: new NavMeshRegistry(),
    field,
    debug: {
      navMeshVisible: false,
      agentVisionVisible: false,
      agentWaypointsVisible: false,
      agentFootprintVisible: false,
    },
    mesh: null,
    planner: null,
    pendingPlans: new Map(),
    pendingSince: new Map(),
    planClock: 0,
    facingYields: new Map(),
    stallWatches: new Map(),
    stalled: new Set(),
    drives: new Map(),
    driveKeys: new Map(),
    paused: false,
    pace: 1,
  };
}

export function setValleyPaused(runtime: ValleyNavRuntime, paused: boolean): void {
  runtime.paused = paused;
}

export function setValleyInhabitantDrives(
  runtime: ValleyNavRuntime,
  drives: ReadonlyMap<number, InhabitantDrive>
): void {
  runtime.drives = new Map(drives);
}

export function setValleyWalkSpeed(world: World, gameSpeed: number, paused = false): void {
  const speed = navWalkSpeed(gameSpeed, paused);
  const agents = world.query<[NavAgentComponent]>([NavAgentComponent]);
  for (const [, [agent]] of agents.iter()) {
    agent.speed = speed;
  }
}

export function setValleyPace(runtime: ValleyNavRuntime, gameSpeed: number, paused = false): void {
  runtime.pace = paused ? 1 : Math.max(1, gameSpeed);
}

export function spawnCampNavSurface(
  world: World,
  field: ValleyHeightfield,
  runtime?: ValleyNavRuntime
): void {
  const baked = bakeCampNavMesh(field);
  if (runtime) runtime.mesh = baked;
  const entity = world.createEntity();
  world.addComponent(entity, new TransformComponent());
  world.addComponent(
    entity,
    new NavMeshSurfaceComponent(CAMP_NAV_MESH_KEY, baked.vertices, baked.indices)
  );
}

export function attachInhabitantAgents(world: World, entities: readonly number[]): void {
  for (const entity of entities) {
    world.addComponent(entity, new NavAgentComponent(CAMP_NAV_MESH_KEY, NAV_WALK_SPEED, NAV_ARRIVAL_RADIUS));
  }
}

export function setValleyNavDebug(
  runtime: ValleyNavRuntime,
  world: World,
  flags: NavDebugFlags
): void {
  runtime.debug = { ...flags };
  applyNavDebugFlags(world, runtime.debug);
}

export function createValleyNavSystems(
  runtime: ValleyNavRuntime,
  _engine: Engine,
  resourceManager?: ResourceManager | null
): System[] {
  const translating = new Map<number, boolean>();
  if (!runtime.planner) runtime.planner = createCampNavPlanner();
  if (runtime.mesh) runtime.planner.start(runtime.mesh);
  return [
    createNavMeshSystem(runtime.registry),
    createApplyCampNavPlanSystem(runtime),
    createWanderSystem(runtime),
    createCampFollowSystem(runtime, translating),
    createInhabitantSeparationSystem(runtime),
    createInhabitantPlacementGuardSystem(runtime),
    createInhabitantPoseSystem(runtime, translating),
    createGrassTrampleSystem(runtime, resourceManager ?? null),
    createNavDebugDrawSystem(() => runtime.debug, () => runtime.mesh),
  ];
}

function createApplyCampNavPlanSystem(runtime: ValleyNavRuntime): System {
  return (world) => {
    if (runtime.paused) return;
    const planner = runtime.planner;
    if (!planner) return;

    for (const reply of planner.drain()) {
      if (!acceptCampNavPlan(runtime.pendingPlans.get(reply.entity), reply)) continue;
      runtime.pendingPlans.delete(reply.entity);
      runtime.pendingSince.delete(reply.entity);
      const agent = world.getComponent(reply.entity, NavAgentComponent);
      if (!agent) continue;
      agent.destination = reply.destination
        ? vec3.fromValues(reply.destination[0], reply.destination[1], reply.destination[2])
        : null;
      agent.path = reply.path.map((point) => vec3.fromValues(point[0], point[1], point[2]));
      agent.pathIndex = 0;
    }
  };
}

function createWanderSystem(runtime: ValleyNavRuntime): System {
  const waits = new Map<number, number>();
  const ready = new Map<number, boolean>();

  return (world, deltaTime) => {
    if (runtime.paused) return;
    const planner = runtime.planner;
    if (!planner) return;
    const paceDelta = deltaTime * runtime.pace;
    runtime.planClock += paceDelta;
    for (const [entity, since] of runtime.pendingSince) {
      if (runtime.planClock - since > 2.5) {
        runtime.pendingPlans.delete(entity);
        runtime.pendingSince.delete(entity);
      }
    }

    const agents = world.query<[TransformComponent, NavAgentComponent]>([
      TransformComponent,
      NavAgentComponent,
    ]);
    for (const [entity, [transform, agent]] of agents.iter()) {
      const drive = runtime.drives.get(entity);
      if (drive && !drive.visible) {
        agent.destination = null;
        agent.path.length = 0;
        agent.pathIndex = 0;
        continue;
      }

      const driveKey = drive
        ? `${drive.wander}:${drive.destination?.[0] ?? ''}:${drive.destination?.[2] ?? ''}`
        : 'wander';
      const driveChanged = runtime.driveKeys.get(entity) !== driveKey;

      const driveDestination = drive && !drive.wander ? drive.destination : null;
      const followingDrive =
        !driveDestination ||
        (agent.destination !== null &&
          Math.hypot(
            agent.destination[0] - driveDestination[0],
            agent.destination[2] - driveDestination[2]
          ) < 0.05);
      const nearDrive =
        Boolean(driveDestination) &&
        Math.hypot(transform.position[0] - driveDestination![0], transform.position[2] - driveDestination![2]) <=
          0.55;
      const drivePathMissing = Boolean(driveDestination && agent.path.length === 0 && !nearDrive);
      const mustFollowDrive = Boolean(
        driveDestination && !nearDrive && !followingDrive && !runtime.pendingPlans.has(entity)
      );

      const arrived = agentNeedsNewDestination({
        destination: agent.destination,
        pathLength: agent.path.length,
        pathIndex: agent.pathIndex,
        pathPending: runtime.pendingPlans.has(entity),
      });
      const holdPost = Boolean(
        driveDestination && arrived && !driveChanged && followingDrive && !drivePathMissing
      );
      const stalled = runtime.stalled.has(entity);
      const pause = stalled || driveChanged || mustFollowDrive || drivePathMissing
        ? { waitRemaining: 0, pickNext: true, ready: true }
        : holdPost
          ? { waitRemaining: 0, pickNext: false, ready: true }
          : stepWanderPause({
              arrived,
              waitRemaining: waits.get(entity) ?? 0,
              ready: ready.get(entity) ?? false,
              deltaTime: paceDelta,
              pauseSeconds: WANDER_PAUSE_SECONDS,
            });
      waits.set(entity, pause.waitRemaining);
      ready.set(entity, pause.ready);
      if (!pause.pickNext || runtime.pendingPlans.size > 0) continue;
      runtime.driveKeys.set(entity, driveKey);

      const destination = drive && !drive.wander ? drive.destination : null;
      const requestId = planner.requestPlan(
        entity,
        [transform.position[0], transform.position[1], transform.position[2]],
        reservedPathsFor(runtime, agents, entity),
        destination
      );
      runtime.pendingPlans.set(entity, requestId);
      runtime.pendingSince.set(entity, runtime.planClock);
      runtime.stalled.delete(entity);
      runtime.stallWatches.delete(entity);
      ready.set(entity, false);
      waits.set(entity, 0);
      agent.path.length = 0;
      agent.pathIndex = 0;
    }
  };
}

function createCampFollowSystem(
  runtime: ValleyNavRuntime,
  translating: Map<number, boolean>
): System {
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
    const mesh = runtime.registry.get(CAMP_NAV_MESH_KEY);
    const isWalkable = mesh
      ? (x: number, z: number) => mesh.findTriangleContainingXZ(x, z) >= 0
      : undefined;

    const movers: Array<{
      entity: number;
      transform: TransformComponent;
      from: { x: number; z: number };
      intended: { x: number; z: number };
      y: number;
      yaw: number;
      translating: boolean;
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
      if (isHiddenDrive(runtime, entity) || !agent.destination || runtime.pendingPlans.has(entity)) {
        translating.set(entity, false);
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
          translating: turned.translating && !blocked,
        });
        continue;
      }

      const gait = stepInhabitantGait({
        position: [transform.position[0], transform.position[1], transform.position[2]],
        yaw: yawFromRotation(transform.rotation),
        path: agent.path,
        pathIndex: agent.pathIndex,
        speed: agent.speed,
        arrivalRadius: agent.arrivalRadius,
        deltaTime,
        turnRate: navTurnRate(agent.speed),
      });
      movers.push({
        entity,
        transform,
        from: { x: transform.position[0], z: transform.position[2] },
        intended: { x: gait.position[0], z: gait.position[2] },
        y: gait.position[1],
        yaw: gait.yaw,
        translating: gait.translating,
      });
      agent.pathIndex = gait.pathIndex;
    }

    for (const mover of movers) {
      const others = bodies.filter((body) => {
        if (body.entity === mover.entity) return false;
        return !(isDrivenWalk(runtime, mover.entity) && isDrivenWalk(runtime, body.entity));
      });
      const avoided = avoidInhabitantStep(
        mover.from,
        mover.intended,
        others,
        AGENT_SEPARATION,
        isWalkable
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
          const others = bodies.filter((body) => {
            if (body.entity === entity) return false;
            return !(isDrivenWalk(runtime, entity) && isDrivenWalk(runtime, body.entity));
          });
          const avoided = avoidInhabitantStep(from, target, others, AGENT_SEPARATION, isWalkable);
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
      translating.set(
        mover.entity,
        mover.translating ||
          mover.transform.position[0] !== mover.from.x ||
          mover.transform.position[2] !== mover.from.z
      );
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

function createInhabitantSeparationSystem(runtime: ValleyNavRuntime): System {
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

    const separated = separateDrivenAware(runtime, entries, (x, z) => mesh.findTriangleContainingXZ(x, z) >= 0);
    for (const [index, entry] of entries.entries()) {
      const next = separated[index]!;
      if (mesh.findTriangleContainingXZ(next.x, next.z) < 0) continue;
      entry.transform.position[0] = next.x;
      entry.transform.position[2] = next.z;
      entry.transform.updateLocalTransform();
    }
  };
}

function createInhabitantPlacementGuardSystem(runtime: ValleyNavRuntime): System {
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
      if (isHiddenDrive(runtime, entity)) continue;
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

function createGrassTrampleSystem(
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

function createInhabitantPoseSystem(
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

function isHiddenDrive(runtime: ValleyNavRuntime, entity: number): boolean {
  const drive = runtime.drives.get(entity);
  return Boolean(drive && !drive.visible);
}

function isDrivenWalk(runtime: ValleyNavRuntime, entity: number): boolean {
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

function reservedPathsFor(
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

function yawFromRotation(rotation: ArrayLike<number>): number {
  const sine = 2 * (rotation[3]! * rotation[1]! + rotation[0]! * rotation[2]!);
  const cosine = 1 - 2 * (rotation[1]! * rotation[1]! + rotation[2]! * rotation[2]!);
  return Math.atan2(sine, cosine);
}
