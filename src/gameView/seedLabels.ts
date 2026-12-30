import { seasonForDay } from '../game/clock';
import type { Colony } from '../game/colony';
import { structureDef } from '../game/model/structures';
import { knows } from '../game/systems/knowledge';
import { hasSeeds } from '../game/systems/seeds';
import type { News } from './news';

export const SEEDS_NEWS: News = {
  icon: 'sprout',
  title: 'Un sac de graines',
  lines: [
    'Des gens de passage l’ont laissé au camp.',
    'Il ne se mange pas et ne se gâte pas. Il attend une terre défrichée, au printemps ou en automne.',
  ],
};

/** Personne ne doit attendre une moisson : elle viendra avec l’Agriculture. */
const NO_HARVEST = 'Il ne donne pas de récolte dans cette version.';

/** Où en est le premier champ, et ce qu’il reste à réunir pour lui. */
export function fieldHint(colony: Colony): string {
  const field = colony.structures.find(({ kind }) => kind === 'sown_field');
  if (field) return `${field.state === 'standing' ? 'Le champ est semé' : 'On sème le champ'}. ${NO_HARVEST}`;
  const seeds = hasSeeds(colony);
  const land = colony.structures.some(({ kind, state }) => kind === 'cleared_land' && state === 'standing');
  if (seeds && land) {
    const { buildPoints, seasons } = structureDef('sown_field')!.constructible!;
    return seasons!.includes(seasonForDay(colony.day))
      ? `La terre et les graines sont prêtes. Semez le champ : ${buildPoints} journées de travail.`
      : 'La terre et les graines sont prêtes. On sème au printemps ou en automne.';
  }
  const missing = [
    ...(seeds ? [] : ['des graines, que des gens de passage apportent en été']),
    ...(land ? [] : [knows(colony, 'polishedStone') ? 'une terre défrichée' : 'une terre défrichée, qui demande la Pierre polie']),
  ];
  return `Pour le premier champ, il vous manque ${missing.join(', et ')}.`;
}
