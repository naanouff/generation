import { beforeEach, describe, expect, it } from 'vitest';
import { BALANCE } from '../../src/game/balance';
import { seasonStart } from '../../src/game/clock';
import { assignJob, stocksOf, type Colony } from '../../src/game/colony';
import { advanceConstruction, startConstruction } from '../../src/game/construction';
import { resourceNodeDef, type ResourceNodeInstance } from '../../src/game/model/resourceNodes';
import { canStartConstruction } from '../../src/game/systems/buildings';
import { onClearedGround } from '../../src/game/systems/clearing';
import { refreshSeasonalNodes } from '../../src/game/systems/harvesting';
import { setPlacementTerrain, validateStructurePlacement, type PlacementTerrain } from '../../src/game/systems/placement';
import { growVegetation } from '../../src/game/systems/vegetation';
import { valleyYear } from '../../src/game/systems/valleyTally';
import { bakeCampNavMesh } from '../../src/mocup/blockout/valleyNavMesh';
import { bakeValley } from '../../src/mocup/blockout/valleyHeight';
import { bindValleyPlacementTerrain } from '../../src/mocup/scene/valleyPlacement';
import { bareSoilOf, landRingOf } from '../../src/gameView/landRing';
import { draftCheck } from '../../src/gameView/placementLabels';
import { draftNote } from '../../src/gameView/draftNote';
import { createSettledColony } from '../support/settledCamp';

const flat: PlacementTerrain = { heightAt: () => 1, riverDistance: () => 20, onCampBank: () => true };
const spot = { x: 12, z: 12, yaw: 0 };

const node = (kind: ResourceNodeInstance['kind'], id: string, x: number, z: number): ResourceNodeInstance => ({
  id, kind, position: { x, z }, yaw: 0, scale: 1, remaining: resourceNodeDef(kind).maxAmount, active: true, growth: 1, diedOn: null,
});
const camp = (nodes: ResourceNodeInstance[] = []): Colony => {
  const colony = createSettledColony(1);
  return assignJob(
    { ...colony, resourceNodes: nodes, knowledge: { ...colony.knowledge, opened: { polishedStone: 1 } } },
    'building',
    2
  );
};
const days = (colony: Colony, count: number): Colony =>
  Array.from({ length: count * 10 }).reduce<Colony>((next) => advanceConstruction(next, 0.1), colony);

