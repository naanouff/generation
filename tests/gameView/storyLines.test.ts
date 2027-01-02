import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { Colony } from '../../src/game/colony';
import { milestoneStory } from '../../src/gameView/milestoneLabels';
import { newsOf } from '../../src/gameView/news';
import * as stories from '../../src/gameView/storyLines';
import { createSettledGame } from '../support/settledCamp';

const camp = createSettledGame(3);
const land = { id: 'cleared_land:0', kind: 'cleared_land', position: { x: 12, z: 12 }, state: 'standing' as const };
const built = (kind: string) => [{ type: 'buildingCompleted' as const, kind, day: 1, hour: 8 }];

describe('the story lines of the cards', () => {
  it('are word for word those of the scenario', () => {
    const scenario = readFileSync('documentation/gdd/scenario.md', 'utf8');
    const lines = Object.values(stories).flatMap((entry) => (typeof entry === 'string' ? [entry] : Object.values(entry)));
    expect(lines).toHaveLength(11);
    for (const line of lines) expect(scenario).toContain(`« ${line} »`);
  });

  it('come before the rule, which stays', () => {
    const [card] = newsOf(camp, [{ type: 'knowledgeOpened', id: 'fishing', day: 1 }], []);
    expect(card!.story).toBe(stories.KNOWLEDGE_STORIES.fishing);
    expect(card!.lines.join(' ')).toContain('Envoyez à la Pêche');
    const [field] = newsOf(camp, built('sown_field'), []);
    expect(field).toMatchObject({ story: stories.SOWN_STORY });
    expect(field!.lines[0]).toBe('Il ne donne pas de récolte dans cette version.');
  });

  it('tell of the first field once both the land and the seeds are there', () => {
    const cleared: Colony = { ...camp, structures: [...camp.structures, land] };
    expect(newsOf(cleared, built('cleared_land'), [])[0]!.story).toBeUndefined();
    expect(newsOf({ ...cleared, seedsOn: 1 }, built('cleared_land'), [])[0]!.story).toBe(stories.FIRST_FIELD_STORY);
    const received = [{ type: 'seedsReceived' as const, day: 1 }];
    expect(newsOf({ ...camp, seedsOn: 1 }, received, [])[0]!.story).toBeUndefined();
    expect(newsOf({ ...cleared, seedsOn: 1 }, received, [])[0]!.story).toBe(stories.FIRST_FIELD_STORY);
  });

  it('say why the goal matters until the camp starts to hold it', () => {
    expect(milestoneStory({ ...camp, people: camp.people.slice(0, 2) })).toBe(stories.GOAL_STORY);
    expect(milestoneStory(camp)).toBeNull();
  });
});
