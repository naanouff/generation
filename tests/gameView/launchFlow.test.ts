import { describe, expect, it } from 'vitest';
import { openLaunch, stepLaunch, type Launch, type LaunchEffect, type LaunchEvent } from '../../src/gameView/launchFlow';

/** Joue des événements à la suite et rend ce qu’ils ont demandé. */
function play(launch: Launch, ...events: LaunchEvent[]): { launch: Launch; effects: LaunchEffect[] } {
  const effects: LaunchEffect[] = [];
  for (const event of events) {
    const next = stepLaunch(launch, event);
    launch = next.launch;
    if (next.effect) effects.push(next.effect);
  }
  return { launch, effects };
}

describe('launch flow', () => {
  it('resumes a game without ever asking for the intro', () => {
    for (const events of [['valleyReady', 'resume'], ['resume', 'valleyReady']] as const) {
      const { launch, effects } = play(openLaunch({ savedRun: true }), ...events);
      expect(effects).toEqual(['enterGame']);
      expect(launch.stage).toBe('game');
    }
  });

  it('plays the intro of a first game, then opens it', () => {
    const { launch, effects } = play(openLaunch({ savedRun: false }), 'valleyReady', 'newGame', 'introOver');
    expect(effects).toEqual(['playIntro', 'openNewGame']);
    expect(launch.stage).toBe('game');
  });

  it('waits for the valley before the intro', () => {
    const early = play(openLaunch({ savedRun: false }), 'newGame');
    expect(early.effects).toEqual([]);
    expect(play(early.launch, 'valleyReady').effects).toEqual(['playIntro']);
  });

  it('keeps the saved game until the new one opens', () => {
    const { launch, effects } = play(openLaunch({ savedRun: true }), 'valleyReady', 'newGame', 'valleyReady');
    expect(effects).toEqual(['clearValley', 'playIntro']);
    expect(launch.stage).toBe('intro');
    expect(play(launch, 'introOver').effects).toEqual(['openNewGame']);
  });

  it('clears the old valley even when the choice comes before it has loaded', () => {
    expect(play(openLaunch({ savedRun: true }), 'newGame', 'valleyReady').effects).toEqual(['clearValley', 'playIntro']);
  });

  it('goes back home from a game, then resumes it or starts another', () => {
    const played = play(openLaunch({ savedRun: false }), 'valleyReady', 'newGame', 'introOver').launch;
    const home = play(played, 'goHome');
    expect(home.effects).toEqual(['showHome']);
    expect(home.launch.stage).toBe('home');
    expect(play(home.launch, 'resume').effects).toEqual(['enterGame']);
    expect(play(home.launch, 'newGame', 'valleyReady').effects).toEqual(['clearValley', 'playIntro']);
  });

  it('plays the intro again when the player starts over from the game', () => {
    const played = play(openLaunch({ savedRun: true }), 'valleyReady', 'resume').launch;
    expect(play(played, 'newGame', 'valleyReady', 'introOver').effects).toEqual(['clearValley', 'playIntro', 'openNewGame']);
  });

  it('ignores what makes no sense where the player is', () => {
    const intro = play(openLaunch({ savedRun: false }), 'valleyReady', 'newGame').launch;
    for (const event of ['newGame', 'resume', 'goHome', 'valleyReady'] as const) expect(stepLaunch(intro, event)).toEqual({ launch: intro });
    const home = openLaunch({ savedRun: true });
    for (const event of ['introOver', 'goHome'] as const) expect(stepLaunch(home, event)).toEqual({ launch: home });
  });

  it('prepares the intro at the menu, once the valley is there, only without a saved game', () => {
    for (const events of [['valleyReady', 'menuShown'], ['menuShown', 'valleyReady']] as const) {
      expect(play(openLaunch({ savedRun: false }), ...events).effects).toEqual(['prepareIntro']);
      expect(play(openLaunch({ savedRun: true }), ...events).effects).toEqual([]);
    }
  });

  it('does not prepare it twice, and plays it when asked', () => {
    expect(play(openLaunch({ savedRun: false }), 'valleyReady', 'menuShown', 'menuShown', 'newGame').effects).toEqual(['prepareIntro', 'playIntro']);
  });
});
