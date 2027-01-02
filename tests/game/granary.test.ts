import { beforeEach, describe, expect, it } from 'vitest';
import { BALANCE } from '../../src/game/balance';
import { firstDayOfYear, seasonStart, yearOf } from '../../src/game/clock';
import { assignJob, createPerson, stocksOf, storageCapacityOf, withStocks, type Colony, type Person } from '../../src/game/colony';
import { cancelConstruction, startConstruction } from '../../src/game/construction';
import type { DomainEvent } from '../../src/game/kernel/events';
import { rationsIn } from '../../src/game/model/resources';
import { spoilFood } from '../../src/game/production';
import { applyCommand, createGame } from '../../src/game/step';
import { advanceConstruction, constructionObstacle } from '../../src/game/systems/buildings';
import { announceEraEnd, eraIsOver } from '../../src/game/systems/era';
import { setPlacementTerrain, validateStructurePlacement, type PlacementTerrain } from '../../src/game/systems/placement';
import { hasSeeds } from '../../src/game/systems/seeds';
import { newsOf } from '../../src/gameView/news';
import { selectInspectView, selectableTargets } from '../../src/gameView/selection';
import { selectHudView } from '../../src/hud/hudView';
import { createSettledColony } from '../support/settledCamp';

const flat: PlacementTerrain = { heightAt: () => 1, riverDistance: () => 20, onCampBank: () => true };
const spot = { x: 12, z: -12, yaw: 0 };
const spring = firstDayOfYear(3);
const summer = seasonStart(3, 'lateSummer')!;

const structure = (kind: string, x: number, z: number) => ({ id: `${kind}:0`, kind, position: { x, z }, yaw: 0, state: 'standing' as const });
const land = structure('cleared_land', 12, 12);
const field = structure('sown_field', 12, 12);
const granary = structure('granary', 12, -12);

const camp = (extra: Partial<Colony> = {}, ...built: Colony['structures']): Colony => {
  const colony = createSettledColony(1);
  const ready: Colony = {
    ...colony,
    day: spring,
    resourceNodes: [],
    seedsOn: 40,
    knowledge: { ...colony.knowledge, opened: { polishedStone: 1 } },
    structures: [...colony.structures, structure('warehouse', -14, -14), ...built],
    ...extra,
  };
  return assignJob(withStocks(ready, { wood: 60, stone: 30, meat: 10, dried: 30, water: 12 }), 'building', 2);
};
const work = (colony: Colony, days: number): Colony =>
  Array.from({ length: Math.round(days * 10) }).reduce<Colony>((next) => advanceConstruction(next, 0.1, 1), colony);
const one = (colony: Colony, kind: string) => colony.structures.find((entry) => entry.kind === kind)!;

describe('sowing the field', () => {
  beforeEach(() => setPlacementTerrain(flat));

  it('asks for cleared land, seeds and the right season', () => {
    expect(constructionObstacle(camp(), 'sown_field')).toBe('land');
    expect(constructionObstacle(camp({}, { ...land, state: 'site' }), 'sown_field')).toBe('land');
    expect(constructionObstacle(camp({ seedsOn: null }, land), 'sown_field')).toBe('seeds');
    expect(constructionObstacle(camp({ day: summer }, land), 'sown_field')).toBe('season');
    expect(constructionObstacle(camp({ day: seasonStart(3, 'winter')! }, land), 'sown_field')).toBe('season');
    expect(constructionObstacle(camp({ day: seasonStart(3, 'autumn')! }, land), 'sown_field')).toBeNull();
    expect(constructionObstacle(camp({}, land), 'sown_field')).toBeNull();
  });

  it('lies on the cleared land without a place to choose, and takes two days of work', () => {
    const started = applyCommand(camp({}, land), { type: 'build', kind: 'sown_field' });
    expect(one(started, 'sown_field').position).toEqual(land.position);
    expect(one(work(started, 1.9), 'sown_field').state).toBe('site');
    expect(one(work(started, 2), 'sown_field').state).toBe('standing');
    expect(constructionObstacle(started, 'sown_field')).toBe('built');
    expect(validateStructurePlacement(camp({}, land), flat, 'sown_field', spot).ok).toBe(false);
  });

  it('uses the seed sack, and gives it back when the work is called off', () => {
    const ready = camp({}, land);
    const started = startConstruction(ready, 'sown_field');
    expect([hasSeeds(ready), hasSeeds(started)]).toEqual([true, false]);
    expect(stocksOf(started)).toEqual(stocksOf(ready));
    expect(hasSeeds(cancelConstruction(started))).toBe(true);
    // Les gens de passage ne proposent pas un second sac.
    expect(started.seedsOn).toBe(40);
  });

  it('shows one thing to click where the field covers the land, and says it gives no harvest', () => {
    const sown = camp({}, land, field);
    const ids = selectableTargets(sown).flatMap((target) => ('id' in target ? [target.id] : []));
    expect(ids).toContain(field.id);
    expect(ids).not.toContain(land.id);
    const view = selectInspectView(sown, { kind: 'building', id: field.id });
    expect(view).toMatchObject({ kind: 'building', land: expect.stringContaining('pas de récolte') });
  });
});

