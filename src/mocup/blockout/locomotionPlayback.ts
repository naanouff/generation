/** Une foulée = un pas de chaque pied. */
type StrideClip = {
  /** Mètres parcourus par foulée, pour un corps adulte. */
  length: number;
  /** Nombre de foulées filmées dans le clip. */
  cycles: number;
  /** Part du clip où le pied gauche dépasse le droit : l’instant commun à tous les clips. */
  leftPass: number;
};

export type PoseLayer = { clip: string; weight: number };

const STRIDE_CLIPS: Record<string, StrideClip> = {
  Walking: { length: 1.568, cycles: 1, leftPass: 0.01 },
  Casual_Walk: { length: 1.197, cycles: 3, leftPass: 0.3 },
  Walking_Woman: { length: 1.353, cycles: 1, leftPass: 0.03 },
  Skip_Forward: { length: 1.669, cycles: 2, leftPass: 0.27 },
  Injured_Walk: { length: 0.807, cycles: 6, leftPass: 0.11 },
  Running: { length: 1.717, cycles: 1, leftPass: 0.95 },
  Run_02: { length: 1.774, cycles: 1, leftPass: 0.65 },
  Run_03: { length: 1.899, cycles: 1, leftPass: 0.15 },
};

/** Au-delà, en temps accéléré, les jambes deviendraient une hélice : elles glissent plutôt un peu. */
export const MAX_STRIDES_PER_SECOND = 2.6;

export function isStrideClip(clip: string): boolean {
  return clip in STRIDE_CLIPS;
}

/** Part du clip à lire après `strides` foulées : à foulée égale, tous les clips ont le même appui. */
export function strideClipShare(clip: string, strides: number): number {
  const { cycles, leftPass } = STRIDE_CLIPS[clip]!;
  const share = leftPass + strides / cycles;
  return share - Math.floor(share);
}

/** Foulées faites après tant de mètres : les pieds restent au sol, quelle que soit l’allure. */
export function stridesOver(clip: string, meters: number): number {
  const length = STRIDE_CLIPS[clip]?.length;
  return length ? meters / length : 0;
}

/** Foulées par seconde de jeu pour que les pieds suivent le sol. */
export function strideRate(input: {
  groundSpeed: number;
  layers: readonly PoseLayer[];
  bodyScale: number;
  pace: number;
}): number {
  let length = 0;
  for (const layer of input.layers) length += (STRIDE_CLIPS[layer.clip]?.length ?? 0) * layer.weight;
  if (length <= 0 || input.groundSpeed <= 0) return 0;
  return Math.min(input.groundSpeed / (length * input.bodyScale), MAX_STRIDES_PER_SECOND / input.pace);
}
