import {
  Debug,
  TransformComponent,
  type System,
  type World,
} from '@naanouff/w3dts-core';
import { NavAgentComponent } from '@naanouff/w3dts-ai-agents';
import { NavMeshSurfaceComponent } from '@naanouff/w3dts-navmesh';
import { vec3, vec4 } from 'gl-matrix';
import { ANIMAL_BODIES, type AnimalBodyState } from './blockout/animalMotion';
import { CAMP_AGENT_RADIUS, CAMP_NAV_MESH_KEY } from './blockout/valleyNavMesh';

export const NAV_VISION_RANGE = 6;
export const NAV_VISION_HALF_FOV_DEG = 55;
export const NAV_DEBUG_LIFT = 0.08;
export const NAV_VISION_EYE_Y = 1.35;

const WAYPOINT_COLOR = vec4.fromValues(1, 0.55, 0.12, 1);
const VISION_COLOR = vec4.fromValues(0.95, 0.86, 0.28, 1);
const NAVMESH_COLOR = vec4.fromValues(0.12, 0.45, 0.92, 1);
const FOOTPRINT_COLOR = vec4.fromValues(0.95, 0.42, 0.72, 1);
const FOOTPRINT_SEGMENTS = 20;

export type NavDebugFlags = {
  navMeshVisible: boolean;
  agentVisionVisible: boolean;
  agentWaypointsVisible: boolean;
  agentFootprintVisible: boolean;
};

export type FootprintInput = {
  position: readonly [number, number, number];
  radius: number;
};

export type WaypointPathInput = {
  position: readonly [number, number, number];
  path: ReadonlyArray<readonly [number, number, number]>;
  pathIndex: number;
};

export type VisionConeInput = {
  origin: readonly [number, number, number];
  yaw: number;
  range: number;
  halfFovDeg: number;
};

export function remainingWaypointPoints(
  input: WaypointPathInput
): Array<[number, number, number]> {
  if (input.pathIndex >= input.path.length) return [];
  return [
    [input.position[0], input.position[1], input.position[2]],
    ...input.path.slice(input.pathIndex).map(
      (point) => [point[0], point[1], point[2]] as [number, number, number]
    ),
  ];
}

export function visionConeLines(
  input: VisionConeInput
): Array<[[number, number, number], [number, number, number]]> {
  const half = (input.halfFovDeg * Math.PI) / 180;
  return [input.yaw, input.yaw - half, input.yaw + half].map((yaw) => [
    [input.origin[0], input.origin[1], input.origin[2]],
    [
      input.origin[0] + Math.sin(yaw) * input.range,
      input.origin[1],
      input.origin[2] + Math.cos(yaw) * input.range,
    ],
  ]);
}

export function agentFootprintSegments(
  input: FootprintInput
): Array<[[number, number, number], [number, number, number]]> {
  const y = input.position[1] + NAV_DEBUG_LIFT;
  const segments: Array<[[number, number, number], [number, number, number]]> = [];
  for (let index = 0; index < FOOTPRINT_SEGMENTS; index += 1) {
    const startYaw = (index / FOOTPRINT_SEGMENTS) * Math.PI * 2;
    const endYaw = ((index + 1) / FOOTPRINT_SEGMENTS) * Math.PI * 2;
    segments.push([
      [
        input.position[0] + Math.sin(startYaw) * input.radius,
        y,
        input.position[2] + Math.cos(startYaw) * input.radius,
      ],
      [
        input.position[0] + Math.sin(endYaw) * input.radius,
        y,
        input.position[2] + Math.cos(endYaw) * input.radius,
      ],
    ]);
  }
  return segments;
}

export function navMeshEdgeSegments(
  vertices: Float32Array,
  indices: Uint32Array
): Array<[[number, number, number], [number, number, number]]> {
  const seen = new Set<string>();
  const edges: Array<[[number, number, number], [number, number, number]]> = [];
  for (let index = 0; index + 2 < indices.length; index += 3) {
    const corners = [indices[index]!, indices[index + 1]!, indices[index + 2]!];
    for (let corner = 0; corner < 3; corner += 1) {
      const a = corners[corner]!;
      const b = corners[(corner + 1) % 3]!;
      const key = a < b ? `${a},${b}` : `${b},${a}`;
      if (seen.has(key)) continue;
      seen.add(key);
      edges.push([vertexAt(vertices, a), vertexAt(vertices, b)]);
    }
  }
  return edges;
}

