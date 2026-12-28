import type { PersonActivity } from './colonyView';

export type ActivityMark = {
  color: readonly [number, number, number];
};

const JOB_COLORS: Record<string, readonly [number, number, number]> = {
  gathering: [0.42, 0.72, 0.28],
  hunting: [0.78, 0.32, 0.22],
  wood: [0.95, 0.58, 0.16],
  stone: [0.55, 0.52, 0.48],
  drying: [0.92, 0.78, 0.22],
  building: [0.28, 0.55, 0.95],
};

export function activityMark(activity: PersonActivity): ActivityMark | null {
  const color = JOB_COLORS[activity];
  return color ? { color } : null;
}
