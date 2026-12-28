import { describe, expect, it } from 'vitest';
import {
  buildDraftHud,
  draftActionsPosition,
  draftActionsVisible,
  siteCancelCommand,
} from '../../src/hud/draftHud';
import { inspectStructureKey } from '../../src/hud/inspectHud';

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
        canCancel: true,
      })
    ).toEqual({ type: 'cancelSite', siteId: 'hut:2' });
  });

  it('keys a dryer or warehouse inspect panel by structure id', () => {
    expect(
      inspectStructureKey({
        kind: 'dryer',
        id: 'dryer:1',
        standing: true,
        unlocksDrying: true,
        woodCost: 10,
        points: 3,
        canBuild: false,
      })
    ).toBe('dryer:1:true:false');
    expect(
      inspectStructureKey({
        kind: 'warehouse',
        id: 'warehouse:0',
        standing: true,
        capacity: 40,
        woodCost: 18,
        stoneCost: 8,
      })
    ).toBe('warehouse:0');
  });
});
