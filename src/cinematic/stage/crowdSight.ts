import type { CameraPose } from '../evaluate';
import type { Vec3 } from '../sequence';

/** Le vent penche les cimes et la caméra a une image d’avance sur la foule : on garde un peu plus que le cadre. */
const MARGIN = 1.5;

/** Sous cette part de la hauteur du cadre, une chose se contente d’un modèle allégé : en 4K, à peine trois cents points. */
const SMALL = 0.14;

/** `reach` : jusqu’où la chose s’étend autour de sa base, en mètres. */
export type Standing = { x: number; y: number; z: number; reach: number };

/**
 * Les rangs de ce que la caméra peut voir, du plus proche au plus lointain : ce qui est devant cache le reste avant qu’il soit calculé.
 * Le cadre est pris dans un cône, un peu plus large que lui.
 */
export function inSight(crowd: readonly Standing[], { eye, target, fov }: Pick<CameraPose, 'eye' | 'target' | 'fov'>, aspect: number): number[] {
  const ahead: Vec3 = [target[0] - eye[0], target[1] - eye[1], target[2] - eye[2]];
  const long = Math.hypot(...ahead) || 1;
  const half = Math.atan(Math.tan((fov * Math.PI) / 360) * Math.hypot(1, aspect));
  const [cos, sin] = [Math.cos(half), Math.sin(half)];
  const seen: { index: number; depth: number }[] = [];
  crowd.forEach(({ x, y, z, reach }, index) => {
    const [dx, dy, dz] = [x - eye[0], y - eye[1], z - eye[2]];
    const depth = (dx * ahead[0] + dy * ahead[1] + dz * ahead[2]) / long;
    const aside = Math.sqrt(Math.max(0, dx * dx + dy * dy + dz * dz - depth * depth));
    const wide = reach + MARGIN;
    // De combien le centre sort du cône.
    if (depth > -wide && aside * cos - depth * sin < wide) seen.push({ index, depth });
  });
  return seen.sort((a, b) => a.depth - b.depth).map(({ index }) => index);
}

/** Assez petit dans le cadre pour qu’un modèle allégé ne se voie pas. */
export function looksSmall({ x, y, z, reach }: Standing, { eye, fov }: Pick<CameraPose, 'eye' | 'fov'>): boolean {
  const away = Math.hypot(x - eye[0], y - eye[1], z - eye[2]);
  return reach < SMALL * away * Math.tan((fov * Math.PI) / 360);
}
