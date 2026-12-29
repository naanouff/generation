import { afterEach, describe, expect, it } from 'vitest';
import { createColony } from '../../src/game/colony';
import { resolveModifiers } from '../../src/game/kernel/modifiers';
import { dispatchCommand } from '../../src/game/kernel/runner';
import {
  EVENT_DEFS,
  registerEventDef,
  resetEventDefs,
} from '../../src/game/systems/events';
import { outdoorTempC } from '../../src/game/climate';
import { dailyRationNeed } from '../../src/game/needs';
import { assignedYield } from '../../src/game/production';

describe('event registry', () => {
  afterEach(() => {
    resetEventDefs();
  });

  it('registers coldSnap as the first event adapter with ration and hold choices', () => {
    const coldSnap = EVENT_DEFS.find((event) => event.id === 'coldSnap');
    expect(coldSnap).toBeDefined();
    expect(coldSnap?.choices.map((choice) => choice.id)).toEqual(['ration', 'hold']);
  });

  it('registers a custom EventDef that schedules, announces, applies eventChoice, and contributes modifiers without touching climate, needs, or production', () => {
    registerEventDef({
      id: 'guestNight',
      choices: [{ id: 'welcome', label: 'Accueillir' }],
      startDay: () => 4,
      announceDay: () => 3,
      isActive: (colony) => colony.events.guestNight?.choice === 'welcome' && colony.day >= 4,
      contributeModifiers: (colony) =>
        colony.events.guestNight?.choice === 'welcome' && colony.day >= 4
          ? { outdoorTempOffsetC: -2, fireWoodFactor: 1.5 }
          : {},
      dilemmaText: () => 'Des voyageurs demandent l’hospitalité.',
    });

    let colony = createColony(1);
    colony = {
      ...colony,
      day: 3,
      events: {
        ...colony.events,
        guestNight: { startDay: 4, announced: true, choice: null },
      },
      paused: true,
      pauseReason: 'event',
    };

    const chosen = dispatchCommand(colony, {
      type: 'eventChoice',
      eventId: 'guestNight',
      choiceId: 'welcome',
    }).colony;
    expect(chosen.events.guestNight?.choice).toBe('welcome');
    expect(chosen.paused).toBe(false);

    const active = { ...chosen, day: 4 };
    const modifiers = resolveModifiers(active);
    expect(modifiers.outdoorTempOffsetC).toBe(-2);
    expect(modifiers.fireWoodFactor).toBe(1.5);

    expect(outdoorTempC(active)).toBeLessThan(outdoorTempC({ ...active, events: chosen.events, day: 2 }));
    expect(dailyRationNeed(active.people[0]!, active)).toBe(dailyRationNeed(colony.people[0]!, colony));
    expect(assignedYield(active, 'gathering')).toBe(assignedYield(colony, 'gathering'));
  });
});
