import { TriangleNavMesh } from '@naanouff/w3dts-navmesh';
import type { Colony } from '../../game/colony';
import { RESOURCE_NODE_DEFS } from '../../game/model/resourceNodes';
import { createValleyResourceNodes } from '../../game/model/valleyNodesPreset';
import { structureDef } from '../../game/model/structures';
import { CAMP_POINTS } from '../../game/model/campPreset';
import { CAMP, RIVER } from '../layout';
import { collectMeadowScatter } from './meadowScatter';
import {
  createNavSpatialGrid,
  findTriangleAtXZ,
  type NavSpatialGrid,
} from './navSpatialGrid';
import { sampleRiverHit } from './valleyElevation';
import { bakeValley, sampleValleyHeight, type ValleyHeightfield } from './valleyHeight';
import { collectValleyRocks } from './valleyTrees';

export const CAMP_NAV_MESH_KEY = 'valley-camp';
export const CAMP_NAV_RADIUS = 30;
export const CAMP_NAV_STEP = 0.25;
export const CAMP_AGENT_RADIUS = 0.49;

const WATER_CLEARANCE = RIVER.waterHalfWidth + 0.45;
const FIRE_RADIUS = 0.85;
const HUT_FOOTPRINTS = [1.99, 2.27, 2.26] as const;
const WOOD_STOCK_RADIUS = 0.87;
const FOOD_STOCK_RADIUS = 0.53;
const STONE_STOCK_RADIUS = 0.7;
const BUSH_RADIUS = 0.62;

export type CampNavMeshBake = {
  vertices: Float32Array;
  indices: Uint32Array;
};

type CampObstacle = {
  x: number;
  z: number;
  radius: number;
};

let cachedBushes: CampObstacle[] | null = null;
let cachedBake: CampNavMeshBake | null = null;
let cachedMesh: TriangleNavMesh | null = null;
let cachedGrid: NavSpatialGrid | null = null;
let activeObstacles: CampObstacle[] = defaultHarvestObstacles();
let activeHuts: CampObstacle[] = defaultHutObstacles();
const approachCache = new Map<string, { x: number; z: number }>();

export function isCampWalkable(x: number, z: number): boolean {
  if (Math.hypot(x, z) > CAMP_NAV_RADIUS - CAMP_AGENT_RADIUS) return false;
  if (sampleRiverHit(x, z).dist < WATER_CLEARANCE + CAMP_AGENT_RADIUS) return false;
  if (Math.hypot(x - CAMP.fire.x, z - CAMP.fire.z) < FIRE_RADIUS + CAMP_AGENT_RADIUS) return false;
  for (const hut of activeHuts) {
    if (Math.hypot(x - hut.x, z - hut.z) < hut.radius) return false;
  }
  if (Math.hypot(x - CAMP.woodStock.x, z - CAMP.woodStock.z) < WOOD_STOCK_RADIUS + CAMP_AGENT_RADIUS) {
    return false;
  }
  if (Math.hypot(x - CAMP.foodStock.x, z - CAMP.foodStock.z) < FOOD_STOCK_RADIUS + CAMP_AGENT_RADIUS) {
    return false;
  }
  if (Math.hypot(x - CAMP.stoneStock.x, z - CAMP.stoneStock.z) < STONE_STOCK_RADIUS + CAMP_AGENT_RADIUS) {
    return false;
  }
  for (const rock of collectValleyRocks()) {
    const radius = Math.max(rock.sx, rock.sz) * rock.scale * 0.5 + CAMP_AGENT_RADIUS;
    if (Math.hypot(x - rock.x, z - rock.z) < radius) return false;
  }
  for (const bush of campBushes()) {
    if (Math.hypot(x - bush.x, z - bush.z) < bush.radius) return false;
  }
  for (const obstacle of activeObstacles) {
    if (Math.hypot(x - obstacle.x, z - obstacle.z) < obstacle.radius) return false;
  }
  return true;
}

