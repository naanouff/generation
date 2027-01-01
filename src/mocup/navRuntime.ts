import {
  TransformComponent,
  type Engine,
  type ResourceManager,
  type System,
  type World,
} from '@naanouff/w3dts-core';
import { NavAgentComponent } from '@naanouff/w3dts-ai-agents';
import {
  NavMeshRegistry,
  NavMeshSurfaceComponent,
  createNavMeshSystem,
} from '@naanouff/w3dts-navmesh';
import { vec3 } from 'gl-matrix';
import {
  acceptCampNavPlan,
  createCampNavPlanner,
  type CampNavPlanner,
} from './campNavPlannerClient';
import type { AnimalBodyState } from './blockout/animalMotion';
import type { FacingYield } from './blockout/inhabitantFacing';
import type { StallWatchState } from './blockout/inhabitantStall';
import {
  WANDER_PAUSE_SECONDS,
  agentNeedsNewDestination,
  stepWanderPause,
} from './blockout/inhabitantWander';
import {
  CAMP_NAV_MESH_KEY,
  adoptCampNavBake,
  bakeCampNavMesh,
  navObstacleKey,
  type CampNavMeshBake,
} from './blockout/valleyNavMesh';
import { INJURED_HEALTH } from './blockout/inhabitantLocomotion';
import { isRiverFrozen } from './blockout/riverIce';
import type { ValleyHeightfield } from './blockout/valleyHeight';
import {
  applyNavDebugFlags,
  createNavDebugDrawSystem,
  type NavDebugFlags,
} from './navDebug';
import {
  createCampFollowSystem,
  createInhabitantPlacementGuardSystem,
  createInhabitantSeparationSystem,
  isDrivenWalk,
  reservedPathsFor,
} from './navCrowdStep';
import { NAV_ARRIVAL_RADIUS, NAV_WALK_SPEED, navGaitFactor, navWalkSpeed } from './navPace';
import type { GrassLodHandle } from './blockout/grassField';
import type { MeadowScatterHandle } from './blockout/meadowScatter';
import { createGroundWearSystem } from './groundWearSystem';
import { createGrassTrampleSystem, createInhabitantPoseSystem } from './navPoseSystem';

export {
  NAV_ARRIVAL_RADIUS,
  NAV_WALK_SPEED,
  navAnimDelta,
  navTurnRate,
  navWalkSpeed,
} from './navPace';

const PLAN_TIMEOUT_SECONDS = 2.5;

export type InhabitantDrive = {
  visible: boolean;
  destination: [number, number, number] | null;
  wander: boolean;
  /** Entre dans sa hutte, hors du sol praticable : on y va tout droit. */
  crossing?: boolean;
  lookAt?: { x: number; z: number };
  workClip?: string | null;
  health?: number;
  body?: string;
  job?: string | null;
  activity?: string;
};

