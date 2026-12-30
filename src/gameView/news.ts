import { yearOf } from '../game/clock';
import type { Colony } from '../game/colony';
import type { DomainEvent } from '../game/kernel/events';
import { FOOD_IDS, RESOURCE_DEFS } from '../game/model/resources';
import type { DayFlows } from './journal';
import { landRadius } from './landRing';
import { KNOWLEDGE_LABELS } from './knowledgeLabels';
import { milestoneNews } from './milestoneLabels';
import { fieldHint, SEEDS_NEWS } from './seedLabels';
import { arrivalLine, birthLine, birthMissedLine, growthLine } from './peopleLabels';

/** Ce que le camp a gagné, dit au joueur au moment où cela arrive. */
export type News = { icon: string; title: string; lines: string[] };

/** Les nouvelles d’un pas de jeu. `days` vient du journal, déjà à jour de ce pas. */
export function newsOf(colony: Colony, events: readonly DomainEvent[], days: readonly DayFlows[]): News[] {
  const news: News[] = [];
  const arrivals: string[] = [];
  for (const event of events) {
    if (event.type === 'knowledgeOpened') {
      const { name, icon, gain, earned } = KNOWLEDGE_LABELS[event.id];
      news.push({ icon, title: `Savoir ouvert : ${name}`, lines: [`${earned}.`, `${gain}.`] });
    }
    if (event.type === 'seedsReceived') news.push(SEEDS_NEWS);
    if (event.type === 'buildingCompleted' && landRadius(event.kind)) news.push(landNews(colony));
    if (event.type === 'personArrived') arrivals.push(`${arrivalLine(colony.people, event.personId)}.`);
    if (event.type === 'milestoneMoved') news.push(milestoneNews(colony, event.change));
    if (event.type === 'daySettled' && yearOf(event.day + 1) !== yearOf(event.day)) {
      news.push(yearNews(colony, yearOf(event.day), events, days));
    }
  }
  if (arrivals.length > 0) {
    news.unshift({ icon: 'users', title: 'Le camp s’agrandit', lines: [...arrivals, 'Donnez un métier à chacun.'] });
  }
  return news;
}

function landNews(colony: Colony): News {
  return {
    icon: 'shovel',
    title: 'Une terre est défrichée',
    lines: ['Plus rien n’y repousse.', fieldHint(colony)],
  };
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
