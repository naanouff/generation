import { BALANCE } from '../game/balance';
import { RESOURCE_DEFS, type ResourceId } from '../game/model/resources';

export const RESOURCE_LABELS: Record<ResourceId, string> = {
  fish: 'poisson',
  meat: 'viande',
  fruit: 'fruits',
  vegetable: 'légumes',
  egg: 'œufs',
  dried: 'séché',
  wood: 'bois',
  stone: 'pierre',
  water: 'eau',
  hide: 'peaux brutes',
  scrapedHide: 'peaux grattées',
  outfit: 'tenues',
};

/** Ce qu’une unité mangée retire à la faim. */
export function hungerRelief(food: ResourceId): number {
  return Math.round(RESOURCE_DEFS[food].rationValue * BALANCE.hungerRecover);
}

export function foodTip(food: ResourceId): string {
  const spoil = RESOURCE_DEFS[food].spoilRatePerDay;
  const name = RESOURCE_LABELS[food];
  return `${name[0]!.toUpperCase()}${name.slice(1)} : faim −${hungerRelief(food)} par unité, ${
    spoil > 0 ? `perd ${Math.round(spoil * 100)} % par jour` : 'ne se gâte pas'
  }`;
}
