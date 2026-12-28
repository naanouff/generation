import { describe, expect, it } from 'vitest';
import { standingCount, stocksOf, structureById } from '../../src/game/colony';
import { startConstruction } from '../../src/game/systems/buildings';
import {
  entrancePoint,
  setPlacementTerrain,
  validateStructurePlacement,
  type PlacementTerrain,
} from '../../src/game/systems/placement';
import { createSettledColony } from '../support/settledCamp';

const hutPose = { x: -7.5, z: -8.5, yaw: Math.PI / 4 };
const dryerPose = { x: -9.2, z: 8.4, yaw: 1.2 };

const flatBank: PlacementTerrain = {
  heightAt: () => 1,
  riverDistance: () => 20,
  onCampBank: () => true,
};

describe('free structure placement', () => {
  it('rejects water, steep slope, overlap with a hut or remaining node, and accepts flat free ground with yaw', () => {
    const colony = createSettledColony(1);
    setPlacementTerrain(flatBank);

    expect(
      validateStructurePlacement(colony, { ...flatBank, riverDistance: () => 1 }, 'hut', {
        x: 8,
        z: 8,
        yaw: 0,
      }).ok
    ).toBe(false);

    expect(
      validateStructurePlacement(
        colony,
        {
          ...flatBank,
          heightAt: (x) => (x > 8.2 ? 3 : 1),
        },
        'hut',
        { x: 8, z: 8, yaw: 0 }
      ).ok
    ).toBe(false);

    const hut = colony.structures.find((structure) => structure.id === 'hut:0')!;
    expect(
      validateStructurePlacement(colony, flatBank, 'hut', {
        x: hut.position.x,
        z: hut.position.z,
        yaw: 0,
      }).ok
    ).toBe(false);

    const tree = colony.resourceNodes.find((node) => node.kind === 'broadleaf_tree')!;
    expect(
      validateStructurePlacement(colony, flatBank, 'hut', {
        x: tree.position.x,
        z: tree.position.z,
        yaw: 0,
      }).ok
    ).toBe(false);

    const accepted = validateStructurePlacement(colony, flatBank, 'hut', hutPose);
    expect(accepted.ok).toBe(true);
  });

  it('places the entrance in front of the building according to yaw', () => {
    expect(entrancePoint({ x: 0, z: 0, yaw: 0 }, 2)).toEqual({ x: 0, z: 2.8 });
    expect(entrancePoint({ x: 0, z: 0, yaw: Math.PI / 2 }, 2).x).toBeCloseTo(2.8);
    expect(entrancePoint({ x: 0, z: 0, yaw: Math.PI / 2 }, 2).z).toBeCloseTo(0);
  });

  it('charges hut wood, opens a site at the chosen pose, and allows a second site', () => {
    setPlacementTerrain(flatBank);
    const colony = createSettledColony(1);
    const first = startConstruction(colony, 'hut', { ...hutPose, yaw: 0.4 });
    expect(stocksOf(first).wood).toBe(10);
    const site = first.structures.find((structure) => structure.kind === 'hut' && structure.state === 'site');
    expect(site?.position).toEqual({ x: hutPose.x, z: hutPose.z });
    expect(site?.yaw).toBe(0.4);
    expect(standingCount(first, 'hut')).toBe(2);

    const second = startConstruction(first, 'dryer', dryerPose);
    expect(second.structures.filter((structure) => structure.state === 'site')).toHaveLength(2);
    expect(structureById(second, 'dryer')).toBeUndefined();
  });
});
