import { describe, expect, it } from 'vitest';
import { createColony } from '../../src/game/colony';
import { applyCommand } from '../../src/game/step';
import { setPlacementTerrain } from '../../src/game/systems/placement';
import {
  outlinePasses,
  outlineSubject,
} from '../../src/gameView/selectionOutline';

describe('valley selection outline subjects', () => {
  it('maps a standing hut, a job post, the fire, and a visible inhabitant onto object silhouettes', () => {
    const colony = { ...createColony(1), hour: 10 };

    expect(outlineSubject(colony, { kind: 'hut', index: 0 })).toEqual({ kind: 'hut', index: 0 });
    expect(outlineSubject(colony, { kind: 'post', job: 'gathering' })).toEqual({
      kind: 'post',
      job: 'gathering',
    });
    expect(outlineSubject(colony, { kind: 'fire' })).toEqual({ kind: 'fire' });
    expect(outlineSubject(colony, { kind: 'agent', id: 'awa' })).toEqual({ kind: 'agent', id: 'awa' });
  });

  it('maps a resource node onto its silhouette, and a site onto its ghost', () => {
    const colony = { ...createColony(1), hour: 10 };
    const node = colony.resourceNodes[0]!;
    expect(outlineSubject(colony, { kind: 'node', id: node.id })).toEqual({ kind: 'node', id: node.id });

    setPlacementTerrain({
      heightAt: () => 1,
      riverDistance: () => 20,
      onCampBank: () => true,
    });
    const building = applyCommand(colony, { type: 'build', kind: 'hut', x: -7.5, z: -8.5, yaw: 0 });
    expect(outlineSubject(building, { kind: 'site' })).toEqual({ kind: 'ghost', building: 'hut' });
  });

  it('keeps the selected stroke when the same object is hovered, and highlights a different hover', () => {
    const colony = { ...createColony(1), hour: 10 };
    const selected = { kind: 'hut', index: 0 } as const;
    const hoveredSame = { kind: 'hut', index: 0 } as const;
    const hoveredOther = { kind: 'fire' } as const;

    expect(outlinePasses(colony, selected, hoveredSame)).toEqual({
      selection: { kind: 'hut', index: 0 },
      hover: null,
    });
    expect(outlinePasses(colony, selected, hoveredOther)).toEqual({
      selection: { kind: 'hut', index: 0 },
      hover: { kind: 'fire' },
    });
  });
});
