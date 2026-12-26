export const GRASS_TRAMPLE_RADIUS = 1.32;
export const GRASS_TRAMPLE_BEND = 0.88;
export const GRASS_TRAMPLE_SQUASH = 0.5;
export const GRASS_TRAMPLER_COUNT = 6;

export type GrassTrampler = readonly [number, number, number, number];

export function grassTrampleOffset(
  bladeX: number,
  bladeZ: number,
  bladeY: number,
  tramplers: readonly GrassTrampler[]
): { x: number; y: number; z: number } {
  let x = 0;
  let y = 0;
  let z = 0;
  const height = Math.max(bladeY, 0);
  const tip = height * height;

  for (const trampler of tramplers) {
    if (trampler[3] <= 0) continue;
    const dx = bladeX - trampler[0];
    const dz = bladeZ - trampler[2];
    const distance = Math.hypot(dx, dz);
    if (distance >= GRASS_TRAMPLE_RADIUS) continue;
    const falloff = 1 - distance / GRASS_TRAMPLE_RADIUS;
    const press = falloff * falloff * trampler[3];
    const weight = press * tip * GRASS_TRAMPLE_BEND;
    y -= press * height * GRASS_TRAMPLE_SQUASH;
    if (distance < 1e-5) {
      x += weight;
      continue;
    }
    x += (dx / distance) * weight;
    z += (dz / distance) * weight;
  }

  return { x, y, z };
}

export function emptyGrassTramplers(): GrassTrampler[] {
  return Array.from({ length: GRASS_TRAMPLER_COUNT }, () => [0, 0, 0, 0] as GrassTrampler);
}
