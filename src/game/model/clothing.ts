import { BALANCE } from '../balance';
import { YEAR_DAYS } from '../clock';

/** Le lin et la laine viendront aux ères suivantes. */
export type OutfitMaterial = 'hide';

export type OutfitMaterialDef = {
  /** Ce qu’elle ajoute quand il fait froid. */
  warmthC: number;
  /** Les jours où elle se porte avant de céder. */
  lastsDays: number;
};

export const OUTFIT_MATERIALS: Record<OutfitMaterial, OutfitMaterialDef> = {
  hide: { warmthC: BALANCE.outfitWarmthC, lastsDays: BALANCE.outfitYears * YEAR_DAYS },
};

/** Une tenue s’use quand elle est portée, pas quand elle attend au tas. */
export type Outfit = { material: OutfitMaterial; wornDays: number };

export function newOutfit(material: OutfitMaterial = 'hide'): Outfit {
  return { material, wornDays: 0 };
}

export function outfitDaysLeft({ material, wornDays }: Outfit): number {
  return Math.max(0, OUTFIT_MATERIALS[material].lastsDays - wornDays);
}

export function isWearingThin(outfit: Outfit): boolean {
  return outfitDaysLeft(outfit) <= BALANCE.outfitThinDays;
}