export function applyNavDebugFlags(world: World, flags: NavDebugFlags): void {
  const surfaces = world.query<[NavMeshSurfaceComponent]>([NavMeshSurfaceComponent]);
  for (const [, [surface]] of surfaces.iter()) {
    if (surface.navMeshKey === CAMP_NAV_MESH_KEY) {
      surface.isVisible = flags.navMeshVisible;
    }
  }
}

export function createNavDebugDrawSystem(runtime: {
  readonly debug: NavDebugFlags;
  readonly mesh: { vertices: Float32Array; indices: Uint32Array } | null;
  readonly wildlife: readonly AnimalBodyState[];
}): System {
  return (world) => {
    const current = runtime.debug;
    if (current.navMeshVisible && runtime.mesh) drawNavMesh(runtime.mesh.vertices, runtime.mesh.indices);
    if (
      !current.agentWaypointsVisible &&
      !current.agentVisionVisible &&
      !current.agentFootprintVisible
    ) {
      return;
    }

    const agents = world.query<[TransformComponent, NavAgentComponent]>([
      TransformComponent,
      NavAgentComponent,
    ]);
    for (const [, [transform, agent]] of agents.iter()) {
      if (current.agentWaypointsVisible) {
        drawPath({
          position: positionOf(transform),
          path: agent.path.map((point) => [point[0], point[1], point[2]]),
          pathIndex: agent.pathIndex,
        });
      }
      if (current.agentVisionVisible) {
        const [x, y, z] = positionOf(transform);
        drawVisionCone({
          origin: [x, y + NAV_VISION_EYE_Y, z],
          yaw: agentLookYaw(transform, agent),
          range: NAV_VISION_RANGE,
          halfFovDeg: NAV_VISION_HALF_FOV_DEG,
        });
      }
      if (current.agentFootprintVisible) {
        drawFootprint(positionOf(transform), CAMP_AGENT_RADIUS);
      }
    }
    for (const animal of runtime.wildlife) drawAnimal(animal, current);
  };
}

function drawNavMesh(vertices: Float32Array, indices: Uint32Array): void {
  drawSegments(navMeshEdgeSegments(vertices, indices), NAVMESH_COLOR);
}

function vertexAt(vertices: Float32Array, index: number): [number, number, number] {
  return [
    vertices[index * 3]!,
    vertices[index * 3 + 1]! + NAV_DEBUG_LIFT,
    vertices[index * 3 + 2]!,
  ];
}

type Segment = [[number, number, number], [number, number, number]];

function drawAnimal(animal: AnimalBodyState, flags: NavDebugFlags): void {
  const { x, y, z, yaw, goal, kind, radius, height } = animal;
  if (flags.agentWaypointsVisible && goal) drawPath({ position: [x, y, z], path: [[goal.x, y, goal.z]], pathIndex: 0 });
  if (flags.agentVisionVisible) drawVisionCone({ origin: [x, y + height * 0.8, z], yaw, ...ANIMAL_BODIES[kind].sight });
  if (flags.agentFootprintVisible) drawFootprint([x, y, z], radius);
}

function drawPath(input: WaypointPathInput): void {
  const points = remainingWaypointPoints(input).map(([x, y, z]): [number, number, number] => [x, y + NAV_DEBUG_LIFT, z]);
  drawSegments(points.slice(1).map((point, index): Segment => [points[index]!, point]), WAYPOINT_COLOR);
}

function drawFootprint(position: [number, number, number], radius: number): void {
  drawSegments(agentFootprintSegments({ position, radius }), FOOTPRINT_COLOR);
}

function drawVisionCone(input: VisionConeInput): void {
  const lines = visionConeLines(input);
  drawSegments([...lines, [lines[1]![1], lines[2]![1]]], VISION_COLOR);
}

function drawSegments(segments: readonly Segment[], color: vec4): void {
  for (const [start, end] of segments) Debug.drawLine(vec3.fromValues(...start), vec3.fromValues(...end), color);
}

function positionOf({ position }: TransformComponent): [number, number, number] {
  return [position[0], position[1], position[2]];
}

function agentLookYaw(transform: TransformComponent, agent: NavAgentComponent): number {
  const next = agent.path[agent.pathIndex];
  if (next && agent.pathIndex < agent.path.length) {
    return Math.atan2(next[0] - transform.position[0], next[2] - transform.position[2]);
  }
  const rotation = transform.rotation;
  const sine = 2 * (rotation[3] * rotation[1] + rotation[0] * rotation[2]);
  const cosine = 1 - 2 * (rotation[1] * rotation[1] + rotation[2] * rotation[2]);
  return Math.atan2(sine, cosine);
}
