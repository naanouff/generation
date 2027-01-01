import { yearOf } from '../game/clock';
import type { Colony } from '../game/colony';
import type { DomainEvent } from '../game/kernel/events';
import type { KnowledgeId } from '../game/model/knowledge';
import { FOOD_IDS, RESOURCE_DEFS } from '../game/model/resources';
import { hasSeeds } from '../game/systems/seeds';
import type { DayFlows } from './journal';
import { eraNews, granaryNews } from './eraLabels';
import { leftNews, staysNews, thinksOfLeavingNews } from './departureLabels';
import { KNOWLEDGE_LABELS } from './knowledgeLabels';
import { lowFireNewsOf } from './lowFireLabels';
import { milestoneNews } from './milestoneLabels';
import { fieldHint, NO_HARVEST, seedsNews } from './seedLabels';
import { FIRST_FIELD_STORY, KNOWLEDGE_STORIES, SOWN_STORY } from './storyLines';
import { structureLabel } from './structureLabels';
import { arrivalLine, birthLine, birthMissedLine, growthLine } from './peopleLabels';

/** Ce que le camp gagne ou risque de perdre, dit au joueur au moment où cela arrive. */
export type News = {
  icon: string;
  title: string;
  /** Ce que le moment change dans l’histoire, avant le texte de règle. */
  story?: string;
  lines: string[];
  /** Où aller le voir dans la vallée. */
  place?: { x: number; z: number };
};

/** Les nouvelles d’un pas de jeu. `days` vient du journal, déjà à jour de ce pas. */
export function newsOf(colony: Colony, events: readonly DomainEvent[], days: readonly DayFlows[]): News[] {
  const news: News[] = [];
  const arrivals: string[] = [];
  for (const event of events) {
    if (event.type === 'knowledgeOpened') {
      const { name, icon, gain, earned } = KNOWLEDGE_LABELS[event.id];
      const gift = giftOf(colony, events, event.id);
      news.push({ icon, title: `Savoir ouvert : ${name}`, story: KNOWLEDGE_STORIES[event.id], lines: [`${earned}.`, ...(gift ? [gift.line] : []), `${gain}.`], ...(gift && { place: gift.place }) });
    }
    if (event.type === 'seedsReceived') news.push(seedsNews(colony));
    if (event.type === 'buildingCompleted' && event.kind === 'cleared_land') news.push(landNews(colony));
    if (event.type === 'buildingCompleted' && event.kind === 'sown_field') news.push(fieldNews());
    if (event.type === 'buildingCompleted' && event.kind === 'granary') news.push(granaryNews(colony));
    if (event.type === 'personArrived') arrivals.push(`${arrivalLine(colony.people, event.personId)}.`);
    if (event.type === 'personThinksOfLeaving') news.push(thinksOfLeavingNews(colony.people, event.personId));
    if (event.type === 'personStays') news.push(staysNews(colony.people, event.personId));
    if (event.type === 'personLeft') news.push(leftNews(colony.people, event.personId));
    if (event.type === 'milestoneMoved') news.push(milestoneNews(colony, event.change));
    const crisis = lowFireNewsOf(colony, event);
    if (crisis) news.push(crisis);
    if (event.type === 'eraEnded') news.push(eraNews(colony));
    if (event.type === 'daySettled' && yearOf(event.day + 1) !== yearOf(event.day)) {
      news.push(yearNews(colony, yearOf(event.day), events, days));
    }
  }
  for (const id of unannouncedGifts(events)) {
    const { name, icon } = KNOWLEDGE_LABELS[id];
    const { line, place } = giftOf(colony, events, id)!;
    news.push({ icon, title: `Le savoir ${name} fait son atelier`, lines: [line], place });
  }
  if (arrivals.length > 0) {
    news.unshift({ icon: 'users', title: 'Le camp s’agrandit', lines: [...arrivals, 'Donnez un métier à chacun.'] });
  }
  return news;
}

/** Les ateliers qu’un savoir vient de dresser, et le point d’où on les voit tous. */
function giftOf(colony: Colony, events: readonly DomainEvent[], from: KnowledgeId): { line: string; place: { x: number; z: number } } | null {
  const ids = events.flatMap((event) => (event.type === 'workshopGiven' && event.from === from ? [event.structureId] : []));
  const given = colony.structures.filter(({ id }) => ids.includes(id));
  if (given.length === 0) return null;
  const middle = (axis: 'x' | 'z'): number => given.reduce((sum, { position }) => sum + position[axis], 0) / given.length;
  return {
    line: `Cadeau du savoir : ${given.map(({ kind }) => structureLabel(kind).name).join(' et ')}.`,
    place: { x: middle('x'), z: middle('z') },
  };
}

/** Une partie d’avant la règle reçoit ses ateliers à la reprise, sans que le savoir s’ouvre de nouveau. */
function unannouncedGifts(events: readonly DomainEvent[]): KnowledgeId[] {
  const opened = new Set(events.flatMap((event) => (event.type === 'knowledgeOpened' ? [event.id] : [])));
  const given = events.flatMap((event) => (event.type === 'workshopGiven' && !opened.has(event.from) ? [event.from] : []));
  return [...new Set(given)];
}

function landNews(colony: Colony): News {
  return {
    icon: 'shovel',
    title: 'Une terre est défrichée',
    ...(hasSeeds(colony) && { story: FIRST_FIELD_STORY }),
    lines: ['Plus rien n’y repousse.', fieldHint(colony)],
  };
}

function fieldNews(): News {
  return { icon: 'sprout', title: 'Votre premier champ', story: SOWN_STORY, lines: [NO_HARVEST, 'Vous pouvez maintenant bâtir le grenier.'] };
}

function yearNews(colony: Colony, year: number, events: readonly DomainEvent[], days: readonly DayFlows[]): News {
  const people = events.flatMap((event) => {
    if (event.type === 'personBorn') return [`${birthLine(colony.people, event.personId)}.`];
    if (event.type === 'birthMissed') return [birthMissedLine(colony.people, event)];
    if (event.type === 'personGrew') return [`${growthLine(colony.people, event.personId, event.age)}.`];
    return [];
  });
  return {
    icon: 'flower-2',
    title: `Le camp a tenu ${year} an${year > 1 ? 's' : ''}`,
    lines: [...foodLine(year, days), ...people],
  };
}

/** Rien à dire d’une année que le journal n’a pas suivie. */
function foodLine(year: number, days: readonly DayFlows[]): string[] {
  const byYear = new Map<number, number>();
  for (const { day, amount } of days) {
    const rations = FOOD_IDS.reduce(
      (sum, id) => sum + (amount(id, 'harvest') + amount(id, 'hunt')) * RESOURCE_DEFS[id].rationValue,
      0
    );
    byYear.set(yearOf(day), (byYear.get(yearOf(day)) ?? 0) + rations);
  }
  const now = Math.round(byYear.get(year) ?? 0);
  if (now === 0) return [];
  const told = `${now} rations rapportées cette année`;
  const [best] = [...byYear].filter(([other]) => other < year).sort((left, right) => right[1] - left[1]);
  if (!best) return [`${told}.`];
  const record = Math.round(best[1]);
  return [now > record ? `${told} : votre meilleure récolte.` : `${told}. Le record est de ${record}, en l’an ${best[0]}.`];
}
