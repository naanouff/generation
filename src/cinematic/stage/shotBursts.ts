import { TransformComponent, type World } from '@naanouff/w3dts-core';
import type { Burst, Impact } from '../../impacts/grains';
import { IMPACT_SECONDS } from '../../impacts/grains';
import { carriedEmber, type StageActor } from './actors';
import { fromBody, type Point } from './bodyPlay';
import { BLOWS, DROPPED } from './emberPlay';
import { STRIKES } from './stonePlay';

/** Ce qu’un geste jette, à tel instant du geste. */
type Timed = { gesture: Burst; at: number; strength: number };
export type Thrown = { impact: Impact; age: number };

/** Bien plus que ce qu’un plan jette à la fois. */
export const MOST_GRAINS = 160;
/** Un souffle dure : il lève des cendres tant qu’il va. */
const PUFF_EVERY = 0.2;
/** Là où les deux pierres se touchent, dans le repère du corps, en mètres. Fixe : la main repart aussitôt, les éclats non. */
const STONES_MEET: Point = [-0.225, 0.66, 0.292];

const BURSTS: Readonly<Record<string, readonly Timed[]>> = {
  Shaping_Stone: STRIKES.map((at, index) => ({ gesture: 'knap', at, strength: index === 0 ? 0.75 : 1 })),
  Blowing_Ember: BLOWS.flatMap(({ from, to, fade }, index) => {
    const puffs = Math.floor((to - from - fade) / PUFF_EVERY);
    // Le dernier souffle ranime la braise : il en sort davantage.
    return Array.from({ length: puffs }, (_, puff): Timed => ({ gesture: 'breath', at: from + fade / 2 + puff * PUFF_EVERY, strength: index === BLOWS.length - 1 ? 1 : 0.6 }));
  }),
  Feeding_Ember: DROPPED.map(({ from }) => ({ gesture: 'twig', at: from + 0.08, strength: 1 })),
};

/** Ce qui vole encore à cet instant du geste. */
export function burstsAt(play: string, time: number): (Timed & { age: number; seed: number })[] {
  return (BURSTS[play] ?? []).map((burst, index) => ({ ...burst, age: time - burst.at, seed: index * 7 + play.length })).filter(({ age }) => age >= 0 && age < IMPACT_SECONDS);
}

/** Les éclats de la pierre de cet acteur, ou ce que la braise qu’il souffle ou nourrit jette en l’air. */
export function burstsOf(world: World, actor: StageActor, cast: readonly StageActor[], ground: (x: number, z: number) => number): Thrown[] {
  const live = actor.playing.flatMap(({ play, time }) => burstsAt(play, time));
  if (live.length === 0) return [];
  const [, turnY, , turnW] = world.getComponent(actor.entity, TransformComponent)!.rotation;
  const yaw = 2 * Math.atan2(turnY, turnW);
  const ember = cast.flatMap((one) => carriedEmber(world, one) ?? [])[0]?.at;
  return live.flatMap(({ gesture, strength, age, seed }) => {
    const from = gesture === 'knap' ? fromBody(world, actor.entity, STONES_MEET) : ember;
    if (!from) return [];
    const [x, y, z] = from;
    // Devant qui frappe ou qui souffle.
    return [{ age, impact: { gesture, x, y, z, ground: ground(x, z), toward: { x: Math.sin(yaw), z: Math.cos(yaw) }, strength, seed } }];
  });
}
