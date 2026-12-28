import { type TriangleNavMesh } from '@naanouff/w3dts-navmesh';
import { findMeshTriangleAtXZ } from './navSpatialGrid';

export const WANDER_MIN_DISTANCE = 0.6;
export const WANDER_PAUSE_SECONDS = 1.4;

export type WanderPauseInput = {
  arrived: boolean;
  waitRemaining: number;
  deltaTime: number;
  pauseSeconds: number;
  ready?: boolean;
};

export type WanderPauseResult = {
  waitRemaining: number;
  pickNext: boolean;
  ready: boolean;
};

export function agentNeedsNewDestination(input: {
  destination: ArrayLike<number> | null;
  pathLength: number;
  pathIndex: number;
  pathPending?: boolean;
}): boolean {
  if (input.pathPending) return false;
  if (input.destination === null) return true;
  return input.pathLength === 0 || input.pathIndex >= input.pathLength;
}

export function pickWanderDestination(
  mesh: TriangleNavMesh,
  fromX: number,
  fromZ: number,
  random: () => number
): [number, number, number] | null {
  if (mesh.triangleCount <= 0) return null;

  for (let attempt = 0; attempt < 24; attempt += 1) {
    const triangle = Math.min(mesh.triangleCount - 1, Math.floor(random() * mesh.triangleCount));
    const center = mesh.getTriangleCenter(triangle);
    const x = center[0];
    const z = center[2];
    if (Math.hypot(x - fromX, z - fromZ) < WANDER_MIN_DISTANCE) continue;
    if (findMeshTriangleAtXZ(mesh, x, z) < 0) continue;
    return [x, mesh.heightOnTriangle(triangle, x, z), z];
  }

  return null;
}

export function stepWanderPause(input: WanderPauseInput): WanderPauseResult {
  if (!input.arrived) {
    return { waitRemaining: 0, pickNext: false, ready: false };
  }
  if (input.ready) {
    return { waitRemaining: 0, pickNext: true, ready: true };
  }
  if (input.waitRemaining <= 0) {
    return { waitRemaining: input.pauseSeconds, pickNext: false, ready: false };
  }
  const remaining = input.waitRemaining - input.deltaTime;
  if (remaining > 0) {
    return { waitRemaining: remaining, pickNext: false, ready: false };
  }
  return { waitRemaining: 0, pickNext: true, ready: true };
}

export function yawToward(dx: number, dz: number): number {
  return Math.atan2(dx, dz);
}
