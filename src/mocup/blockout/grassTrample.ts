import { ANIMAL_BODIES, type AnimalBodyState } from './animalMotion';

export const GRASS_TRAMPLE_RADIUS = 1.32;
export const GRASS_TRAMPLE_BEND = 0.88;
export const GRASS_TRAMPLE_SQUASH = 0.5;
export const GRASS_TRAMPLER_COUNT = 12;

/** x, rayon, z, puis la force de 0 à 1. */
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
    if (distance >= trampler[1]) continue;
    const falloff = 1 - distance / trampler[1];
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

/** Les habitants d’abord, puis les bêtes à terre, les plus proches de la caméra en premier. */
export function grassTramplers(
  people: readonly { x: number; z: number }[],
  animals: readonly AnimalBodyState[],
  camera: { x: number; z: number }
): GrassTrampler[] {
  const near = animals
    .filter(({ afloat }) => !afloat)
    .map((animal) => ({ animal, distance: Math.hypot(animal.x - camera.x, animal.z - camera.z) }))
    .sort((left, right) => left.distance - right.distance);
  const tramplers = [
    ...people.map(({ x, z }): GrassTrampler => [x, GRASS_TRAMPLE_RADIUS, z, 1]),
    ...near.map(({ animal }): GrassTrampler => {
      const { grassRadius, grassPress } = ANIMAL_BODIES[animal.kind].tread;
      return [animal.x, grassRadius, animal.z, grassPress];
    }),
  ];
  return [...tramplers, ...emptyGrassTramplers()].slice(0, GRASS_TRAMPLER_COUNT);
}
