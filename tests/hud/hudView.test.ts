import { describe, expect, it } from 'vitest';
import { assignJob, withDryerBuilt, withStocks } from '../../src/game/colony';
import { buildTip } from '../../src/hud/buildBar';
import { selectHudView } from '../../src/hud/hudView';
import { createSettledColony, createSettledGame } from '../support/settledCamp';
import { coldSnapOf } from '../../src/game/systems/lowFire';

describe('hud view projection', () => {
  it('projects clock, temperatures, stocks, DRY job gain estimates, inhabitant gauges, build eligibility, and generic dilemma choices without a DOM', () => {
    let colony = createSettledGame(5);
    colony = assignJob(colony, 'gathering', 1);
    const view = selectHudView(colony);

    expect(view.day).toBe(1);
    expect(view.hourLabel).toBe('07:00');
    expect(view.seasonLabel).toBe('Fin d’été, an 1');
    expect(view.outdoorTempC).toBeGreaterThan(0);
    expect(view.stocks.vegetable).toBe(20);
    expect(view.stocks.stone).toBe(4);
    expect(view.stocks.water).toBe(8);
    expect(view.capacities.water).toBe(12);
    expect(view.capacities.wood).toBe(45);
    expect(view.capacities.stone).toBe(25);
    expect(view.jobs.find((job) => job.job === 'stone')?.job).toBe('stone');
    expect(view.jobs.find((job) => job.job === 'gathering')?.assigned).toBe(1);
    expect(view.jobs.find((job) => job.job === 'gathering')?.estimatedGain).toBeGreaterThan(0);
    expect(view.jobs.find((job) => job.job === 'drying')).toBeUndefined();
    expect(view.people[0]?.name).toBe('Awa');
    expect(view.people[0]?.health).toBe(100);
    expect(view.buildings.find((building) => building.kind === 'hut')?.woodCost).toBe(15);
    expect(view.buildings.find((building) => building.kind === 'dryer')?.obstacle).toBeNull();
    const kindsIn = (category: string) =>
      view.buildings.filter((building) => building.category === category).map((building) => building.kind);
    expect(kindsIn('housing')).toEqual(['campfire', 'hut']);
    expect(kindsIn('workshop')).toEqual(['dryer', 'well']);
    expect(kindsIn('storage')).toEqual(['warehouse']);
    expect(view.freeWorkers).toBe(colony.people.filter((person) => person.age !== 'child').length - 1);
    expect(view.activeDilemma).toBeNull();
    expect(view.ending).toBeNull();
  });

  it('turns the water red when it will not last the evening', () => {
    const colony = createSettledColony(5);
    const need = 4 + 2 * 0.6;
    expect(selectHudView(withStocks(colony, { water: need })).waterShort).toBe(false);
    expect(selectHudView(withStocks(colony, { water: need - 0.5 })).waterShort).toBe(true);
  });

  it('shows what each knowledge still asks for', () => {
    const colony = createSettledColony(5);
    const worked = { ...colony, knowledge: { work: { wood: 30.7, stone: 99, hides: 0, bones: 0, bankDays: 0 }, opened: { hides: 3 } } };
    const [stone, , hides] = selectHudView(worked).knowledge;
    expect(stone).toMatchObject({ name: 'Pierre polie', openedOn: null });
    expect(stone!.steps).toEqual([
      { label: 'Bois coupé', done: 30, needed: 120 },
      { label: 'Pierre taillée', done: 20, needed: 20 },
    ]);
    expect(hides).toMatchObject({ name: 'Peaux', openedOn: 3 });
  });

  it('tells why a building cannot be placed', () => {
    const colony = createSettledColony(5);
    const obstacles = Object.fromEntries(
      selectHudView(colony).buildings.map((building) => [building.kind, building.obstacle])
    );
    expect(obstacles).toMatchObject({ warehouse: 'cost', campfire: 'built', well: 'cost', hut: null });
    const well = selectHudView(colony).buildings.find((building) => building.kind === 'well')!;
    expect([well.lacksWood, well.lacksStone]).toEqual([false, true]);
    expect(buildTip(well)).toContain('réserves insuffisantes');
  });

  it('tells what a knowledge brings only once it is open', () => {
    const colony = createSettledColony(5);
    const hidesOf = (known: typeof colony) => selectHudView(known).knowledge.find(({ id }) => id === 'hides')!;
    expect(hidesOf(colony).gain).toBeNull();
    expect(hidesOf(colony).how).toContain('Chasse');
    expect(hidesOf(colony).steps.length).toBeGreaterThan(0);
    const opened = { ...colony.knowledge.opened, hides: 1 };
    expect(hidesOf({ ...colony, knowledge: { ...colony.knowledge, opened } }).gain).toContain('atelier de couture');
  });

  it.each([
    ['sewing_shelter', 'hides'],
    ['cleared_land', 'polishedStone'],
  ] as const)('keeps %s a surprise until its knowledge opens', (kind, knowledge) => {
    const colony = createSettledColony(5);
    const offered = (known: typeof colony) => selectHudView(known).buildings.map((building) => building.kind);
    expect(offered(colony)).not.toContain(kind);
    const opened = { ...colony.knowledge.opened, [knowledge]: 1 };
    expect(offered({ ...colony, knowledge: { ...colony.knowledge, opened } })).toContain(kind);
  });

  it('shows the dryer job after the dryer exists, and a generic dilemma with choices when an event is announced', () => {
    const colony = createSettledColony(7);
    const announced = selectHudView({
      ...withDryerBuilt(colony),
      paused: true,
      pauseReason: 'event',
      day: coldSnapOf(colony).startDay - 1,
      events: { ...colony.events, coldSnap: { ...coldSnapOf(colony), announced: true, choice: null } },
    });

    expect(announced.jobs.find((job) => job.job === 'drying')?.job).toBe('drying');
    expect(announced.activeDilemma?.eventId).toBe('coldSnap');
    expect(announced.activeDilemma?.choices.map((choice) => choice.choiceId)).toEqual(['ration', 'hold']);
    expect(announced.activeDilemma?.text.length).toBeGreaterThan(0);
  });
});
