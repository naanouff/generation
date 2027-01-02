import type { Shock } from './gestures';

/** Ce qui jette des grains : les chocs du jeu, puis, dans l’intro, le galet taillé, le souffle sur la braise et la brindille qui y tombe. */
export type Burst = Shock | 'knap' | 'breath' | 'twig';
export type Color = readonly [number, number, number];
/** `soft` : poussière et embruns. `solid` : copeau, éclat, feuille, goutte. `spark` : brille même la nuit. */
export type GrainLook = 'soft' | 'solid' | 'spark';
export type Grain = { x: number; y: number; z: number; size: number; roll: number; color: Color; look: GrainLook; opacity: number };

/** Un contact dans la vallée. `toward` : vers qui frappe, là où les éclats sautent. */
export type Impact = {
  gesture: Burst;
  x: number;
  y: number;
  z: number;
  ground: number;
  toward: { x: number; z: number };
  strength: number;
  seed: number;
  /** Ce qui tombe de la cime. Un arbre nu ou mort ne perd rien. */
  crown?: { x: number; y: number; z: number; color: Color };
  /** Neige au sol : pas de terre qui vole. */
  snowy?: boolean;
};

type Range = readonly [number, number];
type Spray = {
  look: GrainLook;
  count: number;
  colors: readonly Color[];
  size: Range;
  life: Range;
  /** Vitesses au départ, en m/s. */
  out: Range;
  up: Range;
  /** Ouverture de part et d’autre de `toward`, en radians. */
  spread: number;
  onGround?: boolean;
  onEarth?: boolean;
  /** Cendre ou étincelle : l’air chaud la porte, elle ne retombe pas. */
  floats?: boolean;
};

const WOOD: readonly Color[] = [[0.86, 0.68, 0.42], [0.74, 0.54, 0.31], [0.93, 0.79, 0.55]];
const STONE: readonly Color[] = [[0.62, 0.61, 0.58], [0.46, 0.45, 0.43], [0.76, 0.75, 0.71]];
const EARTH: readonly Color[] = [[0.09, 0.055, 0.03], [0.15, 0.095, 0.055]];
const LEAF: readonly Color[] = [[0.3, 0.45, 0.14], [0.42, 0.53, 0.19]];
const WATER: readonly Color[] = [[0.84, 0.92, 0.97]];
const DUST: readonly Color[] = [[0.72, 0.62, 0.47]];
const ASH: readonly Color[] = [[0.62, 0.6, 0.57], [0.4, 0.38, 0.36]];
const GLOWING: readonly Color[] = [[1, 0.5, 0.14], [1, 0.68, 0.28]];
const SNOW: Color = [0.93, 0.95, 0.99];
const ALL_ROUND = Math.PI;
const GRAVITY = 9.8;

