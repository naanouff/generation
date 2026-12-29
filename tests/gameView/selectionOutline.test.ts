import { describe, expect, it } from 'vitest';
import { applyCommand } from '../../src/game/step';
import { setPlacementTerrain } from '../../src/game/systems/placement';
import {
  outlinePasses,
  outlineSubject,
} from '../../src/gameView/selectionOutline';
import { createSettledColony } from '../support/settledCamp';

describe('valley selection outline subjects', () => {
  it('maps a standing hut, the fire and a visible inhabitant onto object silhouettes, and leaves a job post unmarked on the ground', () => {
    const colony = { ...createSettledColony(1), hour: 10 };

    expect(outlineSubject(colony, { kind: 'hut', index: 0 })).toEqual({ kind: 'hut', index: 0 });
    expect(outlineSubject(colony, { kind: 'post', job: 'gathering' })).toBeNull();
    expect(outlineSubject(colony, { kind: 'building', id: 'campfire:0' })).toEqual({
      kind: 'building',
      id: 'campfire:0',
    });
    expect(outlineSubject(colony, { kind: 'agent', id: 'awa' })).toEqual({ kind: 'agent', id: 'awa' });
  });

  it('maps a resource node onto its silhouette, and a site onto its ghost', () => {
    const colony = { ...createSettledColony(1), hour: 10 };
    const node = colony.resourceNodes[0]!;
    expect(outlineSubject(colony, { kind: 'node', id: node.id })).toEqual({ kind: 'node', id: node.id });

    setPlacementTerrain({
      heightAt: () => 1,
      riverDistance: () => 20,
      onCampBank: () => true,
    });
    const building = applyCommand(colony, { type: 'build', kind: 'hut', x: -7.5, z: -8.5, yaw: 0 });
    expect(outlineSubject(building, { kind: 'site', id: 'hut:2' })).toEqual({
      kind: 'ghost',
      building: 'hut',
      id: 'hut:2',
    });

    const twoDryers = {
      ...colony,
      structures: [
        ...colony.structures,
        {
          id: 'dryer:0',
          kind: 'dryer',
          position: { x: -9.2, z: 8.4 },
          yaw: 0,
          state: 'site' as const,
          buildPoints: 0,
        },
        {
          id: 'dryer:1',
          kind: 'dryer',
          position: { x: 8.2, z: 7.6 },
          yaw: 0,
          state: 'site' as const,
          buildPoints: 0,
        },
      ],
    };
    expect(outlineSubject(twoDryers, { kind: 'site', id: 'dryer:1' })).toEqual({
      kind: 'ghost',
      building: 'dryer',
      id: 'dryer:1',
    });
    expect(outlineSubject(twoDryers, { kind: 'building', id: 'dryer:1' })).toBeNull();
  });

  it('keeps the selected stroke when the same object is hovered, and highlights a different hover', () => {
    const colony = { ...createSettledColony(1), hour: 10 };
    const selected = { kind: 'hut', index: 0 } as const;
    const hoveredSame = { kind: 'hut', index: 0 } as const;
    const hoveredOther = { kind: 'building', id: 'campfire:0' } as const;

    expect(outlinePasses(colony, selected, hoveredSame)).toEqual({
      selection: { kind: 'hut', index: 0 },
      hover: null,
    });
    expect(outlinePasses(colony, selected, hoveredOther)).toEqual({
      selection: { kind: 'hut', index: 0 },
      hover: { kind: 'building', id: 'campfire:0' },
    });
  });

  it('maps an animal onto its silhouette', () => {
    const colony = createSettledColony(1);
    const { id } = colony.animals[0]!;
    expect(outlineSubject(colony, { kind: 'animal', id })).toEqual({ kind: 'animal', id });
  });
});
