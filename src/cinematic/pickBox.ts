import type { Vec3 } from './sequence';

export type Ray = { origin: Vec3; dir: Vec3 };

/** La boîte d’un modèle posé : ses bornes de fichier, tournées et mises à l’échelle autour de sa position. */
export type PropBox = { position: Vec3; yaw: number; scale: number; min: Vec3; max: Vec3 };

/** Le modèle le plus proche sous le rayon. */
export function pickBox(ray: Ray, boxes: Iterable<readonly [string, PropBox]>): string | null {
  return hitBox(ray, boxes)?.id ?? null;
}

/** Le même, avec sa distance le long du rayon. */
export function hitBox(ray: Ray, boxes: Iterable<readonly [string, PropBox]>): { id: string; distance: number } | null {
  let best: { id: string; distance: number } | null = null;
  for (const [id, box] of boxes) {
    const distance = hitDistance(ray, box);
    if (distance !== null && (!best || distance < best.distance)) best = { id, distance };
  }
  return best;
}

function hitDistance({ origin, dir }: Ray, box: PropBox): number | null {
  const from = toLocal([origin[0] - box.position[0], origin[1] - box.position[1], origin[2] - box.position[2]], box);
  const along = toLocal(dir, box);
  let near = 0;
  let far = Infinity;
  for (const axis of [0, 1, 2] as const) {
    if (Math.abs(along[axis]) < 1e-9) {
      if (from[axis] < box.min[axis] || from[axis] > box.max[axis]) return null;
      continue;
    }
    const a = (box.min[axis] - from[axis]) / along[axis];
    const b = (box.max[axis] - from[axis]) / along[axis];
    near = Math.max(near, Math.min(a, b));
    far = Math.min(far, Math.max(a, b));
    if (near > far) return null;
  }
  // Une caméra placée dans une boîte ne vise pas son contour.
  return near > 0 ? near : null;
}

function toLocal([x, y, z]: Vec3, { yaw, scale }: PropBox): Vec3 {
  const [sin, cos] = [Math.sin(yaw), Math.cos(yaw)];
  return [(x * cos - z * sin) / scale, y / scale, (x * sin + z * cos) / scale];
}

/** Les douze arêtes de la boîte, deux points par arête. */
export function boxEdges({ position, yaw, scale, min, max }: PropBox): number[] {
  const [sin, cos] = [Math.sin(yaw), Math.cos(yaw)];
  const corner = (index: number): Vec3 => {
    const x = (index & 1 ? max[0] : min[0]) * scale;
    const y = (index & 2 ? max[1] : min[1]) * scale;
    const z = (index & 4 ? max[2] : min[2]) * scale;
    return [position[0] + x * cos + z * sin, position[1] + y, position[2] - x * sin + z * cos];
  };
  const lines: number[] = [];
  for (let from = 0; from < 8; from += 1) {
    for (const bit of [1, 2, 4]) if (!(from & bit)) lines.push(...corner(from), ...corner(from | bit));
  }
  return lines;
}
