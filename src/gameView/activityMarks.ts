import type { Job } from '../game/colony';
import type { PersonActivity } from './colonyView';
import { JOB_ICONS } from './jobLabels';

export type ActivityMark = {
  color: readonly [number, number, number];
  icon: string;
};

const JOB_COLORS: Record<Job, readonly [number, number, number]> = {
  gathering: [0.42, 0.72, 0.28],
  hunting: [0.78, 0.32, 0.22],
  fishing: [0.2, 0.5, 0.62],
  wood: [0.95, 0.58, 0.16],
  stone: [0.55, 0.52, 0.48],
  water: [0.24, 0.66, 0.86],
  drying: [0.92, 0.78, 0.22],
  scraping: [0.72, 0.46, 0.26],
  sewing: [0.82, 0.62, 0.7],
  care: [0.86, 0.36, 0.44],
  building: [0.28, 0.55, 0.95],
};

const ILL_MARK: ActivityMark = { color: [0.72, 0.16, 0.14], icon: 'frown' };

export function activityMark(activity: PersonActivity): ActivityMark | null {
  if (activity === 'ill') return ILL_MARK;
  if (!isJobActivity(activity)) return null;
  return { color: JOB_COLORS[activity], icon: JOB_ICONS[activity] };
}

function isJobActivity(activity: PersonActivity): activity is Job {
  return activity in JOB_COLORS;
}
