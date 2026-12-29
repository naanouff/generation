import { describe, expect, it } from 'vitest';
import { BALANCE } from '../../src/game/balance';
import { assignJob, createColony, stocksOf, withStocks, type Colony } from '../../src/game/colony';
import type { DomainEvent } from '../../src/game/kernel/events';
import { KNOWLEDGE_DEFS, type KnowledgeId } from '../../src/game/model/knowledge';
import { createGame, stepGame } from '../../src/game/step';
import { harvestNode, stepHarvesting } from '../../src/game/systems/harvesting';
import { stepHunting } from '../../src/game/systems/hunting';
import { countCraft, knows, openKnowledge } from '../../src/game/systems/knowledge';
import { estimateJobDailyGain } from '../../src/game/systems/production';
import { feltTempC } from '../../src/game/systems/thermal';

const with_ = (colony: Colony, id: KnowledgeId): Colony => ({
  ...colony,
  knowledge: { ...colony.knowledge, opened: { ...colony.knowledge.opened, [id]: 1 } },
});

describe('knowledge opened by work', () => {
  it('starts with nothing worked and nothing opened', () => {
    expect(createColony(1).knowledge).toEqual({ work: { wood: 0, stone: 0, hides: 0 }, opened: {} });
  });

  it('counts wood and stone as they are cut, and not carrots', () => {
    const colony = withStocks(createColony(1), { wood: 0, stone: 0, vegetable: 0 });
    const node = (kind: string) => colony.resourceNodes.find((entry) => entry.kind === kind)!.id;
    const tree = colony.resourceNodes.find((entry) => entry.kind.includes('tree') && entry.growth >= 1)!;
    expect(harvestNode(colony, tree.id, 3).knowledge.work).toEqual({ wood: 3, stone: 0, hides: 0 });
    expect(harvestNode(colony, node('stone_boulder'), 2).knowledge.work).toEqual({ wood: 0, stone: 2, hides: 0 });
    expect(harvestNode(colony, node('wild_carrot'), 1).knowledge.work).toEqual(colony.knowledge.work);
  });

  it('keeps a hide from each beast, but none from a duck', () => {
    let colony = assignJob(createGame(5), 'hunting', 2);
    const prey: Array<{ animal: string; hit: boolean }> = [];
    for (let day = 0; day < 12; day += 1) {
      colony = withStocks(colony, { meat: 0 });
      colony = stepHunting(colony, 1, (event) => event.type === 'huntEnded' && prey.push(event));
    }
    const hits = prey.filter(({ hit }) => hit);
    expect(hits.some(({ animal }) => animal === 'duck')).toBe(true);
    expect(colony.knowledge.work.hides).toBe(hits.filter(({ animal }) => animal !== 'duck').length);
  });

  it('opens once every work it asks for is done, and only once', () => {
    const { wood, stone } = KNOWLEDGE_DEFS.polishedStone.needs;
    const events: DomainEvent[] = [];
    const emit = (event: DomainEvent) => events.push(event);
    const woodOnly = openKnowledge(countCraft(createColony(1), 'wood', wood!), emit);
    expect(knows(woodOnly, 'polishedStone')).toBe(false);
    const both = openKnowledge(countCraft(woodOnly, 'stone', stone!), emit);
    expect(both.knowledge.opened).toEqual({ polishedStone: 1 });
    expect(openKnowledge({ ...both, day: 9 }, emit)).toMatchObject({ knowledge: both.knowledge });
    expect(events).toEqual([{ type: 'knowledgeOpened', id: 'polishedStone', day: 1 }]);
  });

  it('opens during a normal game step', () => {
    const colony = countCraft(createGame(1), 'hides', KNOWLEDGE_DEFS.hides.needs.hides!);
    const step = stepGame({ ...colony, paused: false }, 0.1);
    expect(step.events).toContainEqual({ type: 'knowledgeOpened', id: 'hides', day: 1 });
  });

  it('lets polished stone bring back more wood and stone, as the jobs panel says', () => {
    for (const job of ['wood', 'stone'] as const) {
      const colony = assignJob(withStocks(createColony(1), { wood: 0, stone: 0 }), job, 1);
      const plain = stocksOf(stepHarvesting(colony, 1))[job];
      const better = with_(colony, 'polishedStone');
      expect(stocksOf(stepHarvesting(better, 1))[job]).toBeCloseTo(plain * BALANCE.polishedStoneYield);
      expect(estimateJobDailyGain(better, job)).toBeCloseTo(plain * BALANCE.polishedStoneYield);
    }
  });

  it('lets hides warm people in the cold, and never overheats them', () => {
    const colony = createColony(1);
    const winter = { ...colony, day: 17, hour: 3 };
    const felt = (at: Colony) => feltTempC(at, at.people[0]!);
    expect(felt(with_(winter, 'hides'))).toBeCloseTo(felt(winter) + BALANCE.hideWarmthC);
    const noon = { ...colony, day: 2, hour: 14 };
    expect(felt(with_(noon, 'hides'))).toBe(felt(noon));
  });
});
