export type Rng = {
  state: number;
};

export function createRng(seed: number): Rng {
  return { state: seed >>> 0 || 1 };
}

export function nextRng(rng: Rng): { rng: Rng; value: number } {
  let state = rng.state >>> 0;
  state += 0x6d2b79f5;
  let next = state;
  next = Math.imul(next ^ (next >>> 15), next | 1);
  next ^= next + Math.imul(next ^ (next >>> 7), next | 61);
  return {
    rng: { state },
    value: ((next ^ (next >>> 14)) >>> 0) / 4294967296,
  };
}

/** Un tirage propre à une clé, le même à chaque fois : il ne fait pas avancer le hasard de la partie. */
export function rollFor(seed: number, key: string): number {
  let hash = 2166136261 ^ seed;
  for (let index = 0; index < key.length; index += 1) hash = Math.imul(hash ^ key.charCodeAt(index), 16777619);
  return nextRng(createRng(hash >>> 0)).value;
}

export function rngInt(rng: Rng, min: number, max: number): { rng: Rng; value: number } {
  const rolled = nextRng(rng);
  const span = max - min + 1;
  return { rng: rolled.rng, value: min + Math.floor(rolled.value * span) };
}
