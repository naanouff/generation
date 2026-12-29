import { seasonForDay } from '../../game/clock';
import { RIVER } from '../layout';
import { sampleRiverHit, sampleRiverWaterHeight } from './valleyElevation';
import { sampleValleyHeight, type ValleyHeightfield } from './valleyHeight';

/** Ce que l’hiver retire à la rivière : les nénuphars se fanent, la source prise par la glace ne gicle plus. */
export type RiverLifeHandle = { setSeason: (bloom: number, frozen: boolean) => void };

const ICE_REACH = RIVER.bankHalfWidth;
/** Le plan d’eau est posé à cette hauteur au-dessus du niveau de la rivière. */
export const WATER_SURFACE_LIFT = 0.02;

export function isRiverFrozen(colony: { day: number }): boolean {
  return seasonForDay(colony.day) === 'winter';
}

/** Hauteur où l’on pose le pied : le sol, ou la glace qui le recouvre en hiver. */
export function walkHeight(field: ValleyHeightfield, x: number, z: number, frozen: boolean): number {
  const ground = sampleValleyHeight(field, x, z);
  if (!frozen || sampleRiverHit(x, z).dist > ICE_REACH) return ground;
  return Math.max(ground, sampleRiverWaterHeight(x, z) + WATER_SURFACE_LIFT);
}
