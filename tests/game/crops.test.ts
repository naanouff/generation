import { describe, expect, it } from 'vitest';
import { seasonStart } from '../../src/game/clock';
import { cropStage } from '../../src/game/model/crops';
import { BALANCE } from '../../src/game/balance';
import { fieldCropMesh } from '../../src/mocup/blockout/fieldCrops';
import { bakeValley } from '../../src/mocup/blockout/valleyHeight';

const on = (year: number, season: 'spring' | 'lateSummer' | 'autumn' | 'winter', offset = 0): number => seasonStart(year, season)! + offset;

describe('the crop of the first field', () => {
  it('comes up in spring, stands tall in summer, dries in autumn and falls in winter, then starts again', () => {
    const sownOn = on(2, 'spring', 1);
    const names = [on(2, 'spring', 1), on(2, 'spring', 5), on(2, 'lateSummer', 2), on(2, 'autumn', 1), on(2, 'winter', 1), on(3, 'spring')];
    expect(names.map((day) => cropStage(day, sownOn).name)).toEqual(['sprout', 'growing', 'tall', 'dry', 'stubble', 'sprout']);
  });

  it('sown in autumn, spends its first winter as short green shoots', () => {
    const sownOn = on(2, 'autumn', 2);
    expect(cropStage(sownOn, sownOn)).toMatchObject({ name: 'sprout', ripeness: 0 });
    expect(cropStage(on(2, 'winter', 3), sownOn).name).toBe('sprout');
    expect(cropStage(on(3, 'autumn'), sownOn).name).toBe('dry');
    expect(cropStage(on(3, 'winter'), sownOn).name).toBe('stubble');
  });

  it('follows the season in a game saved before the day of sowing was kept', () => {
    expect(cropStage(on(3, 'autumn'), undefined).name).toBe('dry');
    expect(cropStage(on(3, 'winter'), undefined).name).toBe('stubble');
  });

  it('stays inside the field, as tall as its stage', () => {
    const spot = { x: 12, z: 6 };
    const { vertices, indices } = fieldCropMesh(bakeValley(), spot, cropStage(on(3, 'lateSummer', 4), undefined));
    for (let at = 0; at < vertices.length; at += 20) expect(Math.hypot(vertices[at]! - spot.x, vertices[at + 2]! - spot.z)).toBeLessThan(BALANCE.clearedLandRadius + 0.2);
    expect(indices.length / 3).toBeGreaterThan(2000);
    expect(indices.length / 3).toBeLessThan(16000);
  });
});
