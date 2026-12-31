import type { Vec3 } from '../cinematic/sequence';
import type { Side } from './sides';

/** Ce qui tient un pied. Hors `at` et `weight`, chaque réglage va de −1 à 1 ; à zéro, le pied garde le sens du geste. */
export type FootHold = {
  /** Où va la cheville, dans le monde. Près du sol, le pied s’y pose. */
  at: Vec3;
  /** 0 : le geste joué. 1 : la cible. */
  weight: number;
  /** Le genou : rentré, ou écarté. */
  knee: number;
  /** La pointe : baissée, ou levée. */
  point: number;
  /** Le pied tourne : vers l’autre, ou en dehors. */
  turn: number;
};

export type Feet = Readonly<Record<Side, FootHold | null>>;

export const FREE_FEET: Feet = { left: null, right: null };

export function standAt(at: Vec3): FootHold {
  return { at, weight: 1, knee: 0, point: 0, turn: 0 };
}
