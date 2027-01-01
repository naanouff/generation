import { describe, expect, it } from 'vitest';
import { seasonStart } from '../../src/game/clock';
import { withStocks, type Colony } from '../../src/game/colony';
import type { DomainEvent } from '../../src/game/kernel/events';
import { stepGame } from '../../src/game/kernel/runner';
import { announceDueEvents } from '../../src/game/systems/events';
import { colonyView } from '../../src/gameView/colonyView';
import { highlightsOf } from '../../src/gameView/highlights';
import { nightStay } from '../../src/gameView/hutStay';
import { createJournal } from '../../src/gameView/journal';
import { newsOf } from '../../src/gameView/news';
import { readGame, resumeColony, writeGame } from '../../src/gameView/savedGame';
import { selectableTargets, selectInspectView } from '../../src/gameView/selection';
import { selectHudView } from '../../src/hud/hudView';
import { inspectLines, inspectTitleText } from '../../src/hud/inspectHud';
import { answerDilemma } from '../support/answerDilemma';
import { createSettledGame } from '../support/settledCamp';

function posed(): Colony {
  const startDay = seasonStart(2, 'winter')! + 2;
  const coldSnap = { startDay, announced: false, choice: null };
  const colony = { ...createSettledGame(3), day: startDay, hour: 10, coldSnap, events: { coldSnap } };
  return announceDueEvents(withStocks(colony, { dried: 30, water: 12, wood: 3 }), () => undefined);
}

function answered(choice: string): { colony: Colony; events: DomainEvent[] } {
  return stepGame(answerDilemma(posed(), choice), 0.01);
}

describe('the low fire on screen', () => {
  it('tells the price and the trace of each choice before the player answers', () => {
    const { text, choices } = selectHudView(posed()).activeDilemma!;
    expect(text).toContain('il en reste 3, il en faut 24');
    expect(choices.map(({ choiceId }) => choiceId)).toEqual(['fell', 'huddle']);
    expect(choices[0]!.note).toMatch(/\d+ arbres .*froid \+15, fatigue \+20/);
    expect(choices[1]!.note).toMatch(/3 jours.*vivres et l’eau baissent.*reste au camp/);
  });

  it('does not offer the common hut to build', () => {
    expect(selectHudView(posed()).buildings.some(({ kind }) => kind === 'common_hut')).toBe(false);
  });

  it('keeps everyone in the common hut in broad daylight', () => {
    const { colony, events } = answered('huddle');
    const view = colonyView(colony);
    expect(view.huddled).toBe(true);
    const index = view.homes.length - 1;
    expect(view.people.every(({ intent }) => intent.kind === 'hut' && intent.hutIndex === index)).toBe(true);
    const at = { hour: 10, hutIndex: index, home: view.homes[index]!, x: 0, z: 0, indoor: true };
    expect(nightStay({ ...at, sheltered: true }).visible).toBe(false);
    expect(nightStay(at).emerge).not.toBeNull();
    const target = selectableTargets(colony).find((entry) => entry.kind === 'hut' && entry.index === index)!;
    const inspect = selectInspectView(colony, target)!;
    expect(inspectTitleText(inspect)).toBe('Grande hutte');
    expect(inspectLines(inspect)[0]).toBe('Tout le camp s’y est serré l’hiver de l’an 2');
    expect(newsOf(colony, events, [])[0]).toMatchObject({ title: 'Tous dans la même hutte' });
  });

  it('shows the bare bank: news, a highlight, and stumps one can click but not fell', () => {
    const { colony, events } = answered('fell');
    expect(newsOf(colony, events, [])[0]!.title).toBe('La berge est abattue');
    expect(highlightsOf(colony, events, [])).toEqual([expect.objectContaining({ title: 'Le feu qui baisse' })]);
    const stump = colony.resourceNodes.find(({ kind }) => kind === 'stump')!;
    const view = selectInspectView(colony, { kind: 'node', id: stump.id })!;
    expect(view).toMatchObject({ label: 'Souche', canPrioritize: false });
    expect(inspectLines(view)).toEqual(['Abattu l’hiver où le feu baissait. Rien n’y repousse.']);
  });

  it('keeps the crisis, the choice and its trace in a saved game', () => {
    for (const choice of ['fell', 'huddle']) {
      const { colony } = answered(choice);
      const back = reopened(colony);
      expect(back.events.lowFire, choice).toEqual({ startDay: colony.day, announced: true, choice });
      expect(back.resourceNodes, choice).toEqual(colony.resourceNodes);
      expect(back.structures, choice).toEqual(colony.structures);
    }
  });

  it('reopens a game saved before the crisis existed', () => {
    const back = reopened(createSettledGame(3));
    expect(back.outcome).toBe('playing');
    expect(back.events.lowFire).toBeUndefined();
  });
});

function reopened(colony: Colony): Colony {
  const kept = new Map<string, string>();
  const storage = {
    getItem: (key: string) => kept.get(key) ?? null,
    setItem: (key: string, value: string) => void kept.set(key, value),
    removeItem: (key: string) => void kept.delete(key),
  };
  expect(writeGame(storage, colony, createJournal(colony), '')).toBe(true);
  const read = readGame(storage);
  if (read.status !== 'ready') throw new Error(read.status);
  return resumeColony(read.colony);
}
