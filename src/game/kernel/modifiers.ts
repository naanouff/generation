import type { Colony, Job } from '../colony';
import { contributeBuildingModifiers } from '../systems/buildings';
import { contributeEventModifiers } from '../systems/events';
import { contributeIllnessModifiers } from '../systems/illness';
import { perColony } from './perColony';

export type WeatherOverride = 'clear' | 'rain' | 'fog' | 'snow';

export type RationPlan = {
  intake: number;
  hungerRise: number;
};

export type ColonyModifiers = {
  outdoorTempOffsetC: number;
  weatherOverride: WeatherOverride | null;
  fireWoodFactor: number;
  /** Le feu passe la nuit avec le bois qu’il y a. */
  fireKept: boolean;
  blockedJobs: Set<Job>;
  unlockedJobs: Set<Job>;
  housingPlaces: number;
  rationPlan: RationPlan | null;
};

export type PartialColonyModifiers = {
  outdoorTempOffsetC?: number;
  weatherOverride?: WeatherOverride | null;
  fireWoodFactor?: number;
  fireKept?: boolean;
  blockedJobs?: ReadonlySet<Job> | Iterable<Job>;
  unlockedJobs?: ReadonlySet<Job> | Iterable<Job>;
  housingPlaces?: number;
  rationPlan?: RationPlan | null;
};

const BASE_JOBS: readonly Job[] = ['gathering', 'hunting', 'wood', 'stone', 'water', 'building'];

export function emptyModifiers(): ColonyModifiers {
  return {
    outdoorTempOffsetC: 0,
    weatherOverride: null,
    fireWoodFactor: 1,
    fireKept: false,
    blockedJobs: new Set(),
    unlockedJobs: new Set(BASE_JOBS),
    housingPlaces: 0,
    rationPlan: null,
  };
}

export function mergeModifiers(
  base: PartialColonyModifiers,
  extra: PartialColonyModifiers
): ColonyModifiers {
  const merged = emptyModifiers();
  applyPartial(merged, base);
  applyPartial(merged, extra);
  return merged;
}

export function resolveModifiers(colony: Colony): ColonyModifiers {
  return modifiersOf(colony);
}

const modifiersOf = perColony((colony): ColonyModifiers => {
  const merged = emptyModifiers();
  applyPartial(merged, contributeBuildingModifiers(colony));
  applyPartial(merged, contributeEventModifiers(colony));
  applyPartial(merged, contributeIllnessModifiers(colony));
  return merged;
});

function applyPartial(target: ColonyModifiers, extra: PartialColonyModifiers): void {
  if (extra.outdoorTempOffsetC !== undefined) target.outdoorTempOffsetC += extra.outdoorTempOffsetC;
  if (extra.weatherOverride !== undefined && extra.weatherOverride !== null) {
    target.weatherOverride = extra.weatherOverride;
  }
  if (extra.fireWoodFactor !== undefined) target.fireWoodFactor *= extra.fireWoodFactor;
  if (extra.fireKept) target.fireKept = true;
  if (extra.blockedJobs) {
    for (const job of extra.blockedJobs) target.blockedJobs.add(job);
  }
  if (extra.unlockedJobs) {
    for (const job of extra.unlockedJobs) target.unlockedJobs.add(job);
  }
  if (extra.housingPlaces !== undefined) target.housingPlaces += extra.housingPlaces;
  if (extra.rationPlan !== undefined && extra.rationPlan !== null) {
    target.rationPlan = extra.rationPlan;
  }
}