export function campNavMesh(): TriangleNavMesh {
  if (cachedMesh) return cachedMesh;
  const bake = cachedBake ?? bakeCampNavMesh(bakeValley());
  cachedMesh = new TriangleNavMesh(bake.vertices, bake.indices);
  return cachedMesh;
}

export function isOnCampNavMesh(x: number, z: number): boolean {
  return findTriangleAtXZ(campNavGrid(), x, z) >= 0;
}

export function nearestCampNavPoint(x: number, z: number): { x: number; z: number } {
  const key = `${x},${z}`;
  const cached = approachCache.get(key);
  if (cached) return cached;
  const found = searchCampNavPoint(x, z);
  approachCache.set(key, found);
  return found;
}

export function bakeCampNavMesh(field: ValleyHeightfield, colony?: Colony): CampNavMeshBake {
  activateObstacles(colony);
  const min = -CAMP_NAV_RADIUS;
  const steps = Math.round((CAMP_NAV_RADIUS * 2) / CAMP_NAV_STEP);
  const stride = steps + 1;
  const positions: number[] = [];

  for (let row = 0; row <= steps; row += 1) {
    for (let col = 0; col <= steps; col += 1) {
      const x = min + col * CAMP_NAV_STEP;
      const z = min + row * CAMP_NAV_STEP;
      positions.push(x, sampleValleyHeight(field, x, z), z);
    }
  }

  const walkable = new Uint8Array(stride * stride);
  for (let index = 0; index < walkable.length; index += 1) {
    walkable[index] = isCampWalkable(positions[index * 3]!, positions[index * 3 + 2]!) ? 1 : 0;
  }

  const indices: number[] = [];
  for (let row = 0; row < steps; row += 1) {
    for (let col = 0; col < steps; col += 1) {
      const i00 = row * stride + col;
      const i10 = i00 + 1;
      const i01 = i00 + stride;
      const i11 = i01 + 1;
      pushWalkableTriangle(indices, positions, walkable, i00, i01, i10);
      pushWalkableTriangle(indices, positions, walkable, i10, i01, i11);
    }
  }

  const bake = {
    vertices: Float32Array.from(positions),
    indices: Uint32Array.from(indices),
  };
  adoptBake(bake);
  return bake;
}

export function adoptCampNavBake(bake: CampNavMeshBake, colony: Colony): void {
  activateObstacles(colony);
  adoptBake(bake);
}

export function navObstacleKey(colony: Colony): string {
  const nodes = colony.resourceNodes
    .filter((node) => node.kind.includes('tree') || node.kind.includes('stone'))
    .map((node) => node.id)
    .join(',');
  const builds = colony.structures
    .filter((structure) => structure.state === 'standing' || structure.state === 'site')
    .map((structure) => structure.id)
    .join(',');
  return `${nodes}|${builds}`;
}

function activateObstacles(colony?: Colony): void {
  activeObstacles = colony ? obstaclesFromColony(colony) : defaultHarvestObstacles();
  activeHuts = colony ? hutObstaclesFromColony(colony) : defaultHutObstacles();
}

function adoptBake(bake: CampNavMeshBake): void {
  cachedBake = bake;
  cachedMesh = null;
  cachedGrid = null;
  approachCache.clear();
}

function campNavGrid(): NavSpatialGrid {
  if (cachedGrid) return cachedGrid;
  if (!cachedBake) bakeCampNavMesh(bakeValley());
  if (!cachedGrid) {
    cachedGrid = createNavSpatialGrid(cachedBake!.vertices, cachedBake!.indices);
  }
  return cachedGrid;
}

function searchCampNavPoint(x: number, z: number): { x: number; z: number } {
  if (isOnCampNavMesh(x, z)) return { x, z };
  for (let radius = CAMP_NAV_STEP; radius <= 6; radius += CAMP_NAV_STEP) {
    for (let step = 0; step < 24; step += 1) {
      const angle = (step / 24) * Math.PI * 2;
      const nx = x + Math.cos(angle) * radius;
      const nz = z + Math.sin(angle) * radius;
      if (isOnCampNavMesh(nx, nz)) return { x: nx, z: nz };
    }
  }
  return { x: CAMP.inhabitants[0]!.x, z: CAMP.inhabitants[0]!.z };
}

