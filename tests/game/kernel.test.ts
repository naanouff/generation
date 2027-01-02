import { describe, expect, it } from 'vitest';
import { GAME_DAY_SECONDS } from '../../src/game/clock';
import { assignJob, stocksOf, withStocks } from '../../src/game/colony';
import { dispatchCommand, stepGame } from '../../src/game/kernel/runner';
import { startConstruction } from '../../src/game/construction';
import { setPlacementTerrain } from '../../src/game/systems/placement';
import { applyCommand, openColony, tickGame } from '../../src/game/step';
import { createSettledColony, createSettledGame } from '../support/settledCamp';
import { coldSnapOf } from '../../src/game/systems/lowFire';

describe('simulation kernel', () => {
  it('emits personDied and pauses with death when a tick kills an inhabitant', () => {
    const colony = {
      ...createSettledGame(4),
      people: createSettledGame(4).people.map((person, index) =>
        index === 0 ? { ...person, health: 0.4, hunger: 40, cold: 40 } : person
      ),
    };

    const result = stepGame(colony, GAME_DAY_SECONDS / 2);

    expect(result.events.some((event) => event.type === 'personDied' && event.personId === 'awa')).toBe(
      true
    );
    expect(result.colony.paused).toBe(true);
    expect(result.colony.pauseReason).toBe('death');
    expect(result.colony.people[0]!.alive).toBe(false);
  });

  it('emits dilemmaAnnounced and pauses with event when the cold snap is announced', () => {
    const start = createSettledGame(7);
    const announceDay = coldSnapOf(start).startDay - 1;
    const colony = { ...start, day: announceDay - 1 };
    const hoursToAnnounce = (announceDay - colony.day) * 24 + (24 - colony.hour);
    const seconds = GAME_DAY_SECONDS * (hoursToAnnounce / 24);

    const result = stepGame(colony, seconds + 0.05);

    expect(result.events.some((event) => event.type === 'dilemmaAnnounced' && event.eventId === 'coldSnap')).toBe(
      true
    );
    expect(coldSnapOf(result.colony).announced).toBe(true);
    expect(result.colony.paused).toBe(true);
    expect(result.colony.pauseReason).toBe('event');
  });

  it('keeps tickGame as a facade over stepGame', () => {
    const colony = createSettledGame(11);
    const ticked = tickGame(colony, GAME_DAY_SECONDS);
    const stepped = stepGame(colony, GAME_DAY_SECONDS);

    expect(ticked.day).toBe(stepped.colony.day);
    expect(stocksOf(ticked).vegetable).toBeCloseTo(stocksOf(stepped.colony).vegetable, 5);
  });

  it('starts a new seed when restart is requested without a seed', () => {
    const colony = createSettledGame(7);
    const restarted = dispatchCommand(colony, { type: 'restart' }).colony;

    expect(restarted.seed).not.toBe(colony.seed);
    expect(restarted.day).toBe(colony.day);
  });

  it('opens a game in pause, and a restart too, until the player starts the time', () => {
    const opened = openColony(7);
    expect(opened.paused).toBe(true);
    expect(tickGame(opened, 5).hour).toBe(opened.hour);
    expect(tickGame(applyCommand(opened, { type: 'togglePause' }), 5).hour).toBeGreaterThan(opened.hour);
    expect(dispatchCommand(opened, { type: 'restart' }).colony.paused).toBe(true);
  });

  it('replays the same seed when restart is given that seed', () => {
    const colony = createSettledGame(7);
    const restarted = dispatchCommand({ ...colony, day: 12 }, { type: 'restart', seed: 7 }).colony;

    expect(restarted.seed).toBe(7);
    expect(coldSnapOf(restarted).startDay).toBe(coldSnapOf(colony).startDay);
  });

  it('emits buildingCompleted when the first of two open sites stands', () => {
    setPlacementTerrain({
      heightAt: () => 1,
      riverDistance: () => 20,
      onCampBank: () => true,
    });
    let colony = withStocks(createSettledGame(1), { wood: 45, stone: 0, vegetable: 20, dried: 0 });
    colony = startConstruction(colony, 'hut', { x: -7.5, z: -8.5, yaw: 0 });
    colony = startConstruction(colony, 'hut', { x: -9.2, z: 8.4, yaw: 0 });
    colony = assignJob(colony, 'building', 4);
    colony = {
      ...colony,
      structures: colony.structures.map((structure) =>
        structure.id === 'hut:2' ? { ...structure, buildPoints: 3.9 } : structure
      ),
    };

    const result = stepGame(colony, GAME_DAY_SECONDS * (1 / 24));
    const standing = result.colony.structures.filter(
      (structure) => structure.kind === 'hut' && structure.state === 'standing'
    );
    const remaining = result.colony.structures.filter((structure) => structure.state === 'site');

    expect(standing).toHaveLength(3);
    expect(remaining).toHaveLength(1);
    expect(result.events.some((event) => event.type === 'buildingCompleted' && event.kind === 'hut')).toBe(
      true
    );
  });

  it('ignores a speed command while a dilemma is waiting for a choice', () => {
    const colony = {
      ...createSettledColony(7),
      paused: true,
      pauseReason: 'event' as const,
      events: { coldSnap: { startDay: 8, announced: true, choice: null } },
    };

    const result = dispatchCommand(colony, { type: 'speed', speed: 4 });

    expect(result.colony.paused).toBe(true);
    expect(result.colony.speed).toBe(colony.speed);
    expect(result.colony.pauseReason).toBe('event');
  });

  it('applies an eventChoice command and resumes after a dilemma', () => {
    let colony = createSettledColony(7);
    colony = {
      ...colony,
      day: coldSnapOf(colony).startDay - 1,
      paused: true,
      pauseReason: 'event',
      events: { ...colony.events, coldSnap: { ...coldSnapOf(colony), announced: true, choice: null } },
    };

    const result = dispatchCommand(colony, {
      type: 'eventChoice',
      eventId: 'coldSnap',
      choiceId: 'ration',
    });

    expect(coldSnapOf(result.colony).choice).toBe('ration');
    expect(result.colony.paused).toBe(false);
    expect(result.colony.pauseReason).toBeNull();
  });

  it('resumes at the previous speed when the pause is toggled off after the pause button', () => {
    const running = dispatchCommand(createSettledGame(7), { type: 'speed', speed: 4 }).colony;
    const paused = dispatchCommand(running, { type: 'speed', speed: 0 }).colony;
    const resumed = dispatchCommand(paused, { type: 'togglePause' }).colony;

    expect(resumed.paused).toBe(false);
    expect(resumed.speed).toBe(4);
    expect(stepGame(resumed, 1).colony.hour).toBeGreaterThan(resumed.hour);
  });

  it('keeps the speed when pausing', () => {
    const running = dispatchCommand(createSettledGame(7), { type: 'speed', speed: 2 }).colony;

    for (const command of [{ type: 'speed', speed: 0 }, { type: 'togglePause' }] as const) {
      const paused = dispatchCommand(running, command).colony;
      expect(paused.paused).toBe(true);
      expect(paused.speed).toBe(2);
    }
  });

  it('returns the same colony when the clock does not advance', () => {
    const running = createSettledGame(7);
    const paused = { ...running, paused: true };
    expect(stepGame(paused, 1)).toEqual({ colony: paused, events: [] });
    expect(stepGame(paused, 1).colony).toBe(paused);
    expect(stepGame({ ...running, paused: false }, 0).events).toEqual([]);
  });
});
