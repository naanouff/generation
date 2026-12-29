import { seasonSpan, type Season } from '../game/clock';

const SEASON_LABELS: Record<Season, string> = {
  lateSummer: 'Été',
  autumn: 'Automne',
  winter: 'Hiver',
  spring: 'Printemps',
};

/** La partie s’ouvre quand l’été finit ; les années suivantes ont un été entier. */
export function seasonName(day: number): string {
  const { year, season } = seasonSpan(day);
  return year === 1 && season === 'lateSummer' ? 'Fin d’été' : SEASON_LABELS[season];
}

export function seasonAndYear(day: number): string {
  return `${seasonName(day)}, an ${seasonSpan(day).year}`;
}
