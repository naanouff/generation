import { blinkAt, EXPRESSION_SECONDS } from '../avatar/acting';
import type { FacePose } from '../avatar/face';
import type { FaceKey, GazeTarget, Vec3 } from './sequence';

/** Une cible du regard et sa part : pendant un passage, il y en a deux. */
export type FaceLook = { gaze: GazeTarget; point?: Vec3; weight: number };
export type FaceState = Pick<FacePose, 'mood' | 'blink'> & { looks: readonly FaceLook[] };

/** Deux acteurs ne clignent pas ensemble. */
const BLINK_SHIFT = 1.7;

/** Le visage à cet instant. Il se lit dans le plan : en pause ou en reculant, l’image est la même. */
export function evaluateFace(keys: readonly FaceKey[], local: number, order = 0): FaceState {
  const blink = blinkAt(local + order * BLINK_SHIFT);
  const first = keys[0];
  if (!first) return { mood: {}, blink, looks: [] };
  // La première clé vaut dès le début du plan : rien ne la précède.
  const held = keys.filter(({ t }) => t <= local).at(-1) ?? first;
  const next = keys.find(({ t }) => t > local && t > first.t);
  const share = next ? arrival(held, next, local) : 0;
  const parts = next && share > 0 ? [{ key: held, weight: 1 - share }, { key: next, weight: share }] : [{ key: held, weight: 1 }];
  const mood: Partial<Record<FaceKey['expression'], number>> = {};
  for (const { key, weight } of parts) mood[key.expression] = (mood[key.expression] ?? 0) + weight * key.strength;
  return { mood, blink, looks: parts.map(({ key, weight }) => ({ gaze: key.gaze, ...(key.point ? { point: key.point } : {}), weight })) };
}

/** Une clé posée ici continue ce que joue le visage à cet instant. */
export function faceKeyAt(keys: readonly FaceKey[], local: number): FaceKey {
  const before = keys.filter((key) => key.t <= local).at(-1) ?? keys[0];
  return { ...(before ?? { expression: 'neutral', strength: 1, gaze: 'ahead', fade: EXPRESSION_SECONDS }), t: local };
}

/** La part déjà prise par la clé suivante. Son passage finit sur elle et ne commence jamais avant la clé tenue. */
function arrival(held: FaceKey, next: FaceKey, local: number): number {
  const fade = Math.min(next.fade, next.t - held.t);
  return fade > 0 ? smooth(Math.max(0, 1 - (next.t - local) / fade)) : 0;
}

function smooth(u: number): number {
  return u * u * (3 - 2 * u);
}
