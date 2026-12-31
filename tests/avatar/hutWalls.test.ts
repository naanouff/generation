import { describe, expect, it } from 'vitest';
import { hiddenWalls, HUT_WALLS } from '../../src/avatar/hutWalls';

const seenFrom = (x: number, z: number) => {
  const hidden = hiddenWalls({ x, z });
  return HUT_WALLS.filter(({ id }) => !hidden.includes(id));
};
const behindPerson = (x: number, z: number) => seenFrom(x, z).some(({ yaw }) => Math.sin(yaw) * x + Math.cos(yaw) * z > 0);

describe('walls of the hut around an avatar', () => {
  it('always shows a wall behind the person, from every side', () => {
    for (let turn = 0; turn < Math.PI * 2; turn += 0.2) expect(behindPerson(Math.sin(turn), Math.cos(turn)), String(turn)).toBe(true);
  });

  it('removes the wall between the camera and the person', () => {
    for (let turn = 0; turn < Math.PI * 2; turn += 0.2) {
      const [x, z] = [Math.sin(turn), Math.cos(turn)];
      for (const { yaw } of seenFrom(x, z)) expect(Math.sin(yaw) * x + Math.cos(yaw) * z).toBeGreaterThan(-0.5);
    }
  });
});
