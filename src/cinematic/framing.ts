import type { CameraPose } from './evaluate';
import type { Vec3 } from './sequence';

/** Le cadre de toutes les scènes, dans le studio comme dans le jeu. */
export const FRAME_ASPECT = 16 / 9;

/** Les valeurs de plan : la part du corps qui remplit l’image, des pieds (0) au sommet de la tête (1). */
export const SHOT_SIZES = [
  { id: 'close', label: 'Gros plan', from: 0.78, to: 1.05 },
  { id: 'chest', label: 'Poitrine', from: 0.62, to: 1.08 },
  { id: 'waist', label: 'Taille', from: 0.48, to: 1.1 },
  { id: 'knee', label: 'Américain', from: 0.25, to: 1.12 },
  { id: 'full', label: 'En pied', from: -0.08, to: 1.15 },
  { id: 'wide', label: 'Ensemble', from: -1.2, to: 2.6 },
] as const;

/** La place du sujet dans la largeur, de -1 (bord gauche) à 1 : les tiers, ou le centre. */
export const PLACES = [
  { id: 'left', label: 'Tiers gauche', at: -1 / 3 },
  { id: 'centre', label: 'Centre', at: 0 },
  { id: 'right', label: 'Tiers droit', at: 1 / 3 },
] as const;

export type ShotSize = (typeof SHOT_SIZES)[number]['id'];
export type Place = (typeof PLACES)[number]['id'];

export type Subject = { feet: Vec3; height: number };

/** Plus bas, la caméra entrerait dans le sol. */
const LOWEST_EYE = 0.25;

/** Cadre un sujet sans changer l’axe ni la focale de la caméra : elle avance, recule et glisse de côté. */
export function frameSubject(
  pose: CameraPose,
  subject: Subject,
  options: { size: ShotSize; place: Place; aspect: number; ground: (x: number, z: number) => number }
): CameraPose {
  const { from, to } = SHOT_SIZES.find(({ id }) => id === options.size)!;
  const { at } = PLACES.find(({ id }) => id === options.place)!;
  const tall = (to - from) * subject.height;
  const distance = tall / 2 / Math.tan((pose.fov * Math.PI) / 360);
  const forward = direction(pose);
  const flat = Math.hypot(forward[0], forward[2]) || 1;
  const right: Vec3 = [-forward[2] / flat, 0, forward[0] / flat];
  // La caméra glisse à droite pour que le sujet passe à gauche.
  const slide = -at * (tall / 2) * options.aspect;
  const [x, y, z] = subject.feet;
  const target: Vec3 = [x + right[0] * slide, y + ((from + to) / 2) * subject.height, z + right[2] * slide];
  const eye: Vec3 = [target[0] - forward[0] * distance, target[1] - forward[1] * distance, target[2] - forward[2] * distance];
  const lowest = options.ground(eye[0], eye[2]) + LOWEST_EYE;
  return { eye: [eye[0], Math.max(eye[1], lowest), eye[2]], target, fov: pose.fov, focus: distance };
}

/** La distance de mise au point d’un point : mesurée le long de l’axe de la caméra, comme le flou. */
export function focusOnPoint(pose: Pick<CameraPose, 'eye' | 'target'>, point: Vec3): number {
  const forward = direction(pose);
  const along = pose.eye.reduce((sum, start, axis) => sum + (point[axis]! - start) * forward[axis]!, 0);
  return Math.max(0.1, along);
}

function direction({ eye, target }: Pick<CameraPose, 'eye' | 'target'>): Vec3 {
  const [x, y, z] = [target[0] - eye[0], target[1] - eye[1], target[2] - eye[2]];
  const length = Math.hypot(x, y, z) || 1;
  return [x / length, y / length, z / length];
}
