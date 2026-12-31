import { focusOnPoint } from '../cinematic/framing';
import type { Vec3 } from '../cinematic/sequence';

/** Plus près que `near`, le fond est tout à fait flou ; à partir de `far`, le corps entier est là et le flou se fait léger. */
const PORTRAIT = { near: 1.5, far: 3.5, light: 0.45 };

/** L’objectif d’un portrait : net sur la personne, et d’autant plus flou derrière elle qu’on la cadre de près. */
export function portraitLens(camera: { eye: Vec3; target: Vec3 }, head: Vec3): { focus: number; blur: number } {
  const focus = focusOnPoint(camera, head);
  const back = Math.min(1, Math.max(0, (focus - PORTRAIT.near) / (PORTRAIT.far - PORTRAIT.near)));
  return { focus, blur: 1 - back * (1 - PORTRAIT.light) };
}
