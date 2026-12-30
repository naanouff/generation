import { describe, expect, it } from 'vitest';
import { createColony } from '../../src/game/colony';
import { VALLEY } from '../../src/game/model/valley';

describe('valley description', () => {
  it('runs the river downstream without ever turning back: the shaders read the bed by z', () => {
    const { course } = VALLEY.river;
    for (let index = 1; index < course.length; index += 1) {
      expect(course[index]!.z).toBeGreaterThan(course[index - 1]!.z);
    }
    expect(VALLEY.river.waterDownstream).toBeLessThan(VALLEY.river.waterUpstream);
  });

  it('keeps every deposit and every home of the game within reach of the camp', () => {
    for (const { kind, x, z } of [...VALLEY.deposits, ...VALLEY.game]) {
      expect(Math.hypot(x, z), kind).toBeLessThan(VALLEY.walkRadius);
    }
    expect(VALLEY.buildRadius).toBeLessThan(VALLEY.size / 2);
  });

  it('is where a new game gets its deposits, its game and its camp', () => {
    const colony = createColony(1);
    expect(colony.resourceNodes.map(({ position }) => position)).toEqual(VALLEY.deposits.map(({ x, z }) => ({ x, z })));
    expect(colony.animals.map(({ home }) => home)).toEqual(VALLEY.game.map(({ x, z }) => ({ x, z })));
    const wood = colony.structures.find(({ id }) => id === 'storage:wood');
    expect(wood?.position).toEqual(VALLEY.camp.woodStock);
  });
});
