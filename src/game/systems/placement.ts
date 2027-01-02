import { BALANCE } from '../balance';
import type { Colony } from '../colony';
import { RESOURCE_NODE_DEFS } from '../model/resourceNodes';
import { isConstructibleArchetype, structureDef, type ConstructibleContract } from '../model/structures';
import { VALLEY } from '../model/valley';

export type PlacementPose = { x: number; z: number; yaw: number };

export type PlacementTerrain = {
  heightAt: (x: number, z: number) => number;
  riverDistance: (x: number, z: number) => number;
  onCampBank: (x: number, z: number) => boolean;
};

export type PlacementResult = { ok: true } | { ok: false; reason: string };

const MAX_SLOPE = 0.55;
const RIVER_CLEARANCE = 5.2;
const AGENT_MARGIN = 0.45;

const DEFAULT_TERRAIN: PlacementTerrain = {
  heightAt: () => 1,
  riverDistance: () => 20,
  onCampBank: (x, z) => Math.hypot(x, z) <= VALLEY.buildRadius,
};

let terrain: PlacementTerrain = DEFAULT_TERRAIN;

export function setPlacementTerrain(next: PlacementTerrain): void {
  terrain = next;
}

export function placementTerrain(): PlacementTerrain {
  return terrain;
}

export function validateStructurePlacement(
  colony: Colony,
  ground: PlacementTerrain,
  kind: string,
  pose: PlacementPose
): PlacementResult {
  const def = structureDef(kind);
  if (!def || !isConstructibleArchetype(def)) return { ok: false, reason: 'unknown' };
  const { footprintRadius: radius, clearsGround = false, inWater, on } = def.constructible;
  if (on) {
    const under = groundWork(colony, on);
    return under && under.x === pose.x && under.z === pose.z ? { ok: true } : { ok: false, reason: 'land' };
  }
  if (!ground.onCampBank(pose.x, pose.z)) return { ok: false, reason: 'bank' };
  if (clearsGround && Math.hypot(pose.x, pose.z) > BALANCE.clearedLandReach) return { ok: false, reason: 'far' };
  if (inWater) {
    if (!standsInWater(ground, inWater, pose)) return { ok: false, reason: 'river' };
    const taken = takenGround(colony, pose, radius);
    return taken ? { ok: false, reason: taken } : { ok: true };
  }
  if (ground.riverDistance(pose.x, pose.z) < RIVER_CLEARANCE + radius) return { ok: false, reason: 'river' };
  if (slopeUnder(ground, pose.x, pose.z, radius) > MAX_SLOPE) return { ok: false, reason: 'slope' };

  const taken = takenGround(colony, pose, radius, clearsGround);
  if (taken) return { ok: false, reason: taken };

  if (clearsGround) return { ok: true };
  const door = entrancePoint(pose, radius);
  if (!ground.onCampBank(door.x, door.z)) return { ok: false, reason: 'door' };
  if (ground.riverDistance(door.x, door.z) < RIVER_CLEARANCE) return { ok: false, reason: 'door' };
  return { ok: true };
}

/** La place d’un ouvrage qui en recouvre un autre, déjà fini. */
export function groundWork(colony: Colony, kind: string): PlacementPose | null {
  const under = colony.structures.find((structure) => structure.kind === kind && structure.state === 'standing');
  return under ? { ...under.position, yaw: under.yaw ?? 0 } : null;
}

export function standsInWater(
  ground: PlacementTerrain,
  { from, to }: NonNullable<ConstructibleContract['inWater']>,
  { x, z }: { x: number; z: number }
): boolean {
  const distance = ground.riverDistance(x, z);
  return distance >= from && distance <= to;
}

/** Ce qui occupe déjà le sol à cet endroit, ou null s’il est libre. Un défrichage abat les plantes et laisse passer : un poste de travail ne le gêne pas, un rocher si. */
export function takenGround(
  colony: Colony,
  pose: { x: number; z: number },
  radius: number,
  clearsGround = false
): 'overlap' | 'post' | 'node' | 'rock' | null {
  for (const structure of colony.structures) {
    const def = structureDef(structure.kind);
    const post = def?.workshop !== undefined && !def.constructible;
    if (structure.state === 'plot' || (post && clearsGround)) continue;
    const other = def?.constructible?.footprintRadius ?? footprintOf(structure.kind);
    if (Math.hypot(pose.x - structure.position.x, pose.z - structure.position.z) < radius + other + AGENT_MARGIN) {
      return post ? 'post' : 'overlap';
    }
  }
  for (const node of colony.resourceNodes) {
    const rock = RESOURCE_NODE_DEFS[node.kind].resource === 'stone';
    if (!node.active || (clearsGround && !rock)) continue;
    const other = RESOURCE_NODE_DEFS[node.kind].footprintRadius;
    if (Math.hypot(pose.x - node.position.x, pose.z - node.position.z) < radius + other + AGENT_MARGIN) {
      return clearsGround ? 'rock' : 'node';
    }
  }
  return null;
}

export function entrancePoint(pose: PlacementPose, radius: number): { x: number; z: number } {
  return {
    x: pose.x + Math.sin(pose.yaw) * (radius + 0.8),
    z: pose.z + Math.cos(pose.yaw) * (radius + 0.8),
  };
}

function slopeUnder(ground: PlacementTerrain, x: number, z: number, radius: number): number {
  const samples = [
    ground.heightAt(x, z),
    ground.heightAt(x + radius, z),
    ground.heightAt(x - radius, z),
    ground.heightAt(x, z + radius),
    ground.heightAt(x, z - radius),
  ];
  return Math.max(...samples) - Math.min(...samples);
}

function footprintOf(kind: string): number {
  if (kind === 'wood_pile' || kind === 'food_cache' || kind === 'stone_pile' || kind === 'hide_pile' || kind === 'water_jar') return 0.8;
  if (kind.endsWith('_post')) return 0.4;
  return 1.2;
}