describe('the granary', () => {
  beforeEach(() => setPlacementTerrain(flat));

  it('asks for polished stone, cleared land and a sown field', () => {
    const unskilled = camp({}, land, field);
    expect(constructionObstacle({ ...unskilled, knowledge: { ...unskilled.knowledge, opened: {} } }, 'granary')).toBe('knowledge');
    expect(constructionObstacle(camp(), 'granary')).toBe('field');
    expect(constructionObstacle(camp({}, land, { ...field, state: 'site' }), 'granary')).toBe('field');
    expect(constructionObstacle(camp({}, land, field), 'granary')).toBeNull();
  });

  it('takes wood, stone and twenty rations of any food', () => {
    const ready = camp({}, land, field);
    const before = stocksOf(ready);
    const after = stocksOf(startConstruction(ready, 'granary', spot));
    expect([before.wood - after.wood, before.stone - after.stone]).toEqual([30, 12]);
    expect(rationsIn(before) - rationsIn(after)).toBeCloseTo(20, 6);
    expect(after.meat).toBe(0);
    const hungry = withStocks(ready, { wood: 60, stone: 30, dried: 19 });
    expect(constructionObstacle(hungry, 'granary')).toBe('cost');
    expect(selectHudView(hungry).buildings.find(({ kind }) => kind === 'granary')).toMatchObject({ rationCost: 20, lacksRations: true, obstacle: 'cost' });
  });

  it('gives back the food nobody ate yet when the work is called off', () => {
    const ready = camp({}, land, field);
    const started = startConstruction(ready, 'granary', spot);
    const rations = (colony: Colony): number => rationsIn(stocksOf(colony));
    expect(rations(cancelConstruction(started))).toBeCloseTo(rations(ready), 6);
    const half = work(started, 4);
    expect(rations(cancelConstruction(half)) - rations(half)).toBeCloseTo(10, 6);
  });

  it('stands after eight days of work, with eighty places where food keeps longer', () => {
    const started = startConstruction(camp({}, land, field), 'granary', spot);
    expect(one(work(started, 7.9), 'granary').state).toBe('site');
    const done = work(started, 8);
    expect(one(done, 'granary')).toMatchObject({ state: 'standing' });
    expect(one(done, 'granary').fed).toBeUndefined();
    expect(storageCapacityOf(done, 'dried') - storageCapacityOf(started, 'dried')).toBe(80);
    expect(storageCapacityOf(done, 'wood')).toBe(storageCapacityOf(started, 'wood'));
    const kept = { ...camp(), structures: [{ ...granary, stored: { meat: 10 } }] };
    expect(10 - stocksOf(spoilFood(kept)).meat).toBeCloseTo(10 * BALANCE.meatSpoilRate * BALANCE.warehouseSpoilFactor, 6);
  });
});

describe('the end of the era', () => {
  const child = (bornYear: number): Person =>
    createPerson({ id: `born:${bornYear}`, name: `C${bornYear}`, sex: 'woman', age: 'child', bornYear, parents: null });
  const four = (day: number, ...built: Colony['structures']): Colony => {
    const colony = createGame(1);
    return { ...colony, day, hour: 0, people: [...colony.people, child(2), child(3)], structures: [...colony.structures, ...built] };
  };
  const told = (before: Colony, after: Colony): DomainEvent[] => {
    const events: DomainEvent[] = [];
    announceEraEnd(before, after, (event) => events.push(event));
    return events;
  };
  const held = spring + 24;

  it('comes once the milestone and the granary are both done, in either order', () => {
    expect(eraIsOver(four(held))).toBe(false);
    expect(eraIsOver(four(held - 1, granary))).toBe(false);
    expect(eraIsOver(four(held, { ...granary, state: 'site' }))).toBe(false);
    expect(told(four(held - 1, granary), four(held, granary))).toEqual([{ type: 'eraEnded', day: held }]);
    expect(told(four(held + 5), four(held + 5, granary))).toEqual([{ type: 'eraEnded', day: held + 5 }]);
    expect(told(four(held, granary), four(held + 1, granary))).toEqual([]);
  });

  it('tells the years, the people and the works, and the game goes on', () => {
    const colony = four(held, structure('hut', 1, 1), { ...structure('hut', 5, 5), id: 'hut:1' }, land, field, granary);
    const [card] = newsOf(colony, [{ type: 'eraEnded', day: held }], []);
    const text = card!.lines.join(' ');
    expect(card!.title).toContain('Néolithique');
    expect(text).toContain(`${yearOf(held) - 1} ans`);
    for (const { name } of colony.people) expect(text).toContain(name);
    expect(text).toMatch(/Hutte × 2.*Grenier/);
    expect(text).toContain('La partie continue');
    expect(colony.outcome).toBe('playing');
  });

  it('tells the granary is up, and what is left to do', () => {
    const card = (colony: Colony) => newsOf(colony, [{ type: 'buildingCompleted', kind: 'granary', day: colony.day, hour: 9 }], [])[0]!;
    expect(card(four(held - 1, granary))).toMatchObject({ title: 'Votre premier grenier', place: granary.position });
    expect(card(four(held - 1, granary)).lines).toHaveLength(2);
    expect(card(four(held, granary)).lines).toHaveLength(1);
  });

  it('shows both conditions in the goal panel, then that the village is still to come', () => {
    const view = selectHudView(camp({}, land));
    expect(view.granary).toMatchObject({ reached: false, steps: [{ done: 1, needed: 3 }] });
    expect(view.granary.hint).toContain('Semez');
    expect(selectHudView(camp({ day: summer }, land)).granary.hint).toContain('au printemps ou en automne');
    expect(selectHudView(camp({}, land, field)).granary.hint).toContain('20 rations');
    expect(view.eraOver).toBeNull();
    const over = selectHudView(four(held, land, field, granary));
    expect(over.granary.reached).toBe(true);
    expect(over.eraOver).toContain('village');
  });
});
