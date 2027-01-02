import { BALANCE } from '../game/balance';
import type { HealthCause, Person } from '../game/colony';
import { daysBeforeLeaving } from '../game/systems/departures';
import { mainHealthCause } from '../game/systems/needs';
import type { News } from './news';

const { hardLifeDays, hardLifeHealth, leavingNoticeDays } = BALANCE;

/** La cause, et ce que le joueur peut y faire. */
const REASONS: Record<HealthCause, { from: string; remedy: string }> = {
  hunger: { from: 'de la faim', remedy: 'Il lui faut manger à sa faim chaque soir.' },
  thirst: { from: 'de la soif', remedy: 'Il lui faut de l’eau chaque soir.' },
  cold: { from: 'du froid', remedy: 'Il lui faut un feu, une hutte et une tenue de peau.' },
  heat: { from: 'de la chaleur', remedy: 'Il lui faut moins de chaleur.' },
  fever: { from: 'de la fièvre', remedy: 'Il lui faut de la chaleur, du repos et des repas variés.' },
  stomach: { from: 'du mal de ventre', remedy: 'Il lui faut une réserve qui se gâte moins, et des repas variés.' },
  languor: { from: 'de la langueur', remedy: 'Il lui faut des repas variés.' },
};

export function thinksOfLeavingNews(people: readonly Person[], id: string): News {
  const person = people.find((entry) => entry.id === id)!;
  const cause = mainHealthCause(person);
  return {
    icon: 'footprints',
    title: `${person.name} pense à partir`,
    lines: [
      `Sa santé reste sous ${hardLifeHealth} depuis ${hardLifeDays} jours${cause ? `, surtout à cause ${REASONS[cause].from}` : ''}.`,
      `${person.sex === 'woman' ? 'Elle' : 'Il'} partira dans ${dayCount(leavingNoticeDays)}, sauf si sa santé remonte. Tant qu’elle remonte, ${person.sex === 'woman' ? 'elle' : 'il'} attend.`,
      ...(cause ? [REASONS[cause].remedy] : []),
    ],
  };
}

export function leftNews(people: readonly Person[], id: string): News {
  const person = people.find((entry) => entry.id === id)!;
  const cause = mainHealthCause(person);
  const they = person.sex === 'woman' ? 'Elle' : 'Il';
  return {
    icon: 'footprints',
    title: `${person.name} a quitté le camp`,
    lines: [`La vie y était trop dure${cause ? `, surtout à cause ${REASONS[cause].from}` : ''}.`, `${they} emporte ce qu’${they.toLowerCase()} portait.`],
  };
}

export function staysNews(people: readonly Person[], id: string): News {
  const { name } = people.find((entry) => entry.id === id)!;
  return { icon: 'house', title: `${name} reste au camp`, lines: [`${name} ne pense plus à partir.`] };
}

/** « Pense à partir : dans 2 jours », ou null. */
export function leavingLabel(person: Pick<Person, 'alive' | 'hardDays'>): string | null {
  const days = daysBeforeLeaving(person);
  return days === null ? null : `Pense à partir : dans ${dayCount(days)}`;
}

/** La ligne de la fiche. */
export function departureLines(person: Person): string[] {
  const label = leavingLabel(person);
  return label ? [`${label}, sauf si sa santé remonte`] : [];
}

function dayCount(days: number): string {
  return `${days} jour${days > 1 ? 's' : ''}`;
}
