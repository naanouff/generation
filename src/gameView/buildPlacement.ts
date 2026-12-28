export const BUILD_YAW_STEP = Math.PI / 4;

export type BuildDraft = {
  kind: string;
  x: number;
  z: number;
  yaw: number;
};

export function rotateBuildYaw(yaw: number, step = BUILD_YAW_STEP): number {
  return yaw + step;
}

export function startBuildDraft(kind: string): BuildDraft {
  return { kind, x: 0, z: 0, yaw: 0 };
}

export function draftGhostColor(valid: boolean): readonly [number, number, number] {
  return valid ? [0.96, 0.88, 0.7] : [0.86, 0.28, 0.22];
}
