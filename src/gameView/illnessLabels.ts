import type { Colony, Person } from '../game/colony';
import type { IllnessKind } from '../game/model/illness';
import { tendedPeople } from '../game/systems/illness';
import type { JobStaffing } from './jobStaffing';
import { CAUSE_LABELS } from './peopleLabels';

const ORIGINS: Record<IllnessKind, string> = {
  fever: 'Vient du froid ou de la fatigue',
  stomach: 'Vient d’une réserve qui se gâte',
  languor: 'Vient du même aliment trop longtemps',
};

/** « Fièvre, encore 3 jours ». */
export function illnessTitle({ illness }: Pick<Person, 'illness'>): string | null {
  if (!illness) return null;
  const name = CAUSE_LABELS[illness.kind];
  const days = Math.max(1, Math.ceil(illness.daysLeft - 1e-6));
  return `${name[0]!.toUpperCase()}${name.slice(1)}, encore ${days} jour${days > 1 ? 's' : ''}`;
}

/** Les lignes de la fiche : le mal, sa cause, et qui le soigne. */
export function illnessLines(colony: Colony, person: Person): string[] {
  if (!person.illness) return [];
  const them = person.sex === 'woman' ? 'la' : 'le';
  const tended = tendedPeople(colony).some(({ id }) => id === person.id);
  const carers = colony.people.filter(({ alive, job }) => alive && job === 'care').map(({ name }) => name);
  return [
    `${illnessTitle(person)} : ne travaille pas et perd de la santé`,
    ORIGINS[person.illness.kind],
    tended
      ? `${carers.join(' et ')} ${them} ${carers.length > 1 ? 'soignent' : 'soigne'} : deux fois plus court, deux fois moins dur`
      : `Personne ne ${them} soigne`,
  ];
}

export function illnessNews(people: readonly Person[], id: string, kind: IllnessKind): string {
  return `${nameOf(people, id)} tombe malade : ${CAUSE_LABELS[kind]}. ${ORIGINS[kind]}. Mettez quelqu’un au Soin`;
}

export function recoveryNews(people: readonly Person[], id: string): string {
  const { name, sex } = people.find((person) => person.id === id)!;
  return `${name} est guéri${sex === 'woman' ? 'e' : ''}`;
}

/** Ce que le panneau des métiers dit du Soin, à la place d’un gain. */
export function careLabel({ assigned, estimatedGain, patients }: Pick<JobStaffing, 'assigned' | 'estimatedGain' | 'patients'>): string {
  if (patients === 0) return assigned > 0 ? 'aucun malade' : '';
  if (assigned === 0) return `${patients} malade${patients > 1 ? 's' : ''}`;
  return `${estimatedGain} / ${patients} soigné${patients > 1 ? 's' : ''}`;
}

function nameOf(people: readonly Person[], id: string): string {
  return people.find((person) => person.id === id)!.name;
}
