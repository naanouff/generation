import type { Colony } from '../game/colony';
import { knows } from '../game/systems/knowledge';
import { landRadius } from './landRing';
import type { News } from './news';

export const SEEDS_NEWS: News = {
  icon: 'sprout',
  title: 'Un sac de graines',
  lines: [
    'Des gens de passage l’ont laissé au camp.',
    'Il ne se mange pas et ne se gâte pas. Il attend une terre défrichée.',
  ],
};

/** Ce qu’il reste à réunir avant le premier champ. */
export function fieldHint(colony: Colony): string {
  const seeds = colony.seedsOn !== null;
  const land = colony.structures.some(({ kind, state }) => state === 'standing' && landRadius(kind));
  if (seeds && land) return 'La terre et les graines sont prêtes. Le champ et le grenier ne sont pas encore dans cette version.';
  const missing = [
    ...(seeds ? [] : ['des graines, que des gens de passage apportent en été']),
    ...(land ? [] : [knows(colony, 'polishedStone') ? 'une terre défrichée' : 'une terre défrichée, qui demande la Pierre polie']),
  ];
  return `Pour le premier champ, il vous manque ${missing.join(', et ')}.`;
}
