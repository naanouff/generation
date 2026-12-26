import { describe, expect, it } from 'vitest';
import {
  collectRiverBankPlants,
  riverBankPlantModel,
} from '../src/mocup/blockout/riverBankPlants';
import { collectRiverBendStones } from '../src/mocup/blockout/riverStones';
import { sampleRiverHit } from '../src/mocup/blockout/valleyElevation';
import { bakeValley, sampleRiverWaterHeight, sampleValleyHeight } from '../src/mocup/blockout/valleyHeight';
import { RIVER } from '../src/mocup/layout';

describe('valley river bank plants', () => {
  it('maps irises and rushes to the bank plant models', () => {
    expect(riverBankPlantModel('iris').url).toBe('/models/r8-v5-iris-berge.glb');
    expect(riverBankPlantModel('rush').url).toBe('/models/r8-v7-jonc-berge.glb');
  });

  it('plants irises and rushes along both river banks', () => {
    const plants = collectRiverBankPlants(bakeValley());
    const irises = plants.filter((plant) => plant.kind === 'iris');
    const rushes = plants.filter((plant) => plant.kind === 'rush');

    expect(irises.length).toBeGreaterThanOrEqual(8);
    expect(rushes.length).toBeGreaterThanOrEqual(8);
    expect(plants.length).toBeLessThanOrEqual(48);
    expect(plants.some((plant) => plant.x < -9)).toBe(true);
    expect(plants.some((plant) => plant.x > -9)).toBe(true);
    expect(Math.max(...plants.map((plant) => plant.yaw)) - Math.min(...plants.map((plant) => plant.yaw))).toBeGreaterThan(
      2.4
    );
    expect(Math.max(...plants.map((plant) => plant.height)) - Math.min(...plants.map((plant) => plant.height))).toBeGreaterThan(
      0.7
    );
  });

  it('keeps irises and rushes close to the water, with rushes that can reach two meters', () => {
    const field = bakeValley();
    const plants = collectRiverBankPlants(field);
    const stones = collectRiverBendStones(field);
    const rushes = plants.filter((plant) => plant.kind === 'rush');
    const irises = plants.filter((plant) => plant.kind === 'iris');

    expect(Math.max(...rushes.map((plant) => plant.height))).toBeGreaterThan(1.7);
    expect(Math.max(...rushes.map((plant) => plant.height))).toBeLessThanOrEqual(2);
    expect(Math.max(...irises.map((plant) => plant.height))).toBeLessThan(1.2);
    expect(plants.some((plant) => sampleValleyHeight(field, plant.x, plant.z) <= sampleRiverWaterHeight(plant.x, plant.z))).toBe(
      true
    );

    for (const plant of plants) {
      const hit = sampleRiverHit(plant.x, plant.z);
      const water = sampleRiverWaterHeight(plant.x, plant.z);
      const ground = sampleValleyHeight(field, plant.x, plant.z);

      expect(hit.dist).toBeGreaterThan(RIVER.waterHalfWidth - 0.15);
      expect(hit.dist).toBeLessThan(2.85);
      expect(ground).toBeGreaterThan(water - 0.24);
      expect(plant.y).toBeCloseTo(ground, 5);
      for (const stone of stones) {
        expect(Math.hypot(plant.x - stone.x, plant.z - stone.z)).toBeGreaterThan(1.2);
      }
    }
  });
});
