import { blend, growTufts, MODELS, REACH, roughNoise, scatter, seeded, smoothstep, type CinematicSet, type Rgb, type Tuft } from './kit';

const MEADOW: Rgb = [0.36, 0.55, 0.27];
const MEADOW_LIGHT: Rgb = [0.5, 0.66, 0.36];
/** Une fleur garde ses propres couleurs. */
const SUNLIT: Rgb = [1, 1, 1];
const HAZE: Rgb = [0.6, 0.72, 0.72];

/** La vallée jouable s’arrête là. */
const EDGE = 40;

/** Le grand bois de l’autre rive, et le reste du pays autour. */
function wooded(x: number, z: number): boolean {
  const outside = Math.max(Math.abs(x), Math.abs(z));
  if (outside < EDGE + 1.5) return false;
  const dense = x < -EDGE || z < -EDGE || (z > EDGE && x < 14);
  return roughNoise(x * 0.045 + 5, z * 0.045) > (dense ? 0.3 : 0.58);
}

/** Où ils posent leurs affaires, vu de tout près : l’herbe du jeu, trop grosse, y laisse la place à une herbe rase. */
const CAMP = { x: 2.05, z: 5.72, radius: 1.35 };

type Box = readonly [left: number, back: number, right: number, front: number];
/** L’empreinte au sol de ce qu’ils posent : des rectangles autour de sa place, tournés avec lui. En mètres. */
export const LAID: readonly { model: keyof typeof MODELS; x: number; z: number; yaw: number; boxes: readonly Box[] }[] = [
  { model: 'emberBasket', x: 2.05, z: 5.78, yaw: 0.4, boxes: [[-0.11, -0.07, 0.11, 0.07], [-0.07, -0.12, 0.07, 0.12]] },
  { model: 'axe', x: 1.56, z: 5.44, yaw: -2.42, boxes: [[-0.3, -0.06, 0.33, 0.03], [-0.3, -0.08, -0.11, 0.15]] },
  { model: 'faggot', x: 2.53, z: 5.42, yaw: -0.65, boxes: [[-0.23, -0.1, 0.23, 0.1]] },
  { model: 'womanTunic', x: 1.43, z: 6.2, yaw: 0.3, boxes: [[-0.38, -0.34, 0.38, -0.12], [-0.27, -0.4, 0.26, -0.3], [-0.3, -0.14, 0.24, 0.12], [-0.38, 0.1, 0.29, 0.4]] },
  { model: 'manTunic', x: 2.6, z: 6.2, yaw: -0.5, boxes: [[-0.33, -0.41, 0.34, -0.26], [-0.3, -0.27, 0.3, -0.12], [-0.26, -0.14, 0.22, 0.14], [-0.3, 0.1, 0.28, 0.41]] },
];

/** De ce point à la chose posée la plus proche, en mètres. 0 : il est dessous. */
export function fromLaid(x: number, z: number): number {
  return Math.min(
    ...LAID.flatMap(({ x: atX, z: atZ, yaw, boxes }) => {
      const [dx, dz, cos, sin] = [x - atX, z - atZ, Math.cos(yaw), Math.sin(yaw)];
      const [along, across] = [dx * cos - dz * sin, dx * sin + dz * cos];
      return boxes.map(([left, back, right, front]) => Math.hypot(Math.max(left - along, 0, along - right), Math.max(back - across, 0, across - front)));
    })
  );
}