const SPRAYS: Record<Burst, readonly Spray[]> = {
  axe: [
    { look: 'solid', count: 11, colors: WOOD, size: [0.05, 0.1], life: [0.9, 1.6], out: [0.7, 2.2], up: [0.8, 2.6], spread: 1.1 },
    { look: 'soft', count: 2, colors: WOOD, size: [0.25, 0.4], life: [0.4, 0.7], out: [0.1, 0.5], up: [0, 0.2], spread: ALL_ROUND },
  ],
  pick: [
    { look: 'solid', count: 10, colors: STONE, size: [0.04, 0.09], life: [0.8, 1.5], out: [0.8, 2.6], up: [1, 2.8], spread: 1.6 },
    { look: 'soft', count: 5, colors: [[0.66, 0.64, 0.6]], size: [0.45, 0.85], life: [0.8, 1.5], out: [0.3, 1], up: [0.1, 0.45], spread: ALL_ROUND },
    { look: 'spark', count: 4, colors: [[1, 0.72, 0.3]], size: [0.025, 0.045], life: [0.12, 0.3], out: [1.5, 3.5], up: [0.8, 2.6], spread: 1.4 },
  ],
  mallet: [
    { look: 'solid', count: 6, colors: WOOD, size: [0.04, 0.08], life: [0.7, 1.2], out: [0.5, 1.6], up: [0.8, 2], spread: ALL_ROUND },
    { look: 'soft', count: 5, colors: DUST, size: [0.4, 0.75], life: [0.7, 1.3], out: [0.5, 1.2], up: [0.05, 0.3], spread: ALL_ROUND, onGround: true, onEarth: true },
  ],
  pluck: [{ look: 'solid', count: 5, colors: LEAF, size: [0.04, 0.08], life: [0.8, 1.4], out: [0.2, 0.7], up: [0.5, 1.3], spread: ALL_ROUND }],
  uproot: [
    { look: 'solid', count: 9, colors: EARTH, size: [0.05, 0.1], life: [0.8, 1.4], out: [0.3, 1.1], up: [1.9, 3.1], spread: ALL_ROUND },
    { look: 'soft', count: 3, colors: DUST, size: [0.3, 0.5], life: [0.6, 1.1], out: [0.2, 0.6], up: [0.05, 0.25], spread: ALL_ROUND, onGround: true, onEarth: true },
  ],
  draw: [
    { look: 'solid', count: 9, colors: WATER, size: [0.03, 0.06], life: [0.5, 0.9], out: [0.3, 1], up: [1, 2.2], spread: ALL_ROUND, onGround: true },
    { look: 'soft', count: 2, colors: WATER, size: [0.3, 0.5], life: [0.4, 0.7], out: [0.1, 0.4], up: [0.1, 0.4], spread: ALL_ROUND, onGround: true },
  ],
  fall: [
    { look: 'soft', count: 6, colors: DUST, size: [0.7, 1.3], life: [0.9, 1.7], out: [0.6, 1.8], up: [0.05, 0.4], spread: ALL_ROUND, onGround: true, onEarth: true },
    { look: 'solid', count: 5, colors: WOOD, size: [0.04, 0.09], life: [0.8, 1.4], out: [0.6, 1.8], up: [1.2, 2.8], spread: ALL_ROUND },
  ],
  crumble: [
    { look: 'soft', count: 18, colors: [[0.5, 0.48, 0.45], [0.4, 0.385, 0.36]], size: [1.2, 2], life: [0.9, 1.9], out: [0.4, 3.2], up: [0.1, 0.7], spread: ALL_ROUND, onGround: true },
    { look: 'solid', count: 12, colors: STONE, size: [0.05, 0.12], life: [0.9, 1.6], out: [0.6, 2.2], up: [0.8, 2.6], spread: ALL_ROUND },
  ],
  knap: [
    { look: 'solid', count: 18, colors: STONE, size: [0.012, 0.034], life: [0.8, 1.3], out: [0.3, 1.4], up: [0.4, 1.7], spread: 1.9 },
    { look: 'soft', count: 5, colors: STONE, size: [0.1, 0.22], life: [0.5, 1], out: [0.1, 0.35], up: [0.02, 0.14], spread: ALL_ROUND },
  ],
  breath: [
    { look: 'solid', count: 8, colors: ASH, size: [0.009, 0.019], life: [1, 2.2], out: [0.2, 0.75], up: [0.12, 0.42], spread: 0.9, floats: true },
    { look: 'spark', count: 5, colors: GLOWING, size: [0.008, 0.016], life: [0.5, 1.4], out: [0.1, 0.6], up: [0.25, 0.7], spread: 1.1, floats: true },
  ],
  twig: [
    { look: 'solid', count: 7, colors: ASH, size: [0.009, 0.017], life: [0.8, 1.6], out: [0.1, 0.4], up: [0.12, 0.35], spread: ALL_ROUND, floats: true },
    { look: 'spark', count: 12, colors: GLOWING, size: [0.008, 0.016], life: [0.5, 1.3], out: [0.1, 0.45], up: [0.25, 0.75], spread: ALL_ROUND, floats: true },
  ],
  hook: [{ look: 'solid', count: 10, colors: WATER, size: [0.03, 0.065], life: [0.5, 1], out: [0.2, 0.9], up: [1.4, 2.8], spread: ALL_ROUND, onGround: true }],
};

const CROWN_COUNT = 9;
const CROWN_LIFE = 2.4;
/** Passé ce temps, un contact n’a plus rien à montrer. */
export const IMPACT_SECONDS = CROWN_LIFE;
export const MAX_GRAINS_PER_IMPACT = CROWN_COUNT + Math.max(...Object.values(SPRAYS).map((sprays) => sprays.reduce((sum, { count }) => sum + count, 0)));

