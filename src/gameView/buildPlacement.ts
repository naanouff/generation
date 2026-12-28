import { structureDef } from '../game/model/structures';

export const BUILD_YAW_STEP = Math.PI / 4;
export const DRAFT_HELPER_PAD_M = 0.65;
export const DRAFT_RING_BAND_M = 0.65;
export const DRAFT_HANDLE_RADIUS_M = 0.95;
const DRAFT_HANDLE_REACH = 1.22;

const DRAFT_ANCHOR_HEIGHTS: Record<string, number> = {
  hut: 2.8,
  dryer: 2.0,
  warehouse: 3.1,
};

export type BuildDraft = {
  kind: string;
  x: number;
  z: number;
  yaw: number;
  pinned: boolean;
};

export type DraftZone = 'rotate' | 'move' | 'outside';

export function rotateBuildYaw(yaw: number, step = BUILD_YAW_STEP): number {
  return yaw + step;
}

export function startBuildDraft(kind: string): BuildDraft {
  return { kind, x: 0, z: 0, yaw: 0, pinned: false };
}

export function toggleBuildDraft(current: BuildDraft | null, kind: string): BuildDraft | null {
  if (current?.kind === kind) return null;
  return startBuildDraft(kind);
}

export function pinBuildDraft(draft: BuildDraft, ground: { x: number; z: number }): BuildDraft {
  return { ...draft, x: ground.x, z: ground.z, pinned: true };
}

export function yawTowards(
  origin: { x: number; z: number },
  target: { x: number; z: number }
): number {
  return Math.atan2(target.x - origin.x, target.z - origin.z);
}

export function draftFootprintRadius(kind: string): number {
  return structureDef(kind)?.constructible?.footprintRadius ?? 1.5;
}

export function draftHelperRadius(kind: string): number {
  return draftFootprintRadius(kind) + DRAFT_HELPER_PAD_M;
}

export function draftAnchorHeight(kind: string): number {
  return DRAFT_ANCHOR_HEIGHTS[kind] ?? 2.6;
}

export function pickDraftZone(draft: BuildDraft, ground: { x: number; z: number }): DraftZone {
  const dx = ground.x - draft.x;
  const dz = ground.z - draft.z;
  const distance = Math.hypot(dx, dz);
  const helper = draftHelperRadius(draft.kind);
  const handle = {
    x: draft.x + Math.sin(draft.yaw) * helper * DRAFT_HANDLE_REACH,
    z: draft.z + Math.cos(draft.yaw) * helper * DRAFT_HANDLE_REACH,
  };
  if (Math.hypot(ground.x - handle.x, ground.z - handle.z) <= DRAFT_HANDLE_RADIUS_M) return 'rotate';
  if (Math.abs(distance - helper) <= DRAFT_RING_BAND_M) return 'rotate';
  if (distance <= draftFootprintRadius(draft.kind)) return 'move';
  return 'outside';
}

export function draftGhostColor(valid: boolean): readonly [number, number, number] {
  return valid ? [0.96, 0.88, 0.7] : [0.86, 0.28, 0.22];
}
