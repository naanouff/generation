import type { ActorKey } from './sequence';
import { noise } from './sets/kit';

/** Une empreinte de pas. `yaw` : où pointe le pied. */
export type Print = { x: number; z: number; yaw: number };

const STRIDE = 0.62;
/** En dessous, l’acteur tourne sur place. */
const SHORTEST = 0.05;

/** Les pas qu’un acteur a déjà faits : un tous les 62 cm, une fois à gauche, une fois à droite, un peu de travers. */
export function stepsBehind(keys: readonly ActorKey[], walked: number, seed: number): Print[] {
  const prints: Print[] = [];
  let start = 0;
  let next = STRIDE / 2;
  for (let index = 1; index < keys.length; index += 1) {
    const [from, to] = [keys[index - 1]!, keys[index]!];
    const length = Math.hypot(to.x - from.x, to.z - from.z);
    if (length < SHORTEST) continue;
    const [dx, dz] = [(to.x - from.x) / length, (to.z - from.z) / length];
    for (; next < start + length; next += STRIDE) {
      if (next > walked) return prints;
      const [along, count] = [next - start, prints.length];
      const side = (count % 2 === 0 ? 0.13 : -0.13) + 0.06 * (noise(count * 1.7, seed) - 0.5);
      prints.push({
        x: from.x + dx * along + dz * side,
        z: from.z + dz * along - dx * side,
        yaw: Math.atan2(dx, dz) + 0.35 * (noise(count * 2.3, seed + 5) - 0.5) + Math.sign(side) * 0.1,
      });
    }
    start += length;
  }
  return prints;
}