/** Les grains d’un contact à cet âge. Rien n’est retenu d’une image à l’autre : même âge, même image. */
export function grainsAt(impact: Impact, age: number): Grain[] {
  const grains: Grain[] = [];
  SPRAYS[impact.gesture].forEach((spray, at) => {
    if (spray.onEarth && impact.snowy) spray = { ...spray, colors: [SNOW] };
    const count = Math.max(1, Math.round(spray.count * impact.strength));
    for (let index = 0; index < count; index += 1) {
      const grain = thrown(impact, spray, dice(impact.seed, at * 50 + index), age);
      if (grain) grains.push(grain);
    }
  });
  for (let index = 0; impact.crown && index < CROWN_COUNT * impact.strength; index += 1) {
    const grain = shed(impact, impact.crown, dice(impact.seed, 500 + index), age);
    if (grain) grains.push(grain);
  }
  return grains;
}

type Dice = (face: number) => number;

function thrown(impact: Impact, spray: Spray, roll: Dice, age: number): Grain | null {
  const life = within(spray.life, roll(0));
  if (age < 0 || age >= life) return null;
  const turn = Math.atan2(impact.toward.z, impact.toward.x) + (roll(1) * 2 - 1) * spray.spread;
  const [out, up, size] = [within(spray.out, roll(2)), within(spray.up, roll(3)), within(spray.size, roll(4))];
  const from = spray.onGround ? impact.ground : Math.max(impact.y, impact.ground);
  const share = age / life;
  const color = spray.colors[Math.floor(roll(5) * spray.colors.length)]!;
  // L’air la freine : elle part vite, puis flotte.
  const slowed = (1 - Math.exp(-3 * age)) / 3;
  if (spray.floats) {
    const sway = 0.02 * Math.sin(age * 5 + roll(7) * 6.28) * Math.min(1, age);
    const { x, z } = beside(impact, turn, out * slowed);
    return { x: x + sway, y: from + up * age, z: z - sway, size, roll: roll(6) * 6.28 + age * 3, color, look: spray.look, opacity: Math.min(1, share / 0.05, (1 - share) / 0.4) };
  }
  if (spray.look === 'soft') {
    const wide = size * (0.45 + 0.9 * Math.sqrt(share));
    return {
      ...beside(impact, turn, out * slowed),
      y: from + wide * 0.3 + up * age,
      size: wide,
      roll: roll(6) * 6.28,
      color,
      look: 'soft',
      opacity: 0.5 * Math.min(1, share / 0.08) * (1 - share) ** 1.3,
    };
  }
  // Retombé, l’éclat reste où il est.
  const landing = (up + Math.sqrt(up * up + 2 * GRAVITY * Math.max(0, from - impact.ground))) / GRAVITY;
  const flown = Math.min(age, landing);
  return {
    ...beside(impact, turn, out * flown),
    y: Math.max(impact.ground + size * 0.3, from + up * flown - (GRAVITY / 2) * flown * flown),
    size,
    roll: roll(6) * 6.28 + flown * (roll(7) - 0.5) * 24,
    color,
    look: spray.look,
    opacity: Math.min(1, (1 - share) / 0.3),
  };
}

/** Feuille, aiguille ou paquet de neige : il descend en se balançant. */
function shed(impact: Impact, crown: NonNullable<Impact['crown']>, roll: Dice, age: number): Grain | null {
  const since = age - roll(0) * 0.35;
  const life = CROWN_LIFE - 0.35;
  if (since < 0 || since >= life) return null;
  const [turn, away] = [roll(1) * 6.28, 0.5 + roll(2) * 0.8];
  const sway = Math.sin(since * 4 + roll(3) * 6.28) * 0.12;
  const size = 0.07 + roll(4) * 0.05;
  return {
    x: crown.x + Math.cos(turn) * away + sway,
    y: Math.max(impact.ground + size * 0.3, crown.y + (roll(5) - 0.5) * 0.7 - (0.8 + roll(6) * 0.5) * since),
    z: crown.z + Math.sin(turn) * away + sway,
    size,
    roll: roll(7) * 6.28 + since * 2.5,
    color: crown.color,
    look: 'solid',
    opacity: Math.min(1, since / 0.1, (life - since) / 0.5),
  };
}

function beside({ x, z }: Impact, turn: number, far: number): { x: number; z: number } {
  return { x: x + Math.cos(turn) * far, z: z + Math.sin(turn) * far };
}

function within([low, high]: Range, share: number): number {
  return low + (high - low) * share;
}

function dice(seed: number, index: number): Dice {
  return (face) => {
    const value = Math.sin(seed * 12.9898 + index * 78.233 + face * 37.719) * 43758.5453;
    return value - Math.floor(value);
  };
}
