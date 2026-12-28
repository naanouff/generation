import { describe, expect, it } from 'vitest';
import { assignJob, withDryerBuilt } from '../../src/game/colony';
import { selectHudView } from '../../src/hud/hudView';
import { createSettledColony, createSettledGame } from '../support/settledCamp';

describe('hud view projection', () => {
  it('projects clock, temperatures, stocks, DRY job gain estimates, inhabitant gauges, build eligibility, and generic dilemma choices without a DOM', () => {
    let colony = createSettledGame(5);
    colony = assignJob(colony, 'gathering', 1);
    const view = selectHudView(colony);

    expect(view.day).toBe(1);
    expect(view.hourLabel).toBe('07:00');
    expect(view.seasonLabel).toBe('Fin d’été');
    expect(view.outdoorTempC).toBeGreaterThan(0);
    expect(view.stocks.vegetable).toBe(20);
    expect(view.stocks.stone).toBe(4);
    expect(view.stocks.water).toBe(8);
    expect(view.capacities.water).toBe(12);
    expect(view.capacities.wood).toBe(45);
    expect(view.capacities.stone).toBe(25);
    expect(view.jobs.find((job) => job.id === 'stone')?.id).toBe('stone');
    expect(view.jobs.find((job) => job.id === 'gathering')?.assigned).toBe(1);
    expect(view.jobs.find((job) => job.id === 'gathering')?.estimatedGain).toBeGreaterThan(0);
    expect(view.jobs.find((job) => job.id === 'drying')).toBeUndefined();
    expect(view.people[0]?.name).toBe('Awa');
    expect(view.people[0]?.health).toBe(100);
    expect(view.buildings.find((building) => building.kind === 'hut')?.woodCost).toBe(15);
    expect(view.buildings.find((building) => building.kind === 'dryer')?.canBuild).toBe(true);
    expect(view.buildings.find((building) => building.kind === 'warehouse')?.woodCost).toBe(18);
    expect(view.buildings.find((building) => building.kind === 'warehouse')?.stoneCost).toBe(8);
    expect(view.activeDilemma).toBeNull();
    expect(view.report).toBeNull();
  });

  it('shows the dryer job after the dryer exists, and a generic dilemma with choices when an event is announced', () => {
    const colony = createSettledColony(7);
    const announced = selectHudView({
      ...withDryerBuilt(colony),
      paused: true,
      pauseReason: 'event',
      day: colony.coldSnap.startDay - 1,
      coldSnap: { ...colony.coldSnap, announced: true, choice: null },
    });

    expect(announced.jobs.find((job) => job.id === 'drying')?.id).toBe('drying');
    expect(announced.activeDilemma?.eventId).toBe('coldSnap');
    expect(announced.activeDilemma?.choices.map((choice) => choice.choiceId)).toEqual(['ration', 'hold']);
    expect(announced.activeDilemma?.text.length).toBeGreaterThan(0);
  });
});