function defaultHarvestObstacles(): CampObstacle[] {
  return createValleyResourceNodes()
    .filter((node) => node.kind.includes('tree') || node.kind.includes('stone'))
    .map((node) => ({
      x: node.position.x,
      z: node.position.z,
      radius: RESOURCE_NODE_DEFS[node.kind].footprintRadius + CAMP_AGENT_RADIUS,
    }));
}

function obstaclesFromColony(colony: Colony): CampObstacle[] {
  const nodes = colony.resourceNodes
    .filter((node) => node.kind.includes('tree') || node.kind.includes('stone'))
    .map((node) => ({
      x: node.position.x,
      z: node.position.z,
      radius: RESOURCE_NODE_DEFS[node.kind].footprintRadius + CAMP_AGENT_RADIUS,
    }));
  const builds = colony.structures
    .filter(
      (structure) =>
        (structure.state === 'standing' || structure.state === 'site') &&
        (structure.kind === 'dryer' || structure.kind === 'warehouse')
    )
    .map((structure) => ({
      x: structure.position.x,
      z: structure.position.z,
      radius: (structureDef(structure.kind)?.constructible?.footprintRadius ?? 1.6) + CAMP_AGENT_RADIUS,
    }));
  return [...nodes, ...builds];
}

function defaultHutObstacles(): CampObstacle[] {
  return [
    {
      x: CAMP_POINTS.huts[0]!.x,
      z: CAMP_POINTS.huts[0]!.z,
      radius: HUT_FOOTPRINTS[0] + CAMP_AGENT_RADIUS,
    },
    {
      x: CAMP_POINTS.huts[1]!.x,
      z: CAMP_POINTS.huts[1]!.z,
      radius: HUT_FOOTPRINTS[1] + CAMP_AGENT_RADIUS,
    },
  ];
}

function hutObstaclesFromColony(colony: Colony): CampObstacle[] {
  return colony.structures
    .filter(
      (structure) =>
        structure.kind === 'hut' && (structure.state === 'standing' || structure.state === 'site')
    )
    .map((structure, index) => ({
      x: structure.position.x,
      z: structure.position.z,
      radius: hutFootprint(structure.id, index) + CAMP_AGENT_RADIUS,
    }));
}

function hutFootprint(id: string, index: number): number {
  if (id === 'hut:0') return HUT_FOOTPRINTS[0];
  if (id === 'hut:1') return HUT_FOOTPRINTS[1];
  return HUT_FOOTPRINTS[index] ?? structureDef('hut')?.constructible?.footprintRadius ?? HUT_FOOTPRINTS[0];
}

function campBushes(): CampObstacle[] {
  if (cachedBushes) return cachedBushes;
  cachedBushes = collectMeadowScatter(bakeValley())
    .filter((item) => item.kind === 'bush' && Math.hypot(item.x, item.z) <= CAMP_NAV_RADIUS)
    .map((item) => ({
      x: item.x,
      z: item.z,
      radius: BUSH_RADIUS + CAMP_AGENT_RADIUS,
    }));
  return cachedBushes;
}

function pushWalkableTriangle(
  indices: number[],
  positions: number[],
  walkable: Uint8Array,
  a: number,
  b: number,
  c: number
): void {
  if (!walkable[a] || !walkable[b] || !walkable[c]) return;
  const ax = positions[a * 3]!;
  const az = positions[a * 3 + 2]!;
  const bx = positions[b * 3]!;
  const bz = positions[b * 3 + 2]!;
  const cx = positions[c * 3]!;
  const cz = positions[c * 3 + 2]!;
  if (!isCampWalkable((ax + bx + cx) / 3, (az + bz + cz) / 3)) return;
  indices.push(a, b, c);
}
