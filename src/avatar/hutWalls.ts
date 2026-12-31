import type { SetProp } from '../cinematic/sequence';
import { HUT_INTERIOR } from '../cinematic/sets/hutInterior';
import { MODELS } from '../cinematic/sets/kit';

/** Au-delà de cet angle, un pan passe devant la caméra. */
const FACING = -0.5;

const FURNITURE = HUT_INTERIOR.island!.props ?? [];
const PANELS = FURNITURE.filter(({ model }) => model === MODELS.hutInside);
/** Les scènes ne filment qu’un côté de la hutte. Ici on tourne autour : un pan la ferme de l’autre côté, doublé pour boucher le jour entre les peaux. */
const FRONT: readonly SetProp[] = [
  { ...PANELS[0]!, id: 'studio-front', x: 0.2, z: 3, yaw: Math.PI },
  { ...PANELS[0]!, id: 'studio-front-lining', x: 0.2, z: 3, yaw: Math.PI + 0.12, height: 5.1 },
];

export const HUT_WALLS: readonly SetProp[] = [...PANELS, ...FRONT];
export const HUT_PROPS: SetProp[] = [...FURNITURE, ...FRONT];

/** Les pans à cacher : ceux qui séparent la caméra de la personne. `toCamera` va de la personne à la caméra. */
export function hiddenWalls(toCamera: { x: number; z: number }): string[] {
  const away = Math.hypot(toCamera.x, toCamera.z) || 1;
  return HUT_WALLS.filter(({ yaw }) => (Math.sin(yaw) * toCamera.x + Math.cos(yaw) * toCamera.z) / away < FACING).map(({ id }) => id);
}
