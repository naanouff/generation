import { describe, expect, it } from 'vitest';
import { assignJob, stocksOf, withStocks, type Colony } from '../../src/game/colony';
import type { DomainEvent } from '../../src/game/kernel/events';
import { ANIMAL_DEFS } from '../../src/game/model/animals';
import { stepGame, dispatchCommand } from '../../src/game/kernel/runner';
import { estimateJobDailyGain } from '../../src/game/production';
import { returnAnimals, selectPrey, stepHunting } from '../../src/game/systems/hunting';
import { animalPose, animalStop } from '../../src/game/systems/wildlife';
import { createSettledColony } from '../support/settledCamp';

describe('hunting', () => {
  it('brings nothing until the hunter has tracked the animal, then meat or an escape', () => {
    const start = hunters(1);
    const events: DomainEvent[] = [];
    const tracking = stepHunting(start, 0.1, (event) => events.push(event));
    expect(events).toEqual([]);
    expect(stocksOf(tracking).meat).toBe(0);
    expect(tracking.hunt?.animalId).toBe(selectPrey(start)!.id);

    const { colony, ended } = huntUntilShot(tracking);
    const def = ANIMAL_DEFS[ended.animal];
    expect(stocksOf(colony).meat).toBe(ended.hit ? def.meat : 0);
  });

  it('empties the valley as animals fall, and refills it days later', () => {
    let colony: Colony = hunters(3);
    for (let day = 0; day < 40 && selectPrey(colony); day += 1) {
      colony = withStocks(stepHunting(colony, 1), { wood: 20 });
    }
    expect(colony.animals.every((animal) => animal.downed)).toBe(true);
    expect(estimateJobDailyGain(colony, 'hunting')).toBe(0);

    const later = returnAnimals({ ...colony, day: colony.day + ANIMAL_DEFS.rabbit.returnDays });
    expect(later.animals.filter((animal) => !animal.downed).map((animal) => animal.kind)).toEqual(
      later.animals.filter((animal) => animal.kind === 'rabbit').map((animal) => animal.kind)
    );
  });

  it('sends the hunter after another animal once one has fled', () => {
    const colony = hunters(1);
    const prey = selectPrey(colony)!;
    const fled = {
      ...colony,
      animals: colony.animals.map((animal) => (animal.id === prey.id ? { ...animal, escapes: 1 } : animal)),
    };
    expect(selectPrey(fled)!.id).not.toBe(prey.id);
  });

  it('kills nothing it could not store', () => {
    const full = withStocks(hunters(1), { vegetable: 35 });
    expect(stepHunting(full, 5).animals).toEqual(full.animals);
  });

  it('gives the same hunt for the same seed, whatever the frame rate', () => {
    const play = (delta: number) => {
      let colony = dispatchCommand(hunters(7), { type: 'speed', speed: 1 }).colony;
      while (colony.day === 1) colony = stepGame(colony, delta).colony;
      return colony.animals.map((animal) => [animal.escapes, animal.downed !== null]);
    };
    expect(play(0.05)).toEqual(play(0.25));
  });
});

describe('wild animals', () => {
  it('roam around their home without ever jumping', () => {
    const colony = { ...createSettledColony(1), structures: [] };
    for (const animal of colony.animals) {
      let last = animalPose({ ...colony, day: 2, hour: 0 }, animal)!;
      for (let hour = 0.05; hour < 24; hour += 0.05) {
        const pose = animalPose({ ...colony, day: 2, hour }, animal)!;
        expect(Math.hypot(pose.x - last.x, pose.z - last.z)).toBeLessThan(0.6);
        expect(Math.hypot(pose.x - animal.home.x, pose.z - animal.home.z)).toBeLessThanOrEqual(
          ANIMAL_DEFS[animal.kind].roamRadius + 1e-9
        );
        last = pose;
      }
    }
  });

  it('stroll by day, a few steps an hour, and sleep where they stopped', () => {
    const colony = { ...createSettledColony(1), structures: [] };
    for (const animal of colony.animals) {
      const at = (day: number, hour: number) => animalPose({ ...colony, day, hour }, animal)!;
      expect(at(3, 23).gait).toBe('sleep');
      expect(at(4, 3)).toEqual(at(3, 23));
      const hours = Array.from({ length: 24 }, (_, hour) => at(3, hour).gait);
      expect(hours.filter((gait) => gait === 'walk').length).toBeGreaterThan(0);
      expect(hours.filter((gait) => gait === 'graze').length).toBeGreaterThan(2);
    }
  });

  it('lie where they fell, then leave the view', () => {
    const colony = { ...createSettledColony(1), day: 2, hour: 10 };
    const animal = colony.animals[0]!;
    const fallen = { ...animal, downed: { ...animalStop(colony, animal), day: 2, hour: 10 } };
    expect(animalPose({ ...colony, hour: 11 }, fallen)?.gait).toBe('down');
    expect(animalPose({ ...colony, hour: 20 }, fallen)).toBeNull();
  });

  it('walk around what the camp has built', () => {
    const colony = { ...createSettledColony(1), day: 2 };
    const animal = colony.animals[0]!;
    const position = { ...animal.home, yaw: 0 };
    const hut = { ...colony.structures.find((entry) => entry.kind === 'hut')!, position };
    for (let hour = 0; hour < 24; hour += 0.5) {
      const pose = animalPose({ ...colony, hour, structures: [hut] }, animal)!;
      expect(Math.hypot(pose.x - position.x, pose.z - position.z)).toBeGreaterThan(2);
    }
  });
});

function hunters(seed: number): Colony {
  return assignJob(withStocks(createSettledColony(seed), { wood: 20 }), 'hunting', 2);
}

function huntUntilShot(start: Colony) {
  let colony = start;
  for (let step = 0; step < 200; step += 1) {
    let ended: Extract<DomainEvent, { type: 'huntEnded' }> | null = null;
    colony = stepHunting(colony, 0.05, (event) => {
      if (event.type === 'huntEnded') ended = event;
    });
    if (ended) return { colony, ended: ended as Extract<DomainEvent, { type: 'huntEnded' }> };
  }
  throw new Error('No shot in ten days');
}
