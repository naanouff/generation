import { mat4 } from 'gl-matrix';
import { describe, expect, it } from 'vitest';
import { grainsAt, IMPACT_SECONDS, MAX_GRAINS_PER_IMPACT, type Burst, type Impact } from '../../src/impacts/grains';
import { fisherSpot } from '../../src/gameView/fisherStance';
import { sampleRiverWaterHeight } from '../../src/mocup/blockout/valleyElevation';
import { bakeValley, sampleValleyHeight } from '../../src/mocup/blockout/valleyHeight';
import { packGrains } from '../../src/mocup/scene/grainPool';
import { crownColor, waterBefore } from '../../src/mocup/scene/impactScene';
import { leanAt, leaningInstance } from '../../src/mocup/scene/treeShake';

const GESTURES: Burst[] = ['axe', 'pick', 'mallet', 'pluck', 'uproot', 'draw', 'hook', 'fall', 'crumble', 'knap', 'breath', 'twig'];
const hit = (gesture: Burst, more: Partial<Impact> = {}): Impact => ({
  gesture, x: 3, y: 6, z: -2, ground: 5, toward: { x: 1, z: 0 }, strength: 1, seed: 4, ...more,
});
const crown = { x: 2, y: 7.5, z: -2, color: [0.3, 0.5, 0.2] as const };

describe('the grains of an impact', () => {
  it('fly from every gesture, never under the ground, and all go away', () => {
    for (const gesture of GESTURES) {
      const impact = hit(gesture, { crown });
      expect(grainsAt(impact, 0.1).length).toBeGreaterThan(3);
      for (let age = 0; age < IMPACT_SECONDS; age += 0.05) {
        const grains = grainsAt(impact, age);
        expect(grains.length).toBeLessThanOrEqual(MAX_GRAINS_PER_IMPACT);
        for (const { y, size, opacity } of grains) {
          expect(y).toBeGreaterThan(5);
          expect(size).toBeGreaterThan(0);
          expect(opacity).toBeGreaterThanOrEqual(0);
          expect(opacity).toBeLessThanOrEqual(1);
        }
      }
      expect(grainsAt(impact, IMPACT_SECONDS)).toEqual([]);
    }
  });

  it('depend only on their age, and chips jump back toward the worker', () => {
    expect(grainsAt(hit('axe'), 0.4)).toEqual(grainsAt(hit('axe'), 0.4));
    const chips = grainsAt(hit('axe'), 0.3).filter(({ look }) => look === 'solid');
    expect(chips.reduce((sum, { x }) => sum + x - 3, 0) / chips.length).toBeGreaterThan(0.1);
  });

  it('shine only from the pick and the ember', () => {
    const sparks = GESTURES.filter((gesture) => grainsAt(hit(gesture), 0.05).some(({ look }) => look === 'spark'));
    expect(sparks).toEqual(['pick', 'breath', 'twig']);
  });

  it('bring down what the tree still wears', () => {
    const summer = { snow: 0, autumn: 0, leaves: 1 };
    expect(crownColor({ kind: 'broadleaf_tree', diedOn: null }, summer)).not.toBeNull();
    expect(crownColor({ kind: 'broadleaf_tree', diedOn: 3 }, summer)).toBeNull();
    expect(crownColor({ kind: 'broadleaf_tree', diedOn: null }, { ...summer, leaves: 0 })).toBeNull();
    expect(crownColor({ kind: 'fir_tree', diedOn: null }, { ...summer, leaves: 0 })).not.toBeNull();
    expect(crownColor({ kind: 'broadleaf_tree', diedOn: 3 }, { ...summer, snow: 1 })).not.toBeNull();
  });

  it('splash on open water, never under the bank, and not at a well far from the river', () => {
    const field = bakeValley();
    for (const ahead of [0.5, 1.7]) {
      const [x, y, z] = waterBefore(field, fisherSpot(-7, 5, 0), ahead)!;
      expect(y).toBeGreaterThan(sampleValleyHeight(field, x, z));
      expect(y).toBeCloseTo(sampleRiverWaterHeight(x, z), 0);
    }
    expect(waterBefore(field, { x: 18, z: 10 }, 0.5)).toBeNull();
  });

  it('face the camera, and tell the drawing their kind with their opacity', () => {
    const view = mat4.lookAt(mat4.create(), [10, 20, 5], [0, 0, 0], [0, 1, 0]);
    const packed = packGrains([{ x: 1, y: 2, z: 3, size: 0.5, roll: 0.7, color: [0.1, 0.2, 0.3], look: 'spark', opacity: 1 }], view);
    expect([...packed.slice(12, 16)]).toEqual([1, 2, 3, 1]);
    const toEye = [10, 20, 5].map((value) => value / Math.hypot(10, 20, 5));
    expect(packed[0]! * toEye[0]! + packed[1]! * toEye[1]! + packed[2]! * toEye[2]!).toBeCloseTo(0, 5);
    expect(Math.hypot(packed[0]!, packed[1]!, packed[2]!)).toBeCloseTo(0.5, 5);
    expect(packed[35]).toBeCloseTo(2.99 / 3, 5);
    // Le moteur borne à 1 la couleur d’une instance.
    expect(Math.max(...packed.slice(32))).toBeLessThan(1);
  });
});

describe('a struck tree', () => {
  const pose = { x: 4, y: 1, z: 2, yaw: 0.4, scale: 1.5 };

  it('shakes a little, then stands exactly as before', () => {
    const leans = Array.from({ length: 60 }, (_, at) => leanAt(at / 100, 1));
    expect(Math.max(...leans)).toBeGreaterThan(0.01);
    expect(Math.max(...leans.map(Math.abs))).toBeLessThan(0.05);
    expect(leanAt(0.7, 1)).toBe(0);
    expect(leaningInstance(pose, { x: 1, z: 0 }, 0)).toEqual(leaningInstance(pose, { x: 0, z: 1 }, 0));
  });

  it('leans away from the blow, around its foot', () => {
    const packed = leaningInstance(pose, { x: 1, z: 0 }, 0.1);
    expect(packed[12]).toBeCloseTo(4, 5);
    expect(packed[13]).toBeCloseTo(1, 5);
    // L’axe vertical du modèle part du côté opposé au bûcheron.
    expect(packed[4]!).toBeGreaterThan(0.1);
  });
});
