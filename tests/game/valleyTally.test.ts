import { describe, expect, it } from 'vitest';
import { BALANCE } from '../../src/game/balance';
import { firstDayOfYear } from '../../src/game/clock';
import { assignJob, createColony, withStocks, type Colony } from '../../src/game/colony';
import { isTree } from '../../src/game/model/plants';
import { createGame, stepGame } from '../../src/game/step';
import { harvestNode } from '../../src/game/systems/harvesting';
import { returnAnimals } from '../../src/game/systems/hunting';
import { growVegetation } from '../../src/game/systems/vegetation';
import { valleyYear } from '../../src/game/systems/valleyTally';
import { createJournal } from '../../src/gameView/journal';

const NOTHING = { treesFelled: 0, treesSprouted: 0, treesDied: 0, gameKilled: 0, gameReturned: 0 };

const livingTrees = (colony: Colony): number =>
  colony.resourceNodes.filter((node) => isTree(node.kind) && node.diedOn === null).length;
const gamePresent = (colony: Colony): number => colony.animals.filter((animal) => animal.downed === null).length;

function firstTree(colony: Colony) {
  return colony.resourceNodes.find((node) => isTree(node.kind) && node.growth >= 1)!;
}

/** Bûcherons et chasseurs au travail, sans que la faim ni le froid s’en mêlent. */
function worked(days: number, seed = 5): Colony {
  let colony = assignJob(assignJob(createGame(seed), 'wood', 1), 'hunting', 1);
  while (colony.day <= days) {
    colony = {
      ...withStocks(colony, { wood: 0, meat: 0, water: 12, vegetable: 20 }),
      people: colony.people.map((person) => ({ ...person, health: 100, hunger: 0, thirst: 0, cold: 0 })),
      paused: false,
      speed: 1,
      coldSnap: { ...colony.coldSnap, announced: true, choice: 'hold' },
      events: { coldSnap: { ...colony.coldSnap, announced: true, choice: 'hold' } },
    };
    colony = stepGame(colony, 2).colony;
  }
  return colony;
}

describe('the valley tally', () => {
  it('starts empty', () => {
    expect(valleyYear(createColony(1), 1)).toEqual(NOTHING);
  });

  it('counts a tree once it is cut down, not while it is being cut', () => {
    const colony = withStocks(createColony(1), { wood: 0 });
    const tree = firstTree(colony);
    const started = harvestNode(colony, tree.id, tree.remaining / 2);
    expect(valleyYear(started, 1).treesFelled).toBe(0);
    expect(valleyYear(harvestNode(started, tree.id, tree.remaining), 1).treesFelled).toBe(1);
  });

  it('does not count a dead tree cut for its wood, nor a picked carrot', () => {
    const colony = withStocks(createColony(1), { wood: 0, vegetable: 0 });
    const tree = firstTree(colony);
    const dead = { ...colony, resourceNodes: colony.resourceNodes.map((node) => (node.id === tree.id ? { ...node, diedOn: 1 } : node)) };
    expect(valleyYear(harvestNode(dead, tree.id, tree.remaining), 1)).toEqual(NOTHING);
    const carrot = colony.resourceNodes.find((node) => node.kind === 'wild_carrot')!;
    expect(valleyYear(harvestNode(colony, carrot.id, carrot.remaining), 1)).toEqual(NOTHING);
  });

  it('counts new shoots of trees in the year they come up', () => {
    const colony = createColony(1);
    let bare: Colony = { ...colony, day: firstDayOfYear(3), resourceNodes: colony.resourceNodes.filter((node) => !isTree(node.kind)) };
    bare = growVegetation(bare);
    expect(livingTrees(bare)).toBeGreaterThan(0);
    expect(valleyYear(bare, 3)).toEqual({ ...NOTHING, treesSprouted: livingTrees(bare) });
    expect(valleyYear(bare, 1)).toEqual(NOTHING);
  });

  it('counts game that comes back', () => {
    const colony = createColony(1);
    const animals = colony.animals.map((animal, index) => (index === 0 ? { ...animal, downed: { x: 0, z: 0, day: 1, hour: 10 } } : animal));
    expect(valleyYear(returnAnimals({ ...colony, animals, day: 2 }), 1).gameReturned).toBe(0);
    expect(valleyYear(returnAnimals({ ...colony, animals, day: 20 }), 1).gameReturned).toBe(1);
  });

  it('explains every tree and every animal of two working years', () => {
    const start = createGame(5);
    const end = worked(firstDayOfYear(3) - 1);
    const total = { ...NOTHING };
    for (const year of [1, 2, 3]) {
      const counted = valleyYear(end, year);
      for (const key of Object.keys(total) as Array<keyof typeof total>) total[key] += counted[key];
    }
    expect(total.treesFelled).toBeGreaterThan(0);
    expect(total.gameKilled).toBeGreaterThan(0);
    expect(livingTrees(end)).toBe(livingTrees(start) + total.treesSprouted - total.treesFelled - total.treesDied);
    expect(gamePresent(end)).toBe(gamePresent(start) + total.gameReturned - total.gameKilled);
  });

  it('writes one line in the journal when a year ends', () => {
    const eve: Colony = {
      ...createColony(1),
      day: firstDayOfYear(2) - 1,
      hour: 23.9,
      valley: { 1: { treesFelled: 5, treesSprouted: 1, treesDied: 0, gameKilled: 8, gameReturned: 1 } },
    };
    const journal = createJournal(eve);
    const { colony, events } = stepGame(eve, BALANCE.gameDaySeconds / 24);
    journal.recordStep(eve, colony, events);
    const lines = journal.entries.filter((entry) => entry.text.startsWith('Vallée'));
    expect(lines.map(({ day, text }) => [day, text])).toEqual([
      [eve.day, 'Vallée, an 1 : 5 arbres coupés, 1 nouvelle pousse, 0 mort de vieillesse ; 8 bêtes tuées, 1 revenue'],
    ]);
  });
});