const PLOT = { x: [CAMP.x - 1.6, CAMP.x + 1.6], z: [CAMP.z - 1.6, CAMP.z + 1.6] } as const;
const fromCamp = (x: number, z: number): number => Math.hypot(x - CAMP.x, z - CAMP.z);
/** Une plante ne pousse que si, couchée par le vent, elle ne touche rien de ce qui est posé. */
const growBeside = (reach: number, plants: readonly Tuft[]): Tuft[] => plants.filter(({ x, z, height }) => fromLaid(x, z) > height * reach);
/** Devant Awa, ses mains et le panier passent au ras du sol : pas de fleur sur leur chemin. */
const inHerWay = (x: number, z: number): boolean => z > 5.6 && Math.abs(x - 2.05) < 0.3;
/** Des pissenlits dans les trous de la composition, comme sur le croquis. */
const DANDELIONS = [[1.84, 5.6, 0.075], [2.27, 5.6, 0.07], [2.08, 5.22, 0.08], [1.2, 5.18, 0.085], [2.88, 5.12, 0.085], [1.7, 4.98, 0.07], [2.45, 4.98, 0.075], [3.15, 5.4, 0.08], [0.95, 5.45, 0.075]] as const;
const LAWN = growTufts(53, 25000, PLOT, [0.018, 0.034], [MEADOW, MEADOW_LIGHT], (x, z) => 1 - smoothstep(CAMP.radius * 0.95, CAMP.radius * 1.15, fromCamp(x, z)));
const LAWN_BESIDE = growBeside(REACH.lawn, LAWN);
const STANDING = new Set(LAWN_BESIDE);
/** Autour, l’herbe rase se raréfie entre les hautes herbes, sans bord net : la caméra du plan 10 la voit en reculant. */
const VERGE = { reach: 3.2, x: [CAMP.x - 3.8, CAMP.x + 3.8], z: [CAMP.z - 3.8, CAMP.z + 3.8] } as const;
function inVerge(x: number, z: number): number {
  const away = fromCamp(x, z);
  const ragged = away + (roughNoise(x * 1.3 + 9, z * 1.3) - 0.5) * 2.2;
  return smoothstep(CAMP.radius * 0.95, CAMP.radius * 1.15, away) * (1 - smoothstep(CAMP.radius * 0.8, VERGE.reach, ragged)) * (1 - smoothstep(VERGE.reach, 3.8, away));
}
const VERGE_LAWN = growTufts(62, 100000, VERGE, [0.018, 0.045], [MEADOW, MEADOW_LIGHT], inVerge);
const VERGE_DAISIES = growTufts(63, 1500, VERGE, [0.05, 0.075], [SUNLIT, SUNLIT], (x, z) => inVerge(x, z) * smoothstep(0.42, 0.57, roughNoise(x * 2.6 + 3, z * 2.6)));

/** Ce qui est au bord s’en va d’abord, sans ordre visible : le rond se défait au lieu de rétrécir. */
const fromHeart = (plants: readonly Tuft[]): Tuft[] => {
  const random = seeded(61);
  const rank = new Map(plants.map((plant) => [plant, fromCamp(plant.x, plant.z) / VERGE.reach + random()]));
  return [...plants].sort((a, b) => rank.get(a)! - rank.get(b)!);
};
const inBouquets = (x: number, z: number, from: number): number => (inHerWay(x, z) || fromCamp(x, z) > CAMP.radius ? 0 : smoothstep(from, from + 0.15, roughNoise(x * 2.6 + 3, z * 2.6)));

export const COMBE: CinematicSet = {
  name: 'combe',
  label: 'La Combe',
  island: null,
  clearings: [
    ...['intro-09', 'intro-10'].map((shot) => ({ shot, ...CAMP })),
  ],
  surround: {
    size: 300,
    height: (x, z) => {
      const away = Math.hypot(x, z);
      const hill = 17 * Math.exp(-((x + 95) ** 2 + (z + 78) ** 2) / 1500);
      return 3.4 + 7 * smoothstep(48, 140, away) * (0.4 + roughNoise(x * 0.025, z * 0.025)) + hill;
    },
    paint: (x, z) => blend(blend(MEADOW, MEADOW_LIGHT, smoothstep(0.35, 0.6, roughNoise(x * 0.12, z * 0.12))), HAZE, smoothstep(60, 150, Math.hypot(x, z)) * 0.75),
  },
  scenery: {
    glowing: [MODELS.emberBasket],
    closeUp: CAMP,
    lawn: fromHeart([...LAWN_BESIDE, ...VERGE_LAWN]),
    // Sous leurs affaires, l’herbe est couchée : elle ne passe pas au travers.
    pressed: fromHeart(LAWN.filter((tuft) => !STANDING.has(tuft))),
    pebbles: fromHeart(growBeside(1, growTufts(59, 800, PLOT, [0.012, 0.036], [[0.5, 0.48, 0.44], [0.86, 0.84, 0.79]], (x, z) => (fromCamp(x, z) < CAMP.radius ? 1 : 0)))),
    daisies: fromHeart([...growBeside(REACH.daisy, growTufts(54, 420, PLOT, [0.05, 0.075], [SUNLIT, SUNLIT], (x, z) => inBouquets(x, z, 0.42))), ...VERGE_DAISIES]),
    dandelions: growBeside(REACH.dandelion, DANDELIONS.map(([x, z, height], index) => ({ x, z, height, yaw: index * 2.3, color: SUNLIT }))),
    forest: [
      ...scatter(51, 280, 'tree', { x: [-112, 70], z: [-112, 70] }, [4.6, 7.4], wooded),
      ...scatter(52, 70, 'fir', { x: [-112, 70], z: [-112, 70] }, [5, 8.5], wooded),
    ],
  },
};
