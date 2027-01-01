import { assignedCount, livingWorkers, type Colony, type Job } from '../game/colony';
import { resolveModifiers } from '../game/kernel/modifiers';
import { sickPeople } from '../game/systems/illness';
import { estimateJobDailyGain } from '../game/production';

export type JobStaffing = {
  job: Job;
  assigned: number;
  estimatedGain: number;
  canIncrement: boolean;
  canDecrement: boolean;
  locked: boolean;
  blocked: boolean;
  freeWorkers: number;
  /** Les malades du camp, pour le Soin. Zéro pour les autres métiers. */
  patients: number;
};

export function freeWorkerCount(colony: Colony): number {
  return Math.max(0, livingWorkers(colony).length - assignedCount(colony));
}

export function freeWorkersLabel(count: number): string {
  if (count === 0) return 'Tout le monde a un métier';
  return count === 1 ? '1 personne sans métier' : `${count} personnes sans métier`;
}

/** Les effectifs d’un métier, tels que les montrent le panneau des métiers et les fiches. */
export function jobStaffing(colony: Colony, job: Job): JobStaffing {
  const modifiers = resolveModifiers(colony);
  const locked = !modifiers.unlockedJobs.has(job);
  const blocked = modifiers.blockedJobs.has(job);
  const assigned = colony.assignments[job];
  const freeWorkers = freeWorkerCount(colony);
  return {
    job,
    assigned,
    estimatedGain: locked || blocked ? 0 : estimateJobDailyGain(colony, job),
    canIncrement: !locked && !blocked && freeWorkers > 0,
    canDecrement: assigned > 0,
    locked,
    blocked,
    freeWorkers,
    patients: job === 'care' ? sickPeople(colony).length : 0,
  };
}
