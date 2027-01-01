import { seasonForDay } from '../game/clock';
import type { Colony } from '../game/colony';
import { cropStage, type CropStage } from '../game/model/crops';
import { structureDef } from '../game/model/structures';
import { VALLEY } from '../game/model/valley';
import { knows } from '../game/systems/knowledge';
import { hasSeeds } from '../game/systems/seeds';
import type { News } from './news';
import { FIRST_FIELD_STORY } from './storyLines';

export const SEEDS_NEWS: News = {
  icon: 'sprout',
  title: 'Un sac de graines',
  place: VALLEY.camp.seedSack,
  lines: [
    'Des gens de passage l’ont laissé au camp.',
    'Il ne se mange pas et ne se gâte pas. Il attend une terre défrichée, au printemps ou en automne.',
  ],
};

export function seedsNews(colony: Colony): News {
  return hasClearedLand(colony) ? { ...SEEDS_NEWS, story: FIRST_FIELD_STORY } : SEEDS_NEWS;
}

function hasClearedLand({ structures }: Colony): boolean {
  return structures.some(({ kind, state }) => kind === 'cleared_land' && state === 'standing');
}

/** Personne ne doit attendre une moisson : elle viendra avec l’Agriculture. */
export const NO_HARVEST = 'Il ne donne pas de récolte dans cette version.';

const CROP_LINES: Record<CropStage['name'], string> = {
  sprout: 'Le champ est semé. Les premières pousses sortent.',
  growing: 'Le champ est semé. Les tiges montent.',
  tall: 'Le champ est semé. Les épis se forment.',
  dry: 'Le champ est semé. Les tiges sèchent sur pied.',
  stubble: 'Le champ est semé. L’hiver a couché les tiges, des grains sont tombés en terre.',
};

/** Où en est le premier champ, et ce qu’il reste à réunir pour lui. */
export function fieldHint(colony: Colony): string {
  const field = colony.structures.find(({ kind }) => kind === 'sown_field');
  if (field) return `${field.state === 'standing' ? CROP_LINES[cropStage(colony.day, field.sownOn).name] : 'On sème le champ.'} ${NO_HARVEST}`;
  const seeds = hasSeeds(colony);
  const land = hasClearedLand(colony);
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
