import type { Job } from './inhabitants';

/** La fièvre vient du froid et de la fatigue, le mal de ventre d’une réserve qui se gâte, la langueur d’un seul aliment. */
export const ILLNESSES = ['fever', 'stomach', 'languor'] as const;
export type IllnessKind = (typeof ILLNESSES)[number];

export type Illness = {
  kind: IllnessKind;
  /** Journées qu’il lui reste à passer couché. */
  daysLeft: number;
  /** La part de la journée où quelqu’un l’a soigné, de 0 à 1. */
  care: number;
  /** Le poste que personne n’a pu reprendre : il le retrouve guéri. */
  post: Job | null;
};
