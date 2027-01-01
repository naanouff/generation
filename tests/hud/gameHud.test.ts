import { describe, expect, it } from 'vitest';
import {
  buildDraftHud,
  draftActionsPosition,
  draftActionsVisible,
  siteCancelCommand,
} from '../../src/hud/draftHud';
import { inspectLines, inspectStructureKey, inspectTitleText } from '../../src/hud/inspectHud';

describe('construction draft hud state', () => {
  it('marks the active build button and shows cancel while a draft is open', () => {
    expect(buildDraftHud(null)).toEqual({ activeKind: null, cancelVisible: false });
    expect(buildDraftHud({ kind: 'hut' })).toEqual({ activeKind: 'hut', cancelVisible: true });
  });

  it('shows map validate and cancel only after the draft is pinned', () => {
    expect(draftActionsVisible(null)).toBe(false);
    expect(draftActionsVisible({ pinned: false, valid: true })).toBe(false);
    expect(draftActionsVisible({ pinned: true, valid: false })).toBe(true);
    expect(draftActionsPosition({ x: 500, y: 300 })).toEqual({ left: 500, top: 290 });
    expect(draftActionsPosition({ x: 500, y: 40 })).toEqual({ left: 500, top: 76 });
  });

  it('maps a selected construction site to a cancelSite command', () => {
    expect(
      siteCancelCommand({
        kind: 'site',
        siteId: 'hut:2',
        building: 'hut',
        progress: 0,
        woodReserved: 15,
        stoneReserved: 0,
        rationsReserved: 0,
        canCancel: true,
      })
    ).toEqual({ type: 'cancelSite', siteId: 'hut:2' });
  });

  it('keys a building inspect panel by structure id', () => {
    const building = { kind: 'building', staffing: null, storage: null, heat: null } as const;
    expect(inspectStructureKey({ ...building, id: 'dryer:1', building: 'dryer' })).toBe('dryer:1');
    expect(inspectStructureKey({ ...building, id: 'warehouse:0', building: 'warehouse' })).toBe('warehouse:0');
  });

  it('tells the state of a fire and the capacity of a well', () => {
    const heat = { lit: false, woodCost: 1, radiusM: 6, warmthNearC: 12, warmthFarC: 3 };
    const fire = { kind: 'building', id: 'campfire:0', building: 'campfire', staffing: null, storage: null, heat } as const;
    const staffing = {
      job: 'water',
      assigned: 2,
      estimatedGain: 8,
      canIncrement: false,
      canDecrement: true,
      locked: false,
      blocked: false,
      freeWorkers: 0,
      patients: 0,
    } as const;
    const well = { kind: 'building', id: 'well:0', building: 'well', staffing, storage: { capacity: 30, kept: [{ resource: 'water', amount: 12.04 }] }, heat: null } as const;
    expect(inspectTitleText(fire)).toBe('Feu de camp');
    expect(inspectLines(fire)[0]).toBe('Éteint');
    expect(inspectTitleText(well)).toBe('Puits');
    expect(inspectLines(well)).toEqual(['Métier Eau : 2 personnes', 'Gain estimé 8 / jour', 'Tout le monde a un métier', 'Garde 12 / 30', 'Eau : 12']);
  });

  it('tells what a warehouse keeps, resource by resource, or that it is empty', () => {
    const kept = [{ resource: 'wood', amount: 40 }, { resource: 'stone', amount: 12.5 }] as const;
    const warehouse = { kind: 'building', id: 'warehouse:0', building: 'warehouse', staffing: null, heat: null } as const;
    expect(inspectLines({ ...warehouse, storage: { capacity: 120, kept } })).toEqual(['Garde 52.5 / 120', 'Bois : 40', 'Pierre : 12.5']);
    expect(inspectLines({ ...warehouse, storage: { capacity: 120, kept: [] } })).toEqual(['Garde 0 / 120', 'Vide']);
  });
});
