import { TriangleNavMesh } from '@naanouff/w3dts-navmesh';
import type { Colony } from '../../game/colony';
import { blocksTheWay } from '../../game/model/plants';
import { RESOURCE_NODE_DEFS } from '../../game/model/resourceNodes';
import { createValleyResourceNodes } from '../../game/model/valleyNodesPreset';
import { structureDef } from '../../game/model/structures';
import { VALLEY } from '../../game/model/valley';
import { CAMP, RIVER, RIVER_FORD } from '../layout';
import { isRiverFrozen } from './riverIce';
import {
  createNavSpatialGrid,
  findTriangleAtXZ,
  type NavSpatialGrid,
} from './navSpatialGrid';
import { STOCK_PILE_RADIUS } from './stockLayout';
import { sampleRiverHit } from './valleyElevation';
import { bakeValley, sampleValleyHeight, type ValleyHeightfield } from './valleyHeight';

export const CAMP_NAV_MESH_KEY = 'valley-camp';
export const CAMP_NAV_RADIUS = VALLEY.walkRadius;
export const CAMP_NAV_STEP = 0.25;
export const CAMP_AGENT_RADIUS = 0.49;

const WATER_CLEARANCE = RIVER.waterHalfWidth + 0.45;
const STOCKS = [
  { ...CAMP.woodStock, radius: STOCK_PILE_RADIUS.wood_pile },
  { ...CAMP.foodStock, radius: STOCK_PILE_RADIUS.food_cache },
  { ...CAMP.stoneStock, radius: STOCK_PILE_RADIUS.stone_pile },
  { ...CAMP.waterStock, radius: STOCK_PILE_RADIUS.water_jar },
];

export type CampNavMeshBake = {
  vertices: Float32Array;
  indices: Uint32Array;
};

type CampObstacle = {
  x: number;
  z: number;
  radius: number;
};

let cachedBake: CampNavMeshBake | null = null;
let cachedMesh: TriangleNavMesh | null = null;
let cachedGrid: NavSpatialGrid | null = null;
let activeObstacles: CampObstacle[] = defaultHarvestObstacles();
let riverFrozen = false;
const approachCache = new Map<string, { x: number; z: number }>();
const workSpotCache = new Map<string, Array<{ x: number; z: number }>>();
const WORK_SPOT_REACH = 3;
const WORK_SPOT_SPACING = CAMP_AGENT_RADIUS * 2;

export function isCampWalkable(x: number, z: number): boolean {
  if (Math.hypot(x, z) > CAMP_NAV_RADIUS - CAMP_AGENT_RADIUS) return false;
  if (!riverFrozen && isDeepWater(x, z)) return false;
  if (STOCKS.some((stock) => Math.hypot(x - stock.x, z - stock.z) < stock.radius + CAMP_AGENT_RADIUS)) return false;
  for (const obstacle of activeObstacles) {
    if (Math.hypot(x - obstacle.x, z - obstacle.z) < obstacle.radius) return false;
  }
  return true;
}

function isDeepWater(x: number, z: number): boolean {
  const hit = sampleRiverHit(x, z);
  if (hit.dist >= WATER_CLEARANCE + CAMP_AGENT_RADIUS) return false;
  return Math.hypot(hit.x - RIVER_FORD.x, hit.z - RIVER_FORD.z) > RIVER_FORD.halfLength;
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

export function campWorkSpot(x: number, z: number, slot: number): { x: number; z: number } {
  const key = `${x},${z}`;
  let spots = workSpotCache.get(key);
  if (!spots) {
    spots = searchWorkSpots(x, z);
    workSpotCache.set(key, spots);
  }
  return spots[slot % spots.length]!;
}

function searchWorkSpots(x: number, z: number): Array<{ x: number; z: number }> {
  const spots = [nearestCampNavPoint(x, z)];
  for (let radius = CAMP_NAV_STEP; radius <= WORK_SPOT_REACH; radius += CAMP_NAV_STEP) {
    for (let step = 0; step < 24; step += 1) {
      const angle = (step / 24) * Math.PI * 2;
      const spot = { x: x + Math.cos(angle) * radius, z: z + Math.sin(angle) * radius };
      if (!isOnCampNavMesh(spot.x, spot.z)) continue;
      if (spots.some((other) => Math.hypot(other.x - spot.x, other.z - spot.z) < WORK_SPOT_SPACING)) continue;
      spots.push(spot);
    }
  }
  return spots;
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
    indices: Uint32Array.from(largestConnectedArea(indices, positions.length / 3)),
  };
  adoptBake(bake);
  return bake;
}

