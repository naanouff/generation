import { BALANCE } from '../balance';
import { yearOf } from '../clock';
import type { Colony, Person } from '../colony';

/** La première année se joue sans : Awa et Tor y travaillent tous les jours, et personne ne peut les relayer. */
export function fatigueCounts(colony: Colony): boolean {
  return yearOf(colony.day) >= BALANCE.fatigueFirstYear;
}

/** Trop fatigué, on travaille un tiers de moins. C’est moins que la faim : la fatigue use un camp, elle ne le tue pas. */
export function isExhausted({ fatigue }: Pick<Person, 'fatigue'>): boolean {
  return fatigue > BALANCE.fatigueYieldThreshold;
}

/** Ni faim, ni soif, ni froid : c’est ce qui guérit, et ce qui repose la nuit. */
export function isAtEase({ hunger, thirst, cold }: Person): boolean {
  return Math.max(hunger, thirst, cold) < BALANCE.recoverNeedCeiling;
}

/** `workDays` : la part de journée de travail écoulée. Un poste fatigue, une journée sans métier repose. */
export function tireFromWork(colony: Colony, workDays: number): Colony {
  if (workDays <= 0) return colony;
  return withFatigue(colony, ({ job }) => (job ? BALANCE.fatiguePerWorkDay : -BALANCE.fatigueRestDay) * workDays);
}

/** Une nuit au chaud, le ventre plein, rend un peu de forces. */
export function restOvernight(colony: Colony): Colony {
  return withFatigue(colony, (person) => (isAtEase(person) ? -BALANCE.fatigueGoodNight : 0));
}

function withFatigue(colony: Colony, change: (person: Person) => number): Colony {
  if (!fatigueCounts(colony)) return colony;
  return {
    ...colony,
    people: colony.people.map((person) =>
      person.alive ? { ...person, fatigue: Math.max(0, Math.min(100, person.fatigue + change(person))) } : person
    ),
  };
}
