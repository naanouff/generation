import { BALANCE } from '../balance';

export type AgeClass = 'adult' | 'adolescent' | 'child';

export const JOBS = ['gathering', 'hunting', 'wood', 'stone', 'water', 'drying', 'building'] as const;
export type Job = (typeof JOBS)[number];

export type AgeClassDef = {
  readonly id: AgeClass;
  readonly workYield: number;
  readonly dailyRation: number;
  readonly dailyWater: number;
  readonly canWork: boolean;
  readonly reproducesInSpring: boolean;
};

export const AGE_CLASS_DEFS: Record<AgeClass, AgeClassDef> = {
  adult: {
    id: 'adult',
    workYield: BALANCE.adultYield,
    dailyRation: BALANCE.adultRation,
    dailyWater: BALANCE.waterRation,
    canWork: true,
    reproducesInSpring: true,
  },
  adolescent: {
    id: 'adolescent',
    workYield: BALANCE.adolescentYield,
    dailyRation: BALANCE.adultRation,
    dailyWater: BALANCE.waterRation,
    canWork: true,
    reproducesInSpring: false,
  },
  child: {
    id: 'child',
    workYield: 0,
    dailyRation: BALANCE.childRation,
    dailyWater: BALANCE.childWaterRation,
    canWork: false,
    reproducesInSpring: false,
  },
};
