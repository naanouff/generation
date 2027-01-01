import { BALANCE } from '../balance';

export type AgeClass = 'adult' | 'adolescent' | 'child' | 'elder';
export type Sex = 'woman' | 'man';

export const JOBS = ['gathering', 'hunting', 'fishing', 'wood', 'stone', 'water', 'drying', 'scraping', 'sewing', 'care', 'building'] as const;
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
  elder: {
    id: 'elder',
    workYield: BALANCE.elderYield,
    dailyRation: BALANCE.adultRation,
    dailyWater: BALANCE.waterRation,
    canWork: true,
    reproducesInSpring: false,
  },
};

/** Années vécues avant de devenir ancien. */
export const ELDER_FROM_YEARS = BALANCE.childYears + BALANCE.adolescentYears + BALANCE.adultYears;

/** L’âge que donnent les années jouées depuis la naissance. */
export function ageAfter(years: number): AgeClass {
  if (years < BALANCE.childYears) return 'child';
  if (years < BALANCE.childYears + BALANCE.adolescentYears) return 'adolescent';
  return years < ELDER_FROM_YEARS ? 'adult' : 'elder';
}
