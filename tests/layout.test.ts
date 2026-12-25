import { describe, expect, it } from 'vitest';
import { distanceToRiver } from '../src/mocup/blockout/valleyHeight';
import { CAMP, RIVER, ROCKS, TREES } from '../src/mocup/layout';

describe('camp budget', () => {
  it('keeps two or three shelters and four to six inhabitants', () => {
    expect(CAMP.shelters.length).toBeGreaterThanOrEqual(2);
    expect(CAMP.shelters.length).toBeLessThanOrEqual(3);
    expect(CAMP.inhabitants.length).toBeGreaterThanOrEqual(4);
    expect(CAMP.inhabitants.length).toBeLessThanOrEqual(6);
  });

  it('keeps a modest tree count for budget B', () => {
    expect(TREES.length).toBeGreaterThanOrEqual(8);
    expect(TREES.length).toBeLessThanOrEqual(18);
  });

  it('keeps trees and rocks off the river bed', () => {
    for (const tree of TREES) {
      expect(distanceToRiver(tree.x, tree.z)).toBeGreaterThan(RIVER.carveWidth);
    }
    for (const rock of ROCKS) {
      expect(distanceToRiver(rock.x, rock.z)).toBeGreaterThan(RIVER.carveWidth);
    }
  });
});
