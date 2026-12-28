import { describe, expect, it } from 'vitest';
import { CAMP } from '../src/mocup/layout';
import {
  PROP_GROUND_SINK,
  campPropModels,
  propPlacement,
} from '../src/mocup/blockout/propModels';

describe('r8 blocking replacements', () => {
  it('places the wood pile, baskets and stone pile on the camp stocks', () => {
    const props = campPropModels();

    expect(props.map((prop) => prop.id)).toEqual(['r8-s2', 'r8-s4', 'r8-s7']);
    expect(props[0]?.url).toBe('/models/r8-s2-tas-buches.glb');
    expect(props[1]?.url).toBe('/models/r8-s4-paniers.glb');
    expect(props[2]?.url).toBe('/models/r8-s7-pierre-taille.glb');
    expect(props[0]?.x).toBe(CAMP.woodStock.x);
    expect(props[0]?.z).toBe(CAMP.woodStock.z);
    expect(props[1]?.x).toBe(CAMP.foodStock.x);
    expect(props[1]?.z).toBe(CAMP.foodStock.z);
    expect(props[2]?.x).toBe(CAMP.stoneStock.x);
    expect(props[2]?.z).toBe(CAMP.stoneStock.z);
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
