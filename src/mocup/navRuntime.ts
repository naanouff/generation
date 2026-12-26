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

export type ValleyNavRuntime = {
  registry: NavMeshRegistry;
  field: ValleyHeightfield;
  debug: NavDebugFlags;
  mesh: CampNavMeshBake | null;
  planner: CampNavPlanner | null;
  pendingPlans: Map<number, number>;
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
  };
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
    createInhabitantPoseSystem(runtime.field, translating),
    createGrassTrampleSystem(resourceManager ?? null),
    createNavDebugDrawSystem(() => runtime.debug, () => runtime.mesh),
  ];
}

function createApplyCampNavPlanSystem(runtime: ValleyNavRuntime): System {
  return (world) => {
    const planner = runtime.planner;
    if (!planner) return;

    for (const reply of planner.drain()) {
      if (!acceptCampNavPlan(runtime.pendingPlans.get(reply.entity), reply)) continue;
      runtime.pendingPlans.delete(reply.entity);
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

  return (world, deltaTime) => {
    const planner = runtime.planner;
    if (!planner) return;

    const agents = world.query<[TransformComponent, NavAgentComponent]>([
      TransformComponent,
      NavAgentComponent,
    ]);
    for (const [entity, [transform, agent]] of agents.iter()) {
      const pause = stepWanderPause({
        arrived: agentNeedsNewDestination({
          destination: agent.destination,
          pathLength: agent.path.length,
          pathIndex: agent.pathIndex,
          pathPending: runtime.pendingPlans.has(entity),
        }),
        waitRemaining: waits.get(entity) ?? 0,
        deltaTime,
        pauseSeconds: WANDER_PAUSE_SECONDS,
      });
      waits.set(entity, pause.waitRemaining);
      if (!pause.pickNext) continue;

      const requestId = planner.requestPlan(entity, [
        transform.position[0],
        transform.position[1],
        transform.position[2],
      ]);
      runtime.pendingPlans.set(entity, requestId);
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
    const agents = world.query<[TransformComponent, NavAgentComponent]>([
      TransformComponent,
      NavAgentComponent,
    ]);
    for (const [entity, [transform, agent]] of agents.iter()) {
      if (!agent.destination || runtime.pendingPlans.has(entity)) {
        translating.set(entity, false);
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
        turnRate: BODY_TURN_RATE,
      });
      transform.position[0] = gait.position[0];
      transform.position[1] = gait.position[1];
      transform.position[2] = gait.position[2];
      quat.fromEuler(transform.rotation, 0, (gait.yaw * 180) / Math.PI, 0);
      agent.pathIndex = gait.pathIndex;
      translating.set(entity, gait.translating);
      transform.updateLocalTransform();
    }
  };
}

function createInhabitantSeparationSystem(runtime: ValleyNavRuntime): System {
  return (world) => {
    const mesh = runtime.registry.get(CAMP_NAV_MESH_KEY);
    if (!mesh) return;

    const agents = world.query<[TransformComponent, NavAgentComponent]>([
      TransformComponent,
      NavAgentComponent,
    ]);
    const entries: Array<{ transform: TransformComponent; x: number; z: number }> = [];
    for (const [, [transform]] of agents.iter()) {
      entries.push({
        transform,
        x: transform.position[0],
        z: transform.position[2],
      });
    }
    if (entries.length < 2) return;

    const separated = separateInhabitantPositions(
      entries,
      AGENT_SEPARATION,
      (x, z) => mesh.findTriangleContainingXZ(x, z) >= 0
    );
    for (const [index, entry] of entries.entries()) {
      const next = separated[index]!;
      if (mesh.findTriangleContainingXZ(next.x, next.z) < 0) continue;
      entry.transform.position[0] = next.x;
      entry.transform.position[2] = next.z;
      entry.transform.updateLocalTransform();
    }
  };
}

function createGrassTrampleSystem(resourceManager: ResourceManager | null): System {
  return (world) => {
    if (!resourceManager) return;
    const tramplers = emptyGrassTramplers();
    const agents = world.query<[TransformComponent, NavAgentComponent]>([
      TransformComponent,
      NavAgentComponent,
    ]);
    let index = 0;
    for (const [, [transform]] of agents.iter()) {
      if (index >= tramplers.length) break;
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
  field: ValleyHeightfield,
  translating: Map<number, boolean>
): System {
  return (world, deltaTime) => {
    const agents = world.query<[TransformComponent, GltfAnimationPlayerComponent]>([
      TransformComponent,
      GltfAnimationPlayerComponent,
    ]);
    for (const [entity, [transform, player]] of agents.iter()) {
      const groundY = sampleValleyHeight(field, transform.position[0], transform.position[2]);
      transform.position[1] = groundY - ADULT_GROUND_SINK;
      applyWalkBlend(player, translating.get(entity) === true, deltaTime);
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

function yawFromRotation(rotation: ArrayLike<number>): number {
  const sine = 2 * (rotation[3]! * rotation[1]! + rotation[0]! * rotation[2]!);
  const cosine = 1 - 2 * (rotation[1]! * rotation[1]! + rotation[2]! * rotation[2]!);
  return Math.atan2(sine, cosine);
}
