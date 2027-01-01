import { seasonSpan } from '../clock';

/** Ce que porte le champ : une hauteur en mètres, et de 0 (vert) à 1 (paille) son mûrissement. */
export type CropStage = { name: 'sprout' | 'growing' | 'tall' | 'dry' | 'stubble'; height: number; ripeness: number };

/**
 * Le champ au fil des saisons. Semé en automne, il passe l’hiver en herbe ; sinon il lève au printemps.
 * Personne ne moissonne : les tiges sèchent sur pied, tombent en hiver, et leurs grains relèvent.
 */
export function cropStage(day: number, sownOn: number | undefined): CropStage {
  const { season, firstDay, days } = seasonSpan(day);
  const since = Math.max(firstDay, sownOn ?? firstDay);
  const share = Math.min(1, (day - since) / days);
  if (season === 'spring') {
    const height = between(0.1, 0.42, share);
    return { name: share < 0.5 ? 'sprout' : 'growing', height, ripeness: 0 };
  }
  if (season === 'lateSummer') return { name: 'tall', height: between(0.5, 0.85, share), ripeness: between(0.1, 0.7, share) };
  if (season === 'autumn') {
    if (sownOn !== undefined && sownOn >= firstDay) return { name: 'sprout', height: between(0.08, 0.16, share), ripeness: 0 };
    return { name: 'dry', height: between(0.8, 0.6, share), ripeness: 1 };
  }
  const young = sownOn !== undefined && seasonSpan(sownOn).season === 'autumn' && firstDay - sownOn <= days;
  return young ? { name: 'sprout', height: 0.16, ripeness: 0.1 } : { name: 'stubble', height: 0.22, ripeness: 1 };
}

function between(from: number, to: number, share: number): number {
  return Math.round((from + (to - from) * share) * 100) / 100;
}
