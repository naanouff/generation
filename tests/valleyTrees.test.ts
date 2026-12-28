import { describe, expect, it } from 'vitest';
import { grassCover } from '../src/mocup/blockout/grassRelief';
import { treeModel } from '../src/mocup/blockout/propModels';
import { collectValleyRocks, collectValleyTrees } from '../src/mocup/blockout/valleyTrees';
import { distanceToRiver } from '../src/mocup/blockout/valleyHeight';
import { RIVER } from '../src/mocup/layout';

describe('valley trees', () => {
  it('selects the winter broadleaf model in winter and keeps the fir evergreen', () => {
    expect(treeModel('broadleaf', 'winter').url).toBe('/models/r8-v12-arbre-hiver.glb');
    expect(treeModel('broadleaf', 'lateSummer').url).toBe('/models/r8-v1-arbre.glb');
    expect(treeModel('broadleaf', 'spring').url).toBe('/models/r8-v1-arbre.glb');
    expect(treeModel('fir', 'winter').url).toBe('/models/r8-v8-sapin.glb');
  });

  it('adds the fir as a second tree type beside the broadleaf', () => {
    const trees = collectValleyTrees();

    expect(treeModel('fir').url).toBe('/models/r8-v8-sapin.glb');
    expect(trees.some((tree) => tree.kind === 'broadleaf')).toBe(true);
    expect(trees.some((tree) => tree.kind === 'fir')).toBe(true);
    expect(trees.filter((tree) => tree.kind === 'fir').length).toBeGreaterThanOrEqual(8);
    expect(trees.filter((tree) => tree.kind === 'broadleaf').length).toBeGreaterThanOrEqual(8);
  });

  it('grows a small mixed forest with varied position, yaw and scale', () => {
    const trees = collectValleyTrees();
    const yaws = trees.map((tree) => tree.yaw);
    const scales = trees.map((tree) => tree.scale);
    const nearest = trees.map((tree) => nearestDistance(tree, trees));
    const densest = trees.reduce(
      (best, tree) =>
        Math.max(
          best,
          trees.filter((other) => Math.hypot(other.x - tree.x, other.z - tree.z) < 9).length
        ),
      0
    );

    expect(trees.length).toBeGreaterThanOrEqual(24);
    expect(trees.length).toBeLessThanOrEqual(48);
    expect(new Set(yaws.map((yaw) => yaw.toFixed(2))).size).toBeGreaterThan(trees.length * 0.8);
    expect(Math.max(...scales) - Math.min(...scales)).toBeGreaterThan(0.28);
    expect(Math.max(...nearest) - Math.min(...nearest)).toBeGreaterThan(0.8);
    expect(densest).toBeGreaterThanOrEqual(10);
  });

  it('keeps trees on meadow grass, off the river and outside the village pad', () => {
    for (const tree of collectValleyTrees()) {
      expect(grassCover(tree.x, tree.z)).toBeGreaterThan(0);
      expect(distanceToRiver(tree.x, tree.z)).toBeGreaterThan(RIVER.carveWidth);
      expect(Math.hypot(tree.x, tree.z)).toBeGreaterThan(16);
    }
  });

  it('varies landmark rock position, yaw and scale', () => {
    const rocks = collectValleyRocks();
    const yaws = rocks.map((rock) => rock.yaw);
    const scales = rocks.map((rock) => rock.scale);

    expect(rocks.length).toBeGreaterThanOrEqual(4);
    expect(new Set(yaws.map((yaw) => yaw.toFixed(2))).size).toBe(rocks.length);
    expect(Math.max(...scales) - Math.min(...scales)).toBeGreaterThan(0.12);
    for (const rock of rocks) {
      expect(distanceToRiver(rock.x, rock.z)).toBeGreaterThan(RIVER.carveWidth);
    }
  });
});

function nearestDistance(
  tree: { x: number; z: number },
  trees: readonly { x: number; z: number }[]
): number {
  return trees.reduce((best, other) => {
    if (other === tree) return best;
    return Math.min(best, Math.hypot(other.x - tree.x, other.z - tree.z));
  }, Number.POSITIVE_INFINITY);
}
