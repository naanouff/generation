/** Un saut : à quel instant du plan, et de combien de mètres en avant. */
type Leap = { t: number; ahead: number };

/** Un poisson d’un plan : il tient sa place face au courant, et dérive un peu. `yaw` : vers où il nage. */
export type Fish = { x: number; z: number; yaw: number; length: number; depth: number; speed: number; leap?: Leap };

/** `rise` : au-dessus de sa profondeur de nage, en mètres. `pitch` : le nez vers le haut, en radians. */
export type FishPose = { x: number; z: number; yaw: number; rise: number; pitch: number };

export const LEAP_SECONDS = 0.85;
const LEAP_HEIGHT = 0.62;
/** Une gerbe : combien de gouttes, et combien de temps on la voit. */
const DROPS = 16;
export const SPLASH_SECONDS = 1.3;

/** Où est un poisson à cet instant du plan : en pause ou en reculant, l’image reste la même. */
export function fishAt(fish: Fish, time: number): FishPose {
  const own = fish.x * 7.3 + fish.z * 3.1;
  const share = fish.leap ? Math.min(1, Math.max(0, (time - fish.leap.t) / LEAP_SECONDS)) : 0;
  const along = fish.speed * time + (fish.leap?.ahead ?? 0) * share;
  const aside = 0.07 * Math.sin(time * 1.1 + own);
  const [sin, cos] = [Math.sin(fish.yaw), Math.cos(fish.yaw)];
  const flying = share > 0 && share < 1;
  return {
    x: fish.x + sin * along + cos * aside,
    z: fish.z + cos * along - sin * aside,
    yaw: fish.yaw + 0.12 * Math.sin(time * 1.1 + own + 1.2),
    rise: flying ? Math.sin(share * Math.PI) * (LEAP_HEIGHT + fish.depth) : 0,
    pitch: flying ? Math.cos(share * Math.PI) * 0.95 : 0,
  };
}

export type Splash = { x: number; z: number; age: number };

/** L’eau jaillit là où il sort, puis là où il retombe. */
export function splashesAt(fish: Fish, time: number): Splash[] {
  if (!fish.leap) return [];
  return [fish.leap.t + 0.08, fish.leap.t + LEAP_SECONDS - 0.08].flatMap((at) => {
    const age = time - at;
    return age > 0 && age < SPLASH_SECONDS ? [{ ...placeOf(fishAt(fish, at)), age }] : [];
  });
}

const placeOf = ({ x, z }: FishPose): { x: number; z: number } => ({ x, z });

/** Les gouttes d’une gerbe, en mètres depuis son milieu. Retombée, une goutte n’est plus là. */
export function dropsAt(age: number): { x: number; y: number; z: number; size: number }[] {
  return Array.from({ length: DROPS }, (_, index) => {
    const [turn, throwing] = [index * 2.4, 0.5 + ((index * 0.618) % 1)];
    const out = 0.55 * throwing * age;
    return { x: Math.cos(turn) * out, y: (1.1 + 1.3 * ((index * 0.381) % 1)) * age - 4.9 * age * age, z: Math.sin(turn) * out, size: 0.012 + 0.014 * ((index * 0.73) % 1) };
  }).filter(({ y }) => y > 0);
}
