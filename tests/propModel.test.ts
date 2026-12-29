import { describe, expect, it } from 'vitest';
import {
  PROP_GROUND_SINK,
  propPlacement,
} from '../src/mocup/blockout/propModels';

describe('r8 blocking replacements', () => {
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