export type ValleyNavRuntime = {
  registry: NavMeshRegistry;
  field: ValleyHeightfield;
  debug: NavDebugFlags;
  mesh: CampNavMeshBake | null;
  surfaceEntity: number | null;
  obstacleKey: string;
  bakePending: string | null;
  planner: CampNavPlanner | null;
  pendingPlans: Map<number, number>;
  pendingSince: Map<number, number>;
  planClock: number;
  facingYields: Map<number, FacingYield>;
  stallWatches: Map<number, StallWatchState>;
  stalled: Set<number>;
  /** Élan de chacun, de 0 (arrêté) à 1 (à pleine allure). */
  strides: Map<number, number>;
  /** Couchés ou en train de se lever : ils ne bougent pas encore. */
  grounded: Set<number>;
  drives: Map<number, InhabitantDrive>;
  driveKeys: Map<number, string>;
  paused: boolean;
  pace: number;
  riverFrozen: boolean;
  /** Les bêtes de la vallée : elles vont sans navmesh, mais foulent le même sol. */
  wildlife: readonly AnimalBodyState[];
  /** Où se tient la caméra, vue de haut. */
  cameraPlace: { x: number; z: number };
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
    surfaceEntity: null,
    obstacleKey: '',
    bakePending: null,
    planner: null,
    pendingPlans: new Map(),
    pendingSince: new Map(),
    planClock: 0,
    facingYields: new Map(),
    stallWatches: new Map(),
    stalled: new Set(),
    strides: new Map(),
    grounded: new Set(),
    drives: new Map(),
    driveKeys: new Map(),
    paused: false,
    pace: 1,
    riverFrozen: false,
    wildlife: [],
    cameraPlace: { x: 0, z: 0 },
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

export function setValleyWalkSpeed(
  world: World,
  gameSpeed: number,
  paused = false,
  runtime?: ValleyNavRuntime
): void {
  const speed = navWalkSpeed(gameSpeed, paused);
  const agents = world.query<[NavAgentComponent]>([NavAgentComponent]);
  for (const [entity, [agent]] of agents.iter()) {
    if (!runtime) {
      agent.speed = speed;
      continue;
    }
    const drive = runtime.drives.get(entity);
    agent.speed =
      speed *
      navGaitFactor({
        commuting: isDrivenWalk(runtime, entity),
        homeward: drive?.activity === 'sleep',
        injured: (drive?.health ?? 100) < INJURED_HEALTH,
      });
  }
}

export function setValleyPace(runtime: ValleyNavRuntime, gameSpeed: number, paused = false): void {
  runtime.pace = paused ? 1 : Math.max(1, gameSpeed);
}

export function spawnCampNavSurface(
  world: World,
  field: ValleyHeightfield,
  runtime?: ValleyNavRuntime,
  colony?: import('../game/colony').Colony
): void {
  const baked = bakeCampNavMesh(field, colony);
  if (runtime) {
    runtime.mesh = baked;
    if (colony) runtime.obstacleKey = navObstacleKey(colony);
  }
  const entity = world.createEntity();
  world.addComponent(entity, new TransformComponent());
  world.addComponent(
    entity,
    new NavMeshSurfaceComponent(CAMP_NAV_MESH_KEY, baked.vertices, baked.indices)
  );
  if (runtime) runtime.surfaceEntity = entity;
}

export function rebakeValleyNav(
  world: World,
  field: ValleyHeightfield,
  runtime: ValleyNavRuntime,
  colony: import('../game/colony').Colony
): void {
  const key = navObstacleKey(colony);
  runtime.riverFrozen = isRiverFrozen(colony);
  // Personne à guider, comme dans le studio : le calcul des chemins figerait l’image pour rien.
  if (colony.people.length === 0) return;
  applyPendingNavBake(world, runtime, key, colony);
  if (key === runtime.obstacleKey && runtime.mesh) {
    if (runtime.bakePending) {
      runtime.bakePending = null;
      runtime.planner?.start(runtime.mesh);
    }
    return;
  }
  if (runtime.bakePending === key) return;
  runtime.bakePending = key;
  if (runtime.planner?.requestBake) {
    runtime.planner.requestBake(colony);
    return;
  }
  applyNavBake(world, runtime, key, colony, bakeCampNavMesh(field, colony));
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
  engine: Engine,
  resourceManager?: ResourceManager | null,
  wear?: {
    grassLod?: GrassLodHandle | null;
    meadowScatter?: MeadowScatterHandle | null;
  }
): System[] {
  if (!runtime.planner) runtime.planner = createCampNavPlanner();
  if (runtime.mesh) runtime.planner.start(runtime.mesh);
  return [
    createNavMeshSystem(runtime.registry),
    createApplyCampNavPlanSystem(runtime),
    createWanderSystem(runtime),
    createCampFollowSystem(runtime),
    createInhabitantSeparationSystem(runtime),
    createInhabitantPlacementGuardSystem(runtime),
    createInhabitantPoseSystem(runtime),
    createGrassTrampleSystem(runtime, resourceManager ?? null),
    createGroundWearSystem(
      runtime,
      resourceManager ?? null,
      engine?.webGPUContext?.device ?? null,
      wear?.grassLod ?? null,
      wear?.meadowScatter ?? null
    ),
    createNavDebugDrawSystem(runtime, resourceManager),
  ];
}

function applyPendingNavBake(
  world: World,
  runtime: ValleyNavRuntime,
  key: string,
  colony: import('../game/colony').Colony
): void {
  const reply = runtime.planner?.drainBake?.();
  if (!reply || !runtime.bakePending || reply.key !== key) return;
  applyNavBake(world, runtime, key, colony, reply.bake);
}

function applyNavBake(
  world: World,
  runtime: ValleyNavRuntime,
  key: string,
  colony: import('../game/colony').Colony,
  baked: CampNavMeshBake
): void {
  runtime.obstacleKey = key;
  runtime.bakePending = null;
  runtime.mesh = baked;
  adoptCampNavBake(baked, colony);
  runtime.planner?.start(baked);
  if (runtime.surfaceEntity === null) return;
  const surface = world.getComponent(runtime.surfaceEntity, NavMeshSurfaceComponent);
  if (!surface) return;
  surface.vertices = baked.vertices;
  surface.indices = baked.indices;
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
    runtime.planClock += deltaTime;
    for (const [entity, since] of runtime.pendingSince) {
      if (runtime.planClock - since > PLAN_TIMEOUT_SECONDS) {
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

      if (drive?.crossing && drive.destination) {
        const inside = vec3.fromValues(...drive.destination);
        runtime.pendingPlans.delete(entity);
        runtime.pendingSince.delete(entity);
        agent.destination = inside;
        agent.path = [inside];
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
      const awaitingPlan = runtime.pendingPlans.has(entity) && !driveChanged;
      if (!pause.pickNext || awaitingPlan) continue;
      if (!driveDestination && wanderPlanPending(runtime)) continue;
      runtime.driveKeys.set(entity, driveKey);

      const reserved = driveDestination && !stalled ? [] : reservedPathsFor(runtime, agents, entity);
      const requestId = planner.requestPlan(
        entity,
        [transform.position[0], transform.position[1], transform.position[2]],
        reserved,
        driveDestination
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

function wanderPlanPending(runtime: ValleyNavRuntime): boolean {
  for (const entity of runtime.pendingPlans.keys()) {
    if (!isDrivenWalk(runtime, entity)) return true;
  }
  return false;
}
