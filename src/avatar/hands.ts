import type { Vec3 } from '../cinematic/sequence';

export const HAND_SIDES = ['left', 'right'] as const;
export type HandSide = (typeof HAND_SIDES)[number];

/** Ce qui tient une main. Hors `at` et `weight`, chaque réglage va de −1 à 1 ; à zéro, la main suit l’avant-bras. */
export type HandHold = {
  /** Où va le poignet, dans le monde. */
  at: Vec3;
  /** 0 : le geste joué. 1 : la cible. */
  weight: number;
  /** Le coude : contre le corps, ou écarté. */
  elbow: number;
  /** Le poignet plie vers le dos de la main, ou vers la paume. */
  bend: number;
  /** Il penche vers le petit doigt, ou vers le pouce. */
  tilt: number;
  /** L’avant-bras tourne : le pouce descend, ou monte. */
  twist: number;
};

export type Hands = Readonly<Record<HandSide, HandHold | null>>;

export const FREE_HANDS: Hands = { left: null, right: null };

export function holdAt(at: Vec3): HandHold {
  return { at, weight: 1, elbow: 0, bend: 0, tilt: 0, twist: 0 };
}
