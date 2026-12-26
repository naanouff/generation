import { describe, expect, it } from 'vitest';
import { collectValleyRocks, collectValleyTrees } from '../src/mocup/blockout/valleyTrees';
import { distanceToRiver } from '../src/mocup/blockout/valleyHeight';
import { CAMP, RIVER } from '../src/mocup/layout';

describe('camp budget', () => {
  it('keeps two or three shelters and four to six inhabitants', () => {
    expect(CAMP.shelters.length).toBeGreaterThanOrEqual(2);
    expect(CAMP.shelters.length).toBeLessThanOrEqual(3);
    expect(CAMP.inhabitants.length).toBeGreaterThanOrEqual(4);
    expect(CAMP.inhabitants.length).toBeLessThanOrEqual(6);
  });

  it('keeps a small forest count, below the density of r8', () => {
    const trees = collectValleyTrees();
    expect(trees.length).toBeGreaterThanOrEqual(24);
    expect(trees.length).toBeLessThanOrEqual(48);
  });

  it('keeps trees and rocks off the river bed', () => {
    for (const tree of collectValleyTrees()) {
      expect(distanceToRiver(tree.x, tree.z)).toBeGreaterThan(RIVER.carveWidth);
    }
    for (const rock of collectValleyRocks()) {
      expect(distanceToRiver(rock.x, rock.z)).toBeGreaterThan(RIVER.carveWidth);
    }
  });
});
