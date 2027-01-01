import { BALANCE } from '../game/balance';
import { assignedCount, livingWorkers, type Colony, type Person } from '../game/colony';
import { isExhausted } from '../game/systems/fatigue';

export const EXHAUSTED_EFFECT = 'son travail rend un tiers de moins';

/** Les lignes de la fiche. Rien pour qui est reposé. */
export function fatigueLines(person: Pick<Person, 'sex' | 'fatigue'>): string[] {
  const amount = Math.round(person.fatigue);
  if (amount === 0) return [];
  if (!isExhausted(person)) return [`Fatigue ${amount}`];
  const woman = person.sex === 'woman';
  return [`Fatigue ${amount} : épuisé${woman ? 'e' : ''}, ${EXHAUSTED_EFFECT}`, `Un jour sans métier ${woman ? 'la' : 'le'} repose`];
}

/** Le conseil du panneau des métiers : quelqu’un peine, et personne ne peut le relayer. */
export function restAdvice(colony: Colony): string | null {
  const workers = livingWorkers(colony);
  if (workers.length === 0 || assignedCount(colony) < workers.length) return null;
  const weary = workers.reduce((most, person) => (person.fatigue > most.fatigue ? person : most));
  if (weary.fatigue <= BALANCE.fatigueWarnThreshold) return null;
  return `${weary.name} fatigue. Laissez une personne sans métier : chaque matin, la plus fatiguée se repose.`;
}
