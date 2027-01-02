import { describe, expect, it } from 'vitest';
import { createColony, type Colony } from '../../src/game/colony';
import { harvestNode } from '../../src/game/systems/harvesting';
import { createDepartures, fallAt } from '../../src/mocup/scene/departingNodes';
import { shocksOf } from '../../src/mocup/scene/impactScene';
import { bakeValley } from '../../src/mocup/blockout/valleyHeight';

const start = createColony(7);
const first = (kind: string) => start.resourceNodes.find((node) => node.kind === kind && node.growth >= 1)!;
const [tree, rock, carrot] = [first('broadleaf_tree'), first('stone_boulder'), first('wild_carrot')];
const without = (...ids: string[]): Colony => ({ ...start, resourceNodes: start.resourceNodes.filter(({ id }) => !ids.includes(id)) });

describe('what the game takes from the valley', () => {
  it('draws the very list of the game while nothing leaves', () => {
    expect(createDepartures().drawn(start)).toBe(start.resourceNodes);
  });

  it('keeps an emptied tree on screen while it falls, away from the blow, then lets it go', () => {
    const departures = createDepartures();
    const roomy = { ...start, resourceNodes: start.resourceNodes.map((node) => (node.id === tree.id ? { ...node, remaining: 0.5 } : node)) };
    departures.drawn(roomy);
    departures.struck(tree.position, { x: 0, z: 1 });
    const felled = harvestNode(roomy, tree.id, 0.5);
    expect(felled.resourceNodes.some(({ id }) => id === tree.id)).toBe(false);
    const list = departures.drawn(felled);
    expect(list.some(({ id }) => id === tree.id)).toBe(true);
    expect(departures.drawn(felled)).toBe(list);

    let landings = 0;
    for (let at = 0; at < 80; at += 1) {
      const { falling, departed } = departures.step(0.05);
      for (const fall of falling) expect(fall.away).toEqual({ x: 0, z: 1 });
      landings += departed.length;
    }
    departures.step(0.1);
    expect(landings).toBe(1);
    expect(departures.drawn(felled)).toBe(felled.resourceNodes);
  });

  it('stays still while the game is paused', () => {
    const departures = createDepartures();
    departures.drawn(start);
    departures.drawn(without(tree.id, rock.id));
    for (let at = 0; at < 200; at += 1) expect(departures.step(0).departed).toEqual([]);
  });

  it('leaves the stump alone and makes a cleared tree fall', () => {
    const departures = createDepartures();
    departures.drawn(start);
    const cleared = { ...start, resourceNodes: start.resourceNodes.map((node) => (node.id === tree.id ? { ...node, kind: 'stump' as const, remaining: 0 } : node)) };
    expect(departures.drawn(cleared).filter(({ id }) => id === tree.id).map(({ kind }) => kind)).toEqual(['stump', 'broadleaf_tree']);
  });

  it('lets a carrot go at once, and nothing falls in another game or a resumed one', () => {
    const departures = createDepartures();
    departures.drawn(start);
    expect(departures.drawn(without(carrot.id))).not.toContain(carrot);
    for (const other of [{ ...without(tree.id), day: start.day + 4 }, { ...without(tree.id), seed: start.seed + 1 }]) {
      const fresh = createDepartures();
      fresh.drawn(start);
      expect(fresh.drawn(other)).toBe(other.resourceNodes);
    }
  });

  it('crumbles a rock at once, and raises dust along a fallen trunk', () => {
    const departures = createDepartures();
    departures.drawn(start);
    departures.drawn(without(rock.id));
    expect(departures.step(0.02).departed.map(({ node }) => node.id)).toEqual([rock.id]);
    const field = bakeValley();
    expect(shocksOf({ node: rock, away: { x: 1, z: 0 } }, field, start).map(({ gesture }) => gesture)).toEqual(['crumble']);
    const along = shocksOf({ node: tree, away: { x: 1, z: 0 } }, field, start).map(({ x }) => x - tree.position.x);
    expect(Math.min(...along)).toBeGreaterThan(0.5);
    expect(Math.max(...along)).toBeLessThan(3.2);
  });

  it('falls ever faster, lies, then sinks', () => {
    expect(fallAt(0)).toEqual({ lean: 0, drop: 0 });
    expect(fallAt(0.75).lean).toBeLessThan(fallAt(1.5).lean / 4);
    expect(fallAt(2).drop).toBe(0);
    expect(fallAt(4).drop).toBeGreaterThan(1);
  });
});