export function adoptCampNavBake(bake: CampNavMeshBake, colony: Colony): void {
  activateObstacles(colony);
  adoptBake(bake);
}

let lastKey: { nodes: Colony['resourceNodes']; structures: Colony['structures']; frozen: boolean; key: string } | null = null;

export function navObstacleKey(colony: Colony): string {
  const { resourceNodes, structures } = colony;
  const frozen = isRiverFrozen(colony);
  if (lastKey?.nodes === resourceNodes && lastKey.structures === structures && lastKey.frozen === frozen) return lastKey.key;
  const nodes = colony.resourceNodes
    .filter(blocksTheWay)
    .map((node) => node.id)
    .join(',');
  const builds = colony.structures
    .filter((structure) => structure.state === 'standing' || structure.state === 'site')
    .map((structure) => structure.id)
    .join(',');
  const key = `${nodes}|${builds}|${frozen ? 'ice' : 'water'}`;
  lastKey = { nodes: resourceNodes, structures, frozen, key };
  return key;
}

function activateObstacles(colony?: Colony): void {
  activeObstacles = colony ? obstaclesFromColony(colony) : defaultHarvestObstacles();
  riverFrozen = colony ? isRiverFrozen(colony) : false;
}

function adoptBake(bake: CampNavMeshBake): void {
  cachedBake = bake;
  cachedMesh = null;
  cachedGrid = null;
  approachCache.clear();
  workSpotCache.clear();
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
    .filter(blocksTheWay)
    .map((node) => ({
      x: node.position.x,
      z: node.position.z,
      radius: RESOURCE_NODE_DEFS[node.kind].footprintRadius + CAMP_AGENT_RADIUS,
    }));
}

/** Une terre défrichée ou un champ : on marche dessus. */
function isOpenGround(kind: string): boolean {
  const contract = structureDef(kind)?.constructible;
  return Boolean(contract?.clearsGround || contract?.on);
}

function obstaclesFromColony(colony: Colony): CampObstacle[] {
  const nodes = colony.resourceNodes
    .filter(blocksTheWay)
    .map((node) => ({
      x: node.position.x,
      z: node.position.z,
      radius: RESOURCE_NODE_DEFS[node.kind].footprintRadius + CAMP_AGENT_RADIUS,
    }));
  const builds = colony.structures
    .filter(
      (structure) =>
        (structure.state === 'standing' || structure.state === 'site') &&
        structureDef(structure.kind)?.constructible &&
        !isOpenGround(structure.kind)
    )
    .map((structure) => ({
      x: structure.position.x,
      z: structure.position.z,
      radius: structureDef(structure.kind)!.constructible!.footprintRadius + CAMP_AGENT_RADIUS,
    }));
  // La réserve de peaux n’a pas de place fixe : une ancienne partie la pose là où il y en a.
  const hides = colony.structures
    .filter(({ kind }) => kind === 'hide_pile')
    .map(({ position }) => ({ ...position, radius: STOCK_PILE_RADIUS.hide_pile + CAMP_AGENT_RADIUS }));
  return [...nodes, ...builds, ...hides];
}

function largestConnectedArea(indices: readonly number[], vertexCount: number): number[] {
  const edgeOwner = new Map<number, number>();
  const triangleCount = indices.length / 3;
  const area = Int32Array.from({ length: triangleCount }, (_, index) => index);
  const areaOf = (triangle: number): number => {
    let root = triangle;
    while (area[root] !== root) root = area[root] = area[area[root]!]!;
    return root;
  };
  for (let triangle = 0; triangle < triangleCount; triangle += 1) {
    for (let side = 0; side < 3; side += 1) {
      const a = indices[triangle * 3 + side]!;
      const b = indices[triangle * 3 + ((side + 1) % 3)]!;
      const edge = Math.min(a, b) * vertexCount + Math.max(a, b);
      const owner = edgeOwner.get(edge);
      if (owner === undefined) edgeOwner.set(edge, triangle);
      else area[areaOf(triangle)] = areaOf(owner);
    }
  }
  const sizes = new Map<number, number>();
  let largest = -1;
  for (let triangle = 0; triangle < triangleCount; triangle += 1) {
    const root = areaOf(triangle);
    const size = (sizes.get(root) ?? 0) + 1;
    sizes.set(root, size);
    if (largest < 0 || size > sizes.get(largest)!) largest = root;
  }
  return indices.filter((_, index) => areaOf(Math.floor(index / 3)) === largest);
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
