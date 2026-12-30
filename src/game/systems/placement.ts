import type { Colony } from '../colony';
import { RESOURCE_NODE_DEFS } from '../model/resourceNodes';
import { isConstructibleArchetype, structureDef } from '../model/structures';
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
  const radius = def.constructible.footprintRadius;
  if (!ground.onCampBank(pose.x, pose.z)) return { ok: false, reason: 'bank' };
  if (ground.riverDistance(pose.x, pose.z) < RIVER_CLEARANCE + radius) return { ok: false, reason: 'river' };
  if (slopeUnder(ground, pose.x, pose.z, radius) > MAX_SLOPE) return { ok: false, reason: 'slope' };

  const taken = takenGround(colony, pose, radius);
  if (taken) return { ok: false, reason: taken };

  const door = entrancePoint(pose, radius);
  if (!ground.onCampBank(door.x, door.z)) return { ok: false, reason: 'door' };
  if (ground.riverDistance(door.x, door.z) < RIVER_CLEARANCE) return { ok: false, reason: 'door' };
  return { ok: true };
}

/** Ce qui occupe déjà le sol à cet endroit, ou null s’il est libre. */
export function takenGround(colony: Colony, pose: { x: number; z: number }, radius: number): 'overlap' | 'node' | null {
  for (const structure of colony.structures) {
    if (structure.state === 'plot') continue;
    const other = structureDef(structure.kind)?.constructible?.footprintRadius ?? footprintOf(structure.kind);
    if (Math.hypot(pose.x - structure.position.x, pose.z - structure.position.z) < radius + other + AGENT_MARGIN) {
      return 'overlap';
    }
  }
  for (const node of colony.resourceNodes) {
    if (!node.active) continue;
    const other = RESOURCE_NODE_DEFS[node.kind].footprintRadius;
    if (Math.hypot(pose.x - node.position.x, pose.z - node.position.z) < radius + other + AGENT_MARGIN) {
      return 'node';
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
