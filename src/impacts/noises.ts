import type { Shock } from './gestures';

/** Une note qui s’éteint : hauteur en hertz, force, durée en secondes. `to` : où elle glisse. */
type Ring = { hertz: number; share: number; fade: number; at?: number; to?: number };
/** Du souffle entre deux hauteurs. `rise` : le temps qu’il met à venir. */
type Hiss = { low: number; high: number; share: number; fade: number; at?: number; rise?: number };
type Recipe = { seconds: number; rings: readonly Ring[]; hisses: readonly Hiss[] };

const PEAK = 0.5;
const CLOSING_SECONDS = 0.02;

/** Provisoires, comme les souffles de l’intro : ils jouent tant que les prises de la banque manquent. */
const RECIPES: Record<Shock, (roll: () => number) => Recipe> = {
  axe: (roll) => ({
    seconds: 0.4,
    rings: [
      { hertz: 150, share: 0.9, fade: 0.05 },
      { hertz: 390, share: 0.7, fade: 0.035 },
      { hertz: 870, share: 0.35, fade: 0.02 },
    ],
    hisses: [
      { low: 900, high: 4200, share: 0.9, fade: 0.012 },
      // Les copeaux retombent.
      ...several(3, () => ({ low: 1500, high: 5000, share: 0.08, fade: 0.01, at: 0.12 + roll() * 0.2 })),
    ],
  }),
  pick: (roll) => ({
    seconds: 0.5,
    rings: [
      { hertz: 2150, share: 0.45, fade: 0.05 },
      { hertz: 3480, share: 0.35, fade: 0.035 },
      { hertz: 5230, share: 0.2, fade: 0.02 },
      { hertz: 130, share: 0.6, fade: 0.04 },
    ],
    hisses: [
      { low: 1800, high: 8000, share: 0.8, fade: 0.01 },
      ...several(5, () => ({ low: 2500, high: 7000, share: 0.1, fade: 0.007, at: 0.09 + roll() * 0.3 })),
    ],
  }),
  mallet: () => ({
    seconds: 0.35,
    rings: [
      { hertz: 210, share: 0.9, fade: 0.06 },
      { hertz: 540, share: 0.55, fade: 0.04 },
      { hertz: 1120, share: 0.2, fade: 0.018 },
    ],
    hisses: [{ low: 400, high: 2200, share: 0.5, fade: 0.01 }],
  }),
  pluck: (roll) => ({
    seconds: 0.5,
    rings: [],
    hisses: several(5, () => ({ low: 2200, high: 7500, share: 0.4 + roll() * 0.5, fade: 0.035, rise: 0.02, at: roll() * 0.28 })),
  }),
  uproot: (roll) => ({
    seconds: 0.5,
    rings: [{ hertz: 95, share: 0.5, fade: 0.05 }],
    hisses: [
      { low: 250, high: 1600, share: 0.8, fade: 0.06, rise: 0.008 },
      ...several(5, () => ({ low: 500, high: 2600, share: 0.25, fade: 0.014, at: 0.06 + roll() * 0.28 })),
    ],
  }),
  draw: (roll) => splash(roll, 7),
  hook: (roll) => splash(roll, 4),
  // Les branches craquent, puis le tronc cogne.
  fall: (roll) => ({
    seconds: 1.1,
    rings: [
      { hertz: 62, share: 1, fade: 0.14, at: 0.08 },
      { hertz: 145, share: 0.5, fade: 0.07, at: 0.08 },
    ],
    hisses: [
      { low: 300, high: 2600, share: 0.8, fade: 0.16, rise: 0.05 },
      ...several(9, () => ({ low: 1200, high: 5200, share: 0.3, fade: 0.012, at: roll() * 0.5 })),
    ],
  }),
  crumble: (roll) => ({
    seconds: 0.9,
    rings: [{ hertz: 88, share: 0.7, fade: 0.08 }],
    hisses: [
      { low: 200, high: 1500, share: 0.6, fade: 0.15, rise: 0.01 },
      ...several(12, () => ({ low: 900, high: 4200, share: 0.45, fade: 0.014, at: roll() * 0.55 })),
    ],
  }),
};

/** Une éclaboussure : un souffle, puis des bulles dont la note monte. */
function splash(roll: () => number, bubbles: number): Recipe {
  return {
    seconds: 0.7,
    rings: several(bubbles, () => {
      const hertz = 380 + roll() * 700;
      return { hertz, to: hertz * 1.7, share: 0.3, fade: 0.035, at: 0.05 + roll() * 0.4 };
    }),
    hisses: [{ low: 700, high: 5000, share: 0.6, fade: 0.09, rise: 0.008 }],
  };
}

/** Une prise calculée, en mono. Même geste et même numéro : même son. */
export function computedTake(gesture: Shock, take: number, rate: number): Float32Array<ArrayBuffer> {
  const roll = rolls(take * 7919 + gesture.length * 104729 + gesture.charCodeAt(0));
  const { seconds, rings, hisses } = RECIPES[gesture](roll);
  const sound = new Float32Array(Math.round(seconds * rate));
  for (const ring of rings) addRing(sound, ring, 0.94 + roll() * 0.12, rate);
  for (const hiss of hisses) addHiss(sound, hiss, roll, rate);
  const loudest = sound.reduce((top, value) => Math.max(top, Math.abs(value)), 1e-6);
  const closing = CLOSING_SECONDS * rate;
  return sound.map((value, at) => (value / loudest) * PEAK * Math.min(1, (sound.length - 1 - at) / closing));
}

function addRing(sound: Float32Array, { hertz, share, fade, at = 0, to = hertz }: Ring, tune: number, rate: number): void {
  let turn = 0;
  for (let index = Math.round(at * rate); index < sound.length; index += 1) {
    const since = index / rate - at;
    const note = to + (hertz - to) * Math.exp(-since / fade);
    turn += (2 * Math.PI * note * tune) / rate;
    sound[index]! += Math.sin(turn) * share * Math.exp(-since / fade) * Math.min(1, since / 0.001);
  }
}

function addHiss(sound: Float32Array, { low, high, share, fade, at = 0, rise = 0.0005 }: Hiss, roll: () => number, rate: number): void {
  const [fast, slow] = [1 - Math.exp((-2 * Math.PI * high) / rate), 1 - Math.exp((-2 * Math.PI * low) / rate)];
  let [smooth, deep] = [0, 0];
  for (let index = Math.round(at * rate); index < sound.length; index += 1) {
    const since = index / rate - at;
    smooth += (roll() * 2 - 1 - smooth) * fast;
    deep += (smooth - deep) * slow;
    sound[index]! += (smooth - deep) * 2 * share * Math.exp(-since / fade) * Math.min(1, since / rise);
  }
}

function several<T>(count: number, make: () => T): T[] {
  return Array.from({ length: count }, make);
}

function rolls(seed: number): () => number {
  let state = seed >>> 0 || 1;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}
