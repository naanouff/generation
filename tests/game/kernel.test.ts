import { describe, expect, it } from 'vitest';
import { GAME_DAY_SECONDS } from '../../src/game/clock';
import { createColony, stocksOf } from '../../src/game/colony';
import { dispatchCommand, stepGame } from '../../src/game/kernel/runner';
import { createGame, tickGame } from '../../src/game/step';

describe('simulation kernel', () => {
  it('emits personDied and pauses with death when a tick kills an inhabitant', () => {
    const colony = {
      ...createGame(4),
      people: createGame(4).people.map((person, index) =>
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
    const colony = createGame(7);
    const announceDay = colony.coldSnap.startDay - 1;
    const hoursToAnnounce = (announceDay - colony.day) * 24 + (24 - colony.hour);
    const seconds = GAME_DAY_SECONDS * (hoursToAnnounce / 24);

    const result = stepGame(colony, seconds + 0.05);

    expect(result.events.some((event) => event.type === 'dilemmaAnnounced' && event.eventId === 'coldSnap')).toBe(
      true
    );
    expect(result.colony.coldSnap.announced).toBe(true);
    expect(result.colony.paused).toBe(true);
    expect(result.colony.pauseReason).toBe('event');
  });

  it('keeps tickGame as a facade over stepGame', () => {
    const colony = createGame(11);
    const ticked = tickGame(colony, GAME_DAY_SECONDS);
    const stepped = stepGame(colony, GAME_DAY_SECONDS);

    expect(ticked.day).toBe(stepped.colony.day);
    expect(stocksOf(ticked).fresh).toBeCloseTo(stocksOf(stepped.colony).fresh, 5);
  });

  it('applies an eventChoice command and resumes after a dilemma', () => {
    let colony = createColony(7);
    colony = {
      ...colony,
      day: colony.coldSnap.startDay - 1,
      paused: true,
      pauseReason: 'event',
      coldSnap: { ...colony.coldSnap, announced: true, choice: null },
    };

    const result = dispatchCommand(colony, {
      type: 'eventChoice',
      eventId: 'coldSnap',
      choiceId: 'ration',
    });

    expect(result.colony.coldSnap.choice).toBe('ration');
    expect(result.colony.paused).toBe(false);
    expect(result.colony.pauseReason).toBeNull();
  });
});
