import { describe, expect, it } from 'vitest';
import { BALANCE } from '../../src/game/balance';
import { GAME_DAY_SECONDS } from '../../src/game/clock';
import { assignJob, createColony } from '../../src/game/colony';
import { advanceConstruction, startConstruction } from '../../src/game/construction';
import { createGame, tickGame } from '../../src/game/step';

describe('camp construction', () => {
  it('charges 15 wood and 4 build points for a hut, 10 wood and 3 points for a dryer, and reserves wood when the site opens', () => {
    expect(BALANCE.hutWood).toBe(15);
    expect(BALANCE.hutPoints).toBe(4);
    expect(BALANCE.dryerWood).toBe(10);
    expect(BALANCE.dryerPoints).toBe(3);

    const colony = createColony(1);
    expect(colony.stocks.wood).toBe(25);
    expect(colony.hutCount).toBe(2);
    expect(colony.dryerBuilt).toBe(false);

    const hutSite = startConstruction(colony, 'hut');
    expect(hutSite.stocks.wood).toBe(10);
    expect(hutSite.site?.kind).toBe('hut');
    expect(hutSite.site?.points).toBe(0);

    const dryerSite = startConstruction(colony, 'dryer');
    expect(dryerSite.stocks.wood).toBe(15);
    expect(dryerSite.site?.kind).toBe('dryer');
  });

  it('raises the site with builder points, then places the hut', () => {
    let colony = startConstruction(createColony(1), 'hut');
    colony = assignJob(colony, 'building', 2);
    colony = advanceConstruction(colony);
    expect(colony.site?.points).toBe(2);
    expect(colony.hutCount).toBe(2);

    colony = advanceConstruction(colony);
    expect(colony.hutCount).toBe(3);
    expect(colony.site).toBeNull();
  });

  it('raises the site during the work day, before the night report', () => {
    let game = startConstruction(createGame(1), 'hut');
    game = assignJob(game, 'building', 2);
    game = tickGame(game, GAME_DAY_SECONDS * (6 / 24));
    expect(game.day).toBe(1);
    expect(game.hour).toBeGreaterThan(12);
    expect(game.site?.points).toBeGreaterThan(0);
    expect(game.hutCount).toBe(2);
  });
});
