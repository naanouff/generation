import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { lastStrike } from '../../src/cinematic/dust';
import { evaluateActor } from '../../src/cinematic/evaluate';
import { parseSequence } from '../../src/cinematic/sequence';
import { cinematicSet } from '../../src/cinematic/sets';
import { LAYS, layAt } from '../../src/cinematic/stage/layPlay';
import { createSoleMesh, gapeAt, SOLE } from '../../src/cinematic/stage/solePlay';
import { VERTEX_STRIDE } from '../../src/cinematic/stage/groundShape';

const parsed = parseSequence(JSON.parse(readFileSync('cinematics/intro.sequence.json', 'utf8')));
if (!parsed.ok) throw new Error(parsed.error);
const { shots } = parsed.sequence;
const walk = shots.find(({ id }) => id === 'intro-06')!;
const strikeAt = (id: 'awa' | 'tor', time: number) => lastStrike(evaluateActor(walk.actors[id], time)!, 'Walking');

describe('the worn way', () => {
  it('raises dust at each step: a foot stays where it landed until the next one', () => {
    const strikes = Array.from({ length: 280 }, (_, frame) => strikeAt('tor', 0.6 + frame / 60)).filter((strike) => strike !== null);
    const landings = strikes.filter(({ age }, index) => index > 0 && age < strikes[index - 1]!.age);
    expect(landings.length).toBeGreaterThan(4);
    for (const [index, { x, z, age }] of strikes.entries()) {
      const before = strikes[index - 1];
      if (before && age > before.age) expect([x, z]).toEqual([expect.closeTo(before.x, 3), expect.closeTo(before.z, 3)]);
    }
  });

  it('lets the dust settle alone: nobody raises any once standing still', () => {
    expect(strikeAt('awa', 0)).toBeNull();
    expect(lastStrike({ x: 0, z: 0, yaw: 0, walking: false, speed: 0, distance: 3 }, 'Walking')).toBeNull();
  });

  it('wears the boots on the dry path only', () => {
    const worn = shots.filter(({ set }) => cinematicSet(set)!.scenery?.wornWay).map(({ id }) => id);
    expect(worn).toEqual(['intro-06']);
  });

  it('opens the sole when the foot lifts, and closes it on the ground', () => {
    expect(gapeAt(-0.01)).toBe(0);
    expect(gapeAt(0.05)).toBeGreaterThan(0.1);
    expect(gapeAt(1)).toBe(SOLE.hangs);
    const { vertices } = createSoleMesh();
    const along = Array.from({ length: vertices.length / VERTEX_STRIDE }, (_, index) => vertices[index * VERTEX_STRIDE + 2]!);
    expect([Math.min(...along), Math.max(...along)]).toEqual([expect.closeTo(0, 1), expect.closeTo(SOLE.length, 1)]);
  });

  it('opens shot 9 on a hand already on its way', () => {
    expect(layAt(LAYS.Laying_Load[0], 0).raised).toBeLessThan(0.7);
  });
});