describe('clearing the land', () => {
  beforeEach(() => setPlacementTerrain(flat));

  it('asks for polished stone, takes no material, and opens a single plot in six days of work', () => {
    const ready = camp();
    const unskilled = { ...ready, knowledge: { ...ready.knowledge, opened: {} } };
    expect(canStartConstruction(unskilled, 'cleared_land')).toBe(false);
    const started = startConstruction(ready, 'cleared_land', spot);
    expect(stocksOf(started)).toEqual(stocksOf(ready));
    const land = (colony: Colony) => colony.structures.find(({ kind }) => kind === 'cleared_land')!;
    expect(land(days(started, 2)).state).toBe('site');
    expect(land(days(started, 4)).state).toBe('standing');
    expect(canStartConstruction(started, 'cleared_land')).toBe(false);
  });

  it('may cover a place where people work: they walk on it', () => {
    const post = camp().structures.find(({ id }) => id === 'post:gathering')!.position;
    expect(validateStructurePlacement(camp(), flat, 'cleared_land', { ...post, yaw: 0 }).ok).toBe(true);
    expect(validateStructurePlacement(camp(), flat, 'hut', { ...post, yaw: 0 })).toEqual({ ok: false, reason: 'post' });
  });

  it('is refused on a rock, not on a tree or a bush', () => {
    const check = (kind: ResourceNodeInstance['kind']) => validateStructurePlacement(camp([node(kind, 'n', 13, 12)]), flat, 'cleared_land', spot);
    expect(check('stone_boulder')).toEqual({ ok: false, reason: 'rock' });
    expect(check('stone_outcrop')).toEqual({ ok: false, reason: 'rock' });
    expect(check('fir_tree').ok).toBe(true);
    expect(check('berry_bush').ok).toBe(true);
    expect(validateStructurePlacement(camp(), flat, 'cleared_land', { x: 27, z: 0, yaw: 0 })).toEqual({ ok: false, reason: 'far' });
  });

  it('fells the trees inside one after the other, keeps their wood and counts them', () => {
    const trees = [node('fir_tree', 'near', 12, 13), node('broadleaf_tree', 'far', 12, 15), node('fir_tree', 'outside', 12, 18)];
    const started = startConstruction({ ...camp(trees), priorityNodeId: 'near' }, 'cleared_land', spot);
    const ids = (colony: Colony): string[] => colony.resourceNodes.filter(({ kind }) => kind !== 'stump').map(({ id }) => id);
    const first = days({ ...started, assignments: started.assignments }, 0.3);
    expect(ids(first)).toEqual(['far', 'outside']);
    expect(first.priorityNodeId).toBeNull();
    const done = days(started, 3);
    expect(ids(done)).toEqual(['outside']);
    expect(valleyYear(done, 1).treesFelled).toBe(2);
    // The pile holds 45, and 25 were there: what does not fit is lost, and does not count as work.
    expect(stocksOf(done).wood).toBe(BALANCE.woodPileCapacity);
    expect(done.knowledge.work.wood - started.knowledge.work.wood).toBe(BALANCE.woodPileCapacity - stocksOf(started).wood);
  });

  it('leaves stumps, pulled out when the field is sown or gone when the clearing is given up', () => {
    const stumps = (colony: Colony): string[] => colony.resourceNodes.filter(({ kind }) => kind === 'stump').map(({ id }) => id);
    const started = startConstruction(camp([node('fir_tree', 'near', 12, 13), node('broadleaf_tree', 'edge', 12, 16.9), node('berry_bush', 'bush', 11, 12)]), 'cleared_land', spot);
    const done = days(started, 4);
    expect(stumps(done)).toEqual(['near', 'edge']);
    expect(stumps(growVegetation(done))).toEqual(['near', 'edge']);
    expect(draftNote(done, { kind: 'cleared_land', ...spot, pinned: true })).toBe('Aucune plante à perdre ici');
    const sowing = startConstruction({ ...done, day: seasonStart(2, 'spring')!, seedsOn: 1 }, 'sown_field', spot);
    expect(stumps(sowing)).toHaveLength(2);
    const sown = days(sowing, 3);
    expect(stumps(sown)).toEqual([]);
    expect(sown.structures.find(({ kind }) => kind === 'sown_field')).toMatchObject({ state: 'standing', sownOn: sown.day });
    expect(stumps(growVegetation({ ...done, structures: camp().structures }))).toEqual([]);
  });

  it('says beforehand which plants would be lost for good', () => {
    const colony = camp([node('fir_tree', 'a', 12, 13), node('broadleaf_tree', 'b', 11, 12), node('nest', 'c', 13, 13), node('berry_bush', 'd', 20, 20)]);
    const draft = { kind: 'cleared_land', ...spot, pinned: true };
    expect(draftNote(colony, draft)).toBe('Disparaît : 2 arbres, 1 nid');
    expect(draftNote(camp(), draft)).toBe('Aucune plante à perdre ici');
    expect(draftNote(colony, { ...draft, kind: 'hut' })).toBeNull();
    expect(draftNote(colony, { ...draft, ...draftCheck({ ok: false, reason: 'rock' }) })).toBe('Impossible ici : un rocher gêne');
  });

  it('lets nothing grow back on it', () => {
    const real = createSettledColony(1);
    const bush = real.resourceNodes.find(({ kind }) => kind === 'berry_bush')!;
    const tree = real.resourceNodes.find(({ kind }) => kind === 'fir_tree')!;
    for (const plant of [bush, tree]) {
      const position = { x: plant.position.x + 3.5, z: plant.position.z };
      const land = { id: 'cleared_land:0', kind: 'cleared_land', position, state: 'standing' as const };
      let colony: Colony = { ...real, resourceNodes: [], structures: [...real.structures, land] };
      expect(onClearedGround(colony, plant)).toBe(true);
      for (let day = 1; day <= 60; day += 1) colony = growVegetation(refreshSeasonalNodes({ ...colony, day }, 'lateSummer'));
      expect(colony.resourceNodes.length).toBeGreaterThan(0);
      expect(colony.resourceNodes.some(({ id }) => id === plant.id)).toBe(false);
    }
  });

  it('finds room on the real bank, close to the fire, and people walk across it', () => {
    const field = bakeValley();
    bindValleyPlacementTerrain(field);
    const base = createSettledColony(1);
    const colony: Colony = { ...base, knowledge: { ...base.knowledge, opened: { polishedStone: 1 } } };
    const places = Array.from({ length: 53 * 53 }, (_, index) => ({ x: (index % 53) - 26, z: Math.floor(index / 53) - 26, yaw: 0 }));
    const free = places.filter((pose) => canPlace(colony, pose));
    expect(free.length).toBeGreaterThan(100);
    const nearest = free.sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z))[0]!;
    expect(Math.hypot(nearest.x, nearest.z)).toBeLessThan(15);
    const before = bakeCampNavMesh(field, colony).indices.length;
    const cleared = startConstruction(colony, 'cleared_land', nearest);
    const open = bakeCampNavMesh(field, cleared).indices.length;
    expect(open).toBeGreaterThanOrEqual(before);
    const sown = { id: 'sown_field:0', kind: 'sown_field', position: nearest, state: 'standing' as const };
    expect(bakeCampNavMesh(field, { ...cleared, structures: [...cleared.structures, sown] }).indices.length).toBe(open);
  });

  it('shows the soil spreading from the middle, and stakes around the plot', () => {
    const started = startConstruction(camp(), 'cleared_land', spot);
    expect(bareSoilOf(started.structures)).toEqual([]);
    const radii = [1, 2, 3].map((count) => bareSoilOf(days(started, count).structures)[0]!.radius);
    expect(radii[0]).toBeLessThan(radii[1]!);
    expect(radii[2]).toBe(BALANCE.clearedLandRadius);
    expect(landRingOf(started, null, null)).toEqual({ x: 12, z: 12, radius: 4, tone: 'marked' });
    expect(landRingOf(camp(), { kind: 'cleared_land', ...spot, pinned: false, valid: false }, null)?.tone).toBe('refused');
    expect(landRingOf(camp(), { kind: 'hut', ...spot, pinned: false, valid: true }, null)).toBeNull();
  });
});

function canPlace(colony: Colony, pose: { x: number; z: number; yaw: number }): boolean {
  return startConstruction(colony, 'cleared_land', pose) !== colony;
}
