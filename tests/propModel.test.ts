import { describe, expect, it } from 'vitest';
import { CAMP } from '../src/mocup/layout';
import {
  PROP_GROUND_SINK,
  campPropModels,
  propPlacement,
  rockModel,
  treeModel,
} from '../src/mocup/blockout/propModels';
import { collectValleyRocks, collectValleyTrees } from '../src/mocup/blockout/valleyTrees';

describe('r8 blocking replacements', () => {
  it('places the foyer, wood pile, baskets and stone pile on the camp stocks', () => {
    const props = campPropModels();

    expect(props.map((prop) => prop.id)).toEqual(['r8-f1', 'r8-s2', 'r8-s4', 'r8-s7']);
    expect(props[0]?.url).toBe('/models/r8-f1-foyer.glb');
    expect(props[1]?.url).toBe('/models/r8-s2-tas-buches.glb');
    expect(props[2]?.url).toBe('/models/r8-s4-paniers.glb');
    expect(props[3]?.url).toBe('/models/r8-s7-pierre-taille.glb');
    expect(props[0]?.x).toBe(CAMP.fire.x);
    expect(props[0]?.z).toBe(CAMP.fire.z);
    expect(props[1]?.x).toBe(CAMP.woodStock.x);
    expect(props[1]?.z).toBe(CAMP.woodStock.z);
    expect(props[2]?.x).toBe(CAMP.foodStock.x);
    expect(props[2]?.z).toBe(CAMP.foodStock.z);
    expect(props[3]?.x).toBe(CAMP.stoneStock.x);
    expect(props[3]?.z).toBe(CAMP.stoneStock.z);
  });

  it('uses the r8 tree and boulder models for the blocking vegetation and rocks', () => {
    expect(collectValleyTrees().length).toBeGreaterThan(0);
    expect(collectValleyRocks().length).toBeGreaterThan(0);
    expect(treeModel().url).toBe('/models/r8-v1-arbre.glb');
    expect(rockModel().url).toBe('/models/r8-r1-gros-bloc.glb');
  });

  it('adds the fir as a second tree type beside the broadleaf', () => {
    const trees = collectValleyTrees();
    expect(treeModel('fir').url).toBe('/models/r8-v8-sapin.glb');
    expect(trees.some((tree) => tree.kind === 'broadleaf')).toBe(true);
    expect(trees.some((tree) => tree.kind === 'fir')).toBe(true);
    expect(trees.filter((tree) => tree.kind === 'fir').length).toBeGreaterThanOrEqual(8);
    expect(trees.filter((tree) => tree.kind === 'broadleaf').length).toBeGreaterThanOrEqual(8);
  });

  it('scales a prop to its target height and sinks it a little into the ground', () => {
    const groundY = 4.2;
    const minY = -0.5;
    const pose = propPlacement({
      groundY,
      minY,
      maxY: 0.5,
      targetHeight: 3.2,
      x: -22,
      z: -10,
      yaw: 0.7,
    });
    const baseY = pose.y + minY * pose.scale;

    expect(pose.scale).toBeCloseTo(3.2, 5);
    expect(baseY).toBeCloseTo(groundY - PROP_GROUND_SINK, 5);
    expect(pose.x).toBe(-22);
    expect(pose.z).toBe(-10);
    expect(pose.yaw).toBe(0.7);
  });
});
