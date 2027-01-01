import { STARTING_PEOPLE } from '../game/balance';
import { yearOf } from '../game/clock';
import type { Colony } from '../game/colony';
import { structureDef } from '../game/model/structures';
import { milestoneOf } from '../game/systems/milestone';
import type { News } from './news';
import { ofPeople } from './peopleLabels';
import { fieldHint } from './seedLabels';
import { ERA_STORY, GRANARY_STORY } from './storyLines';
import { structureLabel } from './structureLabels';

export const GRANARY_TITLE = 'Un grenier sur poteaux';
const GRANARY_CHAIN = ['cleared_land', 'sown_field', 'granary'] as const;
const NEXT_ERA = 'Le village n’est pas encore dans cette version. La partie continue.';

/** La terre, le champ, le grenier : combien sont faits. */
export function granarySteps({ structures }: Colony): { label: string; done: number; needed: number } {
  const done = GRANARY_CHAIN.filter((step) => structures.some(({ kind, state }) => kind === step && state === 'standing')).length;
  return { label: 'Terre, champ, grenier', done, needed: GRANARY_CHAIN.length };
}

export function granaryHint(colony: Colony): string {
  const granary = colony.structures.find(({ kind }) => kind === 'granary');
  const { cost, rations } = structureDef('granary')!.constructible!;
  if (granary?.state === 'standing') return `Bâti. Il garde ${structureDef('granary')!.storage!.capacity} aliments, qui s’y gâtent moins vite.`;
  if (granary) return 'Le grenier est en chantier.';
  const sown = colony.structures.some(({ kind, state }) => kind === 'sown_field' && state === 'standing');
  if (!sown) return fieldHint(colony);
  return `Le champ est semé. Bâtissez le grenier : ${cost.wood} bois, ${cost.stone} pierres et ${rations} rations pour nourrir le chantier.`;
}

export function granaryNews(colony: Colony): News {
  const granary = colony.structures.find(({ kind }) => kind === 'granary');
  const waiting = milestoneOf(colony).reachedOn === null ? ['Il reste à tenir le nombre d’habitants. Voyez Objectif.'] : [];
  return { icon: 'wheat', title: 'Votre premier grenier', story: GRANARY_STORY, lines: [granaryHint(colony), ...waiting], ...(granary && { place: granary.position }) };
}

/** Ce que le panneau dit une fois l’ère finie. */
export const ERA_OVER = `Le Néolithique est achevé. ${NEXT_ERA}`;

export function eraNews(colony: Colony): News {
  const founders = colony.people.filter(({ id }) => STARTING_PEOPLE.some((person) => person.id === id));
  const years = yearOf(colony.day) - 1;
  return {
    icon: 'trophy',
    title: 'Le Néolithique s’achève',
    story: ERA_STORY,
    lines: [
      `Le camp ${ofPeople(founders)} a ${years} an${years > 1 ? 's' : ''}.`,
      `Ont vécu ici : ${colony.people.map(({ name }) => name).join(', ')}.`,
      `Bâti de vos mains : ${worksOf(colony).join(', ')}.`,
      NEXT_ERA,
    ],
  };
}

/** Les ouvrages bâtis, sans les ateliers offerts par un savoir ni la hutte d’un choix. */
function worksOf({ structures }: Colony): string[] {
  const counts = new Map<string, number>();
  for (const { kind, state } of structures) {
    const contract = structureDef(kind)?.constructible;
    if (state !== 'standing' || !contract || contract.gift || contract.fromChoice) continue;
    counts.set(kind, (counts.get(kind) ?? 0) + 1);
  }
  return [...counts].map(([kind, count]) => `${structureLabel(kind).name}${count > 1 ? ` × ${count}` : ''}`);
}
