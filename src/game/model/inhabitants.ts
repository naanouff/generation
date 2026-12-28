import { BALANCE, STARTING_PEOPLE } from '../balance';

export type AgeClass = (typeof STARTING_PEOPLE)[number]['age'];
export type Job = 'gathering' | 'hunting' | 'wood' | 'stone' | 'drying' | 'building';

export type AgeClassDef = {
  readonly id: AgeClass;
  readonly workYield: number;
  readonly dailyRation: number;
  readonly canWork: boolean;
  readonly reproducesInSpring: boolean;
};

export const AGE_CLASS_DEFS: Record<AgeClass, AgeClassDef> = {
  adult: {
    id: 'adult',
    workYield: BALANCE.adultYield,
    dailyRation: BALANCE.adultRation,
    canWork: true,
    reproducesInSpring: true,
  },
  adolescent: {
    id: 'adolescent',
    workYield: BALANCE.adolescentYield,
    dailyRation: BALANCE.adultRation,
    canWork: true,
    reproducesInSpring: false,
  },
  child: {
    id: 'child',
    workYield: 0,
    dailyRation: BALANCE.childRation,
    canWork: false,
    reproducesInSpring: false,
  },
};
