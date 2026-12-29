import { describe, expect, it } from 'vitest';
import { GAME_DAY_SECONDS } from '../../src/game/clock';
import { assignJob, stocksOf } from '../../src/game/colony';
import { createGame, tickGame } from '../../src/game/step';

describe('game step', () => {
  it('resolves a played day without touching a renderer', () => {
    let game = createGame(11);
    game = assignJob(game, 'gathering', 1);
    const before = stocksOf(game).vegetable;
    game = tickGame(game, GAME_DAY_SECONDS);
    expect(game.day).toBe(2);
    expect(stocksOf(game).vegetable).toBeGreaterThan(before - 6);
  });
});
